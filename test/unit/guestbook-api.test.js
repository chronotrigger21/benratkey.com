// The Guestbook's API (api/guestbook.js): signing and its spam measures, the public list, a
// visitor's own entry, the admin queue, approval with the island's layout, removal, and the push.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../api/app.js';
import { hashPassword } from '../../api/auth.js';
import { openDb } from '../../api/db.js';
import { checkEntry, cleanSite, MIN_FILL, ntfy, PER_IP_DAY } from '../../api/guestbook.js';
import { missingSource } from '../../api/source.js';
import { createLayout, emptyState } from '../../site/world/guestbook/layout.js';

const ORIGIN = 'https://next.example';
const SIGN = { name: 'Wren', site: 'https://wren.example.net/', place: 'Leeds', message: 'Hello\r\n\r\n\r\nthere', piece: 'lantern', choices: { frame: 'oxblood', stand: 'nope' }, facing: 0.4 };

describe('guestbook entries', () => {
  it('cleans and checks a signature', () => {
    const e = checkEntry(SIGN);
    expect(e).toMatchObject({ name: 'Wren', site: 'wren.example.net', place: 'Leeds', message: 'Hello\n\nthere', piece: 'lantern' });
    expect(e.choices).toEqual({ frame: 'oxblood', stand: 'ground', roof: 'peak' }); // unknown values fall back
    expect(() => checkEntry({ ...SIGN, name: ' ' })).toThrow(/name/);
    expect(() => checkEntry({ ...SIGN, message: 'x'.repeat(501) })).toThrow(/500/);
    expect(() => checkEntry({ ...SIGN, piece: 'tank' })).toThrow(/tray/);
    expect(() => checkEntry({ ...SIGN, facing: 'left' })).toThrow();
  });
  it('accepts a bare website and refuses odd ones', () => {
    expect(cleanSite('example.com/me')).toBe('example.com/me');
    expect(cleanSite('')).toBe('');
    for (const s of ['javascript:alert(1)', 'not a site', 'localhost', 'user:pw@example.com', 'example.com:8080']) expect(() => cleanSite(s)).toThrow();
  });
  it('keeps the API’s copy of the pieces in step with the site', () => {
    execFileSync(process.execPath, [join(import.meta.dirname, '../../tools/guestbook/pieces.mjs'), '--check']);
  });
});

