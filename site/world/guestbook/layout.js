// The Guestbook island's layout (docs/sections/guestbook.md, phase 3): where each approved guest's
// knick-knack stands, and the lobes of land the island grows as it fills. Ported from the concepts'
// refit (sketches/sections/guestbook/_shared/island.js), made incremental so nothing ever moves:
//
//   - The state is { lobes: [...], spots: { <entry id>: { kind, at: [x, y] } } }, relative to the
//     island's centre. The API stores it; the admin app works out each approval's changes with
//     place() and sends them; the world and the plain page read it.
//   - place(state, entry) gives the spot a new guest takes (seeded by the entry's id), and any lobe
//     it needs. A lobe arrives once FULL of the dry spots are taken; land is only ever added. When a
//     lobe's land reaches a beach piece it now stands on grass (its kind becomes land); a boat it
//     reaches is moored again: those are the only changes to a placed piece.
//   - Past CAP pieces on the island, the oldest steps off (into the book only) before the new one
//     takes a spot, and the island stops growing.
//   - Removing an entry frees its spot for a later guest; lobes stay.
//
// The world builds the island from the state with apply(). Everything here is plain math on the
// world's own modules: no DOM, so the admin app and the tests use it too.
import { ISLANDS, buildIsland, rng } from '../geometry.js';
import { instance, FRONT, rotPoint, defaults } from '../knicks/kit.js';
import { Field, ellipse, capsule, outline } from '../grow.js';
import INN from './inn.js';
import { model } from './pieces/index.js';

/** At most this many pieces stand on the island; the rest are in the book only (Ben, 2026-12-15). */
export const CAP = 160;
export const R0 = 110;
/** A new lobe arrives once this share of the dry spots is taken (room to breathe). */
export const FULL = 0.55;
export const MAX_LOBES = 14;
const SP = 13; // slot spacing (a piece is about 6–10 across)
/** Glow in dev mode: Ben's pick from the bench (soft). */
export const GLOW = 0.3;
export const INN_FACING = -0.45; // a three-quarter view: its front and one side
const KEEP = ['house', 'signpost', 'lectern', 'lamppost'];
const TREES = [[-52, 10, 0.9], [-56, -30, 0.75], [4, -62, 0.85], [44, -44, 0.8, true]];
const INSET = [0, 9, 14]; // sand, the dark sheet, the meadow: lobes get an even beach

export const emptyState = () => ({ lobes: [], spots: {} });
/** Where a piece can stand (a list of 'land' | 'beach' | 'water'). */
export const whereOf = (piece) => model(piece)?.where || ['land'];
const r2 = (v) => Math.round(v * 100) / 100;

const hull2 = (pts) => {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
export const inPoly = (pt, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
export const edgeDist = (pt, poly) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy;
    const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / l2));
    best = Math.min(best, Math.hypot(pt[0] - a[0] - vx * t, pt[1] - a[1] - vy * t));
  }
  return best;
};
const polyComp = (poly) => {
  const bb = poly.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  return { bb, f: (x, y) => (inPoly([x, y], poly) ? -1 : 1) * edgeDist([x, y], poly) };
};
/** Each card layer: the base layer smooth-unioned with every lobe (and a neck back to the island). */
function lobedPolys(base, lobes) {
  return base.map((poly, k) => {
    const F = new Field(1);
    F.noise.fill(0);
    F.add(polyComp(poly));
    for (const L of lobes) {
      F.add(ellipse(L.c[0], L.c[1], L.a - INSET[k], L.b - INSET[k], L.rot));
      const w = L.b - INSET[k] - 6;
      F.add(capsule([L.neck, L.c], [w, w]));
    }
    return outline(F, 0, { allowMany: true });
  });
}
/** The next lobe: the nearest stretch of coast (the island stays compact), seeded by how many lobes
 *  came before, and rarely straight behind the inn, where the camera can't see it. */
