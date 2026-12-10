// r2-09: Projects as the MAINLAND. Grown from the project list (projects.js). Pure data, no DOM.
//
//   growMainland(list, portrait)  ->  { core, districts, r, reach(theta), slots }
//
// The mainland is a big fixed core (the old upland) with one DISTRICT per project:
//   1. INLAND. The first GROW.INLAND projects (the oldest; the list is oldest first) are terraced
//      quarters on the core: a raised plateau each, around a central square with a signpost.
//   2. COAST. Every later project is a headland district on the coast, a separate low terrace that
//      sits against the core's meadow wall, with a road that comes down a few steps into it.
//      The coast has SLOTS evenly spaced along its length. They fill in a fixed order: every other
//      slot clockwise first (so the first ring of headlands reads as a clockwise timeline), then
//      the bays between them, clockwise. Once all slots are taken, a new district extends an
//      existing headland further out to sea (ring 2, lower again). Newer land is always lower and
//      further out, so the mainland reads like a cross-section: old upland, younger coast.
//   3. SEED. A district's shape (length, width, bend, wobble), whether it has a raised terrace or a
//      jetty, its trees and tufts all come from a PRNG seeded by the project's name (FNV-1a +
//      mulberry32, r1-04). Its position comes only from its index. Adding a project therefore
//      never moves or reshapes the districts already there: the new one is raised at the coast.
//
// Coordinates: world units (x, y on the sea, z up), relative to the mainland's centre. Each
// district is its own island definition (own mesh = own draw calls) so it can fold up on its own.
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

export const GROW = {
  CORE: [226, 226],       // desktop core: semi-axes [across the screen, up the screen] (world units)
  CORE_P: [116, 262],     // phone (portrait): a long core, so the mainland is about as tall as wide
  INLAND: 3,              // the oldest projects live on the upland
  INLAND_AT: 0.4,         // inland plateaus sit at this share of the core radius
  INLAND_PHI: -1.75,      // rotation of the three inland spots (picked by eye)
  RING_ROAD: 0.74,        // the ring road, as a share of the core radius
  SLOTS: 12,              // coastal slots per ring
  SLOT0: 0.625,            // where slot 0 sits on the coast (a share of the coast's length; by eye)
  LOBE_L: 80,             // headland half-length (radial) and half-width
  LOBE_W: 54,
  LOBE_OUT: 36,           // headland centre, beyond the core's coast
  RING_STEP: 150,         // ring 2+ headlands extend ring 1 by this much
  CORE_H: [8, 2.5, 11],   // core beach, moss sheet, meadow heights -> meadow top at 21.5
  MEADOW_INSET: 12,
  SHEET_INSET: 5,
  ROAD_W: 4.6,
  N: 84,                  // core outline vertices
};
const ORDER = [0, 2, 4, 6, 8, 10, 1, 3, 5, 7, 9, 11];
const TOP_CORE = GROW.CORE_H[0] + GROW.CORE_H[1] + GROW.CORE_H[2];
const TAU = Math.PI * 2;

/** How far each landmark reaches from its base (world units). */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 24, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 6, castle: 10, clockTower: 8, workshop: 13 };
const footprint = (p) => FOOTPRINT[p.landmark] ?? 12;

const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });
const U1 = [Math.SQRT1_2, -Math.SQRT1_2]; // world direction that runs across the screen
const U2 = [Math.SQRT1_2, Math.SQRT1_2];  // ... and up/down the screen

