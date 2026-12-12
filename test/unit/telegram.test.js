// The Telegram tab (step 4, part 2): the charge, the file format, numbering, the build's loader,
// the API's routes, and both sources' telegram operations.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../api/app.js';
import { hashPassword } from '../../api/auth.js';
import { openDb } from '../../api/db.js';
import { blobSha, Conflict, githubSource, localSource } from '../../api/source.js';
import {
  charge, checkTelegram, formatTelegram, linkParts, localStamp, MAX_WORDS, normalizeText, numberTelegrams,
  parseTelegram, readTelegram, stampLabel, telegramPath, telegramSlug, validTimeZone,
} from '../../api/telegram.js';
import { loadWire } from '../../tools/prerender/wire.mjs';
import { renderSite } from '../../tools/prerender/render.mjs';
import { loadContent } from '../../tools/prerender/content.mjs';

const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

describe('the charge', () => {
  it('counts runs with a letter or digit; a link is one word, a dash is none', () => {
    expect(charge('Hello — world, https://example.com/a?b=c well-known & 42.')).toBe(5);
    expect(charge('  \n ')).toBe(0);
    expect(charge('Café naïve 東京')).toBe(3);
    expect(charge("don't stop")).toBe(2);
  });

  it('normalizes newlines and spacing, keeping one blank line at most', () => {
    expect(normalizeText('\n\n  one  \r\n\r\n\r\n\r\ntwo\t\n\n')).toBe('one\n\ntwo');
  });

  it('allows 200 words and refuses 201, an empty telegram, and too many characters', () => {
    expect(checkTelegram({ text: words(MAX_WORDS) }).text).toBe(words(MAX_WORDS));
    expect(() => checkTelegram({ text: words(MAX_WORDS + 1) })).toThrow(/201 words. The limit is 200/);
    expect(() => checkTelegram({ text: ' — ' })).toThrow(/Write the telegram/);
    expect(() => checkTelegram({ text: 'x'.repeat(2001) })).toThrow(/characters/);
  });

  it('cleans the place line and checks projects', () => {
    expect(checkTelegram({ text: 'hi', from: '  Portland,\n OR ' }).from).toBe('Portland, OR');
    expect(checkTelegram({ text: 'hi', projects: ['memex', 'memex'] }).projects).toEqual(['memex']);
    expect(() => checkTelegram({ text: 'hi', from: 'x'.repeat(81) })).toThrow(/place line/);
    expect(() => checkTelegram({ text: 'hi', projects: ['../etc'] })).toThrow(/slugs/);
    expect(() => checkTelegram({ text: 'hi', projects: 'memex' })).toThrow(/slugs/);
  });
});

describe('links', () => {
  it('finds bare links and leaves trailing punctuation outside', () => {
    expect(linkParts('see https://example.com/a_(b)). and (https://x.org).')).toEqual([
      { text: 'see ' }, { url: 'https://example.com/a_(b)' }, { text: '). and (' }, { url: 'https://x.org' }, { text: ').' },
    ]);
    expect(linkParts('no links here')).toEqual([{ text: 'no links here' }]);
    expect(linkParts('javascript:alert(1) is not a link')).toEqual([{ text: 'javascript:alert(1) is not a link' }]);
  });
});

describe('times and paths', () => {
  const winter = Date.parse('2026-12-11T22:32:07Z');
  const summer = Date.parse('2026-07-04T19:05:00Z');

  it('writes local time with its offset, across DST and odd offsets', () => {
    expect(localStamp(winter, 'America/Los_Angeles')).toBe('2026-12-11T14:32:07-08:00');
    expect(localStamp(summer, 'America/Los_Angeles')).toBe('2026-07-04T12:05:00-07:00');
    expect(localStamp(winter, 'UTC')).toBe('2026-12-11T22:32:07+00:00');
    expect(localStamp(winter, 'Asia/Kathmandu')).toBe('2026-12-12T04:17:07+05:45');
    expect(validTimeZone('America/Los_Angeles')).toBe(true);
    expect(validTimeZone('Nowhere/Special')).toBe(false);
    expect(validTimeZone(undefined)).toBe(false);
  });

  it('names the file by local time, with the local year', () => {
    expect(telegramPath('2026-12-11T14:32:07-08:00')).toBe('content/wire/2026/2026-12-11T1432.md');
    expect(telegramPath('2026-12-31T23:59:00-08:00', 2)).toBe('content/wire/2026/2026-12-31T2359-2.md');
    expect(telegramSlug('content/wire/2026/2026-12-11T1432.md')).toBe('2026-12-11T1432');
    expect(telegramSlug('content/wire/2026/2026-12-11T1432-3.md')).toBe('2026-12-11T1432-3');
    expect(telegramSlug('content/wire/2025/2026-12-11T1432.md')).toBeNull(); // wrong year folder
    expect(telegramSlug('content/wire/2026/../site.yaml')).toBeNull();
    expect(telegramSlug('content/wire/2026/2026-12-11T1432-1.md')).toBeNull();
    expect(stampLabel('2026-12-11T14:32:07-08:00')).toBe('Dec 11 2026 · 14:32');
  });
});

