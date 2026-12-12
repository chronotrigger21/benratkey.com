// The admin login (decision 10 of docs/build-plan.md): one account, a long password stored only as
// a scrypt hash, 90-day sessions, and rate limits. Passkeys come later.

import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const SESSION_TTL = 90 * DAY;
export const MIN_PASSWORD = 16;
/** Failed logins allowed per address, and for everyone together, before logins pause. */
export const LIMITS = { perIp: { count: 5, window: 15 * MINUTE }, all: { count: 30, window: 60 * MINUTE } };
const PARAMS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

/** "scrypt$N$r$p$salt$hash" (base64url), for ADMIN_PASSWORD_HASH. */
export async function hashPassword(password) {
  if (String(password).length < MIN_PASSWORD) throw new Error(`Use at least ${MIN_PASSWORD} characters.`);
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 32, PARAMS);
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(password, stored) {
  const [kind, N, r, p, salt, hash] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !hash) return false;
  const want = Buffer.from(hash, 'base64url');
  const got = await scryptAsync(String(password), Buffer.from(salt, 'base64url'), want.length, { N: +N, r: +r, p: +p, maxmem: PARAMS.maxmem });
  return timingSafeEqual(got, want);
}

/** Sessions and the login rate limit, on the API's database. */
export function sessions(db, now = () => Date.now()) {
  const q = {
    insert: db.prepare('INSERT INTO sessions (id_hash, created_at, expires_at) VALUES (?, ?, ?)'),
    get: db.prepare('SELECT expires_at FROM sessions WHERE id_hash = ?'),
    del: db.prepare('DELETE FROM sessions WHERE id_hash = ?'),
    prune: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    attempt: db.prepare('INSERT INTO login_attempts (ip_hash, at, ok) VALUES (?, ?, ?)'),
    failsIp: db.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND ok = 0 AND at > ?'),
    failsAll: db.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ok = 0 AND at > ?'),
    pruneAttempts: db.prepare('DELETE FROM login_attempts WHERE at <= ?'),
  };
  return {
    /** A new session: returns the token for the cookie (only its hash is stored). */
    create() {
      const token = randomBytes(32).toString('base64url');
      const t = now();
      q.prune.run(t);
      q.insert.run(sha256(token), t, t + SESSION_TTL);
      return token;
    },
    valid(token) {
      if (!token) return false;
      const row = q.get.get(sha256(token));
      return Boolean(row && row.expires_at > now());
    },
    end(token) { if (token) q.del.run(sha256(token)); },
    /** Whether this address may try a password now. */
    allowed(ipHash) {
      const t = now();
      q.pruneAttempts.run(t - DAY);
      return q.failsIp.get(ipHash, t - LIMITS.perIp.window).n < LIMITS.perIp.count
        && q.failsAll.get(t - LIMITS.all.window).n < LIMITS.all.count;
    },
    record(ipHash, ok) { q.attempt.run(ipHash, now(), ok ? 1 : 0); },
  };
}
