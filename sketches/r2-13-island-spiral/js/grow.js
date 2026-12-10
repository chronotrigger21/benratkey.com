// r2-13: Projects as a SPIRAL mainland. Grown from the project list (projects.js). Pure data, no DOM.
//
//   growMainland(list, portrait)  ->  { core, districts, r, reach(theta), turns }
//
// The mainland is a coil, like an ammonite: the timeline is the shape.
//   1. THE KNOLL. The oldest project crowns a round hill at the centre: the start of the road.
//   2. THE COIL. Every later project is one PLOT, a curved strip of land of the same length, laid
//      end to end along a spiral that winds clockwise (on screen) out from the knoll. Plot i always
//      sits at the same place on the spiral, so adding a project never moves what's there: the new
//      plot folds up out of the sea at the tip. Successive turns are separated by a channel of sea.
//   3. THE ROAD. One road runs the whole coil on its inner bank, crossing a plank bridge over the
//      dip (a mossy saddle) between plots, so the walk from the knoll to the tip is the history in
//      order. Newer plots sit a little lower, like steps down a spiral hill.
//   4. THE GHOST. A dashed outline on the water marks where the next plot will go.
//   5. SEED. A plot's trees, terrace and the landmark's small offsets come from a PRNG seeded by the
//      project's name (FNV-1a + mulberry32, r1-04). Its place comes only from its index.
//
// On a phone (portrait) the coil winds round a short straight spine that runs up the screen, so the
// mainland is an oval that is taller than wide on screen (a "stadium" spiral, same width and pitch).
//
// Coordinates: world units (x, y on the sea, z up), relative to the mainland's centre. Each plot is
// its own island definition (own mesh = own draw calls) so it can fold up on its own.
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

const TAU = Math.PI * 2;
export const GROW = {
  KNOLL: 52,              // the knoll's radius (its beach)
  KNOLL_H: [8.5, 2.5, 14],// knoll beach, moss sheet, meadow heights -> meadow top 25
  PLATEAU: [32, 6],       // the oldest project's plateau on the knoll: radius, height
  W: 80,                  // a plot's width across the coil
  PITCH: 108,             // turn to turn: the plot plus a 28-unit channel
  SEG: 128,               // a plot's length along the coil's centreline
  T0: -0.07,              // the coil starts this many turns early, tucked under the knoll's beach
  ALPHA: 2.05,            // desktop: the coil leaves the knoll toward world angle ALPHA - PI/2
  SPINE_P: 58,            // phone: half-length of the straight spine the coil winds round
  BASE: 7, SHEET: 2,      // a plot's beach and moss-sheet heights
  TOP: [11, 12, 15],      // plot i's meadow top: TOP[0] + TOP[1] * exp(-(i - 1) / TOP[2])
  EDGE: 9,                // meadow inset from the beach, across the plot
  SADDLE: 5.5,            // meadow inset at each end: two of these make the dip between plots
  CORNER: 7,              // rounded corners of a plot's beach (the notches between plots)
  ROAD_V: -24,            // the road's offset from the centreline (negative = the inner bank)
  LM_V: 7,                // the landmark's offset (the outer side)
  ROAD_W: 4.6,
};
export const plotTop = (i) => GROW.TOP[0] + GROW.TOP[1] * Math.exp(-(i - 1) / GROW.TOP[2]);

/** How far each landmark reaches from its base (world units). */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 24, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 6, castle: 10, clockTower: 8, workshop: 13 };
const footprint = (p) => FOOTPRINT[p.landmark] ?? 12;
const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });

