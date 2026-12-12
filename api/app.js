// The API's request handler. Plain node:http, no framework, no dependencies but `yaml`.
//
//   GET  /api/health          is it up
//   POST /api/admin/login     { password } -> a 90-day session cookie
//   POST /api/admin/logout
//   GET  /api/admin/me        200 when logged in, 403 { login: true } when not
//   GET  /api/admin/copy      every content file's copy slots, with each file's SHA
//   PUT  /api/admin/copy      { file, key, value, sha } -> commits that one value (409 if the file changed)
//
// State-changing requests must come from the site's own origin (with the SameSite=Strict cookie,
// that rules out cross-site requests).

import { sessions as makeSessions, sha256, verifyPassword } from './auth.js';
import { fileName, findSlots, setSlot, MAX_VALUE } from './slots.js';
import { Conflict, NotSetUp } from './source.js';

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

/**
 * deps: { db, source, config: { env, origins: [..], secureCookies, trustProxy, passwordHash, ipSalt },
 *         now?, log? }
 */
export function createApp({ db, source, config, now = () => Date.now(), log = () => {} }) {
  const sessions = makeSessions(db, now);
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
      if (typeof file !== 'string' || !Array.isArray(key) || !key.every((k) => typeof k === 'string') || typeof value !== 'string' || typeof sha !== 'string') {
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

    throw new HttpError(404, 'Not found.');
  }

  return async function handle(req, res) {
    try {
      await route(req, res);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message, ...e.extra });
      if (e instanceof NotSetUp) return send(res, 503, { error: e.message });
      log(`error: ${e.stack || e}`);
      send(res, 500, { error: 'Something went wrong on the server.' });
    }
  };
}
