// Where the Copy tab reads and saves content/*.yaml.
//
//   github  the repo on GitHub, through the contents API (on the VPS). The token can write to this
//           repo only, stays on the server, and is never sent to the browser.
//   local   the files on disk (dev and tests only): same shape, git blob SHAs, writes in place.
//
// Both refuse a save whose `sha` isn't the file's current one, so a stale page never overwrites
// newer words.

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export class Conflict extends Error {}
export class NotSetUp extends Error {}

/** Stands in until GITHUB_TOKEN is set: the API still starts (and logs in); the Copy tab says why it can't load. */
export function missingSource(what) {
  const fail = async () => { throw new NotSetUp(`The Copy tab isn’t set up on this server yet (no ${what}).`); };
  return { name: 'not set up', list: fail, read: fail, write: fail };
}

/** The SHA git gives a file's contents (what GitHub calls the blob SHA). */
export const blobSha = (text) => {
  const buf = Buffer.from(text, 'utf8');
  return createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
};

const isContentFile = (path) => /^content\/[a-z0-9/_-]+\.ya?ml$/.test(path) && !path.includes('..');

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
      if (!isContentFile(path)) throw new Error(`Not a content file: ${path}`);
      const text = readFileSync(join(root, path), 'utf8');
      return { text, sha: blobSha(text) };
    },
    async write(path, text, sha) {
      const now = await this.read(path);
      if (now.sha !== sha) throw new Conflict('changed');
      writeFileSync(join(root, path), text);
      return { sha: blobSha(text), commit: null };
    },
  };
}

export function githubSource({ token, repo, branch, fetch = globalThis.fetch, committer }) {
  const base = `https://api.github.com/repos/${repo}/contents/`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'benratkey-admin',
  };
  const call = async (path, init = {}) => {
    const res = await fetch(base + path.split('/').map(encodeURIComponent).join('/') + (init.method ? '' : `?ref=${encodeURIComponent(branch)}`), { ...init, headers: { ...headers, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (res.status === 409 || (init.method === 'PUT' && res.status === 422 && /sha/i.test(await res.clone().text()))) throw new Conflict('changed');
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
    return res.json();
  };
  return {
    name: `github:${repo}@${branch}`,
    async list() {
      const out = [];
      const walk = async (dir) => {
        for (const e of await call(dir)) {
          if (e.type === 'dir') await walk(e.path);
          else if (e.type === 'file' && isContentFile(e.path)) out.push(e.path);
        }
      };
      await walk('content');
      return out.sort();
    },
    async read(path) {
      if (!isContentFile(path)) throw new Error(`Not a content file: ${path}`);
      const f = await call(path);
      return { text: Buffer.from(f.content, 'base64').toString('utf8'), sha: f.sha };
    },
    async write(path, text, sha, message) {
      if (!isContentFile(path)) throw new Error(`Not a content file: ${path}`);
      const r = await call(path, {
        method: 'PUT',
        body: JSON.stringify({ message, content: Buffer.from(text, 'utf8').toString('base64'), sha, branch, ...(committer ? { committer } : {}) }),
      });
      return { sha: r.content.sha, commit: r.commit.sha };
    },
  };
}
