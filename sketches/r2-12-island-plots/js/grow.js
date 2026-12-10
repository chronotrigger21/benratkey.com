// r2-12: Projects as a MAINLAND OF SURVEYED PLOTS. Pure data, no DOM.
//
//   growMainland(list, portrait)  ->  { core, extras, lots, r, reach }
//
// The land exists in advance. The mainland is sized up front for 30 projects: a big core laid out
// like a small town plan around a green, with three ring roads, four avenues (they jog a little at
// each ring, like an old town's staggered crossroads) and 30 SURVEYED PLOTS between them:
//   band 1 (around the green)   6 plots   lots 1-6
//   band 2                      10 plots  lots 7-16
//   band 3 (out to the coast)   14 plots  lots 17-30
// Lots are numbered clockwise from 12 o'clock, band by band, so the oldest projects are the old
// town in the middle and each new one is built on the next lot out. The silhouette never changes.
//
// EMPTY LOTS are never bare. By how soon they'll be built:
//   the next lot      cleared to sand, staked and strung, a pile of card, a tower crane (with a
//                     paper crane perched on its jib)
//   the 3 after it    staked out with flagged stakes and string lines, a "reserved" board
//   the rest          surveyed (a painted peg at each corner) and used meanwhile: a meadow with
//                     saplings, allotments with a shed, a little orchard, or hay bales
//
// PAST 30: when every lot is built, a whole new QUARTER (8 lots) is reclaimed from the sea in one
// step, at the end of an avenue. Before that (2 lots left) its outline is already piled out in the
// sea and the crane waits at the coast.
//
// Draw calls: each piece of land is ONE island (merged mesh): the core with all its built plots,
// plus one per quarter. Only the newest project's plot is split out into an island of its own, so
// it can fold up when it's added (and it flies bunting, so the newest is easy to spot).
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
  CORE: [282, 268],       // desktop core: semi-axes [across the screen, up the screen]
  CORE_P: [168, 338],     // phone (portrait): a long core
  CORE_H: [8, 2.5, 11],   // beach, moss sheet, meadow -> meadow top at 21.5
  MEADOW_INSET: 12,
  SHEET_INSET: 5,
  GREEN: 19,              // the square in the middle (radius)
  RINGS: [0.2, 0.47, 0.73],         // ring roads, as a share of the coast radius
  BANDS: [6, 10, 14],               // plots per band (30)
  SPLIT: [[2, 1, 2, 1], [3, 2, 3, 2], [4, 3, 4, 3]], // plots between consecutive avenues, per band
  TWIST: [0.035, -0.03, 0.025],     // boundaries lean a little in each band (not a dartboard)
  ROAD_W: 4.6, AVE_W: 5.8, LANE_W: 2.6,
  VERGE: 4.2,             // grass between a road and a plot
  GAP: 3.6,               // half the grass between two plots
  PAD_H: 2.5,             // a built plot is a raised card pad
  Q_AVENUES: [1, 3, 2, 0], // the avenue each reclaimed quarter extends, in order (right, left, down, up)
  Q_L: 128, Q_W: 104,     // quarter lobe half-length (out to sea) and half-width
  Q_OUT: 0.6,             // quarter centre beyond the coast, as a share of Q_L
  Q_H: [6.5, 2, 9.5],     // quarter heights: new land is lower (top 18)
  N: 110,                 // core outline vertices
};
const LOTS_CORE = GROW.BANDS.reduce((a, b) => a + b, 0);
const TOP_CORE = GROW.CORE_H[0] + GROW.CORE_H[1] + GROW.CORE_H[2];
const TOP_Q = GROW.Q_H[0] + GROW.Q_H[1] + GROW.Q_H[2];
const TAU = Math.PI * 2;

/** How far each landmark reaches from its base (world units). */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 22, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 6, castle: 10, clockTower: 8, workshop: 13 };
const footprint = (p) => FOOTPRINT[p.landmark] ?? 12;

const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });
const U1 = [Math.SQRT1_2, -Math.SQRT1_2]; // world direction that runs across the screen
const U2 = [Math.SQRT1_2, Math.SQRT1_2];  // ... and up/down the screen
const lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);

