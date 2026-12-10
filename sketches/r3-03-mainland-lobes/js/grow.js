// r3-03: the Projects MAINLAND, grown in LOBES. Pure data, no DOM.
//
//   growMainland(list, { seed, portrait, riseFrom, buildSlug })
//     -> { tiers, props, roads, plots, coast, foam, boatPath, r, rise, lobes, capacity, seed }
//
// The land is a FIELD, not a list of polygons: f(x, y) < 0 on land, > 0 at sea, roughly the
// distance to the coast. It is the smooth union (polynomial smin) of a few seeded shapes plus a
// fixed, seeded coast wobble (two octaves of value noise). Every card layer is a level set of it:
//   beach (sand)  f = 0      moss sheet  f = -5      meadow  f = -12
// so the tiers stay nested and continuous however the outline grows, and a lobe never leaves a seam.
// The outlines come from marching squares on a fixed world grid (G units), simplified between
// anchor vertices that depend only on the grid, so land that didn't change keeps its exact outline.
//
// How it grows:
//   1. START. A seeded cluster of 3-4 overlapping ellipses (never one round blob), sized until 12
//      plots fit, spaced well apart (best-candidate sampling).
//   2. PLOTS. Projects take plots in list order, each on an EMPTY plot picked by a hash of its name
//      and the island seed (not the next one in line), so the map shows no chronology.
//   3. LOBES. When fewer than MIN_FREE plots are left empty, a batch of 5-7 plots arrives on a new
//      LOBE of land: a fat peninsula, a bulge, or a hooked arm that makes a cove. Where it attaches
//      (any coast point, weighted to keep the island compact and to grow along the screen's long
//      axis), its kind, size and bend all come from the seed. A lobe is rejected and re-rolled if it
//      would enclose a lagoon or pinch a tier into two pieces, and it is enlarged until its batch fits.
//      The union only ever ADDS land, so nothing that was there moves: plots, projects, trees and
//      coast away from the junction stay put; only the crease where the lobe meets the old coast
//      fills in (a soft cove-like fillet, K units wide).
//   4. DRESSING. Built plots get a card pad, their landmark, a tree or two. Empty plots are surveyed
//      and used meanwhile (stakes and string, a wildflower meadow, allotments, an orchard, hay), one
//      has a tower crane. Footpaths join each plot to its nearest earlier neighbour (never across
//      water or through another plot). Trees and grass tufts grow on a fixed world lattice, so they
//      never reshuffle either.
//
// Coordinates: world units (x, y on the sea, z up), relative to the mainland's centre.
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

export const GROW = {
  G: 10,               // field grid spacing (world units)
  EXT: 1250,           // grid half-extent
  START: 12,           // plots on the starting island
  MIN_FREE: 3,         // a lobe arrives as soon as fewer than this many plots are empty
  BATCH: [5, 7],       // plots per lobe (seeded, inclusive)
  SPACING: 90,         // minimum distance between plot centres (room to breathe)
  INSET: 40,           // a plot centre sits at least this far inside the coast
  K: 48,               // smooth-union width: how softly a lobe merges into the old coast
  SHEET: -5, MEADOW: -12,
  H: [8, 2.5, 11],     // beach, moss sheet, meadow heights -> meadow top 21.5
  PAD_H: 2.5,          // a built plot is a raised card pad
  NOISE: [[118, 9], [47, 3.6]], // coast wobble: [wavelength, amplitude]
  SIMPLIFY: 0.85,      // outline simplification tolerance
};
const TAU = Math.PI * 2;
const TOP = GROW.H[0] + GROW.H[1] + GROW.H[2];
export const MEADOW_TOP = TOP;

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** How far each landmark reaches from its base (world units). */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 22, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 6, castle: 10, clockTower: 8, workshop: 13 };

// ======================================================================
//  the field
// ======================================================================
function makeNoise(seed) {
  const h = (i, j, o) => {
    let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul((seed + o * 1013) | 0, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1103515245);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  };
  const vn = (x, y, o) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    return lerp(lerp(h(i, j, o), h(i + 1, j, o), su), lerp(h(i, j + 1, o), h(i + 1, j + 1, o), su), sv);
  };
  return (x, y) => GROW.NOISE.reduce((a, [wl, amp], k) => a + amp * (vn(x / wl + 17.3 * k, y / wl - 5.1 * k, k) * 2 - 1), 0);
}

/** A shape's signed distance (approximate): ellipses and tapered capsules along a polyline. */
function ellipse(cx, cy, a, b, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return { bb: [cx - Math.max(a, b), cy - Math.max(a, b), cx + Math.max(a, b), cy + Math.max(a, b)], f(x, y) {
    const dx = x - cx, dy = y - cy, u = dx * c + dy * s, v = -dx * s + dy * c;
    const k0 = Math.hypot(u / a, v / b), k1 = Math.hypot(u / (a * a), v / (b * b));
    return k0 < 1e-6 ? -Math.min(a, b) : (k0 * (k0 - 1)) / k1;
  } };
}
function capsule(pts, radii) {
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  pts.forEach(([x, y], i) => { const r = radii[i]; bb[0] = Math.min(bb[0], x - r); bb[1] = Math.min(bb[1], y - r); bb[2] = Math.max(bb[2], x + r); bb[3] = Math.max(bb[3], y + r); });
  return { bb, f(x, y) {
    let d = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1);
      d = Math.min(d, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) - lerp(radii[i], radii[i + 1], t));
    }
    return d;
  } };
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

