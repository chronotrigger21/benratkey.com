// Where the admin app reads and saves Ben's words: the Copy tab's content/*.yaml, and the Telegram
// tab's content/wire/<year>/*.md.
//
//   github  the repo on GitHub, through the contents API (on the VPS). The token can write to this
//           repo only, stays on the server, and is never sent to the browser.
//   local   the files on disk (dev and tests only): same shape, git blob SHAs, writes in place.
//
// Both refuse a save whose `sha` isn't the file's current one, so a stale page never overwrites
// newer words, and refuse to create a file that already exists.
//
//   list()                         the copy files (content/**/*.yaml)
//   read(path)                     { text, sha }
//   write(path, text, sha, msg)    sha null creates the file -> { sha, commit }
//   remove(path, sha, msg)         -> { commit }
//   listWire()                     every telegram: [{ path, sha }]
//   readBlob(path, sha)            a file's text by its SHA (cached: a SHA's text never changes)

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { telegramSlug } from './telegram-text.js';

export class Conflict extends Error {}
export class NotSetUp extends Error {}
export class NotFound extends Error {}

/** Stands in until GITHUB_TOKEN is set: the API still starts (and logs in); the Copy tab says why it can't load. */
export function missingSource(what) {
  const fail = async () => { throw new NotSetUp(`Saving isn’t set up on this server yet (no ${what}).`); };
  return { name: 'not set up', list: fail, read: fail, write: fail, remove: fail, listWire: fail, readBlob: fail };
}

/** The SHA git gives a file's contents (what GitHub calls the blob SHA). */
export const blobSha = (text) => {
  const buf = Buffer.from(text, 'utf8');
  return createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
};

export const isContentFile = (path) => /^content\/[a-z0-9/_-]+\.ya?ml$/.test(path) && !path.includes('..');
const allowed = (path) => isContentFile(path) || telegramSlug(path) !== null;
const check = (path) => { if (!allowed(path)) throw new Error(`Not a content file: ${path}`); };

/** Remembers file texts by SHA, so a long Wire costs one GitHub call per new telegram, not per load. */
function blobCache(limit = 2000) {
  const map = new Map();
  return {
    get: (sha) => map.get(sha),
    set(sha, text) { map.set(sha, text); if (map.size > limit) map.delete(map.keys().next().value); },
  };
}

export function localSource(root) {
  return {
    name: 'local',
    async list() {
      const dir = join(root, 'content');
      return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && /\.ya?ml$/.test(e.name))
        .map((e) => relative(root, join(e.parentPath, e.name)).split(sep).join('/'))
        .sort();
    },
    async read(path) {
      check(path);
      if (!existsSync(join(root, path))) throw new NotFound(path);
      const text = readFileSync(join(root, path), 'utf8');
      return { text, sha: blobSha(text) };
    },
    async write(path, text, sha) {
      check(path);
      const file = join(root, path);
      if (sha == null) {
        mkdirSync(dirname(file), { recursive: true });
        try { writeFileSync(file, text, { flag: 'wx' }); } catch (e) { if (e.code === 'EEXIST') throw new Conflict('exists'); throw e; }
        return { sha: blobSha(text), commit: null };
      }
      if (!existsSync(file) || (await this.read(path)).sha !== sha) throw new Conflict('changed');
      writeFileSync(file, text);
      return { sha: blobSha(text), commit: null };
    },
    async remove(path, sha) {
      check(path);
      if (!existsSync(join(root, path)) || (await this.read(path)).sha !== sha) throw new Conflict('changed');
      unlinkSync(join(root, path));
      return { commit: null };
    },
    async listWire() {
      const dir = join(root, 'content', 'wire');
      if (!existsSync(dir)) return [];
      return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => relative(root, join(e.parentPath, e.name)).split(sep).join('/'))
        .filter((p) => telegramSlug(p))
        .sort()
        .map((path) => ({ path, sha: blobSha(readFileSync(join(root, path), 'utf8')) }));
    },
    async readBlob(path) {
      return (await this.read(path)).text;
    },
  };
}

export function githubSource({ token, repo, branch, fetch = globalThis.fetch, committer }) {
  const root = `https://api.github.com/repos/${repo}/`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'benratkey-admin',
  };
  const cache = blobCache();
  const enc = (path) => path.split('/').map(encodeURIComponent).join('/');
  // The contents API: GETs read the branch; PUT and DELETE name it in the body.
  const call = async (path, init = {}) => {
    const res = await fetch(`${root}contents/${enc(path)}${init.method ? '' : `?ref=${encodeURIComponent(branch)}`}`, { ...init, headers: { ...headers, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (init.method && (res.status === 409 || (res.status === 422 && /sha/i.test(await res.clone().text())))) throw new Conflict('changed');
    if (init.method === 'DELETE' && res.status === 404) throw new Conflict('gone');
    if (!init.method && res.status === 404) throw new NotFound(path);
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
    return res.json();
  };
  // The git data API (trees and blobs), for listing and reading the Wire cheaply.
  const git = async (path) => {
    const res = await fetch(`${root}git/${path}`, { headers });
    if (!res.ok) throw new Error(`GitHub ${res.status} for git/${path}`);
    return res.json();
  };
  const body = (o) => JSON.stringify({ ...o, branch, ...(committer ? { committer } : {}) });
  return {
    name: `github:${repo}@${branch}`,
    async list() {
      const out = [];
      const walk = async (dir) => {
        for (const e of await call(dir)) {
          if (e.type === 'dir' && e.path !== 'content/wire') await walk(e.path);
          else if (e.type === 'file' && isContentFile(e.path)) out.push(e.path);
        }
      };
      await walk('content');
      return out.sort();
    },
    async read(path) {
      check(path);
      const f = await call(path);
      const text = Buffer.from(f.content, 'base64').toString('utf8');
      cache.set(f.sha, text);
      return { text, sha: f.sha };
    },
    async write(path, text, sha, message) {
      check(path);
      const r = await call(path, {
        method: 'PUT',
        body: body({ message, content: Buffer.from(text, 'utf8').toString('base64'), ...(sha == null ? {} : { sha }) }),
      });
      cache.set(r.content.sha, text);
      return { sha: r.content.sha, commit: r.commit.sha };
    },
    async remove(path, sha, message) {
      check(path);
      const r = await call(path, { method: 'DELETE', body: body({ message, sha }) });
      return { commit: r.commit.sha };
    },
    async listWire() {
      // Two calls however long the Wire gets: content/'s listing gives wire/'s tree SHA.
      const wire = (await call('content')).find((e) => e.type === 'dir' && e.name === 'wire');
      if (!wire) return [];
      const tree = await git(`trees/${wire.sha}?recursive=1`);
      if (tree.truncated) throw new Error('The Wire is too big to list in one GitHub call.');
      return tree.tree
        .filter((e) => e.type === 'blob')
        .map((e) => ({ path: `content/wire/${e.path}`, sha: e.sha }))
        .filter((e) => telegramSlug(e.path))
        .sort((a, b) => a.path.localeCompare(b.path));
    },
    async readBlob(path, sha) {
      check(path);
      const hit = cache.get(sha);
      if (hit != null) return hit;
      const b = await git(`blobs/${sha}`);
      const text = Buffer.from(b.content, 'base64').toString('utf8');
      cache.set(sha, text);
      return text;
    },
  };
}