// ---------- the core's coast, and an (s, rho) map over it ----------
function coreShape(portrait) {
  const [A, B] = portrait ? GROW.CORE_P : GROW.CORE;
  const W = rng(hash('plots-coast'));
  const ph = [W() * TAU, W() * TAU, W() * TAU, W() * TAU];
  /** Coast radius at world angle t: an ellipse with a gentle seeded wobble (bays and capes). */
  const rc = (t) => {
    const c = Math.cos(t), s = Math.sin(t);
    const d1 = c * U1[0] + s * U1[1], d2 = c * U2[0] + s * U2[1];
    const e = 1 / Math.sqrt((d1 / A) ** 2 + (d2 / B) ** 2);
    return e * (1 + 0.04 * Math.sin(3 * t + ph[0]) + 0.03 * Math.sin(5 * t + ph[1]) + 0.016 * Math.sin(8 * t + ph[2]) + 0.01 * Math.sin(13 * t + ph[3]));
  };
  // s in [0, 1): a share of the coast's length (so lots are evenly spaced along a long core too)
  const M = 1440, cum = [0];
  let prev = [rc(0), 0];
  for (let k = 1; k <= M; k++) {
    const t = (k / M) * TAU, r = rc(t), p = [Math.cos(t) * r, Math.sin(t) * r];
    cum.push(cum[k - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p;
  }
  const L = cum[M];
  const tOf = (s) => {
    const x = ((((s % 1) + 1) % 1)) * L;
    let lo = 0, hi = M;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m; else hi = m; }
    const u = (x - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return ((lo + u) / M) * TAU;
  };
  const sOf = (t) => { // inverse of tOf (for picking the avenue at 12 o'clock)
    const k = ((((t / TAU) % 1) + 1) % 1) * M, i = Math.floor(k);
    return lerp(cum[i], cum[Math.min(M, i + 1)], k - i) / L;
  };
  /** World point at coast share s and radius share rho (rho = 1 is the coast). */
  const P = (s, rho) => { const t = tOf(s), r = rho * rc(t); return [Math.cos(t) * r, Math.sin(t) * r]; };
  const rcs = (s) => rc(tOf(s));
  return { rc, L, tOf, sOf, P, rcs };
}

// ---------- small geometry helpers ----------
/** Cut every corner of a polygon by up to `d` (a softer, hand-cut outline). */
function chamfer(poly, d) {
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[(i - 1 + n) % n], b = poly[i], c = poly[(i + 1) % n];
    const ab = sub(a, b), cb = sub(c, b), la = len(ab), lc = len(cb);
    const da = Math.min(d, la / 3), dc = Math.min(d, lc / 3);
    out.push([b[0] + (ab[0] / la) * da, b[1] + (ab[1] / la) * da], [b[0] + (cb[0] / lc) * dc, b[1] + (cb[1] / lc) * dc]);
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
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const edgeDist = (p, poly) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length])); return d; };
const polyDist = (p, pts) => { let d = Infinity; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(p, pts[i], pts[i + 1])); return d; };
const ngonW = (cx, cy, r, n, W, amp = 0.07) => {
  const ph = W() * TAU;
  return Array.from({ length: n }, (_, k) => {
    const t = (k / n) * TAU, rr = r * (1 + amp * Math.sin(2 * t + ph) + (W() - 0.5) * 0.06);
    return [cx + Math.cos(t) * rr, cy + Math.sin(t) * rr];
  });
};
/** Superellipse-ish lobe in a local frame (u along the axis, v across); r2-09's headland shape. */
function lobe(L, Wd, e, ph, n = 36, inset = 0) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * TAU, c = Math.cos(t), s = Math.sin(t);
    const f = 1 + 0.04 * Math.sin(2 * t + ph[0]) + 0.025 * Math.sin(3 * t + ph[1]);
    const u = Math.sign(c) * Math.abs(c) ** (2 / e) * (L * f - inset);
    let v = Math.sign(s) * Math.abs(s) ** (2 / e) * (Wd * f - inset);
    v *= 1 + 0.25 * Math.max(0, -u / L); // flares where it meets the core
    out.push([u, v]);
  }
  return out;
}
/** Half-width of a lobe polygon at u (scan its edges). */
function lobeHalf(poly, u) {
  let m = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a[0] - u) * (b[0] - u) > 0 || a[0] === b[0]) continue;
    const t = (u - a[0]) / (b[0] - a[0]);
    m = Math.max(m, Math.abs(lerp(a[1], b[1], t)));
  }
  return m;
}