class Field {
  constructor(seed) {
    const { G, EXT } = GROW;
    this.n = Math.round((2 * EXT) / G) + 1;
    this.base = new Float32Array(this.n * this.n).fill(1e4);
    this.noise = new Float32Array(this.n * this.n);
    const nz = makeNoise(seed);
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) this.noise[j * this.n + i] = nz(-EXT + i * G, -EXT + j * G);
    this.nz = nz;
    this.comps = [];
  }
  clone() { const f = Object.create(Field.prototype); Object.assign(f, this); f.base = this.base.slice(); f.comps = this.comps.slice(); return f; }
  /** Union a shape in (only the grid points it can reach are touched). */
  add(comp) {
    const { G, EXT, K } = GROW, n = this.n;
    const i0 = clamp(Math.floor((comp.bb[0] - K + EXT) / G) - 2, 0, n - 1), i1 = clamp(Math.ceil((comp.bb[2] + K + EXT) / G) + 2, 0, n - 1);
    const j0 = clamp(Math.floor((comp.bb[1] - K + EXT) / G) - 2, 0, n - 1), j1 = clamp(Math.ceil((comp.bb[3] + K + EXT) / G) + 2, 0, n - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i;
      this.base[k] = smin(this.base[k], comp.f(-EXT + i * G, -EXT + j * G), K);
    }
    this.comps.push(comp);
  }
  /** f at a grid point / anywhere (bilinear). */
  at(k) { return this.base[k] + this.noise[k]; }
  sample(x, y) {
    const { G, EXT } = GROW, n = this.n;
    const fx = (x + EXT) / G, fy = (y + EXT) / G, i = Math.floor(fx), j = Math.floor(fy);
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 1e4;
    const u = fx - i, v = fy - j, k = j * n + i;
    return lerp(lerp(this.at(k), this.at(k + 1), u), lerp(this.at(k + n), this.at(k + n + 1), u), v);
  }
}

// ---------- marching squares -> loops ----------
// Edge ids: horizontal edge from grid point (i, j) to (i+1, j) is 2(j n + i); vertical (i, j)-(i, j+1) is 2(j n + i) + 1.
const PAIRS = [null, [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], null, [[0, 2]], [[3, 2]], [[2, 3]], [[0, 2]], null, [[1, 2]], [[1, 3]], [[0, 1]], [[3, 0]], null];
function contour(F, level) {
  const { G, EXT } = GROW, n = F.n;
  const adj = new Map();
  const link = (a, b) => { let l = adj.get(a); if (!l) adj.set(a, (l = [])); l.push(b); };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const k = j * n + i;
    const v0 = F.at(k) - level, v1 = F.at(k + 1) - level, v2 = F.at(k + n + 1) - level, v3 = F.at(k + n) - level;
    const code = (v0 < 0 ? 1 : 0) | (v1 < 0 ? 2 : 0) | (v2 < 0 ? 4 : 0) | (v3 < 0 ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const e = [2 * k, 2 * (k + 1) + 1, 2 * (k + n), 2 * k + 1]; // bottom, right, top, left
    let pairs = PAIRS[code];
    if (!pairs) {
      const centreIn = (v0 + v1 + v2 + v3) / 4 < 0;
      if (code === 5) pairs = centreIn ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
      else pairs = centreIn ? [[3, 0], [1, 2]] : [[0, 1], [2, 3]];
    }
    for (const [a, b] of pairs) { link(e[a], e[b]); link(e[b], e[a]); }
  }
  const point = (id) => {
    const k = id >> 1, i = k % n, j = (k - i) / n;
    const vert = id & 1, k2 = vert ? k + n : k + 1;
    const a = F.at(k) - level, b = F.at(k2) - level, t = clamp(a / (a - b), 0, 1);
    const x = -EXT + i * G, y = -EXT + j * G;
    return vert ? [x, y + t * G] : [x + t * G, y];
  };
  const seen = new Set(), loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const ids = [];
    let prev = -1, cur = start, guard = 0;
    while (guard++ < 200000) {
      seen.add(cur); ids.push(cur);
      const nb = adj.get(cur);
      let next = nb[0] !== prev ? nb[0] : nb[1];
      if (next === undefined) next = nb[0];
      prev = cur; cur = next;
      if (cur === start || seen.has(cur)) break;
    }
    if (ids.length >= 3) loops.push(ids.map((id) => ({ id, p: point(id) })));
  }
  return loops;
}
const area = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1);
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
/** Douglas-Peucker between ANCHOR vertices (picked by grid edge id, so the choice is local and
 *  stable): an unchanged stretch of coast simplifies to exactly the same vertices. */
function simplify(loop, tol) {
  const N = loop.length;
  const isAnchor = (id) => ((Math.imul(id, 2654435761) >>> 0) % 5) === 0;
  let anchors = [];
  for (let i = 0; i < N; i++) if (isAnchor(loop[i].id)) anchors.push(i);
  if (anchors.length < 3) anchors = [0, Math.floor(N / 3), Math.floor((2 * N) / 3)];
  const keep = new Uint8Array(N);
  const dp = (i0, i1) => { // i1 may wrap past N
    if (i1 - i0 < 2) return;
    const a = loop[i0 % N].p, b = loop[i1 % N].p;
    let best = -1, bd = tol;
    for (let i = i0 + 1; i < i1; i++) { const d = segDist(loop[i % N].p, a, b); if (d > bd) { bd = d; best = i; } }
    if (best < 0) return;
    keep[best % N] = 1;
    dp(i0, best); dp(best, i1);
  };
  for (let k = 0; k < anchors.length; k++) {
    const i0 = anchors[k], i1 = k + 1 < anchors.length ? anchors[k + 1] : anchors[0] + N;
    keep[i0] = 1;
    dp(i0, i1);
  }
  // drop vertices that crowd the kept one before them (marching squares near a grid corner)
  const out = [];
  for (let i = 0; i < N; i++) {
    if (!keep[i]) continue;
    const p = loop[i].p;
    if (out.length && Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) < 2.2) continue;
    out.push(p);
  }
  if (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 2.2) out.pop();
  return out;
}
/** The outline at a level, or null if it isn't exactly one loop (a lagoon, or a tier pinched in two). */
function outline(F, level, { tol = GROW.SIMPLIFY, allowMany = false } = {}) {
  const loops = contour(F, level);
  if (!loops.length) return null;
  if (loops.length > 1 && !allowMany) return null;
  let L = loops[0];
  if (allowMany) for (const l of loops) if (l.length > L.length) L = l;
  let poly = simplify(L, tol);
  if (area(poly) < 0) poly.reverse(); // CCW, like r3-01's outlines (build.js picks the walls by it)
  return poly;
}