describe('the file', () => {
  const sent = '2026-12-11T14:32:07-08:00';

  it('writes the plan’s format and reads it back', () => {
    const file = formatTelegram({ sent, from: 'Portland, OR', projects: ['mosswick'], text: 'One thought.\r\n' });
    expect(file).toBe('---\nsent: 2026-12-11T14:32:07-08:00\nfrom: Portland, OR\nprojects: [mosswick]\n---\nOne thought.\n');
    expect(parseTelegram(file)).toEqual({ sent, from: 'Portland, OR', edited: null, projects: ['mosswick'], text: 'One thought.', charge: 2 });
    expect(formatTelegram({ sent, text: 'x' })).toBe(`---\nsent: ${sent}\n---\nx\n`);
  });

  it('quotes a place line only when YAML needs it', () => {
    for (const from of ['123', 'yes: no', '# hash', 'null', '"quoted"', 'Café, Montréal']) {
      expect(parseTelegram(formatTelegram({ sent, from, text: 'x' })).from).toBe(from);
    }
  });

  it('refuses broken files', () => {
    expect(() => parseTelegram('no front matter')).toThrow(/front matter/);
    expect(() => parseTelegram(`---\nsent: yesterday\n---\nx\n`)).toThrow(/sent/);
    expect(() => parseTelegram(`---\nsent: ${sent}\ntitle: Hi\n---\nx\n`)).toThrow(/Unknown field: title/);
    expect(() => parseTelegram(`---\nsent: ${sent}\n---\n${words(201)}\n`)).toThrow(/limit is 200/);
    expect(() => parseTelegram(`---\nsent: ${sent}\n---\n`)).toThrow(/Write the telegram/);
  });

  it('checks the file name against sent', () => {
    const file = formatTelegram({ sent, text: 'x' });
    expect(readTelegram('content/wire/2026/2026-12-11T1432.md', file).slug).toBe('2026-12-11T1432');
    expect(readTelegram('content/wire/2026/2026-12-11T1432-2.md', file).slug).toBe('2026-12-11T1432-2');
    expect(() => readTelegram('content/wire/2026/2026-12-11T1433.md', file)).toThrow(/doesn’t match sent/);
    expect(() => readTelegram('content/wire/2026/notes.md', file)).toThrow(/not a telegram path/);
  });
});

describe('numbering', () => {
  it('numbers by the moment sent, across time zones and years, newest first', () => {
    const t = (slug, sent) => ({ slug, sent });
    const out = numberTelegrams([
      t('2026-01-01T0900', '2026-01-01T09:00:00+09:00'), // Tokyo: 2025-12-31 midnight UTC
      t('2025-12-31T2000', '2025-12-31T20:00:00-08:00'), // LA: 2026-01-01 04:00 UTC
      t('2025-12-31T1000', '2025-12-31T10:00:00-08:00'),
      t('2025-12-31T1000-2', '2025-12-31T10:00:00-08:00'),
    ]);
    expect(out.map((x) => [x.no, x.slug])).toEqual([
      [4, '2025-12-31T2000'], [3, '2026-01-01T0900'], [2, '2025-12-31T1000-2'], [1, '2025-12-31T1000'],
    ]);
  });
});

