// r2-14: Projects as the MAINLAND, grown in RINGS. Grown from the project list (projects.js).
// Pure data, no DOM.
//
//   growMainland(list, portrait)  ->  { core, districts, r, reach(theta), tags }
//
// The mainland is one round landmass that accretes like a tree: concentric bands, oldest in the
// middle, each later band a terrace step lower, out to the coast.
//   1. THE HEART (ring 0). The first 3 projects (the oldest; the list is oldest first) are raised
//      quarters on the heart, around a square with a signpost.
//   2. RINGS. Ring k holds 3(k+1) projects: 6, then 9, then 12 (so 30 projects fill four rings),
//      then 15... Each project in a ring is a SECTOR (a wedge of the band, one island definition,
//      so it folds up on its own). A new project adds its sector of the current outer ring: a
//      crescent of new land along the coast, tapering into the old coastline where its neighbours
//      aren't built yet. When a ring is full the next one begins.
//      Within a ring, sectors fill in triads (front first, then 120 degrees either side), so the
//      island stays round as it grows: 3 of 12 is a triangle, 6 of 12 a hexagon.
//   3. ROADS. Three avenues run from the square out through every ring (with steps at each
//      terrace wall); each ring has a ring road at the foot of the wall inside it, and every
//      district has a lane from that ring road to its landmark.
//   4. SEED. A district's details (landmark position within its sector, raised terrace, field,
//      jetty, trees) come from a PRNG seeded by the project's name (FNV-1a + mulberry32, r1-04).
//      Its place comes only from its index. Adding a project never moves the others (it only
//      removes a neighbour's taper where the two now meet).
//
// Shapes are drawn in a polar frame (nominal radius r, angle s; s grows clockwise on screen, and
// s = 90 deg is the front, at the bottom of the screen). P(r, s) maps it to world units (x, y on
// the sea, z up), relative to the mainland's centre. On a phone the outer rings stretch up the
// screen (an ellipse in the world), so the mainland is about as tall as wide.
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const GROW = {
  COAST: [120, 220, 304, 382], // coast (sand edge) of the heart and rings 1-3 (nominal radius)
  RING_W: 80,                  // rings 4+ (past 30 projects) add this much each
  CAP: (k) => (k ? 3 * (k + 1) : 3), // projects per ring: 3 (heart), 6, 9, 12, 15...
  TOP: [33, 27, 21, 15.5, 11.5, 10.5], // meadow top of each ring: each ring a terrace step lower
  BEACH: 7,                    // beach height (a little lower per ring, so old and new never z-fight)
  SHEET: 2,
  MEADOW_INSET: 12,
  SHEET_INSET: 5,
  UNDER: 10,                   // a ring's land reaches this far under the meadow inside it
  TAPER: 0.4,                  // a lone crescent tapers into the old coast over this share of a sector
  PHI: 60 * DEG,               // the avenues: PHI, PHI + 120, PHI + 240 (sector edges in every ring)
  STEP: 2.5 * DEG,             // outline sampling
  ASPECT_P: [0.76, 1.3],       // phone: the outer rings' stretch across / up the screen
  ROAD_W: 4.6,
};
const coastNom = (k) => (k < GROW.COAST.length ? GROW.COAST[k] : GROW.COAST[GROW.COAST.length - 1] + (k - GROW.COAST.length + 1) * GROW.RING_W);
const topOf = (k) => GROW.TOP[Math.min(k, GROW.TOP.length - 1)];
const beachOf = (k) => GROW.BEACH - 0.4 * Math.min(k, 4);
/** Where project #i (0-based) lives: ring k, position c within the ring. */
export function ringOf(i) {
  let k = 0, start = 0;
  while (i >= start + GROW.CAP(k)) { start += GROW.CAP(k); k++; }
  return { k, c: i - start, start };
}

/** How far each landmark reaches from its base (world units). */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 24, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 6, castle: 10, clockTower: 8, workshop: 13 };
const footprint = (p) => FOOTPRINT[p.landmark] ?? 12;