// ======================================================================
//  the plan: every lot's outline, worked out from the shape alone (never from the project list)
// ======================================================================
function surveyCore(shape) {
  const { rcs, P, sOf, L } = shape;
  // avenue 0 points straight up the screen; lots count clockwise from there
  const a0 = sOf(Math.atan2(-1, -1));
  const JW = rng(hash('plots-jitter'));
  const bands = GROW.BANDS.map((n, b) => {
    const r0 = GROW.RINGS[b], r1 = GROW.RINGS[b + 1] ?? 1, rm = (r0 + r1) / 2;
    const split = GROW.SPLIT[b];
    const pre = [0]; split.forEach((c) => pre.push(pre[pre.length - 1] + c));
    const ave = pre.map((p) => a0 + p / n); // 5 values: the 4 avenues and avenue 0 again (+1)
    // boundaries between consecutive lots: avenue, lane or plain grass
    const bounds = [];
    for (let k = 0; k < 4; k++) {
      bounds.push({ s: ave[k], kind: 'avenue', k });
      for (let j = 1; j < split[k]; j++) {
        const w = (ave[k + 1] - ave[k]) / split[k];
        bounds.push({ s: ave[k] + w * j + (JW() - 0.5) * w * 0.24, kind: JW() < 0.45 ? 'lane' : 'grass' });
      }
    }
    bounds.push({ s: ave[4], kind: 'avenue', k: 0 });
    const tw = GROW.TWIST[b];
    const sAt = (bd, rho) => bd.s + tw * (rho - rm);
    return { b, n, r0, r1, rm, bounds, sAt, ave };
  });
  const margin = (kind) => (kind === 'avenue' ? GROW.AVE_W / 2 + GROW.VERGE : kind === 'lane' ? GROW.LANE_W / 2 + 2.6 : GROW.GAP);
  const lots = [];
  for (const B of bands) {
    for (let j = 0; j < B.n; j++) {
      const bl = B.bounds[j], br = B.bounds[j + 1];
      const K = 7, inner = [], outer = [];
      const rhoIn = (s) => B.r0 + (GROW.ROAD_W / 2 + GROW.VERGE) / rcs(s);
      const rhoOut = (s) => (B.b < 2 ? B.r1 - (GROW.ROAD_W / 2 + GROW.VERGE) / rcs(s) : (rcs(s) - GROW.MEADOW_INSET - 7) / rcs(s));
      const edge = (rhoF, out) => {
        for (let k = 0; k < K; k++) {
          const u = out ? 1 - k / (K - 1) : k / (K - 1);
          // s at this rho, inset from both boundaries by their margins (converted to shares of length)
          let rho = rhoF(lerp(B.sAt(bl, B.rm), B.sAt(br, B.rm), u));
          for (let it = 0; it < 2; it++) {
            const sl = B.sAt(bl, rho) + margin(bl.kind) / (rho * L), sr = B.sAt(br, rho) - margin(br.kind) / (rho * L);
            const s = lerp(sl, sr, u);
            rho = rhoF(s);
            if (it === 1) (out ? outer : inner).push({ s, rho });
          }
        }
      };
      edge(rhoIn, false); edge(rhoOut, true);
      const raw = [...inner, ...outer].map(({ s, rho }) => P(s, rho));
      const poly = chamfer(raw, 5);
      const cornersRaw = [inner[0], inner[K - 1], outer[0], outer[K - 1]].map(({ s, rho }) => P(s, rho));
      const sm = (inner[(K - 1) >> 1].s + outer[(K - 1) >> 1].s) / 2;
      const rIn = inner[(K - 1) >> 1].rho, rOut = outer[(K - 1) >> 1].rho;
      const center = P(sm, (rIn + rOut) / 2);
      const front = P(inner[(K - 1) >> 1].s, rIn); // the side that faces the town centre
      const cen = raw.reduce((a, p) => [a[0] + p[0] / raw.length, a[1] + p[1] / raw.length], [0, 0]);
      const corners = cornersRaw.map((c) => { const d = sub(cen, c), l = len(d); return add(c, [(d[0] / l) * 4, (d[1] / l) * 4]); });
      lots.push({ n: lots.length + 1, band: B.b, poly, corners, center, front, land: 'core' });
    }
  }
  // the road network
  const roads = [];
  const sq = GROW.GREEN;
  const RW = rng(hash('ring-roads'));
  for (let b = 0; b < 3; b++) {
    const rho = GROW.RINGS[b], ph = RW() * TAU;
    const pts = Array.from({ length: 121 }, (_, k) => P(k / 120, rho * (1 + 0.012 * Math.sin(TAU * 5 * (k / 120) + ph))));
    roads.push({ pts, closed: true, w: GROW.ROAD_W, kind: 'ring' });
  }
  // avenues: in each band at that band's share, joined by a jog along the ring roads
  const avenues = [];
  for (let k = 0; k < 4; k++) {
    const segs = [];
    // the green to ring 1 (straight out of the square)
    const s0 = bands[0].sAt({ s: bands[0].ave[k] }, GROW.RINGS[0]);
    segs.push([P(s0, sq / rcs(s0)), P(s0, GROW.RINGS[0])]);
    for (const B of bands) {
      const bd = { s: B.ave[k] };
      const rEnd = B.b < 2 ? B.r1 : (rcs(B.sAt(bd, 1)) - GROW.MEADOW_INSET - 0.8) / rcs(B.sAt(bd, 1));
      const pts = Array.from({ length: 7 }, (_, i) => { const rho = lerp(B.r0, rEnd, i / 6); return P(B.sAt(bd, rho), rho); });
      segs.push(pts);
    }
    for (const s of segs) roads.push({ pts: s, w: GROW.AVE_W, kind: 'avenue' });
    const last = segs[segs.length - 1];
    const end = last[last.length - 1], t = Math.atan2(end[1], end[0]);
    avenues.push({ k, end, t, s: bands[2].sAt({ s: bands[2].ave[k] }, 1) });
  }
  // lanes along some lot boundaries (footpaths between ring roads)
  for (const B of bands) for (const bd of B.bounds) {
    if (bd.kind !== 'lane') continue;
    const rEnd = B.b < 2 ? B.r1 : (rcs(B.sAt(bd, 1)) - GROW.MEADOW_INSET - 6) / rcs(B.sAt(bd, 1));
    roads.push({ pts: Array.from({ length: 5 }, (_, i) => { const rho = lerp(B.r0, rEnd, i / 4); return P(B.sAt(bd, rho), rho); }), w: GROW.LANE_W, kind: 'lane' });
  }
  // grass boundaries: a row of little hedge tufts would go here; they stay plain grass
  return { lots, roads, avenues, bands };
}