describe('the build’s loader', () => {
  let dir;
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));
  const put = (rel, text) => { mkdirSync(join(dir, rel, '..'), { recursive: true }); writeFileSync(join(dir, rel), text); };

  it('loads, charges and numbers every telegram', () => {
    dir = mkdtempSync(join(tmpdir(), 'wire-'));
    put('wire/2026/2026-12-11T1432.md', formatTelegram({ sent: '2026-12-11T14:32:00-08:00', text: 'second one here', projects: ['memex'] }));
    put('wire/2025/2025-03-01T0800.md', formatTelegram({ sent: '2025-03-01T08:00:00-08:00', text: 'first' }));
    put('wire/.gitkeep', '');
    const wire = loadWire(dir, { memex: {} });
    expect(wire.map((t) => [t.no, t.charge, t.slug])).toEqual([[2, 3, '2026-12-11T1432'], [1, 1, '2025-03-01T0800']]);
  });

  it('is empty without content/wire', () => {
    dir = mkdtempSync(join(tmpdir(), 'wire-'));
    expect(loadWire(dir)).toEqual([]);
  });

  it('stops the build on a bad file, naming each one', () => {
    dir = mkdtempSync(join(tmpdir(), 'wire-'));
    put('wire/2026/2026-12-11T1432.md', `---\nsent: 2026-12-11T14:32:00-08:00\n---\n${words(250)}\n`);
    put('wire/2026/2026-12-11T1500.md', formatTelegram({ sent: '2026-12-11T15:00:00-08:00', text: 'x', projects: ['nope'] }));
    put('wire/2026/README.md', 'hello');
    expect(() => loadWire(dir, {})).toThrow(/3 bad telegram file\(s\)[\s\S]*limit is 200[\s\S]*no such project: nope[\s\S]*not a telegram path/);
  });
});

describe("the Wire's page and the admin page", () => {
  it('renders the slips, and gives the admin app the project list', () => {
    const content = loadContent(join(import.meta.dirname, '../../content'));
    content.wire = numberTelegrams([
      readTelegram('content/wire/2026/2026-12-11T1432.md', formatTelegram({ sent: '2026-12-11T14:32:00-08:00', from: 'Portland, OR', projects: ['memex'], text: 'A <b>bold</b> claim: https://example.com/x.' })),
    ]);
    const pages = renderSite({ content, env: 'staging', build: { sha: 'abc', builtAt: 'now' }, bootSrc: '/b.js' }, () => '');
    const wire = pages.find((p) => p.path === '/writing/wire/').html;
    expect(wire).toContain('<dd><a class="u-url" href="/writing/wire/#t-2026-12-11T1432">001</a></dd>');
    expect(wire).toContain('<dd>4 wds</dd>');
    expect(wire).toContain('Dec 11 2026 · 14:32');
    expect(wire).toContain('Portland, OR');
    expect(wire).toContain('A &lt;b&gt;bold&lt;/b&gt; claim: <a href="https://example.com/x" rel="nofollow">https://example.com/x</a>.');
    expect(wire).toContain('<a href="/projects/memex/">Memex</a>');
    const admin = pages.find((p) => p.path === '/admin/').html;
    const projects = JSON.parse(/data-projects="([^"]*)"/.exec(admin)[1].replaceAll('&quot;', '"'));
    expect(projects).toContainEqual({ slug: 'memex', name: 'Memex' });
    // a slip with no correction and no projects has no footer (and no stray "0")
    content.wire = numberTelegrams([readTelegram('content/wire/2026/2026-12-11T1500.md', formatTelegram({ sent: '2026-12-11T15:00:00-08:00', text: 'Bare.' }))]);
    const bare = renderSite({ content, env: 'staging', build: { sha: 'abc', builtAt: 'now' }, bootSrc: '/b.js' }, () => '').find((p) => p.path === '/writing/wire/').html;
    expect(bare).not.toContain('slip-foot');
    expect(bare).toContain('<span class="tape-text">Bare.</span><span class="stop" aria-hidden="true">STOP</span>');
  });
});