const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });
const U1 = [Math.SQRT1_2, -Math.SQRT1_2]; // world direction that runs across the screen
const U2 = [Math.SQRT1_2, Math.SQRT1_2];  // ... and down the screen (toward the viewer)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => ((a % TAU) + TAU) % TAU;
/** Signed angular difference a - b in (-PI, PI]. */
const adiff = (a, b) => { const d = wrap(a - b); return d > Math.PI ? d - TAU : d; };

function frame(portrait) {
  const [A, B] = portrait ? GROW.ASPECT_P : [1, 1];
  const W = rng(hash('mainland-rings'));
  const ph = Array.from({ length: 5 }, () => W() * TAU);
  const wob = (s) => 1 + 0.03 * Math.sin(3 * s + ph[0]) + 0.018 * Math.sin(5 * s + ph[1]) + 0.01 * Math.sin(8 * s + ph[2]);
  /** Coast of ring k at angle s (nominal radius): every ring follows the same wobble, like contours. */
  const coastR = (k, s) => coastNom(k) * wob(s) * (k ? 1 + 0.012 * Math.sin(7 * s + ph[3] + k * 1.7) : 1);
  const r0 = GROW.COAST[0], r1 = GROW.COAST[GROW.COAST.length - 1];
  const asp = (r) => { const u = clamp((r - r0) / (r1 - r0), 0, 1); return [1 + (A - 1) * u, 1 + (B - 1) * u]; };
  const P = (r, s) => {
    const [a, b] = asp(r), u = a * r * Math.cos(s), v = b * r * Math.sin(s);
    return [u * U1[0] + v * U2[0], u * U1[1] + v * U2[1]];
  };
  /** World unit vectors at (r, s): outward (radial) and clockwise (tangent). */
  const dirs = (r, s) => {
    const p = P(r, s), q = P(r + 1, s), t = P(r, s + 0.002);
    const o = [q[0] - p[0], q[1] - p[1]], lo = Math.hypot(...o);
    const c = [t[0] - p[0], t[1] - p[1]], lc = Math.hypot(...c);
    return { out: [o[0] / lo, o[1] / lo], cw: [c[0] / lc, c[1] / lc] };
  };
  return { P, coastR, dirs };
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
/** A rotated rectangle (field) around (x, y), u along `rot`. */
const rect = (x, y, w, h, rot) => {
  const c = Math.cos(rot), sn = Math.sin(rot);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]);
};

/** Fill order within a ring of n sectors (n = 3m): triads, spread out (front first). */
function ringOrder(n, PHI) {
  const D = TAU / n, m = n / 3;
  let s0 = 0, best = Infinity;
  for (let j = 0; j < n; j++) { const d = Math.abs(adiff(PHI + (j + 0.5) * D, Math.PI / 2)); if (d < best - 1e-9) { best = d; s0 = j; } }
  // spread the triads: greedy max-min distance on a circle of m (0, 2, 1, 3 for m = 4)
  const seq = [0];
  while (seq.length < m) {
    let pick = -1, pd = -1;
    for (let r = 0; r < m; r++) {
      if (seq.includes(r)) continue;
      const d = Math.min(...seq.map((q) => Math.min(Math.abs(q - r), m - Math.abs(q - r))));
      if (d > pd) { pd = d; pick = r; }
    }
    seq.push(pick);
  }
  const out = [];
  for (const r of seq) for (let i = 0; i < 3; i++) out.push((s0 + r + i * m) % n);
  return out;
}

/**
 * Grow the mainland for a project list (oldest first).
 * core: the heart (an island definition with explicit polygons, props, roads, zones). It also
 *       carries the whole mainland's coast for the foam and the sea shadow (`foam`).
 * districts: one island definition per ring project, each with `at` (its centre relative to the
 *       mainland's) and polygons relative to that centre, plus `hinge` for the fold-up
 * tags: the ring markers (world position relative to the centre, text)
 */