/** Narrow water: a morphological closing of the land (grow it by R, shrink it back) inside `box`.
 *  Sea cells the closing fills are inlets or channels narrower than about 2R: a lobe that makes one
 *  (a crack between two arms) is rejected, so coves stay open and believable. */
function narrowWater(F, box, R = 3) {
  const { G, EXT } = GROW, n = F.n;
  const i0 = clamp(Math.floor((box[0] + EXT) / G) - R * 2, R, n - 1 - R), i1 = clamp(Math.ceil((box[2] + EXT) / G) + R * 2, R, n - 1 - R);
  const j0 = clamp(Math.floor((box[1] + EXT) / G) - R * 2, R, n - 1 - R), j1 = clamp(Math.ceil((box[3] + EXT) / G) + R * 2, R, n - 1 - R);
  const W = i1 - i0 + 1, H = j1 - j0 + 1;
  const land = new Uint8Array(W * H), dil = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) land[j * W + i] = F.at((j + j0) * n + i + i0) < 0 ? 1 : 0;
  const disc = [];
  for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) if (di * di + dj * dj <= R * R) disc.push([di, dj]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let v = 0;
    for (const [di, dj] of disc) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < W && b < H && land[b * W + a]) { v = 1; break; } }
    dil[j * W + i] = v;
  }
  let filled = 0;
  for (let j = R; j < H - R; j++) for (let i = R; i < W - R; i++) {
    if (land[j * W + i]) continue;
    let all = 1;
    for (const [di, dj] of disc) if (!dil[(j + dj) * W + i + di]) { all = 0; break; }
    filled += all;
  }
  return filled;
}

// ======================================================================
//  plots
// ======================================================================
/** A plot: a surveyed quad near the world axes (iso-aligned on screen), corners chamfered. */
function makePlot(c, R, land, idx) {
  const rot = (R() < 0.5 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.3;
  const w = 46 + R() * 10, d = 38 + R() * 8;
  const co = Math.cos(rot), si = Math.sin(rot);
  const corner = (u, v) => [c[0] + u * co - v * si, c[1] + u * si + v * co];
  const quad = [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)];
  return { id: `${land}:${idx}`, land, center: c, rot, w, d, quad, poly: chamfer(quad, 5), corners: quad.map((q) => toward(q, c, 4)), slug: null };
}
const toward = (p, c, dist) => { const v = sub(c, p), l = len(v) || 1; return add(p, [(v[0] / l) * dist, (v[1] / l) * dist]); };
function chamfer(poly, d) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[(i - 1 + n) % n], b = poly[i], c = poly[(i + 1) % n];
    const ab = sub(a, b), cb = sub(c, b), la = len(ab), lc = len(cb);
    out.push([b[0] + (ab[0] / la) * Math.min(d, la / 3), b[1] + (ab[1] / la) * Math.min(d, la / 3)], [b[0] + (cb[0] / lc) * Math.min(d, lc / 3), b[1] + (cb[1] / lc) * Math.min(d, lc / 3)]);
  }
  return out;
}
/** Best-candidate sampling: up to `want` plot centres inside `box`, each deep inside the land,
 *  at least SPACING from every other plot, and accepted by `extra`. Farthest-first, deterministic. */
function placePlots(F, box, want, existing, R, extra = () => true) {
  const cand = [];
  for (let k = 0; k < 900; k++) {
    const p = [lerp(box[0], box[2], R()), lerp(box[1], box[3], R())];
    if (F.sample(p[0], p[1]) > -GROW.INSET) continue;
    // the whole plot (any rotation) has to sit on the meadow
    let fits = true;
    for (let a = 0; a < 8 && fits; a++) if (F.sample(p[0] + Math.cos(a * 0.785) * 34, p[1] + Math.sin(a * 0.785) * 34) > GROW.MEADOW - 5) fits = false;
    if (!fits || !extra(p)) continue;
    cand.push(p);
  }
  const chosen = [];
  const all = existing.map((q) => q.center);
  for (let n = 0; n < want; n++) {
    let best = null, bd = GROW.SPACING;
    for (const p of cand) {
      let d = Infinity;
      for (const q of all) { d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); if (d < bd) break; }
      if (d >= bd) { // farthest-first, but don't run to the very rim: a small pull toward the box centre
        const pull = 0.06 * Math.hypot(p[0] - (box[0] + box[2]) / 2, p[1] - (box[1] + box[3]) / 2);
        if (!best || d - pull > best.s) best = { p, s: d - pull };
      }
    }
    if (!best) break;
    chosen.push(best.p); all.push(best.p);
  }
  return chosen;
}
/** Does a plot's quad fit on the meadow? */
const quadFits = (F, pl) => pl.quad.every(([x, y]) => F.sample(x, y) < GROW.MEADOW - 5);