describe('the guestbook API', () => {
  let server, base, t = 1_000_000_000;
  const pushed = [];
  beforeAll(async () => {
    const app = createApp({
      db: openDb(':memory:'), source: missingSource('GITHUB_TOKEN'),
      config: { env: 'test', origins: [ORIGIN], secureCookies: true, trustProxy: true, passwordHash: await hashPassword('the right password, long enough'), ipSalt: 's' },
      now: () => t, notify: (e) => pushed.push(e),
    });
    server = createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => server.close());

  const call = (path, { method = 'GET', body, cookie, ip = '10.0.0.1' } = {}) => fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(method !== 'GET' ? { Origin: ORIGIN } : {}), 'X-Real-IP': ip },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ticket = async () => (await (await call('/api/guestbook/ticket')).json()).ticket;
  const sign = async (over = {}, ip = '10.0.0.1') => {
    const tk = await ticket();
    t += MIN_FILL + 1;
    return call('/api/guestbook', { method: 'POST', body: { ...SIGN, ticket: tk, ...over }, ip });
  };
  let cookie;
  const login = async () => {
    const res = await call('/api/admin/login', { method: 'POST', body: { password: 'the right password, long enough' } });
    cookie = res.headers.get('set-cookie').split(';')[0];
  };

  it('starts empty', async () => {
    const res = await call('/api/guestbook');
    expect(res.headers.get('cache-control')).toMatch(/max-age=15/);
    expect(await res.json()).toEqual({ entries: [], lobes: [] });
  });

  it('takes a signature, keeps it pending, and pushes', async () => {
    const res = await sign();
    expect(res.status).toBe(201);
    const { id, token } = await res.json();
    expect(id).toBe(1);
    expect(pushed.at(-1)).toMatchObject({ id: 1, name: 'Wren' });
    expect((await (await call('/api/guestbook')).json()).entries).toEqual([]); // not public yet
    expect(await (await call(`/api/guestbook/mine?token=${token}`)).json()).toEqual({ id: 1, status: 'pending' });
    expect(await (await call('/api/guestbook/mine?token=made-up')).json()).toEqual({ status: 'gone' });
  });

  it('refuses a signature sent too soon, or with a forged ticket', async () => {
    const tk = await ticket();
    t += 1000;
    expect((await call('/api/guestbook', { method: 'POST', body: { ...SIGN, ticket: tk }, ip: '10.0.0.2' })).status).toBe(429);
    expect((await call('/api/guestbook', { method: 'POST', body: { ...SIGN, ticket: `${t - 60_000}.forged` }, ip: '10.0.0.2' })).status).toBe(400);
    expect((await call('/api/guestbook', { method: 'POST', body: { ...SIGN, ticket: tk }, ip: '10.0.0.2' }).then((r) => r.status))).toBe(429);
  });

  it('thanks a bot that fills the hidden field, and keeps nothing', async () => {
    const before = pushed.length;
    const res = await sign({ hp: 'http://spam.example' }, '10.0.0.3');
    expect(res.status).toBe(201);
    expect(pushed.length).toBe(before);
    await login();
    expect((await (await call('/api/admin/guestbook', { cookie })).json()).pending).toHaveLength(1);
  });

  it('limits signatures per address per day', async () => {
    for (let i = 1; i < PER_IP_DAY; i++) expect((await sign({}, '10.0.0.1')).status).toBe(201);
    expect((await sign({}, '10.0.0.1')).status).toBe(429);
    t += 25 * 3600_000;
    expect((await sign({}, '10.0.0.1')).status).toBe(201);
  });

  it('refuses a signature from another site', async () => {
    const res = await fetch(base + '/api/guestbook', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' });
    expect(res.status).toBe(403);
  });

  it('keeps the queue behind the login', async () => {
    expect((await call('/api/admin/guestbook')).status).toBe(403);
    expect((await call('/api/admin/guestbook/1/approve', { method: 'POST', body: {} })).status).toBe(403);
  });

  it('approves with the island’s layout, and refuses a stale one', async () => {
    const admin = await (await call('/api/admin/guestbook', { cookie })).json();
    expect(admin.pending.map((e) => e.id)).toEqual([4, 3, 2, 1]);
    expect(admin.pending[0]).not.toHaveProperty('token_hash');
    const layout = createLayout();
    let state = emptyState(), version = admin.island.version;
    for (const e of admin.pending.slice().reverse()) {
      const r = layout.place(state, e);
      const res = await call(`/api/admin/guestbook/${e.id}/approve`, { method: 'POST', cookie, body: { version, lobes: r.state.lobes, changes: r.changes } });
      expect(res.status).toBe(200);
      version = (await res.json()).version;
      state = r.state;
    }
    const stale = await call('/api/admin/guestbook/9/approve', { method: 'POST', cookie, body: { version: 0, lobes: [], changes: [] } });
    expect(stale.status).toBe(409);
    const pub = await (await call('/api/guestbook')).json();
    expect(pub.entries.map((e) => e.id)).toEqual([1, 2, 3, 4]);
    expect(pub.entries[0]).toMatchObject({ name: 'Wren', site: 'wren.example.net', spot: state.spots[1] });
    expect(pub.entries[0]).not.toHaveProperty('ip_hash');
  });

  it('removes an approved entry, freeing its spot', async () => {
    const res = await call('/api/admin/guestbook/2', { method: 'DELETE', cookie });
    expect(res.status).toBe(200);
    expect((await (await call('/api/guestbook')).json()).entries.map((e) => e.id)).toEqual([1, 3, 4]);
    expect((await call('/api/admin/guestbook/2', { method: 'DELETE', cookie })).status).toBe(404);
  });

  it('keeps the spot a visitor was shown, for the queue only', async () => {
    const want = { kind: 'land', at: [12.5, -3] };
    const res = await sign({ want }, '10.0.0.9');
    const { id } = await res.json();
    await login();
    const q = await (await call('/api/admin/guestbook', { cookie })).json();
    expect(q.pending.find((e) => e.id === id).want).toEqual(want);
    // a bad one is dropped, not refused
    const bad = await sign({ want: { kind: 'lava', at: [1, 2] } }, '10.0.0.10');
    expect(bad.status).toBe(201);
    const q2 = await (await call('/api/admin/guestbook', { cookie })).json();
    expect(q2.pending.find((e) => e.id === (id + 1)).want).toBeNull();
    for (const x of [id, id + 1]) await call(`/api/admin/guestbook/${x}`, { method: 'DELETE', cookie });
  });
});

describe('the push', () => {
  it('posts to its topic with a tap that opens the entry', async () => {
    const sent = [];
    const push = ntfy({ server: 'https://ntfy.example/', topic: 'gb-topic', site: 'https://next.example' }, { fetchImpl: async (url, o) => { sent.push({ url, o }); return { ok: true }; } });
    push({ id: 7, name: 'Wren', place: '', piece: 'duck', message: 'Hi' });
    await new Promise((r) => setTimeout(r, 0));
    expect(sent[0].url).toBe('https://ntfy.example/gb-topic');
    expect(sent[0].o.headers.Click).toBe('https://next.example/admin/#guestbook/7');
    expect(sent[0].o.body).toMatch(/Wren left a duck/);
    expect(ntfy({}, {})).toBeTypeOf('function'); // no topic: no push
  });
});
