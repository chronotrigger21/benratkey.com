// The automatic lighter tier.
//
// Order of precedence:
//   1. ?tier=lite or ?tier=full in the URL (forced, never measured)
//   2. prefers-reduced-motion: reduce -> 'lite'
//   3. a decision already measured earlier in this tab (sessionStorage), so reloads don't flap
//   4. measure: skip the first 400 ms after the scene is ready, then watch 2.5 s of real frames.
//
// Threshold (documented in README.md): the page is "struggling" and gets 'lite' when
//   - more than 25 % of frames miss a 60 Hz deadline (interval > 18.4 ms), or
//   - 3 or more frames take over 50 ms (visible hitches).
// Idle-with-ambient-motion is the lightest thing the page does; glides and the dev flip cost more,
// so a device that can't hold 60 fps while idle will stutter badly later. Hence a strict rule.
import { sample, BUDGET } from './frames.js';

const KEY = (k) => `bench:tier:${k}`;
export const AUTO = { warmupMs: 400, windowMs: 2500, missShare: 0.25, hitchMs: 50, hitches: 3 };

export function forcedTier() {
  const t = new URLSearchParams(location.search).get('tier');
  return t === 'lite' || t === 'full' ? t : null;
}
export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Synchronous best guess, for pages that want to build the right tier from the start. */
export function initialTier(key = location.pathname) {
  const f = forcedTier();
  if (f) return f;
  if (prefersReducedMotion()) return 'lite';
  try { const s = sessionStorage.getItem(KEY(key)); if (s === 'lite' || s === 'full') return s; } catch (e) { /* ignore */ }
  return 'full';
}

/** Decide the tier, measuring if needed. Resolves to { tier, reason, measured? }. */
export async function autoTier({ key = location.pathname, ready = Promise.resolve() } = {}) {
  const f = forcedTier();
  if (f) return { tier: f, reason: 'forced by ?tier' };
  if (prefersReducedMotion()) return { tier: 'lite', reason: 'prefers-reduced-motion' };
  try {
    const s = sessionStorage.getItem(KEY(key));
    if (s === 'lite' || s === 'full') return { tier: s, reason: 'measured earlier in this tab' };
  } catch (e) { /* ignore */ }
  await ready;
  if (document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', function v() { if (!document.hidden) { document.removeEventListener('visibilitychange', v); r(); } }));
  await sample(AUTO.warmupMs);
  const d = (await sample(AUTO.windowMs)).filter((v) => v < 250); // drop tab-switch gaps
  const miss = d.filter((v) => v > BUDGET.f60 * BUDGET.slack).length / Math.max(1, d.length);
  const hitches = d.filter((v) => v > AUTO.hitchMs).length;
  const tier = miss > AUTO.missShare || hitches >= AUTO.hitches ? 'lite' : 'full';
  try { sessionStorage.setItem(KEY(key), tier); } catch (e) { /* ignore */ }
  return { tier, reason: `measured: ${Math.round(miss * 100)}% frames missed 60 Hz, ${hitches} hitches > ${AUTO.hitchMs} ms`, measured: { frames: d.length, missShare: +miss.toFixed(3), hitches } };
}