/** An in-memory repo with the sources' interface, telegrams included. */
function memorySource(files = {}) {
  const store = new Map(Object.entries(files));
  let commits = 0;
  const commit = () => `c0ffee${String(++commits).padStart(4, '0')}`;
  return {
    name: 'memory',
    store,
    async list() { return [...store.keys()].filter((p) => p.endsWith('.yaml')).sort(); },
    async read(path) {
      if (!store.has(path)) { const { NotFound } = await import('../../api/source.js'); throw new NotFound(path); }
      const text = store.get(path);
      return { text, sha: blobSha(text) };
    },
    async write(path, text, sha) {
      if (sha == null ? store.has(path) : !store.has(path) || blobSha(store.get(path)) !== sha) throw new Conflict('changed');
      store.set(path, text);
      return { sha: blobSha(text), commit: commit() };
    },
    async remove(path, sha) {
      if (!store.has(path) || blobSha(store.get(path)) !== sha) throw new Conflict('changed');
      store.delete(path);
      return { commit: commit() };
    },
    async listWire() {
      return [...store.keys()].filter((p) => telegramSlug(p)).sort().map((path) => ({ path, sha: blobSha(store.get(path)) }));
    },
    async readBlob(path) { return store.get(path); },
  };
}

describe('the Telegram API', () => {
  const ORIGIN = 'https://next.example';
  let server, base, source, cookie, t = Date.parse('2026-12-11T22:32:07Z');
  beforeAll(async () => {
    source = memorySource({
      'content/site.yaml': 'title: Site\n',
      'content/wire/2026/2026-12-01T0900.md': formatTelegram({ sent: '2026-12-01T09:00:00-08:00', text: 'The first.' }),
      'content/wire/2026/2026-12-02T0900.md': '---\nsent: 2026-12-02T09:00:00-08:00\ntitle: nope\n---\nBroken.\n',
    });
    const app = createApp({
      db: openDb(':memory:'),
      source,
      config: { env: 'test', origins: [ORIGIN], secureCookies: false, trustProxy: false, passwordHash: await hashPassword('the right password, long enough'), ipSalt: 's' },
      now: () => t,
    });
    server = createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
    const res = await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({ password: 'the right password, long enough' }) });
    cookie = res.headers.get('set-cookie').split(';')[0];
  });
  afterAll(() => server.close());

  const call = (method, body, { origin = ORIGIN, auth = true } = {}) => fetch(`${base}/api/admin/wire`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(auth ? { Cookie: cookie } : {}), ...(method !== 'GET' && origin ? { Origin: origin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

  it('stays behind the login, with a 403 and never a 401', async () => {
    for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
      const res = await call(method, method === 'GET' ? undefined : { text: 'x' }, { auth: false });
      expect(res.status).toBe(403);
      expect((await res.json()).login).toBe(true);
    }
  });

  it('refuses changes from other origins', async () => {
    expect((await call('POST', { text: 'hi' }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await call('DELETE', { path: 'x', sha: 'y' }, { origin: null })).status).toBe(403);
  });

  it('lists telegrams numbered, with broken files apart', async () => {
    const r = await (await call('GET')).json();
    expect(r.maxWords).toBe(200);
    expect(r.telegrams.map((x) => [x.no, x.slug, x.charge])).toEqual([[1, '2026-12-01T0900', 2]]);
    expect(r.broken).toHaveLength(1);
    expect(r.broken[0].broken).toMatch(/Unknown field: title/);
  });

  it('sends a telegram as one new file in local time, and refuses one over the limit', async () => {
    const over = await call('POST', { text: words(201), timeZone: 'America/Los_Angeles' });
    expect(over.status).toBe(422);
    expect((await over.json()).error).toMatch(/201 words/);

    const res = await call('POST', { text: '  Mushrooms after rain.  ', from: 'Portland, OR', projects: ['mosswick'], timeZone: 'America/Los_Angeles' });
    expect(res.status).toBe(201);
    const { telegram, commit } = await res.json();
    expect(commit).toMatch(/^c0ffee/);
    expect(telegram).toMatchObject({ path: 'content/wire/2026/2026-12-11T1432.md', sent: '2026-12-11T14:32:07-08:00', charge: 3, from: 'Portland, OR', projects: ['mosswick'] });
    expect(source.store.get(telegram.path)).toBe('---\nsent: 2026-12-11T14:32:07-08:00\nfrom: Portland, OR\nprojects: [mosswick]\n---\nMushrooms after rain.\n');

    // the same minute again: -2; a bad time zone falls back to UTC
    const again = await (await call('POST', { text: 'Again.', timeZone: 'America/Los_Angeles' })).json();
    expect(again.telegram.path).toBe('content/wire/2026/2026-12-11T1432-2.md');
    const utc = await (await call('POST', { text: 'Zulu.', timeZone: 'Not/AZone' })).json();
    expect(utc.telegram.sent).toBe('2026-12-11T22:32:07+00:00');

    const list = await (await call('GET')).json();
    // the three share one moment, so the slug breaks the tie
    expect(list.telegrams.map((x) => [x.no, x.slug])).toEqual([[4, '2026-12-11T2232'], [3, '2026-12-11T1432-2'], [2, '2026-12-11T1432'], [1, '2026-12-01T0900']]);
  });

  it('edits a telegram in place, marks it edited, and refuses a stale edit', async () => {
    const path = 'content/wire/2026/2026-12-11T1432.md';
    const before = (await (await call('GET')).json()).telegrams.find((x) => x.path === path);
    t += 3600_000;
    const res = await call('PUT', { path, sha: before.sha, text: 'Mushrooms after the rain.', from: '', projects: [], timeZone: 'America/Los_Angeles' });
    expect(res.status).toBe(200);
    const { telegram } = await res.json();
    expect(telegram).toMatchObject({ sent: before.sent, edited: '2026-12-11T15:32:07-08:00', charge: 4, from: '', projects: [] });
    expect(source.store.get(path)).toBe('---\nsent: 2026-12-11T14:32:07-08:00\nedited: 2026-12-11T15:32:07-08:00\n---\nMushrooms after the rain.\n');

    const stale = await call('PUT', { path, sha: before.sha, text: 'Something else.', timeZone: 'UTC' });
    expect(stale.status).toBe(409);
    const same = await (await call('PUT', { path, sha: telegram.sha, text: 'Mushrooms after the rain.\n', from: '', projects: [] })).json();
    expect(same).toMatchObject({ commit: null, unchanged: true }); // nothing changed, nothing committed
    expect((await call('PUT', { path, sha: telegram.sha, text: words(201) })).status).toBe(422);
    expect((await call('PUT', { path: 'content/site.yaml', sha: 'x', text: 'hi' })).status).toBe(400);
    expect((await call('PUT', { path: 'content/wire/2026/2026-12-11T0000.md', sha: 'x', text: 'hi' })).status).toBe(409);
  });

  it('deletes a telegram, and refuses a stale delete', async () => {
    const list = (await (await call('GET')).json()).telegrams;
    const last = list.find((x) => x.no === 1);
    expect((await call('DELETE', { path: last.path, sha: 'stale' })).status).toBe(409);
    const res = await call('DELETE', { path: last.path, sha: last.sha });
    expect(res.status).toBe(200);
    expect(source.store.has(last.path)).toBe(false);
    const after = (await (await call('GET')).json()).telegrams;
    expect(after).toHaveLength(list.length - 1);
    expect(after.at(-1).no).toBe(1); // the rest moved down
    expect((await call('DELETE', { path: last.path, sha: last.sha })).status).toBe(409);
  });

  it('keeps the Copy tab away from telegram files', async () => {
    const res = await fetch(`${base}/api/admin/copy`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: ORIGIN }, body: JSON.stringify({ file: 'content/wire/2026/2026-12-11T1432.md', key: ['sent'], value: 'x', sha: 'y' }) });
    expect(res.status).toBe(400);
  });
});