export function growMainland(list, portrait = false) {
  const F = frame(portrait);
  const { P, coastR, dirs } = F;
  const N = list.length;
  const outer = N ? ringOf(N - 1).k : 0; // the outermost ring with land
  const filled = []; // per ring: the set of built sectors
  for (let k = 1; k <= outer; k++) {
    const n = GROW.CAP(k), ord = ringOrder(n, GROW.PHI), have = Math.min(n, N - sumCap(k));
    filled[k] = new Set(ord.slice(0, Math.max(0, have)));
  }
  function sumCap(k) { let s = 0; for (let q = 0; q < k; q++) s += GROW.CAP(q); return s; }

  // ---------- the heart ----------
  const heart = buildHeart(list.slice(0, GROW.CAP(0)), F);

  // ---------- the rings: one sector district per later project ----------
  const sectors = []; // { k, j, t0, t1, coast(s) } for the outline
  const districts = [];
  for (let i = GROW.CAP(0); i < N; i++) {
    const { k, c } = ringOf(i);
    const n = GROW.CAP(k), j = ringOrder(n, GROW.PHI)[c];
    const d = district(list[i], i, k, j, filled[k], F);
    districts.push(d);
    sectors.push(d.sector);
  }

  // the coast of the whole mainland, as a radius at angle s (the land is star-shaped)
  const fullRings = (() => { let k = 0; while (k < outer && filled[k + 1] && filled[k + 1].size === GROW.CAP(k + 1)) k++; return k; })();
  const outlineR = (s) => {
    let r = coastR(fullRings, s);
    for (const sc of sectors) {
      if (sc.k <= fullRings) continue;
      const a = adiff(s, sc.t0);
      if (a >= -1e-9 && a <= wrap(sc.t1 - sc.t0) + 1e-9) r = Math.max(r, sc.coast(sc.t0 + a));
    }
    return r;
  };
  const ringAt = (s) => {
    let k = fullRings;
    for (const sc of sectors) if (sc.k > k) { const a = adiff(s, sc.t0); if (a >= 0 && a <= wrap(sc.t1 - sc.t0) && sc.ef(sc.t0 + a) > 0.5) k = sc.k; }
    return k;
  };
  const NF = 192, foam = [], foamH = [];
  for (let i = 0; i < NF; i++) {
    const s = (i / NF) * TAU;
    foam.push(P(outlineR(s), s));
    foamH.push(topOf(ringAt(s)));
  }
  heart.foam = foam; heart.foamH = foamH;

  // ring markers: on each ring's wall, beside the avenue that runs down to the front right
  const tags = [];
  const sT = GROW.PHI - 5 * DEG;
  for (let k = 0; k <= outer; k++) {
    const complete = k === 0 || (filled[k] && filled[k].size === GROW.CAP(k));
    const present = complete || outlineR(sT) >= coastR(k, sT) - 2;
    if (!present) continue;
    const from = sumCap(k) + 1, to = Math.min(N, sumCap(k) + GROW.CAP(k));
    if (from > N) continue;
    const isOuter = k === outer || !(filled[k + 1] && outlineR(sT) >= coastR(k + 1, sT) - 2);
    const zLo = isOuter ? beachOf(k) + GROW.SHEET : topOf(k + 1), zHi = topOf(k);
    const [x, y] = P(coastR(k, sT) - GROW.MEADOW_INSET + 0.5, sT);
    tags.push({ k, at: [x, y, (zLo + zHi) / 2], text: `${roman(k + 1)} · ${from === to ? from : `${from}–${to}`}`, dev: `RING_${k} · ${from}-${to}`, complete });
  }

  // how far the mainland reaches toward world angle t (for keeping other islands clear)
  const reach = (t) => {
    let m = 0;
    for (const [x, y] of foam) {
      const a = Math.atan2(y, x), da = Math.abs(adiff(a, t));
      if (da < 0.6) m = Math.max(m, Math.hypot(x, y) * Math.cos(da));
    }
    return m;
  };
  const r = Math.max(...foam.map(([x, y]) => Math.hypot(x, y)));
  return { core: heart, districts, r, reach, tags, rings: outer };
}
const roman = (n) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n - 1] || String(n);

