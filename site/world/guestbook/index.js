// The Guestbook island (docs/sections/guestbook.md, phase 3; concept 10, the lobby and the book).
//
//   prepare({ hooks, copy })  before the world's first build: fetch the approved entries and the
//                             island's lobes from the API (or, with ?demo outside production, the
//                             invented visitors), and rewrite the Guestbook's island def so every
//                             approved knick-knack stands where it was placed. Also asks the API how
//                             this browser's own entry went.
//   start(W)                  once the world is up (W: main.js's section hook): the odometer, the
//                             pencil ghost of a pending entry, and the lobby (lobby-room.js), loaded
//                             after the first frame.
//
// Approved entries come from the API at runtime (Ben, 2026-12-16), so an approval shows at once and
// visitors' words never enter git.
import { createLayout, emptyState, layoutAll, whereOf } from './layout.js';
import { model } from './pieces/index.js';
import { api, dateOf, MINE } from './data.js';

const S = { entries: [], state: emptyState(), layout: null, placed: [], copy: {}, demo: false, offline: false, mine: null, yours: null, hooks: false };

/** The section's data, for the plain page too. */
export const data = () => S;

export async function prepare({ hooks = false, copy = {} } = {}) {
  S.copy = copy || {};
  S.hooks = hooks;
  S.layout = createLayout();
  const q = new URLSearchParams(location.search);
  if (typeof __SITE_ENV__ !== 'undefined' && __SITE_ENV__ !== 'production' && hooks && q.has('demo')) {
    // ?demo (staging and dev): the invented visitors, laid out in order; nothing reaches the API
    const { entries } = await import('./demo.js');
    const n = Math.max(0, Math.min(400, Number(q.get('demo')) || 40));
    S.demo = true;
    S.entries = entries(n);
    S.state = layoutAll(S.layout, S.entries);
  } else {
    try {
      const got = await api('/api/guestbook', { timeout: 3500 });
      S.entries = got.entries.map((e, i) => ({ ...e, no: i + 1, date: dateOf(e.created) }));
      S.state = { lobes: got.lobes || [], spots: Object.fromEntries(got.entries.filter((e) => e.spot).map((e) => [e.id, e.spot])) };
    } catch (e) {
      S.offline = true; // the island stands bare; the book says it can't be reached
      console.warn('benratkey.com: the guestbook could not be reached', e);
    }
    await mine();
  }
  S.placed = S.layout.apply(S.state, S.entries);
}

/** This browser's own entry: pending (a pencil ghost), approved (rung once: yours), or gone. */
async function mine() {
  let m = null;
  try { m = JSON.parse(localStorage.getItem(MINE) || 'null'); } catch { m = null; }
  if (!m?.token || S.offline) { S.mine = m?.token ? m : null; return; }
  try {
    const r = await api(`/api/guestbook/mine?token=${encodeURIComponent(m.token)}`, { timeout: 2500 });
    if (r.status === 'pending') S.mine = m;
    else {
      localStorage.removeItem(MINE);
      if (r.status === 'approved') S.yours = S.entries.find((e) => e.id === r.id)?.no ?? null;
    }
  } catch { S.mine = m; }
}

/**
 * The world is up: the section takes the Guestbook's landing over at once (before the first route),
 * and loads the lobby, the book and the signer behind it. A landing that comes first waits for them.
 */
export function start(W) {
  let waiting = null;
  W.own('guestbook', { enter(o) { waiting = o; }, leave() { waiting = null; } });
  import('./section.js')
    .then(({ createSection }) => {
      createSection(W, S); // the front desk owns the landing now
      if (waiting && W.selected() === 'guestbook') W.landing('guestbook', waiting);
    })
    .catch((e) => console.error(e));
}

/**
 * Where a new piece would stand now (relative to the island's centre), or null. want: the spot this
 * visitor was shown while signing (kept if it's still free), so their pencil outline stays put.
 */
export function spotFor(piece, id = 1e9, want = null) {
  const r = S.layout.place(S.state, { id, piece, want });
  if (!r.spot) return null;
  const tz = S.layout.info(r.state).tierZ;
  return { kind: r.spot.kind, at: r.spot.at, z: tz[r.spot.kind] };
}
export { whereOf, model };
