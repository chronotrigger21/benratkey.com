// The Guestbook (decision 12 of docs/build-plan.md; docs/sections/guestbook.md, phase 3).
//
// Visitors sign; every entry waits for Ben's approval in the admin app; an ntfy push tells him. Only
// approved entries are public. The island's layout (where each knick-knack stands, and its lobes)
// is worked out in the admin app with the world's own code (site/world/guestbook/layout.js) and
// stored here with each approval: the API only checks and keeps it.
//
// Spam measures: a hidden field (a bot that fills it is told "thanks" and nothing is kept), a
// signed ticket from when the signer opened (at least MIN_FILL before sending), a few entries per
// address a day (addresses stored salted and hashed, and forgotten after two days), a cap on how many
// can wait, and every field checked again here. Website links get rel="nofollow ugc" on the site.

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { sha256 } from './auth.js';
import PIECES from './guestbook-pieces.json' with { type: 'json' };

export const LIMITS = { name: 60, site: 120, place: 60, message: 500 };
export const MIN_FILL = 8_000; // ms from opening the signer to sending
const TICKET_TTL = 24 * 3600_000;
export const PER_IP_DAY = 3;
export const MAX_PENDING = 200;
const DAY = 24 * 3600_000;
const KINDS = new Set(['land', 'beach', 'water']);

export class GuestbookError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (m) => new GuestbookError(422, m);

/** One line of text: trimmed, inner whitespace collapsed, no control characters. */
const line = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
/** The message: line breaks kept (at most one blank line), other control characters dropped. */
const para = (v) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();

/** A visitor's website: a bare host and path (https:// is added on the site), or ''. */
export function cleanSite(v) {
  let s = line(v).replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  if (!s) return '';
  if (s.length > LIMITS.site || /\s/.test(s)) throw bad('That website doesn’t look right.');
  let u;
  try { u = new URL(`https://${s}`); } catch { throw bad('That website doesn’t look right.'); }
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname) || u.username || u.password || u.port) throw bad('That website doesn’t look right.');
  return s;
}

