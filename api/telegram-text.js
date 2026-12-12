// The parts of a telegram that need nothing at all: the charge, the limits, links and times.
// The admin app bundles this file (so the charge it shows is the API's); the API and the build use
// it through telegram.js. No imports, so it stays tiny in the browser.

export const MAX_WORDS = 200;
export const MAX_CHARS = 2000;
export const MAX_FROM = 80;
export const MAX_PROJECTS = 10;

export class TelegramError extends Error {}

// ---------- the charge ----------

/** The words a telegram is charged for: runs of non-space characters with a letter or digit in them. */
export function words(text) {
  return String(text ?? '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
}

/** The charge: how many words. A link is one word; "well-known" is one; a lone "—" is none. */
export const charge = (text) => words(text).length;

/** Text as it's stored: Unix newlines, no trailing spaces on a line, no blank space at either end. */
export function normalizeText(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n')
    .replace(/^\s+|\n+$/g, '').replace(/\n{3,}/g, '\n\n');
}

/** Checks a telegram's text, place line and projects; returns them cleaned up, or throws TelegramError. */
export function checkTelegram({ text, from = '', projects = [] }) {
  if (typeof text !== 'string') throw new TelegramError('Write the telegram first.');
  const t = normalizeText(text);
  const n = charge(t);
  if (n === 0) throw new TelegramError('Write the telegram first.');
  if (n > MAX_WORDS) throw new TelegramError(`That’s ${n} words. The limit is ${MAX_WORDS}.`);
  if (t.length > MAX_CHARS) throw new TelegramError(`That’s ${t.length} characters. The limit is ${MAX_CHARS}.`);
  if (typeof from !== 'string') throw new TelegramError('The place line must be text.');
  const f = from.replace(/\s+/g, ' ').trim();
  if (f.length > MAX_FROM) throw new TelegramError(`The place line is ${f.length} characters. The limit is ${MAX_FROM}.`);
  if (!Array.isArray(projects) || projects.length > MAX_PROJECTS || !projects.every((p) => typeof p === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(p))) {
    throw new TelegramError('Projects must be a short list of project slugs.');
  }
  return { text: t, from: f, projects: [...new Set(projects)] };
}

// ---------- links ----------

const URL_RE = /https?:\/\/[^\s<>"]+/g;

/** Splits text into [{ text }] and [{ url }] pieces, for the build and the admin preview. */
export function linkParts(text) {
  const out = [];
  let last = 0;
  for (const m of String(text).matchAll(URL_RE)) {
    let url = m[0];
    // Leave sentence punctuation outside the link, and a closing bracket the link didn't open.
    for (;;) {
      const tail = url.at(-1);
      if (/[.,;:!?'"’”]/.test(tail)) url = url.slice(0, -1);
      else if (tail === ')' && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) url = url.slice(0, -1);
      else break;
    }
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ url });
    last = m.index + url.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// ---------- time ----------

const STAMP = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})([+-]\d{2}:\d{2}|Z)$/;

/** Is this a valid IANA time zone name ("America/Los_Angeles")? */
export function validTimeZone(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

/** A moment as local time with its offset: "2026-12-11T14:32:07-08:00". */
export function localStamp(ms, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'longOffset',
  }).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  const off = /GMT([+-]\d{2}:\d{2})?/.exec(parts.timeZoneName)?.[1] ?? '+00:00';
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${off}`;
}

/** The pieces of a stamp, as written (in the time it was sent from). */
export function stampParts(stamp) {
  const m = STAMP.exec(String(stamp));
  if (!m) return null;
  const [, year, month, day, hour, minute, second] = m;
  return { year, month, day, hour, minute, second, offset: m[7] };
}

/** The file a telegram sent at `stamp` goes in: "content/wire/2026/2026-12-11T1432.md" (or "-2.md"…). */
export function telegramPath(stamp, n = 1) {
  const p = stampParts(stamp);
  return `content/wire/${p.year}/${p.year}-${p.month}-${p.day}T${p.hour}${p.minute}${n > 1 ? `-${n}` : ''}.md`;
}

const PATH_RE = /^content\/wire\/(\d{4})\/((\d{4})-(\d{2})-(\d{2})T(\d{2})(\d{2})(?:-([2-9]|[1-9]\d))?)\.md$/;

/** Is this a telegram's path? Returns its slug ("2026-12-11T1432") or null. */
export function telegramSlug(path) {
  const m = PATH_RE.exec(String(path));
  return m && m[1] === m[3] ? m[2] : null;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Dec 11 2026 · 14:32", in the time it was sent from. */
export function stampLabel(stamp) {
  const p = stampParts(stamp);
  return p ? `${MON[Number(p.month) - 1]} ${Number(p.day)} ${p.year} · ${p.hour}:${p.minute}` : '';
}

/** "047" */
export const pad3 = (n) => String(n).padStart(3, '0');

/** Numbers telegrams in order of `sent` (ties by slug), from 1. Returns them newest first, with `no`. */
export function numberTelegrams(list) {
  const sorted = [...list].sort((a, b) => Date.parse(a.sent) - Date.parse(b.sent) || a.slug.localeCompare(b.slug));
  return sorted.map((t, i) => ({ ...t, no: i + 1 })).reverse();
}
