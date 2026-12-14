// The Guestbook island for the phase 2 concepts: the knick-knack bench's refit (tools/knickbench/
// island.js, round 1's ratings: radius 110, a narrower beach, a bigger inn) holding the demo
// entries' pieces. Call refit() before the world boots; it rewrites the Guestbook's ISLANDS def.
//
//   refit({ entries, innId, max, grow, seed }) -> { r, placed, next(where), innAnchor(name), slots }
//     entries  the demo entries (demo.js), oldest first
//     innId    which inn (sketches/sections/guestbook/inns/), or 'today' for today's house
//     max      only the newest `max` entries stand on the island (the rest are in the book)
//     grow     false: the island stays at radius 110 however many sign (a concept handles the rest)
//
// Each piece's prop carries `entry: <no>`, so a concept finds it in the built world
// (__world.island('guestbook').isl.props). Positions here are relative to the island's centre.
import { ISLANDS, buildIsland, rng } from '../../../../site/world/geometry.js';
import { instance } from '../../../../site/world/knicks/kit.js';
import { FRONT, rotPoint, defaults } from '../../../../site/world/knicks/kit.js';
import { model } from './demo.js';
import { Field, ellipse, capsule, outline } from '../../../../site/world/grow.js';

const innFiles = import.meta.glob('../inns/*.js', { eager: true });
export const INNS = Object.entries(innFiles).sort(([a], [b]) => a.localeCompare(b)).map(([, m]) => m.default);

const T = (s, h, side, top, off) => ({ s, h, side, top, off });
const KEEP = ['house', 'signpost', 'lectern', 'lamppost'];
export const INN_FACING = -0.45; // a three-quarter view: its front and one side
const TREES = [[-52, 10, 0.9], [-56, -30, 0.75], [4, -62, 0.85], [44, -44, 0.8, true]];
export const R0 = 110;
/** Lobes: a new one arrives once this share of the dry spots is taken (room to breathe). */
export const FULL = 0.55;
const SP = 13; // slot spacing (a piece is about 6–10 across)
/** Glow in dev mode: Ben's pick from the bench's comparison (soft) */
export const GLOW = 0.3;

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

/** A piece's world-ready prop build, tagged with its entry. */
export const pieceBuild = (e) => (X, Y, Z) => ({ ...instance(model(e.piece), e.choices, X, Y, Z, e.facing), entry: e.no, glow: GLOW });

/** A polygon as a field component (grow.js): signed distance, negative inside. */
const polyComp = (poly) => {
  const bb = poly.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  return { bb, f: (x, y) => (inPoly([x, y], poly) ? -1 : 1) * edgeDist([x, y], poly) };
};
/** The island's card layers with lobes: each layer is the base layer's outline, smooth-unioned
 *  (grow.js's field, no coast noise) with every lobe, shrunk by that layer's inset. Land is only
 *  ever added, so nothing on the base island moves. */
const INSET = [0, 9, 14]; // sand, the dark sheet, the meadow: lobes get an even beach
function lobedPolys(base, lobes) {
  return base.map((poly, k) => {
    const F = new Field(1);
    F.noise.fill(0);
    F.add(polyComp(poly));
    for (const L of lobes) {
      F.add(ellipse(L.c[0], L.c[1], L.a - INSET[k], L.b - INSET[k], L.rot));
      // a neck back to the island, so the lobe's meadow joins the old meadow (no gully of sand)
      const w = L.b - INSET[k] - 6;
      F.add(capsule([L.neck, L.c], [w, w]));
    }
    return outline(F, 0, { allowMany: true });
  });
}
/** Where the next lobe goes: the nearest stretch of coast (the island stays compact), seeded, and
 *  rarely straight behind the inn, where the camera can't see it. */
function nextLobe(sand, R) {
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
  return { c, a, b, neck, rot: best.a + Math.PI / 2, tree: [c[0] + (R() - 0.5) * a * 0.8, c[1] + (R() - 0.5) * b * 0.6], ts: 0.6 + R() * 0.3 };
}