/** Check a signature. Returns the clean entry, or throws GuestbookError. */
export function checkEntry(body) {
  const name = line(body.name), place = line(body.place), message = para(body.message);
  if (!name) throw bad('Write your name.');
  if (!message) throw bad('Write a message.');
  for (const [k, v] of Object.entries({ name, place, message })) {
    if ([...v].length > LIMITS[k]) throw bad(`Keep the ${k} to ${LIMITS[k]} characters.`);
  }
  const site = cleanSite(body.site);
  const p = PIECES[body.piece];
  if (!p) throw bad('Pick a knick-knack from the tray.');
  const raw = body.choices && typeof body.choices === 'object' && !Array.isArray(body.choices) ? body.choices : {};
  const choices = {};
  for (const [opt, values] of Object.entries(p.options)) {
    const v = raw[opt];
    choices[opt] = values.includes(v) ? v : values[0];
  }
  const facing = Number(body.facing);
  if (!Number.isFinite(facing)) throw bad('Turn your knick-knack again.');
  return { name, site, place, message, piece: body.piece, choices, facing: Math.round(((facing % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * 1000) / 1000 };
}

/** A stored spot ({ kind, at: [x, y] }), checked: the admin app sends them. */
function checkSpot(s) {
  if (s === null) return null;
  if (!s || !KINDS.has(s.kind) || !Array.isArray(s.at) || s.at.length !== 2 || !s.at.every((v) => Number.isFinite(v) && Math.abs(v) < 5000)) throw bad('A spot isn’t valid.');
  return { kind: s.kind, at: [Number(s.at[0]), Number(s.at[1])] };
}
/** The spot a visitor was shown while signing, as JSON, or null (a bad one is dropped, not refused). */
function wantOf(w) {
  try { return w ? JSON.stringify(checkSpot(w)) : null; } catch { return null; }
}
function checkLobes(lobes) {
  if (!Array.isArray(lobes) || lobes.length > 30) throw bad('The island’s lobes aren’t valid.');
  const json = JSON.stringify(lobes);
  if (json.length > 20_000) throw bad('The island’s lobes aren’t valid.');
  return json;
}

/**
 * The Guestbook on the API's database. deps: { db, ipSalt, now, notify(entry) }.
 */
export function guestbook({ db, ipSalt, now = () => Date.now(), notify = () => {} }) {
  const secret = (() => {
    const row = db.prepare("SELECT v FROM kv WHERE k = 'guestbook_secret'").get();
    if (row) return row.v;
    const v = randomBytes(32).toString('base64url');
    db.prepare("INSERT INTO kv (k, v) VALUES ('guestbook_secret', ?)").run(v);
    return v;
  })();
  const mac = (s) => createHmac('sha256', secret).update(s).digest('base64url');
  const q = {
    insert: db.prepare(`INSERT INTO guestbook (created_at, status, name, site, place, message, piece, choices, facing, want, token_hash, ip_hash)
      VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    byIp: db.prepare('SELECT COUNT(*) AS n FROM guestbook WHERE ip_hash = ? AND created_at > ?'),
    forgetIps: db.prepare("UPDATE guestbook SET ip_hash = '' WHERE ip_hash != '' AND created_at <= ?"),
    pendingCount: db.prepare("SELECT COUNT(*) AS n FROM guestbook WHERE status = 'pending'"),
    approved: db.prepare("SELECT * FROM guestbook WHERE status = 'approved' ORDER BY id"),
    pending: db.prepare("SELECT * FROM guestbook WHERE status = 'pending' ORDER BY id DESC"),
    one: db.prepare('SELECT * FROM guestbook WHERE id = ?'),
    mine: db.prepare('SELECT id, status FROM guestbook WHERE token_hash = ?'),
    approve: db.prepare("UPDATE guestbook SET status = 'approved', approved_at = ?, spot = ? WHERE id = ? AND status = 'pending'"),
    setSpot: db.prepare("UPDATE guestbook SET spot = ? WHERE id = ? AND status = 'approved'"),
    del: db.prepare('DELETE FROM guestbook WHERE id = ?'),
    island: db.prepare('SELECT lobes, version FROM guestbook_island WHERE id = 1'),
    setIsland: db.prepare('UPDATE guestbook_island SET lobes = ?, version = version + 1 WHERE id = 1'),
    bump: db.prepare('UPDATE guestbook_island SET version = version + 1 WHERE id = 1'),
  };
  const island = () => { const r = q.island.get(); return { lobes: JSON.parse(r.lobes), version: r.version }; };
  /** Public fields of an entry (no token, no address). */
  const pub = (r) => ({
    id: r.id, created: new Date(r.created_at).toISOString(), name: r.name, site: r.site, place: r.place, message: r.message,
    piece: r.piece, choices: JSON.parse(r.choices), facing: r.facing, spot: r.spot ? JSON.parse(r.spot) : null,
    ...(r.status === 'pending' ? { want: r.want ? JSON.parse(r.want) : null } : {}),
  });
  const tx = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try { const v = fn(); db.exec('COMMIT'); return v; } catch (e) { db.exec('ROLLBACK'); throw e; }
  };

  return {
    /** A ticket for the signer: when it opened, signed. */
    ticket() { const t = String(now()); return `${t}.${mac(t)}`; },

    /** A visitor signs. Returns { id, token } (the token lets their browser ask how it went). */
    sign(body, ip) {
      if (typeof body.hp === 'string' && body.hp.trim()) return { id: 0, token: randomBytes(18).toString('base64url'), ignored: true };
      const [t, sig] = String(body.ticket || '').split('.');
      const ok = sig && t && /^\d+$/.test(t) && sig.length === mac(t).length && timingSafeEqual(Buffer.from(sig), Buffer.from(mac(t)));
      if (!ok || now() - Number(t) > TICKET_TTL) throw new GuestbookError(400, 'This page was open too long. Reload it and sign again.');
      if (now() - Number(t) < MIN_FILL) throw new GuestbookError(429, 'That was quick! Take a moment, then sign again.');
      const e = checkEntry(body);
      const ipHash = sha256(`${ipSalt}:guestbook:${ip}`);
      q.forgetIps.run(now() - 2 * DAY);
      if (q.byIp.get(ipHash, now() - DAY).n >= PER_IP_DAY) throw new GuestbookError(429, 'You’ve signed a few times today already. Come back tomorrow.');
      if (q.pendingCount.get().n >= MAX_PENDING) throw new GuestbookError(503, 'The book is full for now. Come back in a few days.');
      const token = randomBytes(18).toString('base64url');
      const { lastInsertRowid } = q.insert.run(now(), e.name, e.site, e.place, e.message, e.piece, JSON.stringify(e.choices), e.facing, wantOf(body.want), sha256(token), ipHash);
      const id = Number(lastInsertRowid);
      try { notify({ id, ...e }); } catch { /* a push that fails never fails the signature */ }
      return { id, token };
    },

    /** Everything public: the approved entries, oldest first, and the island's lobes. */
    list() {
      return { entries: q.approved.all().map(pub), lobes: island().lobes };
    },

    /** A visitor's own entry, by the token their browser kept: pending, approved or gone. */
    mine(token) {
      const r = token ? q.mine.get(sha256(String(token))) : null;
      return r ? { id: r.id, status: r.status } : { status: 'gone' };
    },

    /** The admin tab: the queue (newest first), the approved, and the island. */
    admin() {
      return { pending: q.pending.all().map(pub), approved: q.approved.all().map(pub), island: island() };
    },

    /**
     * Approve a pending entry with the layout the admin app worked out: { version, lobes, changes:
     * [{ id, spot }] } (the entry's own spot, and any placed piece that changed). 409 if the island
     * changed since the admin app read it.
     */
    approve(id, body) {
      const lobes = checkLobes(body.lobes);
      if (!Array.isArray(body.changes) || body.changes.length > 400) throw bad('Send the changes.');
      const changes = body.changes.map((c) => ({ id: Number(c?.id), spot: checkSpot(c?.spot) }));
      const own = changes.find((c) => c.id === id);
      return tx(() => {
        if (island().version !== Number(body.version)) throw new GuestbookError(409, 'The island changed since you opened the tab. Reload, then approve again.');
        const r = q.one.get(id);
        if (!r) throw new GuestbookError(404, 'That entry is gone.');
        if (r.status !== 'pending') throw new GuestbookError(409, 'That entry is already approved.');
        q.approve.run(now(), own?.spot ? JSON.stringify(own.spot) : null, id);
        for (const c of changes) if (c.id !== id) q.setSpot.run(c.spot ? JSON.stringify(c.spot) : null, c.id);
        q.setIsland.run(lobes);
        return { ok: true, version: island().version };
      });
    },

    /** Delete a pending entry, or remove an approved one (its spot is free again; the lobes stay). */
    remove(id) {
      return tx(() => {
        const r = q.one.get(id);
        if (!r) throw new GuestbookError(404, 'That entry is gone.');
        q.del.run(id);
        if (r.status === 'approved') q.bump.run();
        return { ok: true, version: island().version };
      });
    },
  };
}

/**
 * The ntfy push for a new entry (its own topic; Ben's answer of 2026-12-16): a tap opens the admin
 * app's Guestbook tab at that entry. cfg: { server, topic, token?, site }. Fire and forget.
 */
export function ntfy(cfg, { fetchImpl = fetch, log = () => {} } = {}) {
  if (!cfg?.topic) return () => {};
  return (e) => {
    const headers = {
      Title: 'Guestbook: a new entry',
      Tags: 'pencil2',
      Click: `${cfg.site}/admin/#guestbook/${e.id}`,
      ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}),
    };
    const body = `${e.name}${e.place ? ` (${e.place})` : ''} left a ${e.piece}:\n${e.message.slice(0, 300)}`;
    fetchImpl(`${cfg.server.replace(/\/+$/, '')}/${encodeURIComponent(cfg.topic)}`, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000) })
      .then((r) => { if (!r.ok) log(`ntfy: ${r.status}`); })
      .catch((err) => log(`ntfy: ${err.message}`));
  };
}