function nextLobe(sand, k) {
  const R = rng(31 * (k + 1) + 5);
  let best = null;
  const a0 = R() * Math.PI * 2;
  for (let i = 0; i < 24; i++) {
    const a = a0 + (i / 24) * Math.PI * 2, d = [Math.cos(a), Math.sin(a)];
    let cd = 0;
    for (let t = 0; t < 900; t += 3) if (inPoly([d[0] * t, d[1] * t], sand)) cd = t;
    const score = cd + (d[0] + d[1] < -0.9 ? 70 : 0) + R() * 30;
    if (!best || score < best.score) best = { score, a, cd };
  }
  const a = 54 + R() * 14, b = 38 + R() * 10, off = best.cd + b * 0.45;
  const c = [Math.cos(best.a) * off, Math.sin(best.a) * off];
  const nd = Math.max(0, best.cd - 50), neck = [Math.cos(best.a) * nd, Math.sin(best.a) * nd];
  const L = { c, a, b, neck, rot: best.a + Math.PI / 2, tree: [c[0] + (R() - 0.5) * a * 0.8, c[1] + (R() - 0.5) * b * 0.6], ts: 0.6 + R() * 0.3 };
  return JSON.parse(JSON.stringify(L, (_k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));
}

/**
 * The layout for the Guestbook's island def (geometry.js ISLANDS). One per page; shapes are cached
 * by their lobes.
 */
export function createLayout(def = ISLANDS.find((d) => d.id === 'guestbook')) {
  const base = { ...def, props: def.props.slice() }; // before apply() rewrites the def
  const innHull = hull2(instance(INN, defaults(INN), 0, 0, 0, INN_FACING).meshes.flatMap((m) => m.faces.flatMap((f) => f.p.map((p) => [p[0], p[1]]))));
  const nearInn = (pt, at, pad) => { const h = innHull.map(([x, y]) => [x + at[0], y + at[1]]); return inPoly(pt, h) || edgeDist(pt, h) < pad; };
  const k = R0 / 95, off = [-10 * k, -10 * k], squeeze = 0.88 * k;
  const T = (s, h, side, top, o) => ({ s, h, side, top, off: o });
  let basePolys = null;
  const cache = new Map();

  function shape(lobes) {
    const at = ([x, y]) => [off[0] + x * squeeze, off[1] + y * squeeze];
    const fixed = base.props.filter((p) => KEEP.includes(p.type)).map((p) => ({ ...p, at: at(p.at) }));
    const house = fixed.find((p) => p.type === 'house');
    Object.assign(house, { type: 'inn', build: (X, Y, Z) => instance(INN, defaults(INN), X, Y, Z, INN_FACING) });
    const clear = (p) => p === house || !nearInn(p.at, house.at, 5);
    const trees = TREES.map(([x, y, s, round]) => ({ type: 'tree', tier: 1, at: at([x, y]), s, round })).filter(clear);
    let tiers = [T(1, 8, 'kraft', 'sand'), { s: 0.84, h: 2.5, side: 'kraftDark', top: 'kraftDark', sheet: true, off }, T(0.8, 10, 'moss', 'meadow', off)];
    if (lobes.length) {
      basePolys ||= buildIsland({ ...base, r: R0, tiers, props: [] }, 0, 0).tiers.map((t) => t.poly);
      const P = lobedPolys(basePolys, lobes);
      tiers = [{ poly: P[0], h: 8, side: 'kraft', top: 'sand' }, { poly: P[1], h: 2.5, side: 'kraftDark', top: 'kraftDark', sheet: true }, { poly: P[2], h: 10, side: 'moss', top: 'meadow', s: 0.8 }];
      for (const L of lobes) if (inPoly(L.tree, P[2]) && edgeDist(L.tree, P[2]) > 8) trees.push({ type: 'tree', tier: 1, at: L.tree, s: L.ts, round: L.ts < 0.72 });
    }
    return { d: { ...base, r: R0, tiers, concave: lobes.length > 0, props: [...fixed.filter(clear), ...trees] }, house };
  }

  /** Every spot a piece could take, for these lobes: land, beach and water (moorings). */
  function slots(lobes) {
    const key = JSON.stringify(lobes);
    if (cache.has(key)) return cache.get(key);
    const { d, house } = shape(lobes), isl = buildIsland(d, 0, 0);
    const sand = isl.tiers[0].poly, sheet = isl.tiers[1].poly, meadow = isl.tiers[2].poly;
    const blocked = (pt) => isl.props.some((p) => {
      if (p.type === 'tuft') return false;
      const [x, y] = p.base;
      if (p.type === 'inn') return nearInn(pt, [x, y], 7);
      return Math.hypot(pt[0] - x, pt[1] - y) < (p.type === 'tree' ? 11 : 10);
    });
    const out = { land: [], beach: [], water: [] };
    const N = 40;
    for (let row = -N; row <= N; row++) {
      for (let col = -N; col <= N; col++) {
        const pt = [r2(col * SP + (row % 2 ? SP / 2 : 0)), r2(row * SP * 0.87)];
        if (blocked(pt)) continue;
        if (inPoly(pt, meadow)) { if (edgeDist(pt, meadow) > 6) out.land.push(pt); }
        else if (inPoly(pt, sand) && !inPoly(pt, sheet) && edgeDist(pt, sand) > 6 && edgeDist(pt, sheet) > 6) out.beach.push(pt);
      }
    }
    // moorings: two rings offset from the coast, none behind the inn
    for (const [out0, step] of [[11, 17], [25, 20]]) {
      for (let i = 0; i < sand.length; i++) {
        const a = sand[i], b = sand[(i + 1) % sand.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nrm = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
        for (let t = 0; t < L; t += step) {
          const pt = [r2(a[0] + ((b[0] - a[0]) * t) / L + nrm[0] * out0), r2(a[1] + ((b[1] - a[1]) * t) / L + nrm[1] * out0)];
          const len = Math.hypot(...pt);
          if ((pt[0] + pt[1]) / len < -0.35 || inPoly(pt, sand) || edgeDist(pt, sand) < out0 - 2) continue;
          if (out.water.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < step * 0.8)) continue;
          out.water.push(pt);
        }
      }
    }
    const tierZ = { land: isl.tiers[2].z0 + isl.tiers[2].h, beach: isl.tiers[0].z0 + isl.tiers[0].h, water: 0 };
    const s = { ...out, d, house, isl, tierZ, polys: isl.tiers.map((t) => t.poly) };
    cache.set(key, s);
    return s;
  }

  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < SP * 0.75;
  const freeOf = (s, spots) => {
    const taken = Object.values(spots).map((p) => p.at);
    const free = {};
    for (const kind of ['land', 'beach', 'water']) free[kind] = s[kind].filter((pt) => !taken.some((t) => near(t, pt)));
    return free;
  };
  const dryCount = (spots) => Object.values(spots).filter((p) => p.kind !== 'water').length;

  /**
   * A new guest's spot. entry: { id, piece, want? } (want: the spot they were shown, taken if free). Returns { state, changes, spot }: the new state (the
   * old one is left alone), and each placed entry whose spot changed ({ id, spot }, null when it
   * stepped off the island), the new one included. spot is null if no spot is left (never, in
   * practice: the cap comes first).
   */
  function place(state, entry) {
    const lobes = state.lobes.slice(), spots = { ...state.spots }, changes = new Map();
    const where = whereOf(entry.piece);
    // the cap: the oldest guest steps off the island first
    const ids = Object.keys(spots).map(Number).sort((a, b) => a - b);
    while (ids.length >= CAP) { const old = ids.shift(); delete spots[old]; changes.set(old, null); }
    let s = slots(lobes), free = freeOf(s, spots);
    const atCap = ids.length >= CAP - 1;
    while (!atCap && lobes.length < MAX_LOBES && (dryCount(spots) >= (s.land.length + s.beach.length) * FULL || !where.some((kd) => free[kd].length))) {
      lobes.push(nextLobe(s.isl.tiers[0].poly, lobes.length));
      s = slots(lobes);
      const [sand, , meadow] = s.polys;
      const moor = [];
      for (const [id, p] of Object.entries(spots)) {
        if (p.kind === 'beach' && inPoly(p.at, meadow)) { spots[id] = { ...p, kind: 'land' }; changes.set(+id, spots[id]); }
        if (p.kind === 'water' && (inPoly(p.at, sand) || edgeDist(p.at, sand) < 6)) { moor.push(+id); delete spots[id]; }
      }
      free = freeOf(s, spots);
      for (const id of moor) {
        if (!free.water.length) { changes.set(id, null); continue; }
        const at = free.water.splice(Math.floor(rng(id * 131 + lobes.length)() * free.water.length), 1)[0];
        spots[id] = { kind: 'water', at };
        changes.set(id, spots[id]);
        free.water = free.water.filter((pt) => !near(at, pt));
      }
    }
    // the spot the visitor was shown while signing (entry.want), if it's still free; else one of
    // the free spots, seeded by the entry's id
    const w = entry.want, wished = w && where.includes(w.kind) && Array.isArray(w.at) ? free[w.kind]?.find((pt) => Math.hypot(pt[0] - w.at[0], pt[1] - w.at[1]) < 0.5) : null;
    const kind = wished ? w.kind : where.slice().sort((a, b) => free[b].length - free[a].length).find((kd) => free[kd].length);
    let spot = null;
    if (kind) {
      const at = wished || free[kind][Math.floor(rng(entry.id * 7919 + 17)() * free[kind].length)];
      spot = { kind, at };
      spots[entry.id] = spot;
      changes.set(entry.id, spot);
    }
    return { state: { lobes, spots }, changes: [...changes].map(([id, sp]) => ({ id, spot: sp })), spot };
  }

  /** The state without an entry: its spot is free again; the lobes stay. */
  function remove(state, id) {
    const spots = { ...state.spots };
    delete spots[id];
    return { lobes: state.lobes, spots };
  }

  /** The shape for a state: outlines (sand, sheet, meadow), tier heights, the inn's footprint. */
  function info(state) {
    const s = slots(state.lobes);
    return {
      polys: s.polys,
      tierZ: s.tierZ,
      innFoot: innHull.map(([x, y]) => [x + s.house.at[0], y + s.house.at[1]]),
      /** A point on the inn (its model's anchors: odometer, door, sign), relative to the centre. */
      innAnchor(name) {
        const a = INN.anchors?.[name], h = s.house, z0 = s.tierZ.land;
        if (!a) return [h.at[0], h.at[1], z0 + 20];
        const p = rotPoint(a, 'z', INN_FACING + FRONT, [0, 0, 0]);
        return [h.at[0] + p[0], h.at[1] + p[1], z0 + p[2]];
      },
    };
  }

  /**
   * Rewrite the island's def (before the world builds) for a state and its entries: the shape, and
   * each placed entry's piece, tagged with its number (`entry: no`) so the world can find it.
   * entries: [{ id, no, piece, choices, facing }]. Returns the placed list [{ entry, kind, at, z }].
   */
  function apply(state, entries) {
    const s = slots(state.lobes), byId = new Map(entries.map((e) => [e.id, e]));
    const props = s.d.props.slice(), placed = [];
    for (const [id, sp] of Object.entries(state.spots)) {
      const e = byId.get(+id);
      if (!e || !model(e.piece)) continue;
      const z = s.tierZ[sp.kind];
      placed.push({ entry: e, kind: sp.kind, at: sp.at, z });
      props.push({ type: 'knick', tier: sp.kind === 'land' ? 1 : 0, at: sp.at, water: sp.kind === 'water', build: pieceBuild(e) });
    }
    Object.assign(def, { ...s.d, props });
    return placed;
  }

  return { place, remove, info, apply, slots };
}

/** A piece's world-ready prop build, tagged with its entry's number. */
export const pieceBuild = (e) => (X, Y, Z) => ({ ...instance(model(e.piece), e.choices, X, Y, Z, e.facing), entry: e.no, glow: GLOW });

/** Lay out a list of entries from scratch, in order (the demo, and tests). */
export function layoutAll(layout, entries, state = emptyState()) {
  for (const e of entries) state = layout.place(state, e).state;
  return state;
}
