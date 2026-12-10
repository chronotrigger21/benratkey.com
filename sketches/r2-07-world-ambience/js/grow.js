// The Projects island, grown from the project list (projects.js). Pure data, no DOM.
//
//   growProjects(list)  ->  an island definition in geometry.js's format (explicit tier polygons)
//
// How it grows (r1-04's seeding, reworked for one big island):
//   1. SLOTS. Project i gets slot i on a sunflower (Vogel) spiral: angle i x golden angle,
//      distance SPACING x sqrt(i + 0.55). Appending a project adds the next slot further out,
//      so every earlier landmark keeps its place: the island grows at the coast, like tree rings.
//   2. SEED. Everything else about a project comes from a PRNG seeded by a hash of its name
//      (FNV-1a + mulberry32, as in r1-04): a small nudge off its slot, whether it stands on a
//      raised plateau, the plateau's height and outline, its trees and grass tufts. The same name
//      always grows the same plot; renaming a project re-rolls only its own plot.
//   3. OUTLINE. The coast is the radial envelope of one disc per landmark (its footprint plus a
//      margin) around a small core, smoothed, with a gentle wobble from a fixed seed. A new
//      project bulges the coast where it lands and leaves the rest of the outline nearly alone.
//   4. TIERS. Beach card (sand) -> a thin moss sheet -> the meadow (inset from the coast) ->
//      up to MAX_PLATEAUS small plateaus, each sitting on the meadow (tier `base`).
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

export const GROW = {
  SPACING: 47,        // world units; neighbouring landmarks end up ~1.8 x this apart
  START: 0.55,        // slot offset, so slot 0 isn't dead centre
  ANGLE0: 2.2,        // rotates the whole spiral (picked by eye for the real list)
  MARGIN: 30,         // coast distance beyond a landmark's footprint
  CORE: 0.55,         // core radius, as a share of the outermost slot distance
  MEADOW_INSET: 12,   // the meadow tier sits this far inside the coast
  SHEET_INSET: 5,
  MAX_PLATEAUS: 4,    // tiers are capped at 8 by the shadow textures (2 x RGBA)
  PLATEAU_CHANCE: 0.34,
  N: 44,              // outline vertices
};
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** How far each landmark reaches from its base (world units), for plateaus and spacing. */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 24, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 5, castle: 10, clockTower: 8, workshop: 12 };
const footprint = (p) => FOOTPRINT[p.landmark] ?? 12;

/** The slot (position relative to the island centre) of project i. Exported for tests and r2-09. */
export function slotOf(i, name) {
  const R = rng(seedOf(name));
  const a = i * GOLDEN + GROW.ANGLE0 + (R() - 0.5) * 0.2;
  const d = GROW.SPACING * Math.sqrt(i + GROW.START) + (R() - 0.5) * 8;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d, d, R };
}

const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });

/** Radial outline: rad(theta) for N angles, the envelope of the landmark discs and the core. */
function outline(plots, core) {
  const { N } = GROW;
  const raw = [];
  for (let k = 0; k < N; k++) {
    const t = (k / N) * Math.PI * 2, ux = Math.cos(t), uy = Math.sin(t);
    let r = core;
    for (const p of plots) {
      const b = p.x * ux + p.y * uy, c = p.x * p.x + p.y * p.y - p.rho * p.rho, disc = b * b - c;
      if (disc >= 0) r = Math.max(r, b + Math.sqrt(disc));
    }
    raw.push(r);
  }
  // smooth (three circular passes of 1-2-1), but never pull the coast in by more than 4 %
  let s = raw.slice();
  for (let pass = 0; pass < 3; pass++) s = s.map((_, k) => 0.25 * s[(k + N - 1) % N] + 0.5 * s[k] + 0.25 * s[(k + 1) % N]);
  s = s.map((v, k) => Math.max(v, raw[k] * 0.96));
  // a gentle wobble from a fixed seed: the coast keeps its character as the island grows
  const W = rng(hash('projects-coast'));
  const ph = [W() * 6.28, W() * 6.28, W() * 6.28];
  return s.map((v, k) => {
    const t = (k / N) * Math.PI * 2;
    return v * (1 + 0.035 * Math.sin(3 * t + ph[0]) + 0.022 * Math.sin(5 * t + ph[1]) + 0.012 * Math.sin(9 * t + ph[2]));
  });
}
const polyFromRad = (rad, inset = 0) => rad.map((r, k) => {
  const t = (k / rad.length) * Math.PI * 2;
  return [Math.cos(t) * (r - inset), Math.sin(t) * (r - inset)];
});
/** Interpolated outline radius at angle t. */
function radAt(rad, t) {
  const N = rad.length, f = ((((t / (Math.PI * 2)) % 1) + 1) % 1) * N, i = Math.floor(f), u = f - i;
  return rad[i % N] * (1 - u) + rad[(i + 1) % N] * u;
}

