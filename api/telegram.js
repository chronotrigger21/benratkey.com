// Telegrams: the Wire's short posts (docs/build-plan.md, "The admin app"). One module for the
// API, the admin app (bundled by Vite) and the build, so all three count the charge the same way.
// The admin app imports telegram-text.js directly (no `yaml` in the browser); this file adds the file format.
//
// A telegram is one file, content/wire/<year>/<YYYY-MM-DDTHHMM>.md, in the time Ben sent it from:
//
//   ---
//   sent: 2026-12-11T14:32:00-08:00
//   from: Portland, OR          # optional place line
//   edited: 2026-12-12T09:05:41-08:00   # added by an edit
//   projects: [mosswick]        # optional "Connected to" links
//   ---
//   The telegram's text. Plain text; bare links become links. No title, no images.
//
// Its number ("No. 47") and its charge (the word count) are worked out, never stored: numbers run
// in order of `sent` across every year, from 1, so deleting one moves the later ones down.

import YAML from 'yaml';
import { charge, checkTelegram, normalizeText, stampParts, telegramPath, telegramSlug, TelegramError } from './telegram-text.js';

export * from './telegram-text.js';

// ---------- the file ----------

const KEYS = ['sent', 'from', 'edited', 'projects'];

/** A YAML scalar, quoted only when it has to be. */
const scalar = (v) => YAML.stringify(v, { lineWidth: 0 }).trimEnd();

/** Writes a telegram file. */
export function formatTelegram({ sent, from, edited, projects, text }) {
  const lines = ['---', `sent: ${sent}`];
  if (from) lines.push(`from: ${scalar(from)}`);
  if (edited) lines.push(`edited: ${edited}`);
  if (projects?.length) lines.push(`projects: [${projects.join(', ')}]`);
  lines.push('---', normalizeText(text), '');
  return lines.join('\n');
}

/**
 * Reads a telegram file: { sent, from, edited, projects, text, charge }. Throws TelegramError if
 * anything is off, including a charge over the limit, so a file edited by hand can't pass either.
 */
export function parseTelegram(source) {
  const src = String(source).replace(/\r\n?/g, '\n');
  const m = /^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/.exec(src);
  if (!m) throw new TelegramError('A telegram starts with front matter between two --- lines.');
  let meta;
  try { meta = YAML.parse(m[1]) ?? {}; } catch (e) { throw new TelegramError(`Its front matter isn’t valid YAML: ${e.message}`); }
  if (typeof meta !== 'object' || Array.isArray(meta)) throw new TelegramError('Its front matter must be fields.');
  const unknown = Object.keys(meta).filter((k) => !KEYS.includes(k));
  if (unknown.length) throw new TelegramError(`Unknown field${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')} (allowed: ${KEYS.join(', ')}).`);
  if (!stampParts(meta.sent)) throw new TelegramError('`sent` must be a time with its offset, like 2026-12-11T14:32:00-08:00.');
  if (meta.edited != null && !stampParts(meta.edited)) throw new TelegramError('`edited` must be a time with its offset.');
  if (meta.from != null && typeof meta.from !== 'string') throw new TelegramError('`from` must be text.');
  const checked = checkTelegram({ text: m[2] ?? '', from: meta.from ?? '', projects: meta.projects ?? [] });
  return { sent: meta.sent, from: checked.from, edited: meta.edited ?? null, projects: checked.projects, text: checked.text, charge: charge(checked.text) };
}

/**
 * Checks a telegram against its path (the year folder and file name match `sent`), and returns it
 * with its slug. Throws TelegramError.
 */
export function readTelegram(path, source) {
  const slug = telegramSlug(path);
  if (!slug) throw new TelegramError(`${path}: not a telegram path (content/wire/<year>/<YYYY-MM-DDTHHMM>.md).`);
  let t;
  try { t = parseTelegram(source); } catch (e) { throw new TelegramError(`${path}: ${e.message}`); }
  if (!telegramPath(t.sent).startsWith(`content/wire/${slug.slice(0, 4)}/${slug.slice(0, 15)}`)) {
    throw new TelegramError(`${path}: the file name doesn’t match sent (${t.sent}).`);
  }
  return { slug, path, ...t };
}