/** A reclaimed quarter's plan: a lobe at the end of an avenue, with 8 lots either side of its spine. */
function surveyQuarter(shape, avenue, q) {
  const { rc } = shape;
  const t = avenue.t, ax = [Math.cos(t), Math.sin(t)], nv = [-ax[1], ax[0]];
  const rC = rc(t);
  const Lq = GROW.Q_L, Wq = GROW.Q_W;
  const R = rng(hash('quarter-' + q));
  const ph = [R() * TAU, R() * TAU], e = 2.3;
  const at = [ax[0] * (rC + Lq * GROW.Q_OUT), ax[1] * (rC + Lq * GROW.Q_OUT)];
  const W = ([u, v]) => [ax[0] * u + nv[0] * v, ax[1] * u + nv[1] * v]; // local -> quarter-relative world
  const beach = lobe(Lq, Wq, e, ph);
  const sheetL = lobe(Lq, Wq, e, ph, 36, 4);
  const meadowL = lobe(Lq, Wq, e, ph, 36, 11);
  const uCoast = -Lq * GROW.Q_OUT; // where the core's coast crosses the axis
  // the spine road (the avenue, continued) and 4 rows of lots either side
  const u0 = uCoast + 16, u1 = Lq - 26, rows = 4, du = (u1 - u0) / rows;
  const lots = [];
  for (let side of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const ua = u0 + du * i + GROW.GAP, ub = u0 + du * (i + 1) - GROW.GAP;
      const K = 5, outer = [], inner = [];
      const vIn = GROW.AVE_W / 2 + GROW.VERGE;
      for (let k = 0; k < K; k++) {
        const u = lerp(ua, ub, k / (K - 1));
        outer.push([u, side * Math.max(vIn + 14, lobeHalf(meadowL, u) - 6)]);
        inner.push([u, side * vIn]);
      }
      outer.reverse();
      const raw = [...inner, ...outer].map(W);
      const poly = chamfer(raw, 4.5);
      const cen = raw.reduce((a, p) => [a[0] + p[0] / raw.length, a[1] + p[1] / raw.length], [0, 0]);
      const corners = [raw[0], raw[K - 1], raw[K], raw[2 * K - 1]].map((c) => { const d = sub(cen, c), l = len(d); return add(c, [(d[0] / l) * 4, (d[1] / l) * 4]); });
      const um = (ua + ub) / 2, vm = (vIn + lobeHalf(meadowL, um) - 6) / 2;
      lots.push({ band: 3 + q, poly, corners, center: W([um, side * vm]), front: W([um, side * vIn]), land: q, side, row: i });
    }
  }
  // number them along the spine, alternating sides, from the core outward
  lots.sort((a, b) => a.row - b.row || a.side - b.side);
  const roads = [{ pts: [W([uCoast - 2, 0]), W([Lq - 20, 0])], w: GROW.AVE_W, kind: 'avenue' }];
  return { q, t, ax, at, W, beach, sheetL, meadowL, lots, roads, rC, uCoast, avenue };
}

// ======================================================================
//  dressing the lots
// ======================================================================
const LOT_KINDS = ['meadow', 'allotment', 'orchard', 'hay', 'meadow', 'allotment'];

