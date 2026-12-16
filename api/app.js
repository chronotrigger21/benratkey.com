// The API's request handler. Plain node:http, no framework, no dependencies but `yaml`.
//
//   GET  /api/health          is it up
//   POST /api/admin/login     { password } -> a 90-day session cookie
//   POST /api/admin/logout
//   GET  /api/admin/me        200 when logged in, 403 { login: true } when not
//   GET  /api/admin/copy      every content file's copy slots, with each file's SHA
//   PUT  /api/admin/copy      { file, key, value, sha } -> commits that one value (409 if the file changed)
//   GET  /api/admin/wire      every telegram, newest first, numbered, with its charge
//   POST /api/admin/wire      { text, from, projects, timeZone } -> commits a new telegram
//   PUT  /api/admin/wire      { path, sha, text, from, projects, timeZone } -> commits an edit (409 if it changed)
//   DELETE /api/admin/wire    { path, sha } -> commits its deletion (409 if it changed)
//   GET  /api/guestbook          the approved entries (oldest first) and the island's lobes
//   GET  /api/guestbook/ticket   a signed ticket for the signer (sending needs it, MIN_FILL later)
//   POST /api/guestbook          { ticket, hp, name, site, place, message, piece, choices, facing } -> { id, token }
//   GET  /api/guestbook/mine?token=   { status: pending | approved | gone, id }
//   GET  /api/admin/guestbook    the queue, the approved, and the island (lobes, version)
//   POST /api/admin/guestbook/:id/approve   { version, lobes, changes: [{ id, spot }] }
//   DELETE /api/admin/guestbook/:id         delete a pending entry or remove an approved one
//
// State-changing requests must come from the site's own origin (with the SameSite=Strict cookie,
// that rules out cross-site requests).

import { sessions as makeSessions, sha256, verifyPassword } from './auth.js';
import { fileName, findSlots, setSlot, MAX_VALUE } from './slots.js';
import { Conflict, isContentFile, NotFound, NotSetUp } from './source.js';
import { guestbook as makeGuestbook, GuestbookError, LIMITS as GB_LIMITS } from './guestbook.js';
import {
  checkTelegram, formatTelegram, localStamp, MAX_CHARS, MAX_FROM, MAX_WORDS, numberTelegrams, parseTelegram,
  readTelegram, TelegramError, telegramPath, telegramSlug, validTimeZone,
} from './telegram.js';

const COOKIE = 'br_admin';
const MAX_BODY = 64 * 1024;

class HttpError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}
// Never 401: on staging the whole site sits behind nginx's basic auth, and a 401 from the API makes
// the browser drop the staging password it cached, so the next request brings back the browser's
// own username-and-password prompt. "Log in first" is a 403 with `login: true` instead.
const loginFirst = () => new HttpError(403, 'Log in first.', { login: true });

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new HttpError(415, 'Send JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'That request is too large.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400, 'That isn’t valid JSON.'); }
}