// ======================================================================
//  the starting island and the lobes
// ======================================================================
function startIsland(seed, portrait) {
  const B = rng(hash('start:' + seed));
  const parts = [];
  const a0 = B() * TAU;
  parts.push({ c: [0, 0], a: 165 + B() * 30, b: 118 + B() * 22, rot: B() * TAU });
  const n = 2 + (B() < 0.55 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    const t = a0 + (k * TAU) / n + (B() - 0.5) * 1.3, d = 96 + B() * 56;
    parts.push({ c: [Math.cos(t) * d, Math.sin(t) * d], a: 84 + B() * 36, b: 64 + B() * 28, rot: B() * TAU });
  }
  for (let grow = 0; grow < 16; grow++) {
    const s = 1 + grow * 0.07;
    const F = new Field(seed);
    for (const p of parts) F.add(ellipse(p.c[0] * s, p.c[1] * s, p.a * s, p.b * s, p.rot));
    if (!outline(F, 0) || !outline(F, GROW.SHEET) || !outline(F, GROW.MEADOW)) continue;
    const R = rng(hash('start-plots:' + seed) + grow);
    const ext = 420 * s;
    const tries = placePlots(F, [-ext, -ext, ext, ext], GROW.START, [], R);
    const plots = tries.map((c, i) => makePlot(c, rng(hash(`plot:${seed}:0:${i}`)), 0, i)).filter((pl) => quadFits(F, pl));
    if (plots.length >= GROW.START) return { F, plots: plots.slice(0, GROW.START) };
  }
  throw new Error('start island: plots did not fit');
}

/** The k-th lobe: a seeded piece of land somewhere on the coast, with `want` new plots on it. */
function addLobe(F0, plots, k, want, seed, portrait, round = 0) {
  const R = rng(hash(round ? `lobe:${seed}:${k}:${round}` : `lobe:${seed}:${k}`));
  const coast = outline(F0, 0);
  // the land's centre and mean radius (keep the island compact: nearer coast is likelier)
  let cx = 0, cy = 0;
  for (const p of coast) { cx += p[0]; cy += p[1]; }
  cx /= coast.length; cy /= coast.length;
  // the screen's long axis: across on desktop (world (1,-1)), up and down on a phone (world (1,1))
  const pref = portrait ? [Math.SQRT1_2, Math.SQRT1_2] : [Math.SQRT1_2, -Math.SQRT1_2];
  // distance from the centre, stretched across the screen's short axis: the island stays compact
  // and grows roughly to the screen's shape instead of trailing off sideways
  const aniso = (p) => { const dx = p[0] - cx, dy = p[1] - cy, e = dx * pref[0] + dy * pref[1], q = dx * -pref[1] + dy * pref[0]; return Math.hypot(e * 0.85, q * (portrait ? 1.35 : 1.2)); };
  const rMean = coast.reduce((a, p) => a + aniso(p), 0) / coast.length;
  const normalAt = (p) => {
    const e = 3, gx = F0.sample(p[0] + e, p[1]) - F0.sample(p[0] - e, p[1]), gy = F0.sample(p[0], p[1] + e) - F0.sample(p[0], p[1] - e);
    const l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  };
  const cands = coast.map((p) => {
    const n = normalAt(p);
    const r = aniso(p);
    const along = Math.abs(n[0] * pref[0] + n[1] * pref[1]);
    // convex stretches of coast (the field rises fast outward) suit a lobe better than a cove's back
    const out = F0.sample(p[0] + n[0] * 60, p[1] + n[1] * 60);
    const w = (0.55 + 0.45 * along * along) * Math.pow(rMean / Math.max(r, 1), round ? 2 : 4) * clamp(out / 50, 0.4, 1);
    return { p, n, w };
  });
  const total = cands.reduce((a, c) => a + c.w, 0);
  const pick = () => { let x = R() * total; for (const c of cands) { x -= c.w; if (x <= 0) return c; } return cands[cands.length - 1]; };

  for (let attempt = 0; attempt < 18; attempt++) {
    const { p, n } = pick();
    const t = [-n[1], n[0]];
    const kr = R(), kind = kr < 0.28 ? 'peninsula' : kr < 0.72 ? 'bulge' : 'arm';
    const side = R() < 0.5 ? -1 : 1;
    const bend = (R() - 0.5) * 0.9, tilt = (R() - 0.5) * 0.6;
    const knob = R() < 0.45 ? { at: 0.3 + R() * 0.5, side: R() < 0.5 ? -1 : 1, r: 44 + R() * 18 } : null;
    const rnd = [R(), R(), R(), R()];
    for (let g = 0; g < 5; g++) {
      const s = 1 + g * 0.12;
      const comps = [];
      const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
      let tip;
      if (kind === 'peninsula') {
        // a fat, slightly bent peninsula: two rows of plots fit along it
        const dir = rot(n, tilt), L = (120 + rnd[0] * 50) * s;
        const P0 = add(p, [-n[0] * 40, -n[1] * 40]), P1 = add(p, [dir[0] * L * 0.5, dir[1] * L * 0.5]);
        const d2 = rot(dir, bend), P2 = add(P1, [d2[0] * L * 0.5, d2[1] * L * 0.5]);
        comps.push(capsule([P0, P1, P2], [(96 + rnd[1] * 12) * s, (90 + rnd[2] * 10) * s, (72 + rnd[3] * 12) * s]));
        tip = P2;
      } else if (kind === 'bulge') {
        // a broad swelling of the coast
        const c = add(p, [n[0] * 34 * s, n[1] * 34 * s]);
        comps.push(ellipse(c[0], c[1], (150 + rnd[0] * 50) * s, (100 + rnd[1] * 26) * s, Math.atan2(t[1], t[0]) + tilt * 0.5));
        tip = add(c, [n[0] * 80 * s, n[1] * 80 * s]);
      } else {
        // a hooked arm: out from the coast, then curling sideways, so a cove opens between its tip and the old shore
        const P0 = add(p, [-n[0] * 30, -n[1] * 30]);
        const P1 = add(p, [n[0] * 95 * s + t[0] * side * 22 * s, n[1] * 95 * s + t[1] * side * 22 * s]);
        const P2 = add(P1, [t[0] * side * (120 + rnd[0] * 50) * s + n[0] * 30 * s, t[1] * side * (120 + rnd[0] * 50) * s + n[1] * 30 * s]);
        comps.push(capsule([P0, P1, P2], [(90 + rnd[1] * 10) * s, (86 + rnd[2] * 8) * s, (74 + rnd[3] * 10) * s]));
        tip = P2;
      }
      if (knob) {
        const base = lerp2(p, tip, knob.at), kr = knob.r * s;
        const off = add(base, [t[0] * knob.side * 70 * s, t[1] * knob.side * 70 * s]);
        comps.push(ellipse(off[0], off[1], kr * 1.3, kr, rnd[0] * TAU));
      }
      const F = F0.clone();
      for (const c of comps) F.add(c);
      if (!outline(F, 0) || !outline(F, GROW.SHEET) || !outline(F, GROW.MEADOW)) continue;
      // plots on the NEW ground: outside the old meadow
      const bb = comps.reduce((b, c) => [Math.min(b[0], c.bb[0]), Math.min(b[1], c.bb[1]), Math.max(b[2], c.bb[2]), Math.max(b[3], c.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
      const crack = narrowWater(F, bb) - narrowWater(F0, bb);
      if (crack > 10 && attempt < 14) break; // a crack of sea: try another spot (late attempts accept it)
      const PR = rng(hash(`lobe-plots:${seed}:${k}:${attempt}:${g}`));
      const cs = placePlots(F, [bb[0] - 30, bb[1] - 30, bb[2] + 30, bb[3] + 30], want, plots, PR, (c) => F0.sample(c[0], c[1]) > GROW.MEADOW + 4);
      const fresh = cs.map((c, i) => makePlot(c, rng(hash(`plot:${seed}:${k + 1}:${i}`)), k + 1, i)).filter((pl) => quadFits(F, pl));
      if (fresh.length >= want) return { F, plots: fresh.slice(0, want), kind, at: p, normal: n, tip };
    }
  }
  return null;
}

// ======================================================================
//  dressing
// ======================================================================
const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });
const inPoly = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const edgeDist = (p, poly) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length])); return d; };
const polyDist = (p, pts) => { let d = Infinity; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(p, pts[i], pts[i + 1])); return d; };
/** The part of segment AB inside a convex polygon, or null. */
function clipSeg(A, B, poly) {
  const ts = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const r = sub(B, A), s = sub(q, p), den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-9) continue;
    const w = sub(p, A), t = (w[0] * s[1] - w[1] * s[0]) / den, u = (w[0] * r[1] - w[1] * r[0]) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) ts.push(t);
  }
  if (ts.length < 2) return null;
  const t0 = Math.min(...ts), t1 = Math.max(...ts);
  return t1 - t0 < 0.05 ? null : [lerp2(A, B, t0), lerp2(A, B, t1)];
}