function coreShape(portrait) {
  const [A, B] = portrait ? GROW.CORE_P : GROW.CORE;
  const W = rng(hash('mainland-coast'));
  const ph = [W() * TAU, W() * TAU, W() * TAU, W() * TAU];
  /** Core coast radius at world angle t (an ellipse with a gentle seeded wobble). */
  const rc = (t) => {
    const c = Math.cos(t), s = Math.sin(t);
    const d1 = c * U1[0] + s * U1[1], d2 = c * U2[0] + s * U2[1];
    const e = 1 / Math.sqrt((d1 / A) ** 2 + (d2 / B) ** 2);
    return e * (1 + 0.05 * Math.sin(3 * t + ph[0]) + 0.035 * Math.sin(5 * t + ph[1]) + 0.02 * Math.sin(8 * t + ph[2]) + 0.012 * Math.sin(13 * t + ph[3]));
  };
  // coastal slots, evenly spaced along the coast's length (so a long core doesn't crowd its sides)
  const M = 720, pts = [], cum = [0];
  for (let k = 0; k <= M; k++) { const t = (k / M) * TAU, r = rc(t); pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
  for (let k = 1; k <= M; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const L = cum[M];
  const slots = [];
  for (let j = 0; j < GROW.SLOTS; j++) {
    // clockwise on screen = increasing world angle (t = 0 points to about 4 o'clock)
    const s = (((GROW.SLOT0 + j / GROW.SLOTS) % 1) + 1) % 1 * L;
    let k = 1; while (k < M && cum[k] < s) k++;
    const u = (s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
    slots.push(((k - 1 + u) / M) * TAU);
  }
  return { rc, slots, A, B, spacing: L / GROW.SLOTS };
}

/** Superellipse-ish lobe in a local frame (u along the axis, v across). */
function lobe(L, Wd, e, bend, ph, n = 24, inset = 0) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * TAU, c = Math.cos(t), s = Math.sin(t);
    const f = 1 + 0.05 * Math.sin(2 * t + ph[0]) + 0.03 * Math.sin(3 * t + ph[1]);
    let u = Math.sign(c) * Math.abs(c) ** (2 / e) * (L * f - inset);
    let v = Math.sign(s) * Math.abs(s) ** (2 / e) * (Wd * f - inset);
    v *= 1 + 0.4 * Math.max(0, -u / L); // flares where it meets the core
    v += bend * Math.max(0, u / L) ** 2 * Wd * 0.5;
    out.push([u, v]);
  }
  return out;
}
/** A gently bowed lane from a to b (bow: sideways offset of the middle, as a share of the length). */
function curve(a, b, bow, n = 8) {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bow, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bow;
  return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]]; });
}
const inPoly = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const polyDist = (p, pts) => { let d = Infinity; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(p, pts[i], pts[i + 1])); return d; };
const ngonW = (cx, cy, r, n, W, amp = 0.07) => {
  const ph = W() * TAU;
  return Array.from({ length: n }, (_, k) => {
    const t = (k / n) * TAU, rr = r * (1 + amp * Math.sin(2 * t + ph) + (W() - 0.5) * 0.06);
    return [cx + Math.cos(t) * rr, cy + Math.sin(t) * rr];
  });
};

/**
 * Grow the mainland for a project list (oldest first).
 * core: an island definition (tiers with explicit polygons, props, roads, zones) for the core
 * districts: one island definition per coastal project, each with `at` (its centre relative to
 *            the mainland's) and polygons relative to that centre, plus `hinge` for the fold-up
 */