export function refit({ entries = [], innId = null, inn = null, innFacing = INN_FACING, max = Infinity, grow = true, growth = null, seed = 1, def: defIn = null } = {}) {
  // growth: 'radius' (grow = true: the island widens), 'none' (grow = false), or 'lobes' (land is added in lobes)
  growth ||= grow ? 'radius' : 'none';
  const def = defIn || ISLANDS.find((d) => d.id === 'guestbook');
  const innModel = inn || INNS.find((m) => m.id === innId) || (innId === 'today' ? null : INNS[0]); // inn: a concept's own inn model
  const innHull = innModel && hull2(instance(innModel, defaults(innModel), 0, 0, 0, innFacing).meshes.flatMap((m) => m.faces.flatMap((f) => f.p.map((p) => [p[0], p[1]]))));
  const nearInn = (pt, at, pad) => innHull && (() => { const h = innHull.map(([x, y]) => [x + at[0], y + at[1]]); return inPoly(pt, h) || edgeDist(pt, h) < pad; })();

  let basePolys = null;
  function shape(r, lobes = []) {
    const k = r / 95, off = [-10 * k, -10 * k], squeeze = 0.88 * k;
    const at = ([x, y]) => [off[0] + x * squeeze, off[1] + y * squeeze];
    const fixed = def.props.filter((p) => KEEP.includes(p.type)).map((p) => ({ ...p, at: at(p.at) }));
    const house = fixed.find((p) => p.type === 'house');
    if (innModel) Object.assign(house, { type: 'inn', build: (X, Y, Z) => instance(innModel, defaults(innModel), X, Y, Z, innFacing) });
    const clear = (p) => p === house || !nearInn(p.at, house.at, 5);
    const trees = TREES.map(([x, y, s, round]) => ({ type: 'tree', tier: 1, at: at([x, y]), s, round })).filter(clear);
    let tiers = [T(1, 8, 'kraft', 'sand'), { s: 0.84, h: 2.5, side: 'kraftDark', top: 'kraftDark', sheet: true, off }, T(0.8, 10, 'moss', 'meadow', off)];
    if (lobes.length) {
      basePolys ||= buildIsland({ ...def, r, tiers, props: [] }, 0, 0).tiers.map((t) => t.poly);
      const P = lobedPolys(basePolys, lobes);
      tiers = [{ poly: P[0], h: 8, side: 'kraft', top: 'sand' }, { poly: P[1], h: 2.5, side: 'kraftDark', top: 'kraftDark', sheet: true }, { poly: P[2], h: 10, side: 'moss', top: 'meadow', s: 0.8 }];
      for (const L of lobes) if (inPoly(L.tree, P[2]) && edgeDist(L.tree, P[2]) > 8) trees.push({ type: 'tree', tier: 1, at: L.tree, s: L.ts, round: L.ts < 0.72 });
    }
    return { d: { ...def, r, tiers, concave: lobes.length > 0, props: [...fixed.filter(clear), ...trees] }, house };
  }

  function slots(r, lobes = []) {
    const { d, house } = shape(r, lobes), isl = buildIsland(d, 0, 0);
    const sand = isl.tiers[0].poly, sheet = isl.tiers[1].poly, meadow = isl.tiers[2].poly;
    const blocked = (pt) => isl.props.some((p) => {
      if (p.type === 'tuft') return false;
      const [x, y] = p.base;
      if (p.type === 'house') return Math.abs(pt[0] - x) < 24 && Math.abs(pt[1] - y) < 19;
      if (p.type === 'inn') return nearInn(pt, [x, y], 7);
      return Math.hypot(pt[0] - x, pt[1] - y) < (p.clear || (p.type === 'tree' ? 11 : 10)); // a concept's prop can ask for more room
    });
    const out = { land: [], beach: [], water: [] };
    const N = lobes.length ? 40 : 24, reach = lobes.length ? Infinity : r * 1.1;
    for (let row = -N; row <= N; row++) {
      for (let col = -N; col <= N; col++) {
        const pt = [col * SP + (row % 2 ? SP / 2 : 0), row * SP * 0.87];
        if (Math.hypot(...pt) > reach || blocked(pt)) continue;
        if (inPoly(pt, meadow)) { if (edgeDist(pt, meadow) > 6) out.land.push(pt); }
        else if (inPoly(pt, sand) && !inPoly(pt, sheet) && edgeDist(pt, sand) > 6 && edgeDist(pt, sheet) > 6) out.beach.push(pt);
      }
    }
    if (lobes.length) { // moorings: two rings offset from the (concave) coast, none behind the inn
      for (const [out0, step] of [[11, 17], [25, 20]]) {
        for (let i = 0; i < sand.length; i++) {
          const a = sand[i], b = sand[(i + 1) % sand.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nrm = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
          for (let t = 0; t < L; t += step) {
            const pt = [a[0] + ((b[0] - a[0]) * t) / L + nrm[0] * out0, a[1] + ((b[1] - a[1]) * t) / L + nrm[1] * out0];
            const len = Math.hypot(...pt);
            if ((pt[0] + pt[1]) / len < -0.35 || inPoly(pt, sand) || edgeDist(pt, sand) < out0 - 2) continue;
            if (out.water.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < step * 0.8)) continue;
            out.water.push(pt);
          }
        }
      }
      return { ...out, d, house, isl };
    }
    for (const [out0, step] of [[11, 17], [25, 20]]) {
      const n = Math.round((Math.PI * 2 * (r + out0)) / step);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, dir = [Math.cos(a), Math.sin(a)];
        if (dir[0] + dir[1] < -0.35) continue;
        let lo = 0, hi = r * 2;
        for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; (inPoly([dir[0] * m, dir[1] * m], sand) ? (lo = m) : (hi = m)); }
        out.water.push([dir[0] * (lo + out0), dir[1] * (lo + out0)]);
      }
    }
    return { ...out, d, house, isl };
  }

  const show = entries.slice(Math.max(0, entries.length - max));
  if (growth === 'lobes') return lobed(show);
  const need = (k) => show.filter((e) => (model(e.piece).where || ['land']).every((w) => w === k)).length;
  let s;
  for (let r = R0; ; r += 8) {
    s = slots(r);
    const dry = show.length - need('water');
    if (growth !== 'radius' || (s.land.length >= need('land') * 1.1 + 4 && s.land.length + s.beach.length >= dry * 1.1 + 6) || r > 400) break;
  }
  const R = rng(seed * 7919 + 17);
  const free = { land: s.land, beach: s.beach, water: s.water };
  for (const k of Object.keys(free)) { const a = free[k]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  const tierZ = { land: s.isl.tiers[2].z0 + s.isl.tiers[2].h, beach: s.isl.tiers[0].z0 + s.isl.tiers[0].h, water: 0 };
  const placed = [];
  for (const e of show) {
    const kinds = (model(e.piece).where || ['land']).slice().sort((a, b) => free[b].length - free[a].length);
    const kind = kinds.find((k) => free[k].length);
    if (!kind) continue;
    const at = free[kind].pop();
    placed.push({ entry: e, kind, at, z: tierZ[kind] });
    s.d.props.push({ type: 'knick', tier: kind === 'land' ? 1 : 0, at, water: kind === 'water', build: pieceBuild(e) });
  }
  Object.assign(def, s.d);
  return api(s, placed, free, tierZ);

  /** Lobes: guests sign one by one; each takes a free spot (seeded), and when the island is nearly
   *  full a lobe of land arrives. Pieces already standing never move (a beach piece a lobe's meadow
   *  reaches simply stands on the grass; a boat its land reaches is moored again). */
  function lobed(list) {
    const lobes = [], R = rng(seed * 7919 + 17), LR = rng(seed * 31 + 5), taken = [];
    let s = slots(R0, lobes), free;
    const refree = () => {
      free = {};
      for (const k of ['land', 'beach', 'water']) free[k] = s[k].filter((pt) => !taken.some((t) => Math.hypot(t.at[0] - pt[0], t.at[1] - pt[1]) < SP * 0.75));
    };
    refree();
    for (const e of list) {
      const where = model(e.piece).where || ['land'];
      const dryTaken = taken.filter((t) => t.kind !== 'water').length;
      while ((dryTaken >= (s.land.length + s.beach.length) * FULL || !where.some((k) => free[k].length)) && lobes.length < 14) {
        lobes.push(nextLobe(s.isl.tiers[0].poly, LR));
        s = slots(R0, lobes);
        const [sand, , meadow] = s.isl.tiers.map((t) => t.poly);
        for (const t of taken) {
          if (t.kind === 'beach' && inPoly(t.at, meadow)) t.kind = 'land';
          if (t.kind === 'water' && (inPoly(t.at, sand) || edgeDist(t.at, sand) < 6)) t.moor = true;
        }
        refree();
        for (const t of taken.filter((x) => x.moor)) { t.moor = false; if (free.water.length) t.at = free.water.splice(Math.floor(R() * free.water.length), 1)[0]; }
      }
      const kind = where.slice().sort((a, b) => free[b].length - free[a].length).find((k) => free[k].length);
      if (!kind) continue;
      const at = free[kind].splice(Math.floor(R() * free[kind].length), 1)[0];
      taken.push({ entry: e, kind, at });
      for (const k of Object.keys(free)) free[k] = free[k].filter((pt) => Math.hypot(at[0] - pt[0], at[1] - pt[1]) >= SP * 0.75);
    }
    const tierZ = { land: s.isl.tiers[2].z0 + s.isl.tiers[2].h, beach: s.isl.tiers[0].z0 + s.isl.tiers[0].h, water: 0 };
    const placed = taken.map((t) => ({ entry: t.entry, kind: t.kind, at: t.at, z: tierZ[t.kind] }));
    for (const p of placed) s.d.props.push({ type: 'knick', tier: p.kind === 'land' ? 1 : 0, at: p.at, water: p.kind === 'water', build: pieceBuild(p.entry) });
    Object.assign(def, s.d);
    return { ...api(s, placed, free, tierZ), lobes, dry: s.land.length + s.beach.length };
  }
  function api(s, placed, free, tierZ) { return {
    r: s.d.r, placed, free, tierZ, innModel, house: s.house,
    /** The island's outlines (sand, sheet, meadow), relative to its centre: for printed maps. */
    polys: s.isl.tiers.map((t) => t.poly),
    /** The inn's footprint on the island (relative), for printed maps. */
    innFoot: innHull ? innHull.map(([x, y]) => [x + s.house.at[0], y + s.house.at[1]]) : null,
    /** The next free spot for a new piece that can stand on `where` (a list), or null. */
    next(where = ['land']) {
      const kind = where.slice().sort((a, b) => free[b].length - free[a].length).find((k) => free[k].length);
      return kind ? { kind, at: free[kind].at(-1), z: tierZ[kind] } : null;
    },
    /** A point on the inn (its model's anchors: odometer, door, sign), relative to the island's centre. */
    innAnchor(name) {
      const a = innModel?.anchors?.[name];
      const h = s.house, z0 = tierZ.land;
      if (!a) return [h.at[0], h.at[1], z0 + 20];
      const p = rotPoint(a, 'z', innFacing + FRONT, [0, 0, 0]);
      return [h.at[0] + p[0], h.at[1] + p[1], z0 + p[2]];
    },
  }; }
}