function cookie(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

/** "projects/memex.yaml" -> "projects.memex", the prefix of its slots' ids (as in the build). */
const fileId = (file) => file.replace(/^content\//, '').replace(/\.ya?ml$/, '').split('/').join('.');

/** What the admin app calls a file: "Site-wide", "The world", "Projects · Memex". */
function fileTitle(file, text) {
  const id = fileId(file);
  if (id === 'site') return 'Site-wide';
  if (id === 'world') return 'The world';
  if (id.startsWith('projects.')) return `Projects · ${fileName(text) || id.slice(9)}`;
  return id;
}

function fileSlots(file, text) {
  return findSlots(text).map((s) => ({ id: `${fileId(file)}.${s.key.join('.')}`, key: s.key, required: s.required, prompt: s.prompt, value: s.value }));
}

/** Runs fn over items, `limit` at a time, keeping their order. */
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

const CHANGED = 'This telegram changed since you opened it (or it was deleted). Reload to see the latest, then try again.';

/**
 * deps: { db, source, config: { env, origins: [..], secureCookies, trustProxy, passwordHash, ipSalt },
 *         now?, log? }
 */
export function createApp({ db, source, config, now = () => Date.now(), log = () => {}, notify = () => {} }) {
  const sessions = makeSessions(db, now);
  const gb = makeGuestbook({ db, ipSalt: config.ipSalt, now, notify });
  const ipOf = (req) => (config.trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress || '';
  const loggedIn = (req) => sessions.valid(cookie(req, COOKIE));
  const sessionCookie = (token, maxAge) => [
    `${COOKIE}=${token}`, 'Path=/api/admin', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAge}`, ...(config.secureCookies ? ['Secure'] : []),
  ].join('; ');

  async function route(req, res) {
    const url = new URL(req.url, 'http://x');
    const path = url.pathname.replace(/\/+$/, '');
    const method = req.method;
    if (method !== 'GET' && method !== 'HEAD') {
      const origin = req.headers.origin;
      if (!origin || !config.origins.includes(origin)) throw new HttpError(403, 'Requests must come from the site itself.');
    }

    if (path === '/api/health' && method === 'GET') return send(res, 200, { ok: true, env: config.env });

    if (path === '/api/admin/login' && method === 'POST') {
      if (!config.passwordHash) throw new HttpError(503, 'The login isn’t set up on this server yet.');
      const ipHash = sha256(`${config.ipSalt}:${ipOf(req)}`);
      if (!sessions.allowed(ipHash)) throw new HttpError(429, 'Too many tries. Wait a few minutes and try again.');
      const { password } = await readJson(req);
      const ok = typeof password === 'string' && password.length <= 1024 && await verifyPassword(password, config.passwordHash);
      sessions.record(ipHash, ok);
      log(`login ${ok ? 'ok' : 'failed'}`);
      if (!ok) throw new HttpError(403, 'That password isn’t right.', { login: true });
      const token = sessions.create();
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(token, 90 * 24 * 3600) });
    }

    if (path === '/api/admin/logout' && method === 'POST') {
      sessions.end(cookie(req, COOKIE));
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
    }

    if (path.startsWith('/api/guestbook')) return guestbookPublic(req, res, path, method, url);

    if (!path.startsWith('/api/admin/')) throw new HttpError(404, 'Not found.');
    if (!loggedIn(req)) throw loginFirst();

    if (path === '/api/admin/me' && method === 'GET') return send(res, 200, { ok: true, env: config.env, source: source.name, maxValue: MAX_VALUE });

    if (path === '/api/admin/copy' && method === 'GET') {
      const files = [];
      for (const file of await source.list()) {
        const { text, sha } = await source.read(file);
        const slots = fileSlots(file, text);
        if (slots.length) files.push({ file, title: fileTitle(file, text), sha, slots });
      }
      return send(res, 200, { files });
    }

    if (path === '/api/admin/copy' && method === 'PUT') {
      const { file, key, value, sha } = await readJson(req);
      if (typeof file !== 'string' || !isContentFile(file) || !Array.isArray(key) || !key.every((k) => typeof k === 'string') || typeof value !== 'string' || typeof sha !== 'string') {
        throw new HttpError(400, 'Send file, key, value and sha.');
      }
      const now = await source.read(file);
      if (now.sha !== sha) throw new HttpError(409, 'This file changed since you opened it. Reload to get the latest words, then save again.');
      let text;
      try { text = setSlot(now.text, key, value); } catch (e) { throw new HttpError(422, e.message); }
      if (text === now.text) return send(res, 200, { file, sha, commit: null, slots: fileSlots(file, text) });
      const id = `${fileId(file)}.${key.join('.')}`;
      try {
        const saved = await source.write(file, text, sha, `Copy: ${id}\n\nSaved from the admin app's Copy tab.`);
        log(`saved ${id}${saved.commit ? ` (${saved.commit.slice(0, 7)})` : ''}`);
        return send(res, 200, { file, sha: saved.sha, commit: saved.commit, slots: fileSlots(file, text) });
      } catch (e) {
        if (e instanceof Conflict) throw new HttpError(409, 'This file changed since you opened it. Reload to get the latest words, then save again.');
        throw e;
      }
    }

    if (path === '/api/admin/wire') return wire(req, res, method);

    if (path === '/api/admin/guestbook' && method === 'GET') return send(res, 200, { ...gb.admin(), limits: GB_LIMITS });
    const m = /^\/api\/admin\/guestbook\/(\d+)(\/approve)?$/.exec(path);
    if (m && m[2] && method === 'POST') {
      const r = gb.approve(Number(m[1]), await readJson(req));
      log(`guestbook approved ${m[1]}`);
      return send(res, 200, r);
    }
    if (m && !m[2] && method === 'DELETE') {
      const r = gb.remove(Number(m[1]));
      log(`guestbook removed ${m[1]}`);
      return send(res, 200, r);
    }

    throw new HttpError(404, 'Not found.');
  }

  // ---------- the Guestbook, for visitors ----------

  async function guestbookPublic(req, res, path, method, url) {
    if (path === '/api/guestbook' && method === 'GET') return send(res, 200, gb.list(), { 'Cache-Control': 'public, max-age=15' });
    if (path === '/api/guestbook/ticket' && method === 'GET') return send(res, 200, { ticket: gb.ticket() });
    if (path === '/api/guestbook/mine' && method === 'GET') return send(res, 200, gb.mine(url.searchParams.get('token')));
    if (path === '/api/guestbook' && method === 'POST') {
      const r = gb.sign(await readJson(req), ipOf(req));
      if (!r.ignored) log(`guestbook signed ${r.id}`);
      return send(res, 201, { id: r.id, token: r.token });
    }
    throw new HttpError(404, 'Not found.');
  }

  // ---------- the Telegram tab ----------

  /** Every telegram on the branch: the good ones numbered, newest first; broken files listed apart. */
  async function wireList() {
    const files = await source.listWire();
    const read = await mapLimit(files, 8, async (f) => {
      const text = await source.readBlob(f.path, f.sha);
      try { return { ...readTelegram(f.path, text), sha: f.sha }; } catch (e) { return { path: f.path, slug: telegramSlug(f.path), sha: f.sha, broken: e.message }; }
    });
    return { telegrams: numberTelegrams(read.filter((t) => !t.broken)), broken: read.filter((t) => t.broken) };
  }

  const zoneOf = (body) => (validTimeZone(body.timeZone) ? body.timeZone : 'UTC');
  const checked = (body) => { try { return checkTelegram(body); } catch (e) { if (e instanceof TelegramError) throw new HttpError(422, e.message); throw e; } };
  const pathOf = (body) => {
    if (typeof body.path !== 'string' || !telegramSlug(body.path) || typeof body.sha !== 'string') throw new HttpError(400, 'Send the telegram’s path and sha.');
    return body.path;
  };

  async function wire(req, res, method) {
    if (method === 'GET') {
      return send(res, 200, { ...(await wireList()), maxWords: MAX_WORDS, maxChars: MAX_CHARS, maxFrom: MAX_FROM });
    }

    if (method === 'POST') {
      const body = await readJson(req);
      const t = checked(body);
      const sent = localStamp(now(), zoneOf(body));
      const taken = new Set((await source.listWire()).map((f) => f.path));
      let n = 1;
      while (taken.has(telegramPath(sent, n))) n++;
      const file = telegramPath(sent, n);
      const text = formatTelegram({ sent, ...t });
      const slug = telegramSlug(file);
      try {
        const saved = await source.write(file, text, null, `Telegram: ${slug}\n\nSent from the admin app's Telegram tab.`);
        log(`telegram ${slug}${saved.commit ? ` (${saved.commit.slice(0, 7)})` : ''}`);
        return send(res, 201, { telegram: { ...readTelegram(file, text), sha: saved.sha }, commit: saved.commit });
      } catch (e) {
        if (e instanceof Conflict) throw new HttpError(409, 'Another telegram took this minute’s file name. Send it again.');
        throw e;
      }
    }

    if (method === 'PUT') {
      const body = await readJson(req);
      const file = pathOf(body);
      const t = checked(body);
      let current;
      try { current = await source.read(file); } catch (e) { if (e instanceof NotFound) throw new HttpError(409, CHANGED); throw e; }
      if (current.sha !== body.sha) throw new HttpError(409, CHANGED);
      let old;
      try { old = parseTelegram(current.text); } catch (e) { throw new HttpError(422, `This file is broken (${e.message}). Fix it in git, or delete it.`); }
      const unchanged = old.text === t.text && old.from === t.from && old.projects.join() === t.projects.join();
      if (unchanged) return send(res, 200, { telegram: { ...readTelegram(file, current.text), sha: current.sha }, commit: null, unchanged: true });
      const text = formatTelegram({ sent: old.sent, edited: localStamp(now(), zoneOf(body)), ...t });
      const slug = telegramSlug(file);
      try {
        const saved = await source.write(file, text, body.sha, `Telegram (edited): ${slug}\n\nEdited in the admin app's Telegram tab.`);
        log(`telegram edited ${slug}${saved.commit ? ` (${saved.commit.slice(0, 7)})` : ''}`);
        return send(res, 200, { telegram: { ...readTelegram(file, text), sha: saved.sha }, commit: saved.commit });
      } catch (e) {
        if (e instanceof Conflict) throw new HttpError(409, CHANGED);
        throw e;
      }
    }

    if (method === 'DELETE') {
      const body = await readJson(req);
      const file = pathOf(body);
      const slug = telegramSlug(file);
      try {
        const saved = await source.remove(file, body.sha, `Telegram (deleted): ${slug}\n\nDeleted in the admin app's Telegram tab.`);
        log(`telegram deleted ${slug}${saved.commit ? ` (${saved.commit.slice(0, 7)})` : ''}`);
        return send(res, 200, { ok: true, commit: saved.commit });
      } catch (e) {
        if (e instanceof Conflict) throw new HttpError(409, CHANGED);
        throw e;
      }
    }

    throw new HttpError(405, 'Not allowed.');
  }

  return async function handle(req, res) {
    try {
      await route(req, res);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message, ...e.extra });
      if (e instanceof GuestbookError) return send(res, e.status, { error: e.message });
      if (e instanceof NotSetUp) return send(res, 503, { error: e.message });
      if (e instanceof NotFound) return send(res, 404, { error: 'That file doesn’t exist on this branch.' });
      log(`error: ${e.stack || e}`);
      send(res, 500, { error: 'Something went wrong on the server.' });
    }
  };
}