/** The outline of a sector: outer(s) forward, inner(s) back (counter-clockwise in the world). */
function sectorPoly(F, outer, inner, t0, t1) {
  const n = Math.max(3, Math.ceil((t1 - t0) / GROW.STEP));
  const pts = [];
  for (let i = 0; i <= n; i++) { const s = t0 + ((t1 - t0) * i) / n; pts.push(F.P(outer(s), s)); }
  for (let i = n; i >= 0; i--) { const s = t0 + ((t1 - t0) * i) / n; pts.push(F.P(inner(s), s)); }
  return pts;
}

/** The avenue's centre line at angle a, from radius ra to rb: the radial line, moved half a road
 *  width clockwise, so it runs along the edge of the sector that starts at a. */
function avenue(F, a, ra, rb, n = 6) {
  const off = GROW.ROAD_W / 2 + 0.6;
  return Array.from({ length: n + 1 }, (_, i) => {
    const r = ra + ((rb - ra) * i) / n, p = F.P(r, a), { cw } = F.dirs(r, a);
    return [p[0] + cw[0] * off, p[1] + cw[1] * off];
  });
}

function buildHeart(inland, F) {
  const { P, coastR } = F;
  const N = 84;
  const coastPoly = (inset) => Array.from({ length: N }, (_, i) => { const s = (i / N) * TAU; return P(coastR(0, s) - inset, s); });
  const hB = beachOf(0), hS = GROW.SHEET, top0 = topOf(0);
  const tiers = [
    T(coastPoly(0), hB, 'kraft', 'sand'),
    T(coastPoly(GROW.SHEET_INSET), hS, 'moss', 'moss', { sheet: true }),
    T(coastPoly(GROW.MEADOW_INSET), top0 - hB - hS, 'kraftDark', 'meadow'),
  ];
  const MEADOW = 2;
  const props = [], roads = [], zones = [];
  roads.push({ poly: ngonW(0, 0, 17, 14, rng(hash('square'))), z: top0, tier: MEADOW, mat: 'sand' });
  props.push({ type: 'signpost', tier: 1, at: [2, -3] });
  const reserved = [];
  // the three avenues, from the square out to the heart's edge
  for (let i = 0; i < 3; i++) {
    const a = GROW.PHI + (i * TAU) / 3;
    const av = avenue(F, a, 15, coastR(0, a) - GROW.MEADOW_INSET - 3, 5);
    roads.push({ pts: av, z: top0, tier: MEADOW });
    reserved.push(av);
  }
  // the oldest three: raised quarters between the avenues (front first)
  const spots = [GROW.PHI + 60 * DEG, GROW.PHI + 300 * DEG, GROW.PHI + 180 * DEG];
  const realOf = { 0: 0, [MEADOW]: 1 };
  const plateaus = [];
  inland.forEach((p, i) => {
    const s = spots[i], W = rng(seedOf(p.name) ^ 0x9e3779b9);
    const fp = footprint(p), pr = fp + 11;
    const edge = coastR(0, s) - GROW.MEADOW_INSET;
    const d = clamp(edge - pr - 5, 17 + pr + 4, 70);
    const [x, y] = P(d, s);
    const poly = ngonW(x, y, pr, 13, W);
    const h = 6 + Math.floor(W() * 3) * 1.5;
    tiers.push(T(poly, h, 'moss', W() < 0.5 ? 'moss' : 'olive', { base: MEADOW, center: [x, y] }));
    const real = Object.keys(realOf).length;
    realOf[tiers.length - 1] = real;
    plateaus.push({ x, y, pr });
    props.push({ type: p.landmark, tier: real, at: [x, y], label: p.label, slug: p.slug, seed: seedOf(p.name) });
    zones.push({ slug: p.slug, poly, z: top0 + h, ring: 0 });
    const ux = x / Math.hypot(x, y), uy = y / Math.hypot(x, y), end = Math.hypot(x, y) - pr - 1.5;
    const lane = curve([ux * 15, uy * 15], [ux * end, uy * end], (i % 2 ? -1 : 1) * 0.1, 5);
    roads.push({ pts: lane, z: top0, tier: MEADOW });
    reserved.push(lane);
    const R = rng(seedOf(p.name) + 7);
    for (let k = 0, n = 1 + Math.floor(R() * 2); k < n; k++) {
      const a = R() * TAU, dd = fp + 4 + R() * Math.max(1, pr - fp - 8);
      props.push({ type: 'tree', tier: real, at: [x + Math.cos(a) * dd, y + Math.sin(a) * dd], s: 0.5 + R() * 0.2, round: R() < 0.4 });
    }
  });
  // trees and tufts on the heart, from fixed seeds (never depend on the project count)
  const free = (x, y, gap) => {
    const d = Math.hypot(x, y);
    if (d < 26 || !inPoly([x, y], tiers[2].poly) || polyDist([x, y], [...tiers[2].poly, tiers[2].poly[0]]) < 7) return false;
    for (const q of plateaus) if (Math.hypot(x - q.x, y - q.y) < q.pr + gap * 0.6) return false;
    for (const pl of reserved) if (polyDist([x, y], pl) < gap) return false;
    return true;
  };
  props.push({ type: 'bench', tier: 1, at: [-20, 12] }, { type: 'bench', tier: 1, at: [18, -19] });
  const R = rng(hash('heart-trees')), trees = [];
  for (let k = 0; k < 160 && trees.length < 12; k++) {
    const s = R() * TAU, d = (0.25 + Math.sqrt(R()) * 0.75) * coastR(0, s), [x, y] = P(d, s);
    if (!free(x, y, 10) || trees.some((q) => Math.hypot(q[0] - x, q[1] - y) < 13)) continue;
    trees.push([x, y]);
    props.push({ type: 'tree', tier: 1, at: [x, y], s: 0.65 + R() * 0.4, round: R() < 0.35 });
  }
  for (let k = 0, n = 0; k < 160 && n < 18; k++) {
    const s = R() * TAU, d = Math.sqrt(R()) * coastR(0, s), [x, y] = P(d, s);
    if (!free(x, y, 5) || trees.some((q) => Math.hypot(q[0] - x, q[1] - y) < 7)) continue;
    props.push({ type: 'tuft', tier: 1, at: [x, y], s: 0.8 + R() * 0.6 }); n++;
  }
  return { tiers, props, roads, zones, r: GROW.COAST[0] };
}