export function growMainland(list, portrait = false) {
  const { rc, slots, spacing } = coreShape(portrait);
  const coastPoly = (inset = 0) => Array.from({ length: GROW.N }, (_, k) => {
    const t = (k / GROW.N) * TAU, r = rc(t) - inset;
    return [Math.cos(t) * r, Math.sin(t) * r];
  });
  const [hB, hS, hM] = GROW.CORE_H;
  const tiers = [
    T(coastPoly(), hB, 'kraft', 'sand'),
    T(coastPoly(GROW.SHEET_INSET), hS, 'moss', 'moss', { sheet: true }),
    T(coastPoly(GROW.MEADOW_INSET), hM, 'kraftDark', 'meadow'),
  ];
  const MEADOW = 2; // index into tiers
  const props = [], roads = [], zones = [];

  // ---------- the old upland: a square, a ring road and the inland districts ----------
  const inlandSpots = [0, 1, 2].map((i) => {
    const t = GROW.INLAND_PHI + (i * TAU) / 3;
    const r = rc(t) * GROW.INLAND_AT;
    return { t, x: Math.cos(t) * r, y: Math.sin(t) * r };
  });
  roads.push({ poly: ngonW(0, 0, 17, 14, rng(hash('square'))), z: TOP_CORE, tier: MEADOW, mat: 'sand' });
  props.push({ type: 'signpost', tier: 1, at: [2, -3] });
  const RW = rng(hash('ring-road')), rph = [RW() * TAU, RW() * TAU];
  const ringR = (t) => rc(t) * GROW.RING_ROAD * (1 + 0.035 * Math.sin(4 * t + rph[0]) + 0.02 * Math.sin(7 * t + rph[1]));
  const ringRoad = Array.from({ length: 97 }, (_, k) => { const t = (k / 96) * TAU, r = ringR(t); return [Math.cos(t) * r, Math.sin(t) * r]; });
  roads.push({ pts: ringRoad, z: TOP_CORE, tier: MEADOW, closed: true });
  const reserved = []; // polylines trees keep clear of
  reserved.push(ringRoad);
  // three lanes from the square out to the ring road, between the inland districts
  for (let i = 0; i < 3; i++) {
    const t = GROW.INLAND_PHI + ((i + 0.5) * TAU) / 3, r = ringR(t);
    const lane = curve([Math.cos(t) * 15, Math.sin(t) * 15], [Math.cos(t) * r, Math.sin(t) * r], (i % 2 ? 1 : -1) * 0.12);
    roads.push({ pts: lane, z: TOP_CORE, tier: MEADOW });
    reserved.push(lane);
  }
  // every coastal slot's lane is reserved now, filled or not, so a new district never lands on a tree
  for (const t of slots) {
    const r0 = ringR(t), r1 = rc(t);
    reserved.push([[Math.cos(t) * r0, Math.sin(t) * r0], [Math.cos(t) * r1, Math.sin(t) * r1]]);
  }

  const inland = list.slice(0, GROW.INLAND);
  const coastal = list.slice(GROW.INLAND);
  const realOf = { 0: 0, [MEADOW]: 1 };
  inland.forEach((p, i) => {
    const s = inlandSpots[i], W = rng(seedOf(p.name) ^ 0x9e3779b9);
    const fp = footprint(p), pr = fp + 13;
    const poly = ngonW(s.x, s.y, pr, 13, W);
    const h = 8 + Math.floor(W() * 3) * 1.5;
    tiers.push(T(poly, h, 'moss', W() < 0.5 ? 'moss' : 'olive', { base: MEADOW, center: [s.x, s.y] }));
    const real = Object.keys(realOf).length;
    realOf[tiers.length - 1] = real;
    props.push({ type: p.landmark, tier: real, at: [s.x, s.y], label: p.label, slug: p.slug, seed: seedOf(p.name) });
    zones.push({ slug: p.slug, poly, z: TOP_CORE + h });
    // a lane from the square to the foot of the plateau
    const d = Math.hypot(s.x, s.y), ux = s.x / d, uy = s.y / d, end = d - pr - 1.5;
    const lane = curve([ux * 15, uy * 15], [ux * end, uy * end], (i % 2 ? -1 : 1) * 0.1);
    roads.push({ pts: lane, z: TOP_CORE, tier: MEADOW });
    reserved.push(lane);
    // the plateau's own trees, seeded per project
    const R = rng(seedOf(p.name) + 7);
    for (let k = 0, n = 2 + Math.floor(R() * 2); k < n; k++) {
      const a = R() * TAU, dd = fp + 4 + R() * (pr - fp - 9);
      props.push({ type: 'tree', tier: real, at: [s.x + Math.cos(a) * dd, s.y + Math.sin(a) * dd], s: 0.55 + R() * 0.25, round: R() < 0.4 });
    }
  });

  // fields, trees and tufts on the core, from fixed seeds: they never depend on the project count
  {
    const free = (x, y, gap) => {
      const t = Math.atan2(y, x), d = Math.hypot(x, y);
      if (d > rc(t) - GROW.MEADOW_INSET - 8 || d < 28) return false;
      for (const s of inlandSpots) if (Math.hypot(x - s.x, y - s.y) < 24 + 13 + gap) return false;
      for (const pl of reserved) if (polyDist([x, y], pl) < gap) return false;
      return !fields.some((f) => inPoly([x, y], f.grow));
    };
    // fields: flat card patches in the quiet parts of the upland, like a map's farmland
    const fields = [];
    const F = rng(hash('mainland-fields'));
    for (let k = 0; k < 200 && fields.length < 9; k++) {
      const t = F() * TAU, d = (0.3 + F() * 0.62) * rc(t), x = Math.cos(t) * d, y = Math.sin(t) * d;
      const w = 22 + F() * 16, h = 14 + F() * 10, rot = t + (F() - 0.5) * 0.5;
      const c = Math.cos(rot), sn = Math.sin(rot);
      const corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]);
      if (!corners.every(([cx, cy]) => free(cx, cy, 6))) continue;
      const grow = [[-w / 2 - 6, -h / 2 - 6], [w / 2 + 6, -h / 2 - 6], [w / 2 + 6, h / 2 + 6], [-w / 2 - 6, h / 2 + 6]].map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]);
      if (fields.some((f) => corners.some((q) => inPoly(q, f.grow)) || grow.some((q) => inPoly(q, f.poly)))) continue;
      fields.push({ poly: corners, grow });
      const mat = F() < 0.6 ? 'moss' : 'olive';
      roads.push({ poly: corners, z: TOP_CORE - 0.14, tier: MEADOW, mat });
      // furrows: a few thin darker strips along the field's length
      const nf = 3 + Math.floor(F() * 2);
      for (let i = 1; i <= nf; i++) {
        const v = -h / 2 + (h * i) / (nf + 1);
        const strip = [[-w / 2 + 2.5, v - 0.7], [w / 2 - 2.5, v - 0.7], [w / 2 - 2.5, v + 0.7], [-w / 2 + 2.5, v + 0.7]].map(([u, vv]) => [x + u * c - vv * sn, y + u * sn + vv * c]);
        roads.push({ poly: strip, z: TOP_CORE - 0.07, tier: MEADOW, mat: mat === 'moss' ? 'olive' : 'forest' });
      }
    }
    props.push({ type: 'bench', tier: 1, at: [-20, 12] }, { type: 'bench', tier: 1, at: [18, -19] });
    const R = rng(hash('mainland-trees'));
    const trees = [];
    for (let k = 0; k < 220 && trees.length < 34; k++) {
      const t = R() * TAU, d = Math.sqrt(R()) * rc(t), x = Math.cos(t) * d, y = Math.sin(t) * d;
      const s = 0.65 + R() * 0.45, round = R() < 0.35;
      if (!free(x, y, 11) || trees.some((q) => Math.hypot(q[0] - x, q[1] - y) < 13)) continue;
      trees.push([x, y]);
      props.push({ type: 'tree', tier: 1, at: [x, y], s, round });
    }
    for (let k = 0, n = 0; k < 260 && n < 46; k++) {
      const t = R() * TAU, d = Math.sqrt(R()) * rc(t), x = Math.cos(t) * d, y = Math.sin(t) * d, s = 0.8 + R() * 0.6;
      if (!free(x, y, 5) || trees.some((q) => Math.hypot(q[0] - x, q[1] - y) < 7)) continue;
      props.push({ type: 'tuft', tier: 1, at: [x, y], s }); n++;
    }
  }
  const core = { tiers, props, roads, zones, r: (rc(0) + rc(Math.PI / 2) + rc(Math.PI) + rc(-Math.PI / 2)) / 4 };

  // ---------- the coast: one headland district per later project ----------
  const districts = coastal.map((p, c) => district(p, c, { rc, slots, spacing, ringR }));

  // how far the mainland reaches toward world angle t (for keeping other islands clear)
  const outline = [...coastPoly()];
  for (const d of districts) for (const [x, y] of d.tiers[0].poly) outline.push([d.at[0] + x, d.at[1] + y]);
  const reach = (t) => {
    let m = rc(t);
    for (const [x, y] of outline) {
      const a = Math.atan2(y, x), da = Math.abs(((a - t + Math.PI * 3) % TAU) - Math.PI);
      if (da < 0.6) m = Math.max(m, Math.hypot(x, y) * Math.cos(da));
    }
    return m;
  };
  const r = Math.max(...outline.map(([x, y]) => Math.hypot(x, y)));
  return { core, districts, r, reach, slots };
}