describe('the local source’s telegrams', () => {
  let dir;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('creates (never over an existing file), edits, lists and deletes', async () => {
    dir = mkdtempSync(join(tmpdir(), 'src-'));
    mkdirSync(join(dir, 'content'));
    const src = localSource(dir);
    expect(await src.listWire()).toEqual([]);
    const path = 'content/wire/2026/2026-12-11T1432.md';
    const a = await src.write(path, 'one\n', null, 'm');
    await expect(src.write(path, 'two\n', null, 'm')).rejects.toBeInstanceOf(Conflict);
    expect(await src.listWire()).toEqual([{ path, sha: a.sha }]);
    const b = await src.write(path, 'two\n', a.sha, 'm');
    await expect(src.write(path, 'three\n', a.sha, 'm')).rejects.toBeInstanceOf(Conflict);
    expect(await src.readBlob(path, b.sha)).toBe('two\n');
    await expect(src.remove(path, a.sha, 'm')).rejects.toBeInstanceOf(Conflict);
    await src.remove(path, b.sha, 'm');
    expect(existsSync(join(dir, path))).toBe(false);
    await expect(src.write('content/wire/../../etc.md', 'x', null, 'm')).rejects.toThrow(/Not a content file/);
  });
});

describe('the GitHub source’s telegrams', () => {
  it('lists through two calls, caches blobs, creates without a SHA, and deletes', async () => {
    const calls = [];
    const fake = async (url, init = {}) => {
      const body = init.body && JSON.parse(init.body);
      calls.push([init.method || 'GET', url.replace('https://api.github.com/repos/o/r/', ''), body]);
      if (url.endsWith('/contents/content?ref=reboot')) return Response.json([{ type: 'file', name: 'site.yaml', path: 'content/site.yaml' }, { type: 'dir', name: 'wire', path: 'content/wire', sha: 'wiretree' }]);
      if (url.includes('/git/trees/wiretree?recursive=1')) {
        return Response.json({ truncated: false, tree: [{ type: 'tree', path: '2026', sha: 't' }, { type: 'blob', path: '2026/2026-12-11T1432.md', sha: 'b1' }, { type: 'blob', path: '2026/.gitkeep', sha: 'b0' }] });
      }
      if (url.includes('/git/blobs/b1')) return Response.json({ content: Buffer.from('hello').toString('base64') });
      if (init.method === 'PUT') {
        if (!body.sha && url.includes('T1432.md')) return new Response('{"message":"Invalid request.\\n\\n\\"sha\\" wasn\'t supplied."}', { status: 422 });
        return Response.json({ content: { sha: 'new' }, commit: { sha: 'abc' } });
      }
      if (init.method === 'DELETE') return body.sha === 'b1' ? Response.json({ commit: { sha: 'del' } }) : new Response('{}', { status: 409 });
      return new Response('{}', { status: 404 });
    };
    const gh = githubSource({ token: 't', repo: 'o/r', branch: 'reboot', fetch: fake });
    expect(await gh.listWire()).toEqual([{ path: 'content/wire/2026/2026-12-11T1432.md', sha: 'b1' }]);
    expect(await gh.readBlob('content/wire/2026/2026-12-11T1432.md', 'b1')).toBe('hello');
    const n = calls.length;
    expect(await gh.readBlob('content/wire/2026/2026-12-11T1432.md', 'b1')).toBe('hello');
    expect(calls.length).toBe(n); // cached
    await expect(gh.write('content/wire/2026/2026-12-11T1432.md', 'x', null, 'm')).rejects.toBeInstanceOf(Conflict);
    expect(await gh.write('content/wire/2026/2026-12-11T1433.md', 'x', null, 'Telegram: x')).toEqual({ sha: 'new', commit: 'abc' });
    expect(calls.at(-1)[2]).toMatchObject({ message: 'Telegram: x', branch: 'reboot' });
    expect(calls.at(-1)[2]).not.toHaveProperty('sha');
    expect(await gh.remove('content/wire/2026/2026-12-11T1432.md', 'b1', 'gone')).toEqual({ commit: 'del' });
    expect(calls.at(-1)).toEqual(['DELETE', 'contents/content/wire/2026/2026-12-11T1432.md', { message: 'gone', sha: 'b1', branch: 'reboot' }]);
    await expect(gh.remove('content/wire/2026/2026-12-11T1432.md', 'old', 'gone')).rejects.toBeInstanceOf(Conflict);
  });

  it('has an empty Wire before content/wire exists', async () => {
    const gh = githubSource({ token: 't', repo: 'o/r', branch: 'reboot', fetch: async () => Response.json([{ type: 'file', name: 'site.yaml', path: 'content/site.yaml' }]) });
    expect(await gh.listWire()).toEqual([]);
  });
});

it('the repo’s own Wire builds', () => {
  expect(Array.isArray(loadContent(join(import.meta.dirname, '../../content')).wire)).toBe(true);
});