function district(p, index, k, j, filled, F) {
  const { P, coastR, dirs } = F;
  const n = GROW.CAP(k), D = TAU / n, a0 = GROW.PHI + j * D, a1 = a0 + D, mid = (a0 + a1) / 2;
  const openL = !filled.has((j - 1 + n) % n), openR = !filled.has((j + 1) % n);
  const w = GROW.TAPER * D;
  const t0 = a0 - (openL ? w : 0), t1 = a1 + (openR ? w : 0);
  const prof = (u) => 0.5 + 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));
  const ef = (s) => (s < a0 ? prof((a0 - s) / w) : s > a1 ? prof((s - a1) / w) : 1);
  const cIn = (s) => coastR(k - 1, s), cOut = (s) => coastR(k, s);
  // the coast: the old coast (tucked in a little) at a lone crescent's tips, this ring's in the middle
  const coast = (s) => cIn(s) - 2 + (cOut(s) - cIn(s) + 2) * ef(s);
  const wall = (s) => cIn(s) - GROW.MEADOW_INSET;     // the foot of the terrace wall inside
  const inner = (s) => wall(s) - GROW.UNDER;           // the land reaches under it
  const hB = beachOf(k), hS = GROW.SHEET, top = topOf(k);

  const R = rng(seedOf(p.name));
  const fp = footprint(p);
  const sL = mid + (R() - 0.5) * 0.18 * D;
  const fL = 0.5 + R() * 0.12;
  const rL = wall(sL) + fL * (cOut(sL) - GROW.MEADOW_INSET - wall(sL));
  const lm = P(rL, sL);
  const at = lm; // the district's own centre is its landmark
  const rel = ([x, y]) => [x - at[0], y - at[1]];
  const kindRoll = R(), terraced = kindRoll < 0.42, jetty = kindRoll > 0.7;
  const fieldRoll = R();

  const tiers = [
    T(sectorPoly(F, coast, inner, t0, t1).map(rel), hB, 'kraft', 'sand', { center: [0, 0] }),
    T(sectorPoly(F, (s) => coast(s) - GROW.SHEET_INSET, inner, t0, t1).map(rel), hS, 'moss', 'moss', { sheet: true, center: [0, 0] }),
    T(sectorPoly(F, (s) => coast(s) - GROW.MEADOW_INSET, inner, t0, t1).map(rel), top - hB - hS, 'kraftDark', 'meadow', { center: [0, 0] }),
  ];
  const meadowW = sectorPoly(F, (s) => coast(s) - GROW.MEADOW_INSET, inner, t0, t1); // world, for tests
  const props = [], roads = [], reserved = [];
  let lmTier = 1;
  if (terraced) {
    const TR = rng(seedOf(p.name) ^ 0x51ed27);
    const poly = ngonW(0, 0, fp + 9, 11, TR, 0.06);
    tiers.push(T(poly, 4 + Math.floor(TR() * 3) * 1.5, 'moss', TR() < 0.5 ? 'moss' : 'olive', { base: 2, center: [0, 0] }));
    lmTier = 2;
  }
  props.push({ type: p.landmark, tier: lmTier, at: [0, 0], label: p.label, slug: p.slug, seed: seedOf(p.name) });

  // the ring road at the foot of the wall inside, along this sector
  const rr = (s) => wall(s) + 6;
  const ringRoad = [];
  for (let i = 0, m = Math.max(3, Math.ceil(D / GROW.STEP)); i <= m; i++) { const s = a0 + (D * i) / m; ringRoad.push(P(rr(s), s)); }
  roads.push({ pts: ringRoad.map(rel), z: top, tier: 2 });
  reserved.push(ringRoad);
  // an avenue, if this sector starts at one: steps up the wall, then out to the coast
  const isAvenue = j % (n / 3) === 0;
  if (isAvenue) {
    const av = avenue(F, a0, wall(a0) + 1, cOut(a0) - GROW.MEADOW_INSET - 3, 6);
    roads.push({ pts: av.map(rel), z: top, tier: 2 });
    reserved.push(av);
    const { out } = dirs(wall(a0) + 1.6, a0);
    props.push({ type: 'steps', tier: 1, at: rel(av[0]).map((v, q) => v + out[q] * 0.6), rot: Math.atan2(out[1], out[0]), drop: topOf(k - 1) - top });
  }
  // the district's lane: from the ring road out to its landmark
  const stop = rL - fp - (terraced ? 12 : 6);
  const lane = curve(P(rr(sL), sL), P(stop, sL), (R() - 0.5) * 0.16, 5);
  roads.push({ pts: lane.map(rel), z: top, tier: 2 });
  reserved.push(lane);
  const side = R() < 0.5 ? -1 : 1;
  const fpAt = (() => { const { cw } = dirs(rr(sL) + 9, sL), q = P(rr(sL) + 9, sL); return [q[0] + cw[0] * 7 * side, q[1] + cw[1] * 7 * side]; })();
  const { out: outL } = dirs(rL, sL);
  props.push({ type: 'fingerpost', tier: 1, at: rel(fpAt), rot: Math.atan2(outL[1], outL[0]) + (side > 0 ? -0.5 : 0.5) });

  // open ground: is (x, y) (world) on this sector's meadow, clear of the landmark, roads and steps?
  const clear = (x, y, gap) => {
    if (!inPoly([x, y], meadowW) || polyDist([x, y], [...meadowW, meadowW[0]]) < 6) return false;
    if (Math.hypot(x - lm[0], y - lm[1]) < fp + (terraced ? 13 : 7) + gap * 0.4) return false;
    if (Math.hypot(x - fpAt[0], y - fpAt[1]) < 6 + gap * 0.3) return false;
    for (const pl of reserved) if (polyDist([x, y], pl) < gap) return false;
    return true;
  };
  // a field, on about half the plots: a flat card patch with furrows, laid along the ring
  const fields = [];
  if (fieldRoll < 0.55) {
    for (let tries = 0; tries < 30 && !fields.length; tries++) {
      const s = mid + (R() < 0.5 ? -1 : 1) * (0.22 + R() * 0.16) * D, f = 0.3 + R() * 0.45;
      const r = wall(s) + f * (cOut(s) - GROW.MEADOW_INSET - wall(s));
      const [x, y] = P(r, s), { cw } = dirs(r, s);
      const fw = 20 + R() * 12, fh = 13 + R() * 7, rot = Math.atan2(cw[1], cw[0]) + (R() - 0.5) * 0.3;
      const corners = rect(x, y, fw, fh, rot);
      if (!corners.every(([cx, cy]) => clear(cx, cy, 5)) || !clear(x, y, 5)) continue;
      fields.push(rect(x, y, fw + 10, fh + 10, rot));
      const mat = R() < 0.6 ? 'moss' : 'olive';
      roads.push({ poly: corners.map(rel), z: top - 0.14, tier: 2, mat });
      const nf = 3 + Math.floor(R() * 2), c = Math.cos(rot), sn = Math.sin(rot);
      for (let i = 1; i <= nf; i++) {
        const v = -fh / 2 + (fh * i) / (nf + 1);
        const strip = [[-fw / 2 + 2.5, v - 0.7], [fw / 2 - 2.5, v - 0.7], [fw / 2 - 2.5, v + 0.7], [-fw / 2 + 2.5, v + 0.7]].map(([u, vv]) => [x + u * c - vv * sn, y + u * sn + vv * c]);
        roads.push({ poly: strip.map(rel), z: top - 0.07, tier: 2, mat: mat === 'moss' ? 'olive' : 'forest' });
      }
    }
  }
  // trees and tufts, seeded per project
  const TR = rng(seedOf(p.name) + 7), trees = [];
  const ok = (x, y, gap) => clear(x, y, gap) && !fields.some((f) => inPoly([x, y], f)) && !trees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 11);
  const sample = () => { const s = a0 + (0.04 + TR() * 0.92) * D, f = 0.08 + TR() * 0.9; return P(wall(s) + f * (cOut(s) - GROW.MEADOW_INSET - wall(s)), s); };
  for (let q = 0, m = 0, want = 3 + Math.floor(TR() * 4); q < 60 && m < want; q++) {
    const [x, y] = sample(), s = 0.6 + TR() * 0.4, round = TR() < 0.35;
    if (!ok(x, y, 8)) continue;
    trees.push([x, y]); m++;
    props.push({ type: 'tree', tier: 1, at: rel([x, y]), s, round });
  }
  for (let q = 0, m = 0; q < 50 && m < 6; q++) {
    const [x, y] = sample();
    if (!ok(x, y, 4)) continue;
    props.push({ type: 'tuft', tier: 1, at: rel([x, y]), s: 0.8 + TR() * 0.6 }); m++;
  }
  // a jetty on some plots: buried under the next ring when it comes
  if (jetty) {
    const sd = mid + (R() - 0.5) * 0.5 * D;
    if (ef(sd) > 0.99) {
      const q = P(cOut(sd) - 5, sd), { out } = dirs(cOut(sd), sd);
      props.push({ type: 'dock', at: rel(q), rot: Math.atan2(out[1], out[0]), len: 22, water: true });
    }
  }

  // tap zone: the meadow; the land inside (the wall and up) covers its inner edge
  const N = 96, cover = Array.from({ length: N }, (_, i) => { const s = (i / N) * TAU; return rel(P(wall(s), s)); });
  // the fold-up hinge: where the sector meets the wall, folding outward
  const { out: hn } = dirs(wall(mid), mid);
  const hinge = rel(P(wall(mid), mid));
  const ext = Math.max(...tiers[0].poly.map(([x, y]) => Math.hypot(x, y)));
  return {
    id: 'district-' + p.slug, group: 'projects', generated: true, district: true, noWater: true,
    slug: p.slug, order: index, ring: k, slot: j,
    at, r: ext, tiers, props, roads,
    zones: [{ slug: p.slug, poly: tiers[2].poly, z: top, ring: k, cover, coverZ: topOf(k - 1) }],
    casts: [{ tier: 2, poly: cover, h: topOf(k - 1) }], // the wall inside throws its shadow on this meadow
    hinge: { p: hinge, n: hn },
    sector: { k, t0, t1, coast, ef },
  };
}
