// The API (step 4): the slot editor, the login, and the Copy tab's read and save.
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../api/app.js';
import { hashPassword, LIMITS, verifyPassword } from '../../api/auth.js';
import { openDb } from '../../api/db.js';
import { findSlots, setSlot } from '../../api/slots.js';
import { blobSha, Conflict, githubSource, missingSource } from '../../api/source.js';
import { parseContent } from '../../tools/prerender/content.mjs';

const root = join(import.meta.dirname, '..', '..');
const contentFiles = readdirSync(join(root, 'content'), { recursive: true }).filter((f) => f.endsWith('.yaml')).map((f) => join('content', f));

describe('slots', () => {
  it('finds the same slots as the build, in every content file', () => {
    for (const file of contentFiles) {
      const text = readFileSync(join(root, file), 'utf8');
      const name = relative('content', file).replace(/\.yaml$/, '').split('/').join('.');
      const build = [...parseContent(text, name).slots.values()].map((s) => ({ id: s.id, required: s.required, prompt: s.prompt, value: s.value }));
      const api = findSlots(text).map((s) => ({ id: `${name}.${s.key.join('.')}`, required: s.required, prompt: s.prompt, value: s.value }));
      expect(api, file).toEqual(build);
    }
  });

  it('changes only the one value, in every slot of every file, and back', () => {
    for (const file of contentFiles) {
      const text = readFileSync(join(root, file), 'utf8');
      for (const s of findSlots(text)) {
        const one = setSlot(text, s.key, 'A line with "quotes", a colon: and # a hash.');
        const diff = one.split('\n').filter((l, i) => l !== text.split('\n')[i]);
        expect(diff.length, `${file} ${s.key}`).toBe(1);
        expect(diff[0]).toContain('# ' + (s.required ? 'required' : 'optional'));
        expect(setSlot(one, s.key, s.value)).toBe(text); // the original spacing survives a round trip
        const many = setSlot(text, s.key, 'First line\n\nThird line, after a blank');
        expect(findSlots(many).find((x) => x.key.join() === s.key.join()).value).toBe('First line\n\nThird line, after a blank');
        expect(findSlots(setSlot(many, s.key, 'one')).find((x) => x.key.join() === s.key.join()).value).toBe('one');
      }
    }
  });

  it('keeps leading spaces, normalizes newlines, refuses unknown keys and long values', () => {
    const src = 'a: ""   # required · prompt\nb: 1\n';
    expect(findSlots(setSlot(src, ['a'], '  two\r\nlines  \n\n'))[0].value).toBe('  two\nlines');
    expect(() => setSlot(src, ['b'], 'x')).toThrow(/No copy slot/);
    expect(() => setSlot(src, ['a'], 'x'.repeat(5000))).toThrow(/Too long/);
  });

  it('handles a slot with no value at all', () => {
    const src = 'top:\n  a:   # optional · prompt\n  b: keep\n';
    const out = setSlot(src, ['top', 'a'], 'filled');
    expect(out).toBe('top:\n  a: "filled"   # optional · prompt\n  b: keep\n');
  });
});

describe('passwords', () => {
  it('hashes and verifies, and refuses short passwords', async () => {
    const h = await hashPassword('correct horse battery staple');
    expect(h).toMatch(/^scrypt\$/);
    expect(await verifyPassword('correct horse battery staple', h)).toBe(true);
    expect(await verifyPassword('wrong horse battery staple!', h)).toBe(false);
    expect(await verifyPassword('x', 'garbage')).toBe(false);
    await expect(hashPassword('short')).rejects.toThrow();
  });
});

/** An in-memory content repo with the same interface as the real sources. */
function memorySource(files) {
  const store = new Map(Object.entries(files));
  return {
    name: 'memory',
    store,
    async list() { return [...store.keys()].sort(); },
    async read(path) { const text = store.get(path); return { text, sha: blobSha(text) }; },
    async write(path, text, sha) {
      if (blobSha(store.get(path)) !== sha) throw new Conflict('changed');
      store.set(path, text);
      return { sha: blobSha(text), commit: 'c0ffee1234' };
    },
  };
}