/** Props, ground patches and the label for an EMPTY lot. state: next | staked | open */
function dressEmpty(lot, state, z, tier, ti, props, roads) {
  const R = rng(hash('lot-' + lot.n));
  const [cx, cy] = lot.center;
  const c = lot.corners;
  const toward = (p, d) => { const v = sub(lot.center, p), l = len(v); return add(p, [(v[0] / l) * d, (v[1] / l) * d]); };
  const frontDir = Math.atan2(lot.center[1] - lot.front[1], lot.center[0] - lot.front[0]);
  const free = []; // spots taken, for scattering
  const ok = (p, gap) => inPoly(p, lot.poly) && edgeDist(p, lot.poly) > gap && free.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > q[2] + gap);
  const scatter = (n, gap, make) => {
    for (let k = 0, m = 0; k < 60 && m < n; k++) {
      const p = [cx + (R() - 0.5) * 90, cy + (R() - 0.5) * 90];
      if (!ok(p, gap)) continue;
      free.push([...p, gap]); make(p); m++;
    }
  };
  if (state === 'next' || state === 'staked') {
    // stakes and string lines at the corners (order: inner-left, inner-right, outer-right, outer-left)
    const ring = [c[0], c[1], c[2], c[3]];
    ring.forEach((p, i) => props.push({ type: 'stake', tier, at: p, rot: frontDir + 0.6 * i }));
    ring.forEach((p, i) => props.push({ type: 'string', tier, at: p, to: ring[(i + 1) % 4] }));
    // a board at the front: "reserved" (the lot number itself is the HTML label above)
    const sign = toward(lerp2(c[0], c[1], 0.5), 6);
    props.push({ type: 'reserved', tier, at: sign, rot: frontDir + Math.PI / 2 });
    free.push([...sign, 6]);
  }
  if (state === 'next') {
    roads.push({ poly: lot.poly.map((p) => toward(p, 3)), z: z - 0.1, tier: ti, mat: 'sand' });
    // the tower crane at the back corner, its jib swung over the lot; a pile of card waiting
    const base = toward(lerp2(c[2], c[3], 0.25), 10);
    // its jib swung across the screen (world (1,-1) is screen-right), toward the lot's side
    const toC = Math.atan2(cy - base[1], cx - base[0]);
    const right = -Math.PI / 4, left = (3 * Math.PI) / 4;
    const da = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    props.push({ type: 'crane', tier, at: base, rot: (da(toC, right) < da(toC, left) ? right : left) + 0.25 });
    free.push([...base, 9]);
    const pile = toward(lerp2(c[1], c[2], 0.5), 13);
    props.push({ type: 'paperStack', tier, at: pile, n: 5 });
    free.push([...pile, 10]);
    scatter(2, 4, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 }));
    return;
  }
  if (state === 'staked') {
    roads.push({ poly: lot.poly.map((p) => toward(p, 3)), z: z - 0.12, tier: ti, mat: 'meadow' });
    scatter(3 + Math.floor(R() * 3), 4, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 + R() * 0.5 }));
    return;
  }
  // open: surveyed (a painted peg at each corner), and used meanwhile
  c.forEach((p) => props.push({ type: 'peg', tier, at: p }));
  const kind = LOT_KINDS[Math.floor(R() * LOT_KINDS.length)];
  if (kind === 'allotment') {
    const inset = lot.poly.map((p) => toward(p, 6));
    roads.push({ poly: inset, z: z - 0.12, tier: ti, mat: R() < 0.5 ? 'moss' : 'olive' });
    // furrows: thin darker strips across the patch, parallel to the front
    const a = frontDir + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a);
    for (let k = -3; k <= 3; k++) {
      const o = [cx + Math.cos(frontDir) * k * 5.5, cy + Math.sin(frontDir) * k * 5.5];
      const A = [o[0] - ux * 60, o[1] - uy * 60], B = [o[0] + ux * 60, o[1] + uy * 60];
      const seg = clipSeg(A, B, inset.map((p) => toward(p, 2.5)));
      if (seg) roads.push({ pts: seg, z: z - 0.05, tier: ti, w: 1.3, mat: 'forest', kind: 'furrow' });
    }
    const shed = toward(lerp2(c[2], c[3], R()), 9);
    props.push({ type: 'shed', tier, at: shed, rot: frontDir, roof: R() < 0.5 ? 'oxblood' : 'forest' });
    return;
  }
  if (kind === 'orchard') {
    const a = frontDir + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), fx = Math.cos(frontDir), fy = Math.sin(frontDir);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j += 2) {
      const p = [cx + ux * i * 16 + fx * j * 9, cy + uy * i * 16 + fy * j * 9];
      if (ok(p, 3)) { free.push([...p, 7]); props.push({ type: 'tree', tier, at: p, s: 0.42 + R() * 0.08, round: true, mat: 'moss' }); }
    }
    scatter(3, 3, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 }));
    return;
  }
  if (kind === 'hay') {
    // a mown hay meadow, its bales waiting
    roads.push({ poly: lot.poly.map((p) => toward(p, 6)), z: z - 0.12, tier: ti, mat: 'meadow' });
    scatter(3 + Math.floor(R() * 2), 7, (p) => props.push({ type: 'haybale', tier, at: p }));
    scatter(2, 3, (p) => props.push({ type: 'flowers', tier, at: p }));
    return;
  }
  // a wildflower meadow with saplings (each tied to a little stake), sometimes a beehive
  scatter(2 + Math.floor(R() * 2), 8, (p) => props.push({ type: 'sapling', tier, at: p, s: 0.36 + R() * 0.12 }));
  scatter(3 + Math.floor(R() * 2), 4, (p) => props.push({ type: 'flowers', tier, at: p }));
  if (R() < 0.55) scatter(1, 5, (p) => props.push({ type: 'beehive', tier, at: p, rot: frontDir }));
  scatter(4, 3, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 + R() * 0.6 }));
}
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** The part of segment AB inside a convex-ish polygon (first entry to last exit), or null. */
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
  if (t1 - t0 < 0.05) return null;
  return [lerp2(A, B, t0), lerp2(A, B, t1)];
}