// ---------- the coil's centreline ----------
// A spiral around a spine segment [-h U, +h U] (h = 0 on desktop: a plain Archimedean spiral).
// rho(T) = KNOLL + W/2 + PITCH * T; one turn: half a straight, an arc round the +U end, a straight,
// an arc round the -U end, the other half straight. Sampled every ~2 units into arrays, once.
const cache = new Map();
function coil(portrait) {
  const key = portrait ? 'p' : 'd';
  if (cache.has(key)) return cache.get(key);
  const h = portrait ? GROW.SPINE_P : 0;
  const al = portrait ? Math.PI / 4 : GROW.ALPHA; // portrait: the spine runs up the screen (world U2)
  const U = [Math.cos(al), Math.sin(al)], V = [-U[1], U[0]];
  const point = (Tn) => {
    const rho = GROW.KNOLL + GROW.W / 2 + GROW.PITCH * Tn;
    const g = ((Tn % 1) + 1) % 1;
    const La = Math.PI * rho, Lt = 2 * La + 4 * h;
    let q = g * Lt, c, d;
    if (q < h) { c = q; d = [-V[0], -V[1]]; }                                   // half straight (-V side)
    else if ((q -= h) < La) { c = h; const f = -Math.PI / 2 + (Math.PI * q) / La; d = [Math.cos(f) * U[0] + Math.sin(f) * V[0], Math.cos(f) * U[1] + Math.sin(f) * V[1]]; }
    else if ((q -= La) < 2 * h) { c = h - q; d = V; }                           // straight (+V side)
    else if ((q -= 2 * h) < La) { c = -h; const f = Math.PI / 2 + (Math.PI * q) / La; d = [Math.cos(f) * U[0] + Math.sin(f) * V[0], Math.cos(f) * U[1] + Math.sin(f) * V[1]]; }
    else { q -= La; c = -h + q; d = [-V[0], -V[1]]; }                           // half straight
    return { p: [c * U[0] + rho * d[0], c * U[1] + rho * d[1]], d, Lt };
  };
  const P = [], D = [], S = [], TT = [];
  let Tn = GROW.T0, s = 0, prev = null;
  // enough coil for 48 plots and a ghost (cheap: ~3k samples)
  while (s < GROW.SEG * 50) {
    const k = point(Tn);
    if (prev) s += Math.hypot(k.p[0] - prev[0], k.p[1] - prev[1]);
    P.push(k.p); D.push(k.d); S.push(s); TT.push(Tn);
    prev = k.p;
    Tn += 2 / k.Lt;
  }
  const find = (sv) => {
    let lo = 0, hi = S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= sv) lo = m; else hi = m; }
    return [lo, hi, (sv - S[lo]) / (S[hi] - S[lo] || 1)];
  };
  /** (s along the centreline, v across it) -> world point */
  const at = (sv, v = 0) => {
    const [a, b, u] = find(sv);
    let dx = D[a][0] + (D[b][0] - D[a][0]) * u, dy = D[a][1] + (D[b][1] - D[a][1]) * u;
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    return [P[a][0] + (P[b][0] - P[a][0]) * u + dx * v, P[a][1] + (P[b][1] - P[a][1]) * u + dy * v];
  };
  const tangent = (sv) => { const a = at(sv - 1), b = at(sv + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const turnsAt = (sv) => { const [a, b, u] = find(sv); return TT[a] + (TT[b] - TT[a]) * u - GROW.T0; };
  const c = { at, tangent, turnsAt, h, U };
  cache.set(key, c);
  return c;
}

const area = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const ccw = (poly) => (area(poly) < 0 ? poly.reverse() : poly);

/** A rounded rectangle in (s, v), mapped onto the coil. r0/r1: corner radii at the start/end. */
function strip(C, sa, sb, va, vb, r0, r1, ds = 9) {
  const pts = [];
  const edge = (s0, s1, v) => { const n = Math.max(1, Math.round(Math.abs(s1 - s0) / ds)); for (let k = 0; k < n; k++) pts.push([s0 + ((s1 - s0) * k) / n, v]); };
  const side = (s, v0, v1) => { const n = Math.max(1, Math.round(Math.abs(v1 - v0) / 8)); for (let k = 0; k < n; k++) pts.push([s, v0 + ((v1 - v0) * k) / n]); };
  const arc = (cs, cv, r, a0) => { if (r <= 0) { pts.push([cs + Math.cos(a0) * 0, cv]); return; } for (let k = 0; k < 4; k++) { const a = a0 + (k / 4) * (Math.PI / 2); pts.push([cs + Math.cos(a) * r, cv + Math.sin(a) * r]); } };
  // walk: low edge (v = va) forwards, end side up, high edge backwards, start side down
  edge(sa + r0, sb - r1, va);
  if (r1 > 0) arc(sb - r1, va + r1, r1, -Math.PI / 2); else pts.push([sb, va]);
  side(sb, va + r1, vb - r1);
  if (r1 > 0) arc(sb - r1, vb - r1, r1, 0); else pts.push([sb, vb]);
  edge(sb - r1, sa + r0, vb);
  if (r0 > 0) arc(sa + r0, vb - r0, r0, Math.PI / 2); else pts.push([sa, vb]);
  side(sa, vb - r0, va + r0);
  if (r0 > 0) arc(sa + r0, va + r0, r0, Math.PI); else pts.push([sa, va]);
  // drop the doubled points a zero radius leaves
  const out = [];
  for (const [s, v] of pts) { const w = C.at(s, v); const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - w[0], l[1] - w[1]) > 0.05) out.push(w); }
  return ccw(out);
}
/** Short convex pieces of a strip, for its shadows. */
function pieces(C, sa, sb, va, vb, step = 16) {
  const n = Math.max(1, Math.round((sb - sa) / step)), out = [];
  for (let k = 0; k < n; k++) {
    const s0 = sa + ((sb - sa) * k) / n, s1 = sa + ((sb - sa) * (k + 1)) / n;
    out.push([C.at(s0, va), C.at(s1, va), C.at(s1, vb), C.at(s0, vb)]);
  }
  return out;
}
const inPoly = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const ngonW = (cx, cy, r, n, W, amp = 0.07) => {
  const ph = W() * TAU;
  return Array.from({ length: n }, (_, k) => {
    const t = (k / n) * TAU, rr = r * (1 + amp * Math.sin(2 * t + ph) + (W() - 0.5) * 0.06);
    return [cx + Math.cos(t) * rr, cy + Math.sin(t) * rr];
  });
};