const EMPTY_KINDS = ['staked', 'meadow', 'allotment', 'orchard', 'hay', 'meadow', 'allotment', 'staked', 'orchard'];
/** An EMPTY plot is never bare: it's surveyed, and used meanwhile. */
function dressEmpty(pl, kind, seed, props, roads) {
  const R = rng(hash(`empty:${seed}:${pl.id}`));
  const [cx, cy] = pl.center, c = pl.corners, tier = 1, ti = 2, z = TOP;
  const ax = [Math.cos(pl.rot), Math.sin(pl.rot)], ay = [-ax[1], ax[0]];
  const taken = [];
  const ok = (p, gap) => inPoly(p, pl.poly) && edgeDist(p, pl.poly) > gap && taken.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > q[2] + gap);
  const scatter = (n, gap, make) => {
    for (let k = 0, m = 0; k < 60 && m < n; k++) {
      const p = [cx + (R() - 0.5) * pl.w, cy + (R() - 0.5) * pl.w];
      if (!ok(p, gap)) continue;
      taken.push([...p, gap]); make(p); m++;
    }
  };
  const pegs = () => c.forEach((p) => props.push({ type: 'peg', tier, at: p }));
  if (kind === 'crane' || kind === 'staked') {
    // stakes and string lines at the corners, a blank survey board
    c.forEach((p, i) => props.push({ type: 'stake', tier, at: p, rot: pl.rot + 0.7 * i }));
    c.forEach((p, i) => props.push({ type: 'string', tier, at: p, to: c[(i + 1) % 4] }));
    const front = c.reduce((b, p) => (p[0] + p[1] > b[0] + b[1] ? p : b));
    const board = toward(front, pl.center, 9);
    props.push({ type: 'board', tier, at: board, rot: -Math.PI / 4 });
    taken.push([...board, 6]);
  }
  if (kind === 'crane') {
    roads.push({ poly: pl.poly.map((p) => toward(p, pl.center, 3)), z: z - 0.1, tier: ti, mat: 'sand' });
    // the crane at a back corner, its jib swung across the screen over the plot
    const back = c.reduce((b, p) => (p[0] + p[1] < b[0] + b[1] ? p : b));
    const base = toward(back, pl.center, 10);
    const toC = Math.atan2(cy - base[1], cx - base[0]);
    const right = -Math.PI / 4, left = (3 * Math.PI) / 4;
    const da = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
    props.push({ type: 'crane', tier, at: base, rot: (da(toC, right) < da(toC, left) ? right : left) + 0.25 });
    taken.push([...base, 9]);
    const pile = [cx + ax[0] * pl.w * 0.18, cy + ax[1] * pl.w * 0.18];
    props.push({ type: 'paperStack', tier, at: pile, n: 5 });
    taken.push([...pile, 10]);
    return;
  }
  if (kind === 'staked') {
    scatter(3 + Math.floor(R() * 3), 4, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 + R() * 0.5 }));
    scatter(2, 4, (p) => props.push({ type: 'flowers', tier, at: p }));
    return;
  }
  pegs();
  if (kind === 'allotment') {
    const inset = pl.poly.map((p) => toward(p, pl.center, 6));
    roads.push({ poly: inset, z: z - 0.12, tier: ti, mat: R() < 0.5 ? 'moss' : 'olive' });
    for (let k = -3; k <= 3; k++) {
      const o = [cx + ay[0] * k * 5.2, cy + ay[1] * k * 5.2];
      const seg = clipSeg([o[0] - ax[0] * 60, o[1] - ax[1] * 60], [o[0] + ax[0] * 60, o[1] + ax[1] * 60], inset.map((p) => toward(p, pl.center, 2.5)));
      if (seg) roads.push({ pts: seg, z: z - 0.05, tier: ti, w: 1.3, mat: 'forest', kind: 'furrow' });
    }
    const shedAt = toward(c[R() < 0.5 ? 2 : 3], pl.center, 9);
    props.push({ type: 'shed', tier, at: shedAt, rot: pl.rot, roof: R() < 0.5 ? 'oxblood' : 'forest' });
    return;
  }
  if (kind === 'orchard') {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j += 2) {
      const p = [cx + ax[0] * i * 15 + ay[0] * j * 9, cy + ax[1] * i * 15 + ay[1] * j * 9];
      if (ok(p, 3)) { taken.push([...p, 7]); props.push({ type: 'tree', tier, at: p, s: 0.42 + R() * 0.08, round: true, mat: 'moss' }); }
    }
    scatter(3, 3, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 }));
    return;
  }
  if (kind === 'hay') {
    roads.push({ poly: pl.poly.map((p) => toward(p, pl.center, 6)), z: z - 0.12, tier: ti, mat: 'sand' });
    scatter(3 + Math.floor(R() * 2), 7, (p) => props.push({ type: 'haybale', tier, at: p }));
    scatter(2, 3, (p) => props.push({ type: 'flowers', tier, at: p }));
    return;
  }
  // a wildflower meadow with saplings (each tied to a stake), sometimes a beehive
  scatter(2 + Math.floor(R() * 2), 8, (p) => props.push({ type: 'sapling', tier, at: p, s: 0.36 + R() * 0.12 }));
  scatter(3 + Math.floor(R() * 2), 4, (p) => props.push({ type: 'flowers', tier, at: p }));
  if (R() < 0.55) scatter(1, 5, (p) => props.push({ type: 'beehive', tier, at: p, rot: pl.rot }));
  scatter(4, 3, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 + R() * 0.6 }));
}