/** A BUILT lot: its raised pad (a tier), landmark, a path from the front, a few trees. */
function dressBuilt(lot, p, base, tierReal, z, props, roads, newest) {
  const R = rng(seedOf(p.name) ^ 0x2545f491);
  const fp = footprint(p);
  const [cx, cy] = lot.center;
  const toward = (q, d) => { const v = sub(lot.center, q), l = len(v); return add(q, [(v[0] / l) * d, (v[1] / l) * d]); };
  const lmAt = toward(lot.front, len(sub(lot.center, lot.front)) * 1.1); // a touch behind the centre
  props.push({ type: p.landmark, tier: tierReal, at: lmAt, label: p.label, slug: p.slug, seed: seedOf(p.name), lot: lot.n, newest });
  // the garden path: from the front edge in to the landmark
  const f0 = toward(lot.front, 3), f1 = toward(lot.front, Math.max(6, len(sub(lmAt, lot.front)) - fp - 3));
  roads.push({ pts: [f0, f1], z, tier: base, w: 2.4, kind: 'path' });
  const taken = [[...lmAt, fp + 5]];
  const ok = (q, gap) => inPoly(q, lot.poly) && edgeDist(q, lot.poly) > gap && polyDist(q, [f0, f1]) > gap && taken.every((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) > t[2] + gap);
  for (let k = 0, m = 0, n = 1 + Math.floor(R() * 3); k < 50 && m < n; k++) {
    const q = [cx + (R() - 0.5) * 90, cy + (R() - 0.5) * 90];
    if (!ok(q, 7)) continue;
    taken.push([...q, 7]); m++;
    props.push({ type: 'tree', tier: tierReal, at: q, s: 0.55 + R() * 0.25, round: R() < 0.4 });
  }
  for (let k = 0, m = 0; k < 40 && m < 3; k++) {
    const q = [cx + (R() - 0.5) * 80, cy + (R() - 0.5) * 80];
    if (!ok(q, 2.5)) continue;
    taken.push([...q, 3]); m++;
    props.push({ type: 'tuft', tier: tierReal, at: q, s: 0.8 + R() * 0.5 });
  }
  if (newest) {
    // bunting along the front: the newest project is easy to spot
    // along whichever edge runs most across the screen (world (1,-1)), so the pennants face you
    let best = null;
    for (let i = 0; i < 4; i++) {
      const a = lot.corners[i], b = lot.corners[(i + 1) % 4], d = sub(b, a), l = len(d);
      const score = Math.abs(d[0] - d[1]) / (l * Math.SQRT2) + (a[0] + a[1] + b[0] + b[1]) * 0.0005;
      if (!best || score > best.score) best = { a, b, score };
    }
    props.push({ type: 'bunting', tier: tierReal, at: toward(best.a, 3), to: toward(best.b, 3) });
  }
}