/** Where plot i (1-based along the coil; project index i) starts and ends on the centreline. */
const span = (i) => [(i - 1) * GROW.SEG, i * GROW.SEG];

/**
 * Grow the mainland for a project list (oldest first).
 * core: the knoll (an island definition: tiers with explicit polygons, props, roads, zones)
 * districts: one island definition per later project (a plot), each with `at` (its centre relative
 *            to the mainland's) and polygons relative to that centre, plus `hinge` for the fold-up
 */
export function growMainland(list, portrait = false) {
  const C = coil(portrait);
  const K = GROW.KNOLL, [kB, kS, kM] = GROW.KNOLL_H, [pR, pH] = GROW.PLATEAU;
  const KW = rng(hash('knoll'));
  const knollPoly = (r) => Array.from({ length: 44 }, (_, k) => {
    const t = (k / 44) * TAU, rr = r * (1 + 0.025 * Math.sin(3 * t + 1.3) + 0.015 * Math.sin(5 * t + 0.4));
    return [Math.cos(t) * rr, Math.sin(t) * rr];
  });
  const tiers = [
    T(knollPoly(K), kB, 'kraft', 'sand'),
    T(knollPoly(K - 5), kS, 'moss', 'moss', { sheet: true }),
    T(knollPoly(K - 11), kM, 'kraftDark', 'meadow'),
  ];
  const KTOP = kB + kS + kM;
  const props = [], roads = [], zones = [];
  const first = list[0];
  // the oldest project's plateau, a little off centre (toward the back, so the road has room)
  const pc = [-6, -6];
  if (first) {
    tiers.push(T(ngonW(pc[0], pc[1], pR, 15, rng(seedOf(first.name) ^ 0x9e3779b9), 0.05), pH, 'moss', 'olive', { base: 2, center: pc }));
    props.push({ type: first.landmark, tier: 2, at: pc, label: first.label, slug: first.slug, seed: seedOf(first.name) });
    zones.push({ slug: first.slug, poly: tiers[2].poly, z: KTOP });
  }
  // the start of the road: a signpost at the foot of the plateau, then a lane to plot 1's bridge
  const b0 = C.at(GROW.SADDLE + 2, GROW.ROAD_V);
  const bd = Math.hypot(b0[0], b0[1]), bu = [b0[0] / bd, b0[1] / bd];
  const kEdge = K - 11 - 0.8;
  const lane = [[bu[0] * (pR - 2) + pc[0] * 0.4, bu[1] * (pR - 2) + pc[1] * 0.4], [bu[0] * kEdge, bu[1] * kEdge]];
  roads.push({ pts: lane, z: KTOP, tier: 1 });
  const sp = [bu[0] * (pR + 3) - bu[1] * 8, bu[1] * (pR + 3) + bu[0] * 8];
  props.push({ type: 'signpost', tier: 1, at: sp });
  // a couple of trees and tufts on the knoll's meadow ring, clear of the lane
  const KR = rng(hash('knoll-trees'));
  for (let k = 0, n = 0; k < 60 && n < 5; k++) {
    const t = KR() * TAU, d = pR + 3 + KR() * (K - 11 - pR - 7), x = Math.cos(t) * d, y = Math.sin(t) * d;
    if (Math.hypot(x - sp[0], y - sp[1]) < 10 || Math.abs((x * -bu[1] + y * bu[0])) < 8 && x * bu[0] + y * bu[1] > 0) continue;
    props.push({ type: KR() < 0.6 ? 'tree' : 'tuft', tier: 1, at: [x, y], s: 0.55 + KR() * 0.25, round: KR() < 0.4 }); n++;
  }

  // ---------- the coil: one plot per later project ----------
  const districts = list.slice(1).map((p, k) => plot(C, p, k + 1, k + 1 === list.length - 1));

  // the ghost of the next plot: a dashed outline on the water at the tip (on the knoll's mesh, so
  // it's rebuilt with the list; it never casts a shadow and isn't tappable)
  {
    const n = list.length; // the next project's index
    const [sa, sb] = span(n);
    const g = strip(C, sa + 3, sb, -GROW.W / 2 + 4, GROW.W / 2 - 4, 0, GROW.CORNER + 4, 5);
    roads.push({ pts: [...g, g[0]], z: 0.4, tier: -1, w: 1.6, dash: true, mat: 'cream', alpha: 0.85 });
  }

  const core = { tiers, props, roads, zones, r: K };

  // how far the mainland reaches toward world angle t (for keeping other islands clear)
  const outline = [...tiers[0].poly];
  for (const d of districts) for (const [x, y] of d.tiers[0].poly) outline.push([d.at[0] + x, d.at[1] + y]);
  const reach = (t) => {
    let m = K;
    for (const [x, y] of outline) {
      const a = Math.atan2(y, x), da = Math.abs(((a - t + Math.PI * 3) % TAU) - Math.PI);
      if (da < 0.6) m = Math.max(m, Math.hypot(x, y) * Math.cos(da));
    }
    return m;
  };
  const r = Math.max(...outline.map(([x, y]) => Math.hypot(x, y)));
  const turns = list.length > 1 ? C.turnsAt(span(list.length - 1)[1]) : 0;
  return { core, districts, r, reach, turns, outline };
}

