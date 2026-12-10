// r2-15: Projects as a TERRACED HILL. Grown from the project list (projects.js). Pure data, no DOM.
//
//   growHill(list, portrait)  ->  { base, levels, cap, lot, K, r, reach(theta), capacity }
//
// The hill's plan is fixed from the start: ten stacked terraces (levels 0-8 hold projects, level 9
// is the crown), each a slightly smaller ellipse than the one below, set further back. So the
// terraces are deep on the side that faces the camera (about 39 units) and only a sliver at the
// back: the hill is a hillside town that faces the viewer, like an amphitheatre, and a lower
// terrace's buildings are never behind a higher one.
//
//   ORDER  The oldest project sits on the lowest terrace, by the harbour; the newest is always the
//          highest building in town. A switchback road climbs from the harbour: left to right on
//          level 0, up a flight of steps, right to left on level 1, and so on. Walking up the road
//          is reading the list in order. Each level holds a fixed number of lots (CAP).
//   GROWTH A level is only built when its first project arrives. Above the town sits the WILD
//          HILLTOP: three layers of uncut green contour card with trees, the land the next
//          terraces will be cut from. A new terrace rises under the wild hilltop and lifts it,
//          so the hill gains a tier and gets taller; its footprint never changes. Nothing that
//          was already built ever moves.
//   SEED   Outlines wobble a little (seeded per level); lot sizes come from the landmark.
//          Positions come only from a project's index, never from its name.
//
// Coordinates: world units (x, y on the sea, z up), relative to the hill's centre. "Hill coords"
// (u, v): u runs across the screen (right +), v toward the camera (down the screen +).
// Each part is its own island definition (own merged mesh, own draw call): the base (beach,
// harbour, level 0), one island per built level, the wild cap, and the newest project's lot (kept
// separate so it can fold up on its own).
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

export const HILL = {
  // ellipse of level k: semi-axes (A0 - k a, B0 - k b), centre shifted back by k s
  D: { A0: 240, B0: 232, a: 18, b: 21, s: 18, ARC: 0.87 }, // desktop; ARC: half-angle of the lot arc
  P: { A0: 172, B0: 250, a: 11, b: 23, s: 20, ARC: 0.96 }, // phone (portrait): narrower, deeper
  CAP: [4, 4, 4, 4, 4, 3, 3, 3, 2], // lots per level, foot to top (31 in all)
  H: 13,               // each terrace step
  BASE_H: [7, 2, 8],   // beach, moss sheet, level 0 -> level 0's top at 17
  BEACH: 16, SHEET: 9, // the beach and the sheet reach this far beyond level 0
  ROAD_T: 0.17,        // the road, as a share of the way across a terrace (outer edge 0, wall 1)
  LOT_T: 0.6,          // lot centres
  PLOT_H: 2.2,         // a lot's raised plot
  WILD: 3,             // layers of wild hilltop above the town
  WILD_SHRINK: [0.9, 0.64, 0.4], // each wild layer is drawn in this much from its planned outline
  N: 96,               // outline vertices
};
export const CAPACITY = HILL.CAP.reduce((a, b) => a + b, 0);
const NL = HILL.CAP.length; // levels that hold projects; level NL is the crown
const TAU = Math.PI * 2;
const SQ = Math.SQRT1_2;
/** Hill coords (u across, v toward the camera) -> world (x, y). A rotation, so lengths carry over. */
const W = ([u, v]) => [(u + v) * SQ, (v - u) * SQ];
export const ztop = (k) => HILL.BASE_H[0] + HILL.BASE_H[1] + HILL.BASE_H[2] + k * HILL.H;

/** How far each landmark reaches from its base (world units). */
const FOOTPRINT = { books: 13, cards: 11, airstrip: 22, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 6, castle: 10, clockTower: 8, workshop: 13 };
const footprint = (p) => FOOTPRINT[p.landmark] ?? 12;

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const norm = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const inPoly = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/** Where lot j sits along level k's arc, in road order. Every row starts a little short of a
 *  quarter-step in; as the road runs the other way on the next level up, rows end up staggered by
 *  half a lot, so a building never stands straight behind the one below it. */
const lotFrac = (k, j) => (j + 0.3) / HILL.CAP[k];

/** Which level and slot the i-th project (0 = oldest) takes. */
export function slotOf(i) {
  let k = 0, c = 0;
  while (k < NL - 1 && i >= c + HILL.CAP[k]) { c += HILL.CAP[k]; k++; }
  return { k, j: i - c };
}