describe('the API', () => {
  const ORIGIN = 'https://next.example';
  let server, base, source, t = 1_000_000;
  beforeAll(async () => {
    source = memorySource({
      'content/site.yaml': 'title: Site\ndescription: ""   # required · One sentence\n',
      'content/projects/x.yaml': 'name: X\nstory: ""     # required · A few lines\nnotes: ""   # optional · Anything\n',
      'content/plain.yaml': 'nothing: here\n',
    });
    const app = createApp({
      db: openDb(':memory:'),
      source,
      config: { env: 'test', origins: [ORIGIN], secureCookies: true, trustProxy: true, passwordHash: await hashPassword('the right password, long enough'), ipSalt: 's' },
      now: () => t,
    });
    server = createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => server.close());

  const call = (path, { method = 'GET', body, cookie, origin = ORIGIN, ip = '10.0.0.1' } = {}) => fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(method !== 'GET' && origin ? { Origin: origin } : {}), 'X-Real-IP': ip },
    body: body ? JSON.stringify(body) : undefined,
  });
  const login = async (ip) => {
    const res = await call('/api/admin/login', { method: 'POST', body: { password: 'the right password, long enough' }, ip });
    expect(res.status).toBe(200);
    const set = res.headers.get('set-cookie');
    expect(set).toMatch(/HttpOnly/);
    expect(set).toMatch(/SameSite=Strict/);
    expect(set).toMatch(/Secure/);
    expect(set).toMatch(/Path=\/api\/admin/);
    return set.split(';')[0];
  };

  it('answers health without a login', async () => {
    expect(await (await call('/api/health')).json()).toEqual({ ok: true, env: 'test' });
  });

  it('keeps the admin routes behind the login', async () => {
    expect((await call('/api/admin/me')).status).toBe(403);
    expect((await call('/api/admin/copy')).status).toBe(403);
    expect((await call('/api/admin/me', { cookie: 'br_admin=made-up' })).status).toBe(403);
  });

  it('never answers 401, which would make the browser drop the staging password', async () => {
    const res = await call('/api/admin/me');
    expect(res.status).not.toBe(401);
    expect(await res.json()).toEqual({ error: 'Log in first.', login: true });
    const bad = await call('/api/admin/login', { method: 'POST', body: { password: 'wrong wrong wrong wrong' }, ip: '10.7.7.7' });
    expect(bad.status).not.toBe(401);
    expect((await bad.json()).login).toBe(true);
  });

  it('refuses requests from other origins', async () => {
    expect((await call('/api/admin/login', { method: 'POST', body: { password: 'x' }, origin: 'https://evil.example' })).status).toBe(403);
    expect((await call('/api/admin/login', { method: 'POST', body: { password: 'x' }, origin: null })).status).toBe(403);
  });

  it('rate-limits wrong passwords per address', async () => {
    for (let i = 0; i < LIMITS.perIp.count; i++) {
      expect((await call('/api/admin/login', { method: 'POST', body: { password: 'nope nope nope nope' }, ip: '10.9.9.9' })).status).toBe(403);
    }
    expect((await call('/api/admin/login', { method: 'POST', body: { password: 'the right password, long enough' }, ip: '10.9.9.9' })).status).toBe(429);
    await login('10.0.0.2'); // other addresses still get in
    t += LIMITS.perIp.window + 1;
    await login('10.9.9.9'); // and the pause ends
  });

  it('lists the copy slots, saves one, and refuses a stale save', async () => {
    const cookie = await login('10.0.0.3');
    const { files } = await (await call('/api/admin/copy', { cookie })).json();
    expect(files.map((f) => f.file)).toEqual(['content/projects/x.yaml', 'content/site.yaml']);
    const x = files[0];
    expect(x.slots.map((s) => s.id)).toEqual(['projects.x.story', 'projects.x.notes']);
    const res = await call('/api/admin/copy', { method: 'PUT', cookie, body: { file: x.file, key: ['story'], value: 'Ben’s words go here.', sha: x.sha } });
    expect(res.status).toBe(200);
    const saved = await res.json();
    expect(saved.commit).toBe('c0ffee1234');
    expect(source.store.get(x.file)).toBe('name: X\nstory: "Ben’s words go here."     # required · A few lines\nnotes: ""   # optional · Anything\n');
    // the old SHA is now stale
    const stale = await call('/api/admin/copy', { method: 'PUT', cookie, body: { file: x.file, key: ['notes'], value: 'more', sha: x.sha } });
    expect(stale.status).toBe(409);
    // the new one works
    expect((await call('/api/admin/copy', { method: 'PUT', cookie, body: { file: x.file, key: ['notes'], value: 'more', sha: saved.sha } })).status).toBe(200);
    // not a slot
    const bad = await call('/api/admin/copy', { method: 'PUT', cookie, body: { file: 'content/site.yaml', key: ['title'], value: 'x', sha: files[1].sha } });
    expect(bad.status).toBe(422);
  });

  it('logs out', async () => {
    const cookie = await login('10.0.0.4');
    expect((await call('/api/admin/me', { cookie })).status).toBe(200);
    await call('/api/admin/logout', { method: 'POST', cookie });
    expect((await call('/api/admin/me', { cookie })).status).toBe(403);
  });

  it('ends sessions after 90 days', async () => {
    const cookie = await login('10.0.0.5');
    t += 91 * 24 * 3600 * 1000;
    expect((await call('/api/admin/me', { cookie })).status).toBe(403);
  });
});