const PAD_TOPS = ['moss', 'moss', 'olive', 'moss', 'olive'];
/** A BUILT plot: a raised card pad (a tier), the landmark, a tree or two. */
function dressBuilt(pl, p, tiers, props, anim) {
  const R = rng(seedOf(p.name) ^ 0x2545f491);
  const fp = FOOTPRINT[p.landmark] ?? 12;
  tiers.push(T(pl.poly, GROW.PAD_H, 'kraftDark', PAD_TOPS[seedOf(p.name) % PAD_TOPS.length], { base: 2, center: pl.center, ch: 3, anim }));
  const tier = tiers.filter((t) => !t.sheet).length - 1; // the pad's real-tier index
  props.push({ type: p.landmark, tier, at: pl.center, label: p.label, slug: p.slug, seed: seedOf(p.name), anim });
  const taken = [[...pl.center, fp + 4]];
  const ok = (q, gap) => inPoly(q, pl.poly) && edgeDist(q, pl.poly) > gap && taken.every((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) > t[2] + gap);
  for (let k = 0, m = 0, n = 1 + Math.floor(R() * 2); k < 50 && m < n; k++) {
    const q = [pl.center[0] + (R() - 0.5) * pl.w, pl.center[1] + (R() - 0.5) * pl.w];
    if (!ok(q, 6)) continue;
    taken.push([...q, 6]); m++;
    props.push({ type: 'tree', tier, at: q, s: 0.5 + R() * 0.2, round: R() < 0.5, anim });
  }
  for (let k = 0, m = 0; k < 40 && m < 3; k++) {
    const q = [pl.center[0] + (R() - 0.5) * pl.w, pl.center[1] + (R() - 0.5) * pl.w];
    if (!ok(q, 2.5)) continue;
    taken.push([...q, 3]); m++;
    props.push({ type: 'tuft', tier, at: q, s: 0.8 + R() * 0.5, anim });
  }
}