function plot(C, p, i, newest) {
  const [sa, sb] = span(i);
  const W2 = GROW.W / 2, S = GROW.SADDLE, E = GROW.EDGE;
  const top = plotTop(i), prevTop = i === 1 ? GROW.KNOLL_H.reduce((a, b) => a + b) : plotTop(i - 1);
  const at = C.at((sa + sb) / 2, 0);
  const rel = (q) => [q[0] - at[0], q[1] - at[1]];
  const relAll = (poly) => poly.map(rel);
  const R = rng(seedOf(p.name));
  const hM = top - GROW.BASE - GROW.SHEET;
  const sand = strip(C, sa, sb, -W2, W2, GROW.CORNER, GROW.CORNER);
  const sheet = strip(C, sa, sb, -W2 + 4, W2 - 4, GROW.CORNER - 3, GROW.CORNER - 3);
  const meadow = strip(C, sa + S, sb - S, -W2 + E, W2 - E, 5, 5);
  const tiers = [
    T(relAll(sand), GROW.BASE, 'kraft', 'sand', { center: [0, 0], parts: pieces(C, sa, sb, -W2, W2).map(relAll) }),
    T(relAll(sheet), GROW.SHEET, 'moss', 'moss', { sheet: true, center: [0, 0], parts: pieces(C, sa, sb, -W2 + 4, W2 - 4).map(relAll) }),
    T(relAll(meadow), hM, 'kraftDark', 'meadow', { center: [0, 0], parts: pieces(C, sa + S, sb - S, -W2 + E, W2 - E).map(relAll) }),
  ];
  const props = [], roads = [];
  const fp = footprint(p);
  // the landmark, near the middle of the plot on its outer side
  const ls = (sa + sb) / 2 + (R() - 0.5) * 14, lv = GROW.LM_V + (R() - 0.5) * 5;
  const lm = C.at(ls, lv);
  const terraced = R() < 0.4;
  let lmTier = 1;
  if (terraced) {
    const TR = rng(seedOf(p.name) ^ 0x51ed27);
    const poly = ngonW(lm[0], lm[1], Math.min(fp + 8, 20), 11, TR, 0.06);
    tiers.push(T(relAll(poly), 3.5 + Math.floor(TR() * 3) * 1.25, 'moss', TR() < 0.5 ? 'moss' : 'olive', { base: 2, center: rel(lm) }));
    lmTier = 2;
  }
  props.push({ type: p.landmark, tier: lmTier, at: rel(lm), label: p.label, slug: p.slug, seed: seedOf(p.name) });

  // the road along the inner bank, and a plank bridge over the dip from the plot before
  const rv = GROW.ROAD_V;
  const road = [];
  for (let s = sa + S + 0.2; s < sb - S - 0.2; s += 6) road.push(rel(C.at(s, rv)));
  road.push(rel(C.at(sb - S - 0.2, rv)));
  roads.push({ pts: road, z: top, tier: 2 });
  if (i === 1) {
    // from the knoll's meadow edge, across its beach, onto plot 1
    const b0 = C.at(S + 2, rv), d = Math.hypot(b0[0], b0[1]), e = GROW.KNOLL - 11 - 0.8;
    const k0 = [(b0[0] / d) * e, (b0[1] / d) * e], m1 = C.at(sa + S + 0.5, rv);
    roads.push({ pts: [rel(k0), rel(m1), rel(b0)], zs: [prevTop, top, top], tier: -1, mat: 'kraft', w: 4.2 });
  } else {
    const pts = [sa - S - 1.2, sa - S + 0.4, sa + S - 0.4, sa + S + 1.2].map((s) => rel(C.at(s, rv)));
    roads.push({ pts, zs: [prevTop, prevTop, top, top], tier: -1, mat: 'kraft', w: 4.2 });
  }
  // the plot's sign where the road arrives (its number and name are the HTML label above)
  const tg = C.tangent(sa + S + 7);
  const fpp = C.at(sa + S + 7, rv + 7);
  props.push({ type: 'fingerpost', tier: 1, at: rel(fpp), rot: Math.atan2(tg[1], tg[0]) - 0.4 });

  // trees and tufts, seeded per project, clear of the road, the landmark, the sign and the ends
  const TR = rng(seedOf(p.name) + 7);
  const trees = [];
  const ok = (s, v, gap) => {
    if (s < sa + S + 5 || s > sb - S - 5 || Math.abs(v) > W2 - E - 4.5) return false;
    if (Math.abs(v - rv) < 4.5 + gap * 0.35) return false;
    const q = C.at(s, v);
    if (Math.hypot(q[0] - lm[0], q[1] - lm[1]) < fp + (terraced ? 13 : 6) + gap * 0.3) return false;
    if (Math.hypot(q[0] - fpp[0], q[1] - fpp[1]) < 8) return false;
    return !trees.some((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) < 11);
  };
  for (let k = 0, n = 0; k < 50 && n < 3 + Math.floor(TR() * 3); k++) {
    const s = sa + TR() * (sb - sa), v = (TR() * 2 - 1) * W2, sc = 0.6 + TR() * 0.4, round = TR() < 0.35;
    if (!ok(s, v, 8)) continue;
    const q = C.at(s, v);
    trees.push(q); n++;
    props.push({ type: 'tree', tier: 1, at: rel(q), s: sc, round });
  }
  for (let k = 0, n = 0; k < 50 && n < 5; k++) {
    const s = sa + TR() * (sb - sa), v = (TR() * 2 - 1) * W2;
    if (!ok(s, v, 3)) continue;
    props.push({ type: 'tuft', tier: 1, at: rel(C.at(s, v)), s: 0.8 + TR() * 0.6 }); n++;
  }

  // foam: square at the joints (the next plot's foam carries on), rounded at the tip
  const tipR = newest ? GROW.CORNER + 10 : 0, tipE = newest ? 10 : 0;
  const ringPolys = [
    relAll(strip(C, sa, sb + tipE, -W2 - 11, W2 + 11, 0, tipR, 8)),
    relAll(strip(C, sa, sb + tipE * 0.45, -W2 - 4.5, W2 + 4.5, 0, newest ? GROW.CORNER + 3 : 0, 8)),
    rel(C.at((sa + sb) / 2, 0)),
  ];
  // where it folds up from: the end of the plot before it, along the coil
  const tg0 = C.tangent(sa);
  return {
    id: 'district-' + p.slug, group: 'projects', generated: true, district: true,
    slug: p.slug, order: i, at, r: GROW.SEG / 2, tiers, props, roads, ringPolys,
    zones: [{ slug: p.slug, poly: tiers[2].poly, z: top }],
    hinge: { p: rel(C.at(sa, 0)), n: tg0 },
  };
}
