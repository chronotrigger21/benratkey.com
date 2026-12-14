// Annex islets for the Guestbook (from concept 03, which keeps its own copy): when the island is
// full, each further `chunk` guests start a small islet of their own beside it, in the same island
// group, so the world keeps them together and clear of the mainland. Call addAnnexes() in a
// concept's defs() (before the world boots); it splices the islets' defs into ISLANDS.
import { ISLANDS, buildIsland, rng } from '../../../../site/world/geometry.js';
import { inPoly, edgeDist, pieceBuild } from './island.js';
import { model } from './demo.js';

// the islets' places, in the chart's projected units from the Guestbook (and on a phone, portrait)
export const ANNEX_AT = [[262, 40], [130, 205], [395, 200], [265, 360], [-10, 250]];
export const ANNEX_ATP = [[-25, 240], [150, 330], [-10, 470], [160, 560], [0, 700]];

/** An islet holding a list of entries: its def, its free slots, its pieces. */
export function annex(k, list, { r = 74 } = {}) {
  const gb = ISLANDS.find((d) => d.id === 'guestbook');
  const def = {
    id: `guestbook-${k + 2}`, group: 'guestbook', r, n: 13, seed: 41 + k * 7,
    at: [gb.at[0] + ANNEX_AT[k][0], gb.at[1] + ANNEX_AT[k][1]], atP: [gb.atP[0] + ANNEX_ATP[k][0], gb.atP[1] + ANNEX_ATP[k][1]],
    tiers: [{ s: 1, h: 7, side: 'kraft', top: 'sand' }, { s: 0.8, h: 8, side: 'moss', top: 'meadow' }],
    props: [{ type: 'signpost', tier: 1, at: [r * 0.38, r * 0.3] }],
  };
  const isl = buildIsland(def, 0, 0), sand = isl.tiers[0].poly, meadow = isl.tiers[1].poly;
  const free = { land: [], beach: [], water: [] }, SP = 12;
  const sign = def.props[0].at;
  for (let row = -12; row <= 12; row++) for (let col = -12; col <= 12; col++) {
    const pt = [col * SP + (row % 2 ? SP / 2 : 0), row * SP * 0.87];
    if (Math.hypot(pt[0] - sign[0], pt[1] - sign[1]) < 9) continue;
    if (inPoly(pt, meadow)) { if (edgeDist(pt, meadow) > 5) free.land.push(pt); }
    else if (inPoly(pt, sand) && edgeDist(pt, sand) > 5 && edgeDist(pt, meadow) > 5) free.beach.push(pt);
  }
  for (let i = 0, n = 22; i < n; i++) {
    const a = (i / n) * Math.PI * 2, dir = [Math.cos(a), Math.sin(a)];
    if (dir[0] + dir[1] < -0.35) continue;
    free.water.push([dir[0] * (r + 10), dir[1] * (r + 10)]);
  }
  // spread the guests over the islet (seeded), as on the island, rather than in rows
  const R = rng(def.seed * 7919 + 17);
  for (const a of Object.values(free)) for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const z = { land: isl.tiers[1].z0 + isl.tiers[1].h, beach: isl.tiers[0].h, water: 0 };
  const a = { def, free, z, placed: [], k };
  for (const e of list) put(a, e);
  return a;
}

export function put(a, e) {
  const where = (model(e.piece).where || ['land']).slice().sort((x, y) => a.free[y].length - a.free[x].length);
  const kind = where.find((w) => a.free[w].length);
  if (!kind) return null;
  const at = a.free[kind].shift();
  a.placed.push({ entry: e, kind, at });
  a.def.props.push({ type: 'knick', tier: kind === 'land' ? 1 : 0, at, water: kind === 'water', build: pieceBuild(e) });
  return { kind, at, z: a.z[kind] };
}

/** Annexes for every `chunk` entries after the first `main`: returns them (splices their defs in). */
export function addAnnexes(entries, { main, chunk }) {
  const out = [];
  const gbIdx = ISLANDS.findIndex((d) => d.id === 'guestbook');
  for (let k = 0; main + k * chunk < entries.length && k < ANNEX_AT.length; k++) {
    const a = annex(k, entries.slice(main + k * chunk, main + (k + 1) * chunk));
    out.push(a);
    ISLANDS.splice(gbIdx + 1 + k, 0, a.def);
  }
  return out;
}