function shape(G) {
  const ph = Array.from({ length: NL + 1 }, (_, k) => { const R = rng(hash('terrace:' + k)); return [R() * TAU, R() * TAU, R() * TAU, R() * TAU]; });
  const centre = (k) => [0, -G.s * k];
  /** Level k's outline point at angle th (hill coords). th = pi/2 faces the camera. The wobble is
   *  only on the camera side, so the thin back of each terrace never cuts into the one below. */
  const pt = (k, th, { amp = 2.4, shrink = 0, wild = false } = {}) => {
    const A = G.A0 - k * G.a, B = G.B0 - k * G.b, c = -G.s * k, p = ph[k];
    const f = wild ? 0.35 + 0.65 * Math.max(0, Math.sin(th)) : Math.max(0, Math.sin(th));
    const d = amp * (0.6 * Math.sin(3 * th + p[0]) + 0.4 * Math.sin(7 * th + p[1]) + (wild ? 0.5 * Math.sin(11 * th + p[2]) : 0)) * f - shrink;
    const nu = Math.cos(th) / A, nv = Math.sin(th) / B, nl = Math.hypot(nu, nv);
    return [A * Math.cos(th) + (d * nu) / nl, c + B * Math.sin(th) + (d * nv) / nl];
  };
  const ring = (k, opts) => Array.from({ length: HILL.N }, (_, i) => pt(k, (i / HILL.N) * TAU, opts));
  /** A point across level k's terrace: t = 0 at its outer edge, 1 at the foot of level k + 1. */
  const band = (k, th, t) => lerp(pt(k, th), pt(k + 1, th), t);
  /** Level k's lot arc: from its start (the side the road comes in from) to its end. */
  const arc = (k) => {
    const dir = k % 2 ? -1 : 1; // even levels run left to right on screen, odd ones back
    const a = Math.PI / 2 + G.ARC * dir, b = Math.PI / 2 - G.ARC * dir;
    const M = 160, ths = [], cum = [0];
    let prev = band(k, a, HILL.LOT_T);
    for (let i = 0; i <= M; i++) {
      const th = a + ((b - a) * i) / M, q = band(k, th, HILL.LOT_T);
      ths.push(th);
      if (i) cum.push(cum[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
      prev = q;
    }
    const L = cum[M];
    const at = (f) => { const s = f * L; let i = 1; while (i < M && cum[i] < s) i++; const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return ths[i - 1] + (ths[i] - ths[i - 1]) * u; };
    return { a, b, dir, L, at };
  };
  return { pt, ring, band, arc, centre };
}

/** An octagonal plot (hill coords): half-length l along the tangent, half-depth d across. */
function plot(c, tg, nn, l, d, ch = 3.2) {
  const P = (x, y) => add(add(c, tg, x), nn, y);
  return [P(-l + ch, -d), P(l - ch, -d), P(l, -d + ch), P(l, d - ch), P(l - ch, d), P(-l + ch, d), P(-l, d - ch), P(-l, -d + ch)];
}

/**
 * Grow the hill for a project list (oldest first). Everything relative to the hill's centre.
 */
export function growHill(list, portrait = false) {
  const G = portrait ? HILL.P : HILL.D;
  const S = shape(G);
  const n = Math.min(list.length, CAPACITY);
  const K = n ? slotOf(n - 1).k : 0; // the highest built level
  const H = HILL.H;
  const arcs = Array.from({ length: NL }, (_, k) => S.arc(k));
  const toW = (poly) => poly.map(W);

  // ---------- lots: where every project sits ----------
  const lots = list.slice(0, n).map((p, i) => {
    const { k, j } = slotOf(i);
    const A = arcs[k], th = A.at(lotFrac(k, j));
    const c = S.band(k, th, HILL.LOT_T);
    const tg = norm(sub(S.band(k, th - 0.01 * A.dir, HILL.LOT_T), S.band(k, th + 0.01 * A.dir, HILL.LOT_T))).map((v) => -v);
    const nn = norm(sub(S.pt(k + 1, th), S.pt(k, th))); // into the hill
    const fp = footprint(p);
    const l = Math.min(26, Math.max(15, fp + 6)), d = Math.min(12.5, Math.max(10, fp * 0.55 + 5));
    const poly = plot(c, tg, nn, l, d);
    const roadAt = S.band(k, th, HILL.ROAD_T);
    return { p, i, k, j, th, c, tg, nn, poly, roadAt, front: add(c, nn, -d), fp };
  });
  const newest = lots.length ? lots[lots.length - 1] : null;

  // ---------- the parts' casts onto each other (shadows): solid things above level k ----------
  const solids = []; // { k (the level it stands on), poly (world), top }
  for (let k = 1; k <= K; k++) solids.push({ on: k - 1, poly: toW(S.ring(k)), top: ztop(k) });

  // the wild cap: up to three layers of uncut hill above the town
  const capTiers = [], capProps = [];
  for (let j = 1; j <= HILL.WILD && K + j <= NL; j++) {
    const m = K + j, rho = HILL.WILD_SHRINK[j - 1], c = S.centre(m);
    const poly = S.ring(m, { amp: 4.5, shrink: 3.5, wild: true }).map(([u, v]) => [c[0] + (u - c[0]) * rho, c[1] + (v - c[1]) * rho]);
    capTiers.push({ poly: toW(poly), z0: ztop(m - 1), h: H, side: j === 1 ? 'olive' : 'forest', top: j === HILL.WILD ? 'olive' : 'moss', hp: poly });
    solids.push({ on: m - 1, poly: toW(poly), top: ztop(m) });
  }
  const castsOn = (k, tier) => solids.filter((s) => s.on >= k && s.top - ztop(k) <= 3.2 * H)
    .map((s) => ({ poly: s.poly, top: s.top, tier }));

  // ---------- road, steps and lots of one level ----------
  /** Props, roads and zones for level k (on the island tier index `tier`, raw / real). */
  function dress(k, { tier, real }) {
    const props = [], roads = [], zones = [];
    const A = arcs[k], top = ztop(k);
    const mine = lots.filter((q) => q.k === k);
    const last = mine.length ? mine[mine.length - 1] : null;
    // the road along the terrace: from where the steps land, past every lot, to the next steps
    const pts = [];
    pts.push(add(S.pt(k, A.a), norm(sub(S.pt(k + 1, A.a), S.pt(k, A.a))), 2.5));
    const goesOn = k < K; // the next level is built: the road runs on to its steps
    const endTh = goesOn ? A.b : last ? last.th + 0.02 * A.dir * -1 : A.a;
    const M = 40;
    for (let i = 0; i <= M; i++) {
      const th = A.a + ((endTh - A.a) * i) / M;
      pts.push(S.band(k, th, HILL.ROAD_T));
    }
    if (goesOn) {
      // the foot of the steps up to level k + 1 (the steps themselves belong to that level, so they rise with it)
      const wall = S.pt(k + 1, A.b), out = norm(sub(S.pt(k, A.b), wall));
      pts.push(add(wall, out, 13));
    } else if (last) {
      pts.push(S.band(k, last.th - 0.035 * A.dir, HILL.ROAD_T));
    }
    if (pts.length > 2) roads.push({ pts: toW(pts), z: top, tier });
    // the lots (the newest one is its own island; its path stays here)
    for (const q of mine) {
      roads.push({ pts: toW([q.roadAt, q.front]), z: top, tier, w: 3.2 });
      if (q === newest) continue;
      props.push(...lotProps(q, real, 0));
      zones.push({ slug: q.p.slug, poly: toW(q.poly), z: top + HILL.PLOT_H });
    }
    // trees on the terrace's sides, beyond the lot arc (fixed per level, never move)
    const TR = rng(hash('terrace-trees:' + k));
    for (const side of [-1, 1]) {
      const th0 = Math.PI / 2 + side * (G.ARC + 0.12), th1 = Math.PI / 2 + side * (Math.PI / 2 + 0.35);
      const nT = 2 + Math.floor(TR() * 2);
      for (let i = 0; i < nT; i++) {
        const th = th0 + ((th1 - th0) * (i + 0.3 + TR() * 0.4)) / nT;
        const depth = Math.hypot(...sub(S.pt(k + 1, th), S.pt(k, th)));
        if (depth < 12) continue;
        props.push({ type: 'tree', tier: real, at: W(S.band(k, th, 0.5)), s: Math.min(0.75, 0.42 + depth * 0.012) + TR() * 0.12, round: TR() < 0.4 });
      }
    }
    // the town's edge: a crane and a stack of card where the next project will go
    if (k === K && n < CAPACITY) {
      const next = mine.length < HILL.CAP[k] ? A.at(lotFrac(k, mine.length)) : A.b;
      const c = S.band(k, next, HILL.LOT_T + 0.08), tg = norm(sub(S.band(k, next + 0.01, 0.5), S.band(k, next - 0.01, 0.5)));
      const tw = W(tg);
      props.push({ type: 'crane', tier: real, at: W(add(c, tg, -6)), rot: Math.atan2(tw[1], tw[0]) });
      props.push({ type: 'paperStack', tier: real, at: W(add(c, tg, 9)), n: 4 });
    }
    return { props, roads, zones };
  }
  /** A lot's raised plot and its landmark, sitting on a tier (`real` index) of an island. */
  function lotProps(q, real, dz) {
    const c = q.c;
    return [
      { type: 'plot', tier: real, at: W(c), poly: toW(q.poly.map((v) => sub(v, c))), h: HILL.PLOT_H, dz },
      { type: q.p.landmark, tier: real, at: W(add(c, q.nn, 1.5)), dz: dz + HILL.PLOT_H, label: q.p.label, slug: q.p.slug, seed: seedOf(q.p.name), order: q.i + 1 },
    ];
  }
  /** The flight of steps from level k - 1 up to level k (props of level k, so they rise with it). */
  function steps(k, real) {
    const th = arcs[k].a, wall = S.pt(k, th), out = norm(sub(S.pt(k - 1, th), wall));
    const w = W(out);
    return { type: 'stairs', tier: real, at: W(add(wall, out, 0.4)), dir: w, drop: H, dz: -H, n: 5, run: 2.3, width: 7.5 };
  }

  // ---------- the base: beach, sheet, level 0 and the harbour ----------
  const [hB, hS, h0] = HILL.BASE_H;
  /** Level 0's outline pushed out by d (for the beach and the sheet under it). */
  const grown = (d) => S.ring(0).map(([u, v]) => { const l = Math.hypot(u, v) || 1; return [u * (1 + d / l), v * (1 + d / l)]; });
  const baseTiers = [
    { poly: toW(grown(HILL.BEACH)), h: hB, side: 'kraft', top: 'sand' },
    { poly: toW(grown(HILL.SHEET)), h: hS, side: 'moss', top: 'moss', sheet: true },
    { poly: toW(S.ring(0)), h: h0, side: 'kraftDark', top: 'meadow' },
  ];
  // the harbour: a stone pier at the start of the road, a jetty and a tied-up boat
  const thH = arcs[0].a + 0.05;
  const edge0 = S.pt(0, thH), outH = norm(sub(edge0, S.pt(1, thH)));
  const sideH = [-outH[1], outH[0]];
  const pierPoly = [add(add(edge0, outH, 6), sideH, -9), add(add(edge0, outH, 42), sideH, -9), add(add(edge0, outH, 46), sideH, -4), add(add(edge0, outH, 46), sideH, 9), add(add(edge0, outH, 6), sideH, 9)];
  baseTiers.push({ poly: toW(pierPoly), h: 6.2, side: 'kraftDark', top: 'sand', base: -1, z0: 0 });
  const baseDress = dress(0, { tier: 2, real: 1 });
  const baseProps = [...baseDress.props];
  const outW = W(outH);
  const rotH = Math.atan2(outW[1], outW[0]);
  baseProps.push({ type: 'dock', at: W(add(add(edge0, outH, 44), sideH, 3)), rot: rotH, len: 26, water: true });
  baseProps.push({ type: 'boatTied', at: W(add(add(edge0, outH, 60), sideH, 14)), water: true, heading: rotH + Math.PI / 2 });
  baseProps.push({ type: 'stairs', tier: 0, at: W(add(edge0, outH, 0.4)), dir: outW, drop: h0 + hS, dz: hS, n: 4, run: 2.3, width: 7.5 });
  baseProps.push({ type: 'bollard', tier: 2, at: W(add(add(edge0, outH, 36), sideH, -6)) }, { type: 'bollard', tier: 2, at: W(add(add(edge0, outH, 24), sideH, -6)) });
  baseProps.push({ type: 'crates', tier: 2, at: W(add(add(edge0, outH, 16), sideH, 4)), rot: rotH });
  const base = {
    tiers: baseTiers, props: baseProps, roads: baseDress.roads, zones: baseDress.zones,
    casts: castsOn(0, 2),
    r: (G.A0 + G.B0) / 2 + HILL.BEACH,
  };

  // ---------- one island per built level ----------
  const levels = [];
  for (let k = 1; k <= K; k++) {
    const d = dress(k, { tier: 0, real: 0 });
    d.props.push(steps(k, 0));
    levels.push({
      id: 'level-' + k, group: 'projects', generated: true, level: k, noRings: true,
      at: [0, 0], r: (G.A0 + G.B0) / 2 - k * (G.a + G.b) / 2,
      tiers: [{ poly: toW(S.ring(k)), z0: ztop(k - 1), h: H, side: 'kraft', top: 'meadow' }],
      props: d.props, roads: d.roads, zones: d.zones, casts: castsOn(k, 0),
      rise: { z: ztop(k - 1) },
    });
  }

  // ---------- the wild hilltop ----------
  {
    const R = rng(hash('wild:' + K + ':' + (portrait ? 'p' : 'd')));
    capTiers.forEach((t, j) => {
      const next = capTiers[j + 1];
      const pts = [];
      for (let tries = 0; tries < 400 && pts.length < (j === capTiers.length - 1 ? 7 : j === 0 ? 26 : 16); tries++) {
        // on the band this layer shows between its edge and the next layer's (same angle), or
        // anywhere on the top layer
        const i = Math.floor(R() * t.hp.length), q = t.hp[i];
        const c = next ? next.hp[i] : S.centre(K + j + 1);
        const f = next ? 0.15 + R() * 0.7 : R() * 0.8;
        const at = lerp(q, c, f), dd = (pp) => Math.hypot(pp[0] - at[0], pp[1] - at[1]);
        const w = W(at);
        if (!inPoly(w, t.poly)) continue;
        if (next && inPoly(w, next.poly)) continue;
        if (next && next.hp.some((pp) => dd(pp) < 7)) continue;
        if (t.hp.some((pp) => dd(pp) < 5)) continue;
        if (pts.some((pp) => dd(pp) < 10.5)) continue;
        pts.push(at);
        capProps.push({ type: 'tree', tier: j, at: w, s: 0.6 + R() * 0.35, round: R() < 0.3, mat: R() < 0.5 ? 'forest' : undefined });
      }
      if (j === capTiers.length - 1) {
        const c = S.centre(K + j + 1);
        capProps.push({ type: 'summit', tier: j, at: W(add(c, [0, 6])) });
        capProps.push({ type: 'rock', tier: j, at: W(add(c, [-14, 12])), s: 0.7 });
      }
    });
  }
  const cap = capTiers.length ? {
    id: 'hill-cap', group: 'projects', generated: true, noRings: true, at: [0, 0], r: 80,
    tiers: capTiers.map(({ hp, ...t }, j) => ({ ...t, base: j - 1 })), props: capProps, roads: [], zones: [],
    capLift: H,
  } : null;

  // ---------- the newest project's lot: its own island, so it can fold up on its own ----------
  let lot = null;
  if (newest) {
    const q = newest, c = q.c;
    lot = {
      id: 'lot-' + q.p.slug, group: 'projects', generated: true, district: true, noRings: true, newest: true,
      slug: q.p.slug, order: q.i + 1, level: q.k, at: [0, 0], r: 24,
      tiers: [{ poly: toW(q.poly), z0: ztop(q.k), h: HILL.PLOT_H, side: 'kraftDark', top: 'sand', center: W(c) }],
      props: [{ type: q.p.landmark, tier: 0, at: W(add(c, q.nn, 1.5)), label: q.p.label, slug: q.p.slug, seed: seedOf(q.p.name), order: q.i + 1 }],
      roads: [], zones: [{ slug: q.p.slug, poly: toW(q.poly), z: ztop(q.k) + HILL.PLOT_H }],
      rise: { p: W(c), z: ztop(q.k), n: W(q.tg) },
    };
  }

  // how far the hill reaches toward world angle t (for keeping the other islands clear)
  const outline = [...baseTiers[0].poly, ...baseTiers[3].poly];
  const reach = (t) => {
    let m = 0;
    for (const [x, y] of outline) {
      const a = Math.atan2(y, x), da = Math.abs(((a - t + Math.PI * 3) % TAU) - Math.PI);
      if (da < 0.7) m = Math.max(m, Math.hypot(x, y) * Math.cos(da));
    }
    return m;
  };
  const r = Math.max(...outline.map(([x, y]) => Math.hypot(x, y)));
  const levelOf = Object.fromEntries(lots.map((q) => [q.p.slug, q.k]));
  return { base, levels, cap, lot, K, n, r, reach, capacity: CAPACITY, levelOf };
}