// ======================================================================
//  grow the mainland for a project list
// ======================================================================
const CACHE = new Map(); // seed|portrait -> { lands: [{ F, plots, ... }], Fs: [field after each land] }
function landsFor(seed, portrait, nLands) {
  const key = `${seed}|${portrait ? 'p' : 'd'}`;
  let c = CACHE.get(key);
  if (!c) {
    const s = startIsland(seed, portrait);
    c = { lands: [{ plots: s.plots, kind: 'start' }], Fs: [s.F], plots: s.plots.slice(), failed: false };
    CACHE.set(key, c);
  }
  while (c.lands.length < nLands && !c.failed) {
    const k = c.lands.length - 1;
    const B = GROW.BATCH, want = B[0] + (hash(`batch:${seed}:${k}`) % (B[1] - B[0] + 1));
    // a crowded coast can refuse a lobe: try again elsewhere (looser), then with a smaller batch
    let L = null;
    for (let round = 0; round < 6 && !L; round++) L = addLobe(c.Fs[c.Fs.length - 1], c.plots, k, round < 3 ? want : Math.max(3, want - 2), seed, portrait, round);
    if (!L) { c.failed = true; console.warn(`r3-03: lobe ${k + 1} found no room (seed ${seed})`); break; }
    c.lands.push(L); c.Fs.push(L.F); c.plots.push(...L.plots);
  }
  return c;
}

/**
 * The mainland for a project list (in list order).
 *   seed       the island's seed (New seed in ?debug, or ?seed=)
 *   portrait   lobes favour growing up/down the screen on a phone, across it on desktop
 *   riseFrom   how many lands existed before this build: newer ones carry a "rise" weight, so they
 *              can rise out of the sea (main.js animates it)
 *   buildSlug  the project just added: its pad and props carry a "build" weight (it pops up)
 */