// ======================================================================
//  grow the mainland for a project list (oldest first)
// ======================================================================
export function growMainland(list, portrait = false) {
  const shape = coreShape(portrait);
  const { rc } = shape;
  const plan = surveyCore(shape);
  const count = list.length;
  const nQ = Math.max(0, Math.ceil((count - LOTS_CORE) / 8));
  const quarters = [];
  for (let q = 0; q < nQ + 1; q++) {
    const av = plan.avenues[GROW.Q_AVENUES[q % 4]];
    quarters.push(surveyQuarter(shape, av, q));
  }
  // every lot in build order: the core's 30, then each quarter's 8
  const allLots = [...plan.lots];
  quarters.forEach((Q) => Q.lots.forEach((l) => { l.n = allLots.length + 1; allLots.push(l); }));
  const nextN = count + 1; // the lot the next project will take

  // ---------- the core ----------
  const coastPoly = (inset = 0) => Array.from({ length: GROW.N }, (_, k) => {
    const t = (k / GROW.N) * TAU, r = rc(t) - inset;
    return [Math.cos(t) * r, Math.sin(t) * r];
  });
  const [hB, hS, hM] = GROW.CORE_H;
  const coreTiers = [
    T(coastPoly(), hB, 'kraft', 'sand'),
    T(coastPoly(GROW.SHEET_INSET), hS, 'moss', 'moss', { sheet: true }),
    T(coastPoly(GROW.MEADOW_INSET), hM, 'kraftDark', 'meadow'),
  ];
  const core = makeLand({ tiers: coreTiers, meadowIdx: 2, meadowReal: 1, top: TOP_CORE });
  // the green: a square, the town signpost, benches and a few trees
  core.roads.push({ poly: ngonW(0, 0, GROW.GREEN, 16, rng(hash('square'))), z: TOP_CORE, tier: 2, mat: 'sand' });
  core.props.push({ type: 'signpost', tier: 1, at: [2, -3] });
  const GR = rng(hash('green'));
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + GR() * 0.4, rr = GROW.GREEN + 9 + GR() * 10;
    const at = [Math.cos(a) * rr, Math.sin(a) * rr];
    if (plan.roads.some((rd) => rd.kind === 'avenue' && polyDist(at, rd.pts) < 7)) continue;
    if (k % 3 === 1) core.props.push({ type: 'bench', tier: 1, at });
    else core.props.push({ type: 'tree', tier: 1, at, s: 0.6 + GR() * 0.25, round: GR() < 0.5 });
  }
  for (const rd of plan.roads) core.roads.push({ pts: rd.pts, closed: rd.closed, w: rd.w, z: TOP_CORE, tier: 2, kind: rd.kind });
  // avenue trees: one at each avenue/ring crossing, on the verge
  const AT = rng(hash('avenue-trees'));
  for (const B of plan.bands) for (let k = 0; k < 4; k++) {
    const s = B.ave[k] + (AT() < 0.5 ? -1 : 1) * 9 / (B.r0 * shape.L);
    const rho = B.r0 + 7.5 / shape.rcs(s);
    core.props.push({ type: 'tree', tier: 1, at: shape.P(s, rho), s: 0.5 + AT() * 0.2, round: AT() < 0.6 });
  }
  // the avenues reach the coast: steps down to the beach, and a jetty at the bottom one
  plan.avenues.forEach((av, k) => {
    const hasQ = quarters.slice(0, nQ).some((Q) => Q.avenue === av);
    if (hasQ) return;
    const r = rc(av.t) - GROW.MEADOW_INSET + 2.2;
    core.props.push({ type: 'steps', tier: 0, at: [Math.cos(av.t) * r, Math.sin(av.t) * r], rot: av.t, drop: hS + hM });
    if (k === 2) core.props.push({ type: 'dock', edge: { tier: 0, deg: (av.t * 180) / Math.PI }, rot: av.t, len: 26, water: true });
  });

  // ---------- the lots ----------
  const extras = [];
  const lotsOut = []; // for labels and taps: { n, center, z, state, poly, land }
  const newestIdx = count - 1;
  allLots.forEach((lot, i) => {
    const land = lot.land === 'core' ? core : null;
    const Q = lot.land === 'core' ? null : quarters[lot.land];
    if (Q && Q.q >= nQ) {
      // a quarter not reclaimed yet: nothing to draw (its first lot gets the crane, see below)
      return;
    }
    const L = land || (Q.land ||= makeLandForQuarter(Q));
    const z = L.top;
    const toMain = (pt) => (Q ? add(Q.at, pt) : pt);
    if (i < count) {
      const p = list[i];
      if (i === newestIdx) {
        extras.push(plotIsland(lot, p, z, Q));
      } else {
        L.tiers.push(T(lot.poly, GROW.PAD_H, 'kraftDark', padTop(p), { base: L.meadowIdx, center: lot.center, ch: 3 }));
        const real = L.realCount++;
        dressBuilt(lot, p, L.tiers.length - 1, real, z + GROW.PAD_H, L.props, L.roads, false);
        L.zones.push({ slug: p.slug, poly: lot.poly, z: z + GROW.PAD_H });
      }
      lotsOut.push({ n: lot.n, center: toMain(lot.center), z: z + GROW.PAD_H, state: 'built', slug: p.slug, poly: lot.poly.map(toMain), land: lot.land });
    } else {
      const state = lot.n === nextN ? 'next' : lot.n <= nextN + 3 ? 'staked' : 'open';
      dressEmpty(lot, state, z, L.meadowReal, L.meadowIdx, L.props, L.roads);
      lotsOut.push({ n: lot.n, center: toMain(lot.center), front: toMain(lot.front), z, state, poly: lot.poly.map(toMain), land: lot.land });
    }
  });

  // every lot is built: the next quarter is piled out in the sea, and the crane waits at the coast
  const capacity = LOTS_CORE + nQ * 8;
  if (capacity - count <= 2) {
    const Q = quarters[nQ];
    const outline = Q.beach.map((p) => add(Q.at, Q.W(p)));
    let acc = 0;
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      const d = len(sub(b, a));
      for (let x = 0; x < d; x += 2) {
        acc += 2;
        if (acc < 26) continue;
        acc = 0;
        const p = lerp2(a, b, x / d), t = Math.atan2(p[1], p[0]);
        if (len(p) < rc(t) + 10) continue; // under the core
        core.props.push({ type: 'pile', at: p, water: true, edgeless: true });
      }
    }
    if (count >= capacity) {
      // the crane stands on the coast at the avenue's end, its jib out over the water
      const r = rc(Q.t) - GROW.MEADOW_INSET - 14;
      const at = [Math.cos(Q.t) * r + Math.cos(Q.t + Math.PI / 2) * 14, Math.sin(Q.t) * r + Math.sin(Q.t + Math.PI / 2) * 14];
      core.props.push({ type: 'crane', tier: 1, at, rot: Math.cos(Q.t + Math.PI / 4) > 0 ? -Math.PI / 4 + 0.2 : (3 * Math.PI) / 4 - 0.2 });
    }
  }

  // quarters that exist: their own islands (they fold up out of the sea when reclaimed)
  for (const Q of quarters.slice(0, nQ)) {
    const L = Q.land || (Q.land = makeLandForQuarter(Q));
    extras.unshift({
      id: 'quarter-' + Q.q, group: 'projects', generated: true, district: true, quarter: Q.q,
      at: Q.at, r: (GROW.Q_L + GROW.Q_W) / 2, tiers: L.tiers, props: L.props, roads: L.roads, zones: L.zones,
      hinge: { p: Q.W([Q.uCoast, 0]), n: Q.ax, z: 0 },
    });
  }

  // how far the mainland reaches toward world angle t (for keeping other islands clear)
  const outline = [...coastPoly()];
  for (const Q of quarters.slice(0, nQ)) for (const p of Q.beach) outline.push(add(Q.at, Q.W(p)));
  const reach = (t) => {
    let m = rc(t);
    for (const [x, y] of outline) {
      const a = Math.atan2(y, x), da = Math.abs(((a - t + Math.PI * 3) % TAU) - Math.PI);
      if (da < 0.6) m = Math.max(m, Math.hypot(x, y) * Math.cos(da));
    }
    return m;
  };
  const r = Math.max(...outline.map(([x, y]) => Math.hypot(x, y)));
  return {
    core: { tiers: core.tiers, props: core.props, roads: core.roads, zones: core.zones, r: (rc(0) + rc(Math.PI / 2) + rc(Math.PI) + rc(-Math.PI / 2)) / 4 },
    extras, lots: lotsOut, r, reach, capacity, count,
  };
}