describe('the GitHub source', () => {
  it('reads and writes through the contents API, and maps a stale SHA to a conflict', async () => {
    const calls = [];
    const fake = async (url, init = {}) => {
      calls.push([init.method || 'GET', url, init.body && JSON.parse(init.body)]);
      if (init.method === 'PUT') {
        const body = JSON.parse(init.body);
        if (body.sha !== 'old') return new Response('{"message":"does not match"}', { status: 409 });
        return Response.json({ content: { sha: 'new' }, commit: { sha: 'abc123' } });
      }
      if (url.includes('/contents/content?')) return Response.json([{ type: 'file', path: 'content/site.yaml' }, { type: 'dir', path: 'content/projects' }, { type: 'file', path: 'content/README.md' }]);
      if (url.includes('/contents/content/projects?')) return Response.json([{ type: 'file', path: 'content/projects/x.yaml' }]);
      return Response.json({ sha: 'old', content: Buffer.from('a: ""  # required · p\n').toString('base64') });
    };
    const gh = githubSource({ token: 't0k', repo: 'o/r', branch: 'reboot', fetch: fake });
    expect(await gh.list()).toEqual(['content/projects/x.yaml', 'content/site.yaml']);
    expect(await gh.read('content/site.yaml')).toEqual({ text: 'a: ""  # required · p\n', sha: 'old' });
    expect(calls.at(-1)[1]).toBe('https://api.github.com/repos/o/r/contents/content/site.yaml?ref=reboot');
    expect(await gh.write('content/site.yaml', 'a: "b"\n', 'old', 'msg')).toEqual({ sha: 'new', commit: 'abc123' });
    expect(calls.at(-1)[2]).toMatchObject({ message: 'msg', sha: 'old', branch: 'reboot' });
    await expect(gh.write('content/site.yaml', 'x', 'older', 'msg')).rejects.toBeInstanceOf(Conflict);
    await expect(gh.read('../secrets.yaml')).rejects.toThrow(/Not a content file/);
  });
});

describe('an API without a GitHub token', () => {
  it('starts, logs in, and says why the Copy tab can’t load', async () => {
    const app = createApp({ db: openDb(':memory:'), source: missingSource('GITHUB_TOKEN'), config: { env: 'test', origins: ['https://o'], secureCookies: false, trustProxy: false, passwordHash: await hashPassword('another long password here'), ipSalt: 's' } });
    const server = createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}`;
    const login = await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://o' }, body: JSON.stringify({ password: 'another long password here' }) });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const res = await fetch(`${base}/api/admin/copy`, { headers: { Cookie: cookie } });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/GITHUB_TOKEN/);
    server.close();
  });
});