export function growMainland(list, { seed = 1, portrait = false, riseFrom = null, buildSlug = null } = {}) {
  // 1. simulate: every project takes an empty plot (by its name's hash), lobes arrive as vacancy runs low
  let nLands = 1;
  let c = landsFor(seed, portrait, nLands);
  const taken = new Map(); // plot id -> project
  const plotsNow = () => c.lands.slice(0, nLands).flatMap((l) => l.plots);
  const free = () => plotsNow().filter((p) => !taken.has(p.id));
  list.forEach((p, i) => {
    let empty = free();
    if (!empty.length) return; // only if a lobe failed: the project just has no plot
    const h = hash(`pick:${seed}:${p.name.trim().toLowerCase()}:${i}`);
    const pl = empty[h % empty.length];
    taken.set(pl.id, p);
    while (free().length < GROW.MIN_FREE) {
      c = landsFor(seed, portrait, nLands + 1);
      if (c.lands.length <= nLands) break;
      nLands++;
    }
  });
  const F = c.Fs[nLands - 1];
  const plots = plotsNow();

  // 2. the card layers: level sets of the field
  const beach = outline(F, 0), sheet = outline(F, GROW.SHEET), meadow = outline(F, GROW.MEADOW);
  const [hB, hS, hM] = GROW.H;
  const tiers = [
    T(beach, hB, 'kraft', 'sand'),
    T(sheet, hS, 'moss', 'moss', { sheet: true }),
    T(meadow, hM, 'kraftDark', 'meadow'),
  ];
  const props = [], roads = [];

  // 3. plots: built ones get a pad and their landmark; empty ones are surveyed and used meanwhile
  const empties = plots.filter((pl) => !taken.has(pl.id));
  let crane = null;
  for (const pl of empties) { const h = hash(`crane:${seed}:${pl.id}`); if (!crane || h < crane.h) crane = { pl, h }; }
  const plotsOut = [];
  for (const pl of plots) {
    const p = taken.get(pl.id);
    if (p) {
      dressBuilt(pl, p, tiers, props, p.slug === buildSlug ? 'build' : null);
      plotsOut.push({ id: pl.id, center: pl.center, poly: pl.poly, slug: p.slug, land: pl.land });
    } else {
      const kind = crane && crane.pl === pl ? 'crane' : EMPTY_KINDS[hash(`kind:${seed}:${pl.id}`) % EMPTY_KINDS.length];
      dressEmpty(pl, kind, seed, props, roads);
      plotsOut.push({ id: pl.id, center: pl.center, poly: pl.poly, slug: null, kind, land: pl.land });
    }
  }

  // 4. footpaths: each plot to its nearest EARLIER plot, if the way stays on the meadow and clear of other plots
  const paths = [];
  const reachOk = (A, B) => {
    for (let k = 1; k < 12; k++) { const q = lerp2(A, B, k / 12); if (F.sample(q[0], q[1]) > GROW.MEADOW - 5) return false; }
    return true;
  };
  plots.forEach((pl, i) => {
    if (i === 0) return;
    const order = plots.slice(0, i).map((q) => ({ q, d: len(sub(q.center, pl.center)) })).sort((a, b) => a.d - b.d);
    for (const { q } of order.slice(0, 3)) {
      const dir = sub(q.center, pl.center), l = len(dir), u = [dir[0] / l, dir[1] / l];
      const A = add(pl.center, [u[0] * (Math.max(pl.w, pl.d) / 2 + 3), u[1] * (Math.max(pl.w, pl.d) / 2 + 3)]);
      const B = sub(q.center, [u[0] * (Math.max(q.w, q.d) / 2 + 3), u[1] * (Math.max(q.w, q.d) / 2 + 3)]);
      if (len(sub(B, A)) < 8 || !reachOk(A, B)) continue;
      const blocked = plots.some((o) => o !== pl && o !== q && polyDist(o.center, [A, B]) < Math.max(o.w, o.d) / 2 + 8);
      if (blocked) continue;
      // a gentle wiggle, seeded by the pair (the same path whenever both plots exist)
      const W = rng(hash(`path:${seed}:${pl.id}:${q.id}`));
      const m = lerp2(A, B, 0.5), nrm = [-u[1], u[0]], wig = (W() - 0.5) * 16;
      const M = add(m, [nrm[0] * wig, nrm[1] * wig]);
      const pts = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8, a = lerp2(A, M, t), b = lerp2(M, B, t); pts.push(lerp2(a, b, t)); }
      paths.push(pts);
      roads.push({ pts, w: 2.4, z: TOP, tier: 2, kind: 'path' });
      break;
    }
  });

  // 5. jetties: one on the starting island, sometimes one at a lobe's tip; dropped once land covers them
  const jettyAt = (p, n) => {
    if (n[0] + n[1] < 0.15) return; // only where the coast faces the viewer
    const fwd = [p[0] + n[0] * 26, p[1] + n[1] * 26];
    if (F.sample(fwd[0], fwd[1]) < 8) return; // land (or almost) in front of it now
    // snap to today's coast along the normal
    let q = p;
    for (let s = -30; s <= 30; s += 1) { const t = [p[0] + n[0] * s, p[1] + n[1] * s]; if (F.sample(t[0], t[1]) > -1.5) { q = t; break; } }
    props.push({ type: 'dock', at: [q[0] - n[0] * 5, q[1] - n[1] * 5], rot: Math.atan2(n[1], n[0]), len: 28, water: true });
  };
  {
    const c0 = outline(c.Fs[0], 0), JR = rng(hash('jetty:' + seed));
    const faces = c0.filter(([x, y]) => x + y > 0);
    const p = faces[Math.floor(JR() * faces.length)];
    const e = 3, gx = c.Fs[0].sample(p[0] + e, p[1]) - c.Fs[0].sample(p[0] - e, p[1]), gy = c.Fs[0].sample(p[0], p[1] + e) - c.Fs[0].sample(p[0], p[1] - e), gl = Math.hypot(gx, gy);
    jettyAt(p, [gx / gl, gy / gl]);
  }
  c.lands.slice(1, nLands).forEach((L, k) => {
    if (hash(`jetty:${seed}:${k}`) % 2) return;
    const n = sub(L.tip, L.at), l = len(n);
    const u = [n[0] / l, n[1] / l];
    let q = L.tip;
    for (let s = 0; s < 300; s += 2) { const t = add(L.tip, [u[0] * s, u[1] * s]); if (F.sample(t[0], t[1]) > 0) { q = t; break; } }
    jettyAt(q, u);
  });

  // 6. trees and grass on a fixed world lattice (seeded per lattice point), in the open meadow only
  const plotClear = (q, gap) => plots.every((pl) => Math.hypot(q[0] - pl.center[0], q[1] - pl.center[1]) > Math.max(pl.w, pl.d) / 2 + gap);
  const pathClear = (q, gap) => paths.every((pts) => polyDist(q, pts) > gap);
  const nz = makeNoise(seed ^ 0x51ed);
  const bb = beach.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const lattice = (S, fn) => {
    for (let j = Math.floor(bb[1] / S); j <= Math.ceil(bb[3] / S); j++) for (let i = Math.floor(bb[0] / S); i <= Math.ceil(bb[2] / S); i++) {
      const L = rng(hash(`lat:${seed}:${S}:${i}:${j}`));
      fn([i * S + (L() - 0.5) * S * 0.8, j * S + (L() - 0.5) * S * 0.8], L);
    }
  };
  const trees = [];
  lattice(29, (q, L) => {
    const wood = nz(q[0] * 0.9, q[1] * 0.9); // copses where the noise is high
    if (L() > 0.12 + Math.max(0, wood) * 0.07) return;
    if (F.sample(q[0], q[1]) > GROW.MEADOW - 7 || !plotClear(q, 9) || !pathClear(q, 7)) return;
    trees.push(q);
    props.push({ type: 'tree', tier: 1, at: q, s: 0.62 + L() * 0.38, round: L() < 0.4 });
  });
  lattice(15, (q, L) => {
    if (L() > 0.22) return;
    if (F.sample(q[0], q[1]) > GROW.MEADOW - 4 || !plotClear(q, 3) || !pathClear(q, 3) || trees.some((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) < 8)) return;
    props.push({ type: 'tuft', tier: 1, at: q, s: 0.8 + L() * 0.6 });
  });

  // 7. around it: foam lines on the sea, where the boat sails, how far it reaches (for the other islands)
  const foam = [outline(F, 16, { allowMany: true, tol: 1.5 }), outline(F, 6, { allowMany: true, tol: 1.2 })];
  const boatPath = outline(F, 64, { allowMany: true, tol: 4 });
  const r = Math.max(...beach.map(([x, y]) => Math.hypot(x, y)));
  // land that arrived since `riseFrom` rises out of the sea: weight 0 on old land, 1 a little way out
  const from = riseFrom == null ? nLands : clamp(riseFrom, 1, nLands);
  const Fold = c.Fs[from - 1];
  const rise = from < nLands ? (x, y) => clamp(Fold.sample(x, y) / 16, 0, 1) : null;
  return {
    tiers, props, roads, plots: plotsOut, coast: beach, foam, boatPath, r, rise,
    lobes: nLands - 1, lands: nLands, capacity: plots.length, count: list.length, seed,
    kinds: c.lands.slice(1, nLands).map((l) => l.kind),
  };
}