/** A piece of land under construction: its tiers, props, roads and tap zones. */
function makeLand({ tiers, meadowIdx, meadowReal, top }) {
  return { tiers, props: [], roads: [], zones: [], meadowIdx, meadowReal, realCount: tiers.filter((t) => !t.sheet).length, top };
}
function makeLandForQuarter(Q) {
  const [hB, hS, hM] = GROW.Q_H;
  const W = Q.W;
  const tiers = [
    T(Q.beach.map(W), hB, 'kraft', 'sand', { center: [0, 0] }),
    T(Q.sheetL.map(W), hS, 'moss', 'moss', { sheet: true, center: [0, 0] }),
    T(Q.meadowL.map(W), hM, 'kraftDark', 'meadow', { center: [0, 0] }),
  ];
  const L = makeLand({ tiers, meadowIdx: 2, meadowReal: 1, top: TOP_Q });
  // lots and roads are already quarter-relative (W in surveyQuarter)
  for (const rd of Q.roads) L.roads.push({ pts: rd.pts, w: rd.w, z: TOP_Q, tier: 2, kind: rd.kind });
  // steps from the quarter's spine up onto the core's meadow
  const rWall = Q.rC - GROW.MEADOW_INSET;
  const st = sub([Math.cos(Q.t) * (rWall + 1.6), Math.sin(Q.t) * (rWall + 1.6)], Q.at);
  L.props.push({ type: 'steps', tier: 1, at: st, rot: Q.t, drop: TOP_CORE - TOP_Q });
  // a jetty off the far end, and a few trees along the shore
  L.props.push({ type: 'dock', edge: { tier: 0, deg: ((Q.t + 0.5) * 180) / Math.PI }, rot: Q.t + 0.5, len: 22, water: true });
  return L;
}

const PAD_TOPS = ['moss', 'moss', 'olive', 'moss', 'moss', 'olive'];
const padTop = (p) => PAD_TOPS[seedOf(p.name) % PAD_TOPS.length];

/** The newest project's plot, as an island of its own (it folds up when it's added). */
function plotIsland(lot, p, z, Q) {
  // everything relative to the plot's centre; lots on a quarter are quarter-relative already
  const off = Q ? Q.at : [0, 0];
  const c = lot.center;
  const rel = (q) => sub(q, c);
  const tiers = [T(lot.poly.map(rel), GROW.PAD_H, 'kraftDark', padTop(p), { zb: z, center: [0, 0] })];
  const props = [], roads = [];
  const relLot = { ...lot, poly: lot.poly.map(rel), corners: lot.corners.map(rel), center: [0, 0], front: rel(lot.front) };
  dressBuilt(relLot, p, 0, 0, z + GROW.PAD_H, props, roads, true);
  const n = sub(lot.center, lot.front), l = len(n);
  return {
    id: 'plot-' + p.slug, group: 'projects', generated: true, district: true, onLand: true,
    slug: p.slug, at: add(off, c), r: 50, tiers, props, roads,
    zones: [{ slug: p.slug, poly: relLot.poly, z: z + GROW.PAD_H }],
    hinge: { p: relLot.front, n: [n[0] / l, n[1] / l], z },
  };
}
