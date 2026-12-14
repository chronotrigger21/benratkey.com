// The Guestbook's fill study (docs/sections/guestbook.md, after the six concepts): how the island
// looks at 40, 80, 120, 160 and 200 guests, three ways.
//   ?grow=lobes  the island grows lobes of land as it fills (like the mainland), nothing moves
//   ?grow=annex  the island keeps its size; each further 40 guests start an islet beside it
//   ?grow=cap    the island keeps its size and shows only the newest that fit; the rest live in the book
// Land on the Guestbook to see the whole group framed. Nothing else happens here: no book, no signing.
import { startConcept } from '../_shared/concept.js';
import { addAnnexes } from '../_shared/annex.js';
import { pieceAtTap } from '../_shared/pick.js';

const FILLS = [40, 80, 120, 160, 200];
const q = new URLSearchParams(location.search);
const GROWS = [['lobes', 'Lobes'], ['annex', 'Annex islets'], ['cap', 'Cap']];
const mode = GROWS.some(([g]) => g === q.get('grow')) ? q.get('grow') : 'lobes';
export const MAIN = 90, CHUNK = 40; // annex: the island's own share, then islets of 40
export const CAP = 90; // cap: the newest 90 stand on the island

const link = (over) => {
  const p = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(over)) (v == null ? p.delete(k) : p.set(k, v));
  const s = p.toString();
  return `${location.pathname}${s ? '?' + s : ''}`;
};
let annexes = [];
startConcept({
  id: 'fill-study', name: 'When the island fills', round: [], innDefault: '03-timber',
  fills: FILLS, fillDefault: 40,
  growth: mode === 'lobes' ? 'lobes' : 'none',
  max: mode === 'cap' ? CAP : Infinity,
  select: mode === 'annex' ? (e) => e.slice(0, MAIN) : null,
  defs({ entries }) { if (mode === 'annex') annexes = addAnnexes(entries, { main: MAIN, chunk: CHUNK }); },
  panelRows: `<p class="kb-row"><span>Grow</span>${GROWS.map(([g, l]) => `<a href="${link({ grow: g === 'lobes' ? null : g })}"${g === mode ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</p>`,
  panelNote: mode === 'lobes' ? 'Lobes of land arrive as the island fills.' : mode === 'annex' ? `The island holds the first ${MAIN}; each ${CHUNK} after that start an islet.` : `The newest ${CAP} stand on the island; the rest are in the book.`,
  setup(ctx) {
    const { W } = ctx;
    for (const a of annexes) for (const p of a.placed) ctx.placeAt(p.entry.no, p.kind);
    const frameAll = (dur) => W.frame(W.groupBox('guestbook'), { area: 'full', fill: 0.92, zmax: 2, dur });
    W.own('guestbook', { enter({ dur }) { frameAll(dur); }, leave() {} });
    W.onTap((sx, sy) => {
      if (W.selected() !== 'guestbook') return false;
      const p = pieceAtTap(ctx, sx, sy);
      if (!p) return false;
      const e = ctx.entries[p.entry - 1];
      W.toast(`No. ${e.no} · ${e.name} · ${e.date}`);
      return true;
    });
    addEventListener('resize', () => { if (W.selected() === 'guestbook') frameAll(0); });
    window.__study = { mode, lobes: ctx.isl.lobes?.length ?? 0, placed: ctx.isl.placed.length, annexes: annexes.length, r: ctx.isl.r, dry: ctx.isl.dry };
  },
});