function district(p, c, { rc, slots, spacing, ringR }) {
  const ring = Math.floor(c / GROW.SLOTS), j = c % GROW.SLOTS, slot = ORDER[j];
  const t = slots[slot];
  const d = [Math.cos(t), Math.sin(t)]; // radial: the road and steps come straight off the core
  const R = rng(seedOf(p.name));
  const L = GROW.LOBE_L * (0.9 + R() * 0.18), Wd = Math.min(GROW.LOBE_W, spacing * 0.44) * (0.9 + R() * 0.14);
  const e = 2.0 + R() * 0.8, bend = (R() - 0.5) * 0.9, ph = [R() * TAU, R() * TAU];
  const kindRoll = R(), terraced = kindRoll < 0.4, jetty = kindRoll > 0.72;
  const twist = ring ? 0 : (R() - 0.5) * 0.7; // headlands lean a little, so the coast isn't a star
  const rC = rc(t);
  // the headland's own axis; ring 2+ continues the ring-1 headland straight out to sea
  const ax = [Math.cos(t + twist), Math.sin(t + twist)], q = [-ax[1], ax[0]];
  const out = GROW.LOBE_OUT + ring * GROW.RING_STEP;
  const at = [d[0] * rC + ax[0] * out, d[1] * rC + ax[1] * out];
  // local (u along the axis, v across) -> district-relative world; R0(r): radial point at distance r
  const W = ([u, v]) => [ax[0] * u + q[0] * v, ax[1] * u + q[1] * v];
  const R0 = (r) => [d[0] * r - at[0], d[1] * r - at[1]];
  const uOf = (r) => { const [x, y] = R0(r); return x * ax[0] + y * ax[1]; };
  // newer land is lower: bays sit a step below headlands, ring 2 lower again
  const top = 18 - (slot % 2) * 1.5 - ring * 3;
  const hB = 6.5, hS = 2, hM = top - hB - hS;
  const tiers = [
    T(lobe(L, Wd, e, bend, ph).map(W), hB, 'kraft', 'sand', { center: [0, 0] }),
    T(lobe(L, Wd, e, bend, ph, 24, 4).map(W), hS, 'moss', 'moss', { sheet: true, center: [0, 0] }),
    T(lobe(L, Wd, e, bend, ph, 24, 9).map(W), hM, 'kraftDark', 'meadow', { center: [0, 0] }),
  ];
  const props = [], roads = [];
  const fp = footprint(p);
  // the landmark sits out on the headland, past the core's coast
  const lu = 12, lv = bend * Wd * 0.12;
  const lm = W([lu, lv]);
  let lmTier = 1;
  if (terraced) {
    const TR = rng(seedOf(p.name) ^ 0x51ed27);
    const poly = ngonW(lm[0], lm[1], fp + 10, 11, TR, 0.06);
    tiers.push(T(poly, 4.5 + Math.floor(TR() * 3) * 1.5, 'moss', TR() < 0.5 ? 'moss' : 'olive', { base: 2, center: lm }));
    lmTier = 2;
  }
  props.push({ type: p.landmark, tier: lmTier, at: lm, label: p.label, slug: p.slug, seed: seedOf(p.name) });

  // the road: from the ring road across the core (drawn by this district, so it folds up with it),
  // down a short flight of steps at the core's meadow wall, out to the landmark
  const r0 = ringR(t), rWall = rC - GROW.MEADOW_INSET;
  const coreLane = [R0(r0), R0(rWall - 0.8)];
  roads.push({ pts: coreLane, z: TOP_CORE, tier: -1 });
  const stop = lu - fp - (terraced ? 12 : 5);
  const l0 = R0(rWall + 5.5), l2 = W([stop, lv]);
  const lane = curve(l0, l2, 0.06 * Math.sign(twist || 1), 6);
  if (ring === 0) {
    roads.push({ pts: lane, z: top, tier: 2 });
    const drop = TOP_CORE - top;
    props.push({ type: 'steps', tier: 1, at: R0(rWall + 1.6), rot: t, drop });
  } else {
    // ring 2+: the road runs along the older headland first (on its own, lower level here)
    roads.push({ pts: [W([uOf(rC + GROW.LOBE_OUT + (ring - 1) * GROW.RING_STEP + GROW.LOBE_L + 4), 0]), W([stop, lv])], z: top, tier: 2 });
  }
  const fpu = stop - 3, fpv = (lv >= 0 ? -1 : 1) * 9;
  props.push({ type: 'fingerpost', tier: 1, at: W([fpu, fpv]), rot: t + (fpv > 0 ? -0.5 : 0.5) });
  if (jetty) props.push({ type: 'dock', edge: { tier: 0, deg: ((t + (bend > 0 ? 0.55 : -0.55)) * 180) / Math.PI }, rot: t + (bend > 0 ? 0.55 : -0.55), len: 22, water: true });

  // trees and tufts, seeded per project, only on the part of the headland that's out at sea
  const TR = rng(seedOf(p.name) + 7);
  const meadow = tiers[2].poly, trees = [];
  const ok = (u, v, gap) => {
    const [x, y] = W([u, v]);
    const wx = at[0] + x, wy = at[1] + y, wt = Math.atan2(wy, wx);
    if (Math.hypot(wx, wy) < rc(wt) + 6) return false;               // hidden under the core
    if (ring && Math.hypot(wx, wy) < rC + GROW.LOBE_OUT + (ring - 1) * GROW.RING_STEP + GROW.LOBE_L + 6) return false; // under the older headland
    if (!inPoly([x, y], meadow) || polyDist([x, y], [...meadow, meadow[0]]) < 6) return false;
    if (Math.hypot(x - lm[0], y - lm[1]) < fp + (terraced ? 14 : 7) + gap * 0.3) return false;
    if (polyDist([x, y], lane) < gap) return false;
    if (Math.hypot(x - W([fpu, fpv])[0], y - W([fpu, fpv])[1]) < 7) return false;
    return !trees.some((tr) => Math.hypot(tr[0] - x, tr[1] - y) < 11);
  };
  for (let k = 0, n = 0; k < 40 && n < 3 + Math.floor(TR() * 3); k++) {
    const u = (TR() * 2 - 1) * L, v = (TR() * 2 - 1) * Wd, s = 0.6 + TR() * 0.4, round = TR() < 0.35;
    if (!ok(u, v, 8)) continue;
    const [x, y] = W([u, v]);
    trees.push([x, y]); n++;
    props.push({ type: 'tree', tier: 1, at: [x, y], s, round });
  }
  for (let k = 0, n = 0; k < 40 && n < 5; k++) {
    const u = (TR() * 2 - 1) * L, v = (TR() * 2 - 1) * Wd;
    if (!ok(u, v, 4)) continue;
    props.push({ type: 'tuft', tier: 1, at: W([u, v]), s: 0.8 + TR() * 0.6 }); n++;
  }

  // where it folds up from: the core's coast on its axis (relative to the district centre)
  const hr = ring ? rC + GROW.LOBE_OUT + (ring - 1) * GROW.RING_STEP + GROW.LOBE_L * 0.8 : rC;
  const hinge = R0(hr);
  return {
    id: 'district-' + p.slug, group: 'projects', generated: true, district: true,
    slug: p.slug, order: GROW.INLAND + c, ring, slot,
    at, r: (L + Wd) / 2 + 6, tiers, props, roads,
    zones: [{ slug: p.slug, poly: tiers[2].poly, z: top }],
    hinge: { p: hinge, n: ax },
  };
}