/**
 * Grow the Projects island for a project list.
 * Returns { tiers, props, r, plots } where tiers use explicit polygons relative to the island
 * centre (geometry.js turns them into world space) and props use `tier` as a real-tier index
 * (0 beach, 1 meadow, 2.. plateaus).
 */
export function growProjects(list) {
  const plots = list.map((p, i) => {
    const s = slotOf(i, p.name);
    const R = s.R;
    const fp = footprint(p);
    return { p, i, x: s.x, y: s.y, d: s.d, fp, rho: fp + GROW.MARGIN, R, high: false };
  });
  // plateaus: seeded per project, first come first served
  let nHigh = 0;
  for (const pl of plots) {
    const roll = pl.R(), hRoll = pl.R();
    if (roll < GROW.PLATEAU_CHANCE && nHigh < GROW.MAX_PLATEAUS) {
      pl.high = true; nHigh++;
      pl.plateauH = 9 + Math.floor(hRoll * 3) * 1.5;
      pl.plateauR = pl.fp + 11;
    }
  }
  const outer = Math.max(...plots.map((p) => p.d), GROW.SPACING);
  const rad = outline(plots, Math.max(60, outer * GROW.CORE));
  const maxR = Math.max(...rad);

  const tiers = [
    T(polyFromRad(rad), 8, 'kraft', 'sand'),
    T(polyFromRad(rad, GROW.SHEET_INSET), 2.5, 'moss', 'moss', { sheet: true }),
    T(polyFromRad(rad, GROW.MEADOW_INSET), 11, 'kraftDark', 'meadow'),
  ];
  const meadowIdx = 2;            // index in `tiers` (sheets included)
  const realOf = { 0: 0, 2: 1 };  // tiers index -> real tier index (props count real tiers only)
  const props = [];
  for (const pl of plots) {
    let tier = 1;
    if (pl.high) {
      const W = rng(seedOf(pl.p.name) ^ 0x9e3779b9);
      const n = 11, ph = W() * 6.28, a1 = 0.06 + W() * 0.06;
      const poly = Array.from({ length: n }, (_, k) => {
        const t = (k / n) * Math.PI * 2;
        const r = pl.plateauR * (1 + a1 * Math.sin(2 * t + ph) + 0.04 * Math.sin(3 * t + ph * 2) + (W() - 0.5) * 0.06);
        return [pl.x + Math.cos(t) * r, pl.y + Math.sin(t) * r];
      });
      const top = W() < 0.5 ? 'moss' : 'olive';
      tiers.push(T(poly, pl.plateauH, 'moss', top, { base: meadowIdx, center: [pl.x, pl.y] }));
      tier = Object.keys(realOf).length; // the plateau's real-tier index
      realOf[tiers.length - 1] = tier;
    }
    pl.tier = tier;
    props.push({ type: pl.p.landmark, tier, at: [pl.x, pl.y], label: pl.p.label, slug: pl.p.slug, seed: seedOf(pl.p.name) });
  }

  // trees and grass tufts, seeded per project; dropped where they'd collide
  const trees = [];
  const free = (x, y, gap) => {
    const t = Math.atan2(y, x);
    if (Math.hypot(x, y) > radAt(rad, t) - GROW.MEADOW_INSET - 7) return false;
    for (const q of plots) {
      const d = Math.hypot(x - q.x, y - q.y);
      if (d < q.fp + gap) return false;
      if (q.high && d < q.plateauR + 5) return false;
    }
    return !trees.some((tr) => Math.hypot(tr[0] - x, tr[1] - y) < 11);
  };
  for (const pl of plots) {
    const R = rng(seedOf(pl.p.name) + 7);
    const nTrees = 2 + Math.floor(R() * 3);
    for (let k = 0; k < nTrees; k++) {
      const a = R() * Math.PI * 2, dist = pl.fp + (pl.high ? pl.plateauR - pl.fp + 8 : 13) + R() * 15, s = 0.7 + R() * 0.4, round = R() < 0.35;
      const x = pl.x + Math.cos(a) * dist, y = pl.y + Math.sin(a) * dist;
      if (!free(x, y, 9)) continue;
      trees.push([x, y]);
      props.push({ type: 'tree', tier: 1, at: [x, y], s, round });
    }
    const nTufts = 3 + Math.floor(R() * 3);
    for (let k = 0; k < nTufts; k++) {
      const a = R() * Math.PI * 2, dist = pl.fp + 6 + R() * 22;
      const x = pl.x + Math.cos(a) * dist, y = pl.y + Math.sin(a) * dist;
      if (!free(x, y, 4)) continue;
      props.push({ type: 'tuft', tier: 1, at: [x, y], s: 0.8 + R() * 0.6 });
    }
  }
  props.push({ type: 'dock', edge: { tier: 0, deg: 12 }, rot: (12 * Math.PI) / 180, len: 30, water: true });
  return { tiers, props, r: maxR, plots };
}
