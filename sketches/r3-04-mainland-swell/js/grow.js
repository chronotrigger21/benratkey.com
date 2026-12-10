// r3-04 Mainland: SWELL. The Projects mainland as surveyed plots on land that swells. Pure data, no DOM.
//
//   growMainland(list, { seed, portrait, before })  ->  an island definition (geometry.js's format)
//                                                      plus the plots, the coast and a reach function
//
// How it grows (simulate()):
//   1. THE FIRST COAST. A seeded, noise-shaped outline in polar form around the island's centre:
//      an ellipse (aspect 1.5-1.85) pushed out of round by three low octaves (an egg, a pinch, a
//      lobe), one seeded bay, and five fine octaves for points and small coves. It's sized until
//      12 plots fit on it with room between them.
//   2. PLOTS. Placed by best-candidate sampling (each new plot goes where it's farthest from the
//      others), so they spread evenly but irregularly, never in rows or rings. Each plot gets a
//      seeded RANK when it's surveyed: a project always builds on the free plot with the highest
//      rank. So where a project stands depends on the seed, not on when it was made, and the
//      plot the crane stands on really is the next to be built.
//   3. THE SWELL. When fewer than 3 plots are free, the whole shoreline swells: every direction
//      gains some ground, by a fresh seeded amount (six octaves, sharpened, so a few directions
//      gain a lot: a new point here, a broad shoulder there), plus a share of any bay's depth (so
//      bays sometimes fill in). It stretches more along the long axis, so the island stays long.
//      The swell keeps growing until a batch of 5-7 new plots fits on the new ground. Land never
//      shrinks, so no plot or project ever moves.
//   4. TERRACES. The interior follows the same shape: an elevation field (1 at the heart, 0 at the
//      coast, plus 2D noise) is cut at two levels, the upland and the summit, traced as rays from
//      a high point. They grow as the coast swells, but each plot clamps the field around itself,
//      so a terrace edge always bends around a plot and never cuts through one.
//
// The swell itself (main.js) needs the land before the last batch too: `before: true` grows the
// same list but skips the swell the last project set off.
import { rng } from './geometry.js';

/** FNV-1a, 32 bit (r1-04). */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export const seedOf = (name) => hash('project:' + name.trim().toLowerCase());

const TAU = Math.PI * 2;
export const SWELL = {
  N: 168,            // coast vertices
  START: 12,         // plots on the first coast
  MIN_FREE: 3,       // fewer free plots than this: swell
  BATCH: [5, 7],     // plots each swell adds (seeded)
  PLOT_R: 22,        // a plot's radius (world units); corners reach about 1.15 x this
  GAP: 16,           // meadow between two plots' discs
  COAST_M: 14,       // from a plot's corners to the coast
  LEVEL_M: 7,        // from a plot's corners to a terrace edge
  THR: [0.5, 0.79],  // the elevation cut for the upland and the summit
  NOISE: 0.22,       // the field's 2D noise
  H: { beach: 8, sheet: 2.5, meadow: 10, upland: 9, summit: 7, pad: 1.8, patch: 0.6 },
};
const P = SWELL;
const PLOT_REACH = P.PLOT_R * 1.15;

// ---------- small geometry ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function inPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1);
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
export function edgeDist(p, poly) {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length]));
  return d;
}
const smoothRing = (a, passes) => {
  let s = a.slice();
  const n = s.length;
  for (let k = 0; k < passes; k++) s = s.map((_, i) => 0.25 * s[(i + n - 1) % n] + 0.5 * s[i] + 0.25 * s[(i + 1) % n]);
  return s;
};
/** Interpolated value of a ring of N samples (angle t). */
function ringAt(arr, t) {
  const n = arr.length, f = ((((t / TAU) % 1) + 1) % 1) * n, i = Math.floor(f), u = f - i;
  return arr[i % n] * (1 - u) + arr[(i + 1) % n] * u;
}

/** Seeded 2D value noise, smooth, in [0, 1]. */
function valueNoise(seed) {
  const h = (ix, iy) => {
    let v = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ seed;
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy);
    return lerp(lerp(h(ix, iy), h(ix + 1, iy), fx), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), fx), fy);
  };
}

// ======================================================================
//  the simulation: coast, terraces and plots, stage by stage (local frame, long axis along x)
// ======================================================================
function simulate(count, seed, before) {
  const N = P.N;
  const R = rng(hash('mainland:' + seed));
  const TH = Array.from({ length: N }, (_, k) => (k / N) * TAU);
  // ---- the first coast's shape (unit size) ----
  const aspect = 1.5 + R() * 0.35;
  const low = [0.15, 0.1, 0.07].map((a, i) => ({ f: i + 1, a: a * (0.55 + R() * 0.9), p: R() * TAU }));
  low[1].p = Math.PI / 2 + (low[1].p / TAU - 0.5) * 1.8; // the 2nd octave never squashes the long axis
  const bay = { t: R() * TAU, d: 0.12 + R() * 0.12, w: 0.16 + R() * 0.14 };
  const det = [5, 7, 10, 14, 19, 26].map((f) => ({ f, a: (0.085 / Math.pow(f, 0.62)) * (0.4 + R() * 1.2), p: R() * TAU }));
  const ell = (t) => 1 / Math.sqrt(Math.cos(t) ** 2 + (Math.sin(t) * aspect) ** 2);
  const dTh = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const base = TH.map((t) => {
    let k = 1;
    for (const o of low) k += o.a * Math.sin(o.f * t + o.p);
    k -= bay.d * Math.exp(-((dTh(t, bay.t) / bay.w) ** 2));
    return ell(t) * k;
  });
  const detail = TH.map((t) => det.reduce((s, o) => s + o.a * Math.sin(o.f * t + o.p), 0));
  const noise = valueNoise(hash('field:' + seed));
  const fbm = (x, y) => 0.65 * noise(x / 125, y / 125) + 0.35 * noise(x / 55 + 9.1, y / 55 + 3.7);

  const S = { seed, rs: null, coast: null, coastPoly: null, plots: [], swells: 0, up: null, summit: null, cu: null, lastSwell: false, history: [] };
  const setCoast = (rs) => {
    S.rs = rs;
    S.coast = rs.map((r, k) => r * (1 + detail[k]));
    S.coastPoly = S.coast.map((r, k) => [Math.cos(TH[k]) * r, Math.sin(TH[k]) * r]);
  };
  const coastAt = (t) => ringAt(S.coast, t);
  const rsAt = (t) => ringAt(S.rs, t);

  // ---- the elevation field, clamped around every plot so terrace edges bend around them ----
  const E0 = (x, y) => 1 - Math.hypot(x, y) / rsAt(Math.atan2(y, x)) + P.NOISE * (fbm(x, y) - 0.5) * 2;
  const thrOf = (L) => (L <= 0 ? -Infinity : L > 2 ? Infinity : P.THR[L - 1]);
  const Eeff = (x, y) => {
    let e = E0(x, y);
    for (const pl of S.plots) {
      if (Math.hypot(x - pl.x, y - pl.y) > PLOT_REACH + P.LEVEL_M) continue;
      e = clamp(e, thrOf(pl.level) + 0.02, thrOf(pl.level + 1) - 0.02);
    }
    return e;
  };
  const K = 128;
  function terraces() {
    if (!S.cu) { // the high point: the best of a coarse grid near the middle (fixed from then on)
      let best = null;
      const span = Math.max(...S.rs);
      for (let gx = -0.45; gx <= 0.45; gx += 0.05) for (let gy = -0.45; gy <= 0.45; gy += 0.05) {
        const x = gx * span, y = gy * span, e = E0(x, y);
        if (!best || e > best.e) best = { x, y, e };
      }
      S.cu = [best.x, best.y];
    }
    const trace = (thr, L) => {
      const [cx, cy] = S.cu;
      if (Eeff(cx, cy) < thr) return null;
      const raw = [];
      for (let k = 0; k < K; k++) {
        const a = (k / K) * TAU, dx = Math.cos(a), dy = Math.sin(a);
        let r = 0;
        for (let t = 3; t < 2000; t += 3) {
          const x = cx + dx * t, y = cy + dy * t;
          const rr = Math.hypot(x, y);
          if (rr > coastAt(Math.atan2(y, x)) - 30 || Eeff(x, y) < thr) break;
          r = t;
        }
        raw.push(r);
      }
      // smooth away thin spikes (the field slipping out between two plots) without ever pushing
      // the edge out further than the field allows, then make sure every plot on this level stays on it
      let rad = raw;
      for (let pass = 0; pass < 2; pass++) { const sm = smoothRing(rad, 3); rad = rad.map((v, k) => Math.min(v, sm[k])); }
      for (const pl of S.plots) {
        if (pl.level < L) continue;
        const ox = pl.x - cx, oy = pl.y - cy, R0 = pl.rho * 1.15 + P.LEVEL_M;
        for (let k = 0; k < K; k++) {
          const a = (k / K) * TAU, b = ox * Math.cos(a) + oy * Math.sin(a), d2 = ox * ox + oy * oy - b * b;
          if (b > 0 && d2 < R0 * R0) rad[k] = Math.max(rad[k], b + Math.sqrt(R0 * R0 - d2));
        }
      }
      const maxR = Math.max(...rad);
      return maxR > 16 ? rad.map((r, k) => [cx + Math.cos((k / K) * TAU) * r, cy + Math.sin((k / K) * TAU) * r]) : null;
    };
    S.up = trace(P.THR[0], 1);
    S.summit = S.up ? trace(P.THR[1], 2) : null;
  }
  const levelAt = (x, y) => (S.summit && inPoly([x, y], S.summit) ? 2 : S.up && inPoly([x, y], S.up) ? 1 : 0);

  /** Can a plot of radius rho stand at (x, y)? Returns its level, or -1. */
  function fits(x, y, rho, oldPoly) {
    const reach = rho * 1.15;
    const t = Math.atan2(y, x), rr = Math.hypot(x, y);
    if (rr > coastAt(t) - reach - P.COAST_M) return -1; // quick polar test
    if (oldPoly && inPoly([x, y], oldPoly)) return -1; // a swell's plots go on the new ground
    for (const q of S.plots) if (Math.hypot(x - q.x, y - q.y) < reach + q.rho * 1.15 + P.GAP) return -1;
    if (edgeDist([x, y], S.coastPoly) < reach + P.COAST_M) return -1;
    // the plot takes the level its centre is on; the terraces are traced again afterwards, and the
    // plot's clamp on the field makes the terrace edge bend around it (in or out)
    return levelAt(x, y);
  }
  /** Best-candidate sampling: n plots, each where it's farthest from the plots already there. */
  function place(n, Rr, oldCoast) {
    const added = [];
    // candidate angles weighted by the area there is to gain (new ground only, during a swell)
    const w = TH.map((t, k) => {
      const o = oldCoast ? oldCoast[k] : 0;
      return Math.max(0, S.coast[k] ** 2 - o ** 2);
    });
    const tot = w.reduce((a, b) => a + b, 0);
    if (tot <= 0) return null;
    const pick = () => {
      let u = Rr() * tot, k = 0;
      while (k < N - 1 && u > w[k]) { u -= w[k]; k++; }
      const t = TH[k] + (Rr() - 0.5) * (TAU / N);
      const o = oldCoast ? oldCoast[k] : 0, c = S.coast[k];
      const r = Math.sqrt(lerp(o * o, c * c, Rr()));
      return [Math.cos(t) * r, Math.sin(t) * r];
    };
    const oldPoly = oldCoast ? oldCoast.map((r, k) => [Math.cos(TH[k]) * r, Math.sin(TH[k]) * r]) : null;
    for (let i = 0; i < n; i++) {
      const rho = P.PLOT_R * (0.94 + Rr() * 0.14);
      let best = null;
      for (let c = 0; c < (oldCoast ? 160 : 160); c++) {
        const [x, y] = pick();
        const L = fits(x, y, rho, oldPoly);
        if (L < 0) continue;
        let d = Infinity;
        for (const q of S.plots) d = Math.min(d, Math.hypot(x - q.x, y - q.y));
        if (!S.plots.length) d = -Math.hypot(x - S.cu[0] * 0.6, y - S.cu[1] * 0.6) + Rr() * 40; // the first: near the middle
        if (!best || d > best.d) best = { x, y, L, d };
      }
      if (!best) { S.plots.length -= added.length; return null; } // undo: the caller grows the land
      const pl = { id: S.plots.length, x: best.x, y: best.y, rho, level: best.L, rank: Rr(), project: -1, stage: S.swells, shape: Rr() };
      S.plots.push(pl); added.push(pl);
    }
    return added;
  }

  // ---- stage 0: size the first coast for START plots, with a little slack ----
  let scale = 120;
  for (let tries = 0; tries < 40; tries++) {
    setCoast(base.map((b) => b * scale));
    S.cu = null; terraces();
    if (place(P.START, rng(hash(`plots:${seed}:0:${tries}`)), null)) { terraces(); break; }
    scale *= 1.03;
  }

  // ---- the projects, one by one; a swell whenever vacancy runs low ----
  function swell() {
    const k = ++S.swells;
    const Rk = rng(hash(`swell:${seed}:${k}`));
    const batch = P.BATCH[0] + Math.floor(Rk() * (P.BATCH[1] - P.BATCH[0] + 1));
    const oct = [1, 2, 3, 4, 6, 9].map((f) => ({ f, a: (1 / Math.pow(f, 0.85)) * (0.4 + Rk() * 1.2), p: Rk() * TAU }));
    let n = TH.map((t) => oct.reduce((s, o) => s + o.a * Math.sin(o.f * t + o.p), 0));
    const lo = Math.min(...n), hi = Math.max(...n);
    const sharp = 1.1 + Rk() * 0.9;
    const g = n.map((v, i) => (0.18 + 0.82 * ((v - lo) / (hi - lo)) ** sharp) * (0.6 + 0.75 * Math.abs(Math.cos(TH[i]))));
    // bays fill in a little (sometimes a lot)
    const fill = Rk() < 0.55 ? 0.25 + Rk() * 0.6 : 0.05;
    const smooth = smoothRing(S.rs, 24);
    const bayFill = S.rs.map((r, i) => Math.max(0, smooth[i] - r) * fill);
    const rs0 = S.rs.slice(), oldCoast = S.coast.slice();
    const plots0 = S.plots.length, up0 = S.up, sum0 = S.summit;
    let A = 22 + Rk() * 10;
    for (let tries = 0; tries < 60; tries++) {
      setCoast(rs0.map((r, i) => r + A * g[i] + bayFill[i]));
      terraces();
      const got = place(batch, rng(hash(`plots:${seed}:${k}:${tries}`)), oldCoast);
      if (got) { terraces(); S.history.push({ k, batch, A: Math.round(A) }); return; }
      S.plots.length = plots0; S.up = up0; S.summit = sum0;
      A *= 1.08;
    }
  }
  for (let i = 0; i < count; i++) {
    if (!S.plots.some((q) => q.project < 0)) swell(); // (can't happen with MIN_FREE >= 1)
    const free = S.plots.filter((q) => q.project < 0);
    const pl = free.sort((a, b) => b.rank - a.rank)[0];
    if (pl) pl.project = i;
    const left = free.length - 1;
    S.lastSwell = false;
    if (left < P.MIN_FREE) {
      if (before && i === count - 1) break;
      swell();
      S.lastSwell = true;
    }
  }
  S.TH = TH;
  return S;
}

// ======================================================================
//  dressing: the simulation -> tiers and props (world frame, relative to the island's centre)
// ======================================================================
const LOT_KINDS = ['meadow', 'allotment', 'orchard', 'hay', 'meadow', 'allotment', 'orchard'];
const FOOTPRINT = { books: 13, cards: 11, airstrip: 24, mushroom: 15, monoco: 16, serverHut: 11, lamppost: 5, castle: 10, clockTower: 8, workshop: 12 };

/**
 * Grow the mainland. `list` is the project list (projects.js); `seed` the island's seed.
 * portrait: the long axis runs up the screen (phones) instead of across it.
 */
export function growMainland(list, { seed = 1, portrait = false, before = false } = {}) {
  const S = simulate(list.length, seed, before);
  const R = rng(hash('turn:' + seed));
  // the long axis across the screen (world (1,-1)) or up it (world (1,1)), tilted a little
  const phi = (portrait ? Math.PI / 4 : -Math.PI / 4) + (R() - 0.5) * 0.6;
  const cph = Math.cos(phi), sph = Math.sin(phi);
  const W = ([x, y]) => [x * cph - y * sph, x * sph + y * cph];
  const Wp = (poly) => poly.map(W);
  const H = P.H;

  const coast = Wp(S.coastPoly);
  const inset = (d) => S.TH.map((t, k) => W([Math.cos(t) * (S.coast[k] - d), Math.sin(t) * (S.coast[k] - d)]));
  const up = S.up ? Wp(S.up) : null, summit = S.summit ? Wp(S.summit) : null;

  // ---- tiers ----
  const T = (poly, h, side, top, extra = {}) => ({ poly, h, side, top, ...extra });
  const tiers = [
    T(coast, H.beach, 'kraft', 'sand', { ch: 0 }),
    T(inset(5), H.sheet, 'moss', 'moss', { sheet: true, ch: 1 }),
    T(inset(12), H.meadow, 'kraftDark', 'meadow', { ch: 2 }),
  ];
  const levelDef = [2];
  if (up) { tiers.push(T(up, H.upland, 'moss', 'olive', { base: 2, ch: 3 })); levelDef.push(tiers.length - 1); }
  if (summit) { tiers.push(T(summit, H.summit, 'olive', 'moss', { base: levelDef[1], ch: 4 })); levelDef.push(tiers.length - 1); }
  const realOf = (d) => (d >= 2 ? d - 1 : 0); // prop `tier` counts real layers (the moss sheet isn't one)
  const zOf = (d) => (d < 0 ? 0 : zOf(tiers[d].base ?? d - 1) + tiers[d].h); // a tier's top
  const levelAt = ([x, y]) => (summit && inPoly([x, y], summit) ? 2 : up && inPoly([x, y], up) ? 1 : 0);

  const props = [];
  const plotsOut = [];
  const occupied = []; // [x, y, r]: kept clear of the meadow's trees

  // ---- the plots ----
  const free = S.plots.filter((q) => q.project < 0).sort((a, b) => b.rank - a.rank);
  const stateOf = new Map(free.map((q, i) => [q, i === 0 ? 'next' : i <= 2 ? 'staked' : 'open']));
  for (const pl of S.plots) {
    const c = W([pl.x, pl.y]);
    const PR = rng(hash(`plot:${seed}:${pl.id}`));
    const n = PR() < 0.25 ? 4 : PR() < 0.6 ? 5 : 6;
    const rot = PR() * TAU;
    const poly = Array.from({ length: n }, (_, k) => {
      const a = rot + ((k + (PR() - 0.5) * 0.36) / n) * TAU, r = pl.rho * (1.04 + PR() * 0.12);
      return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    });
    const lvDef = levelDef[pl.level] ?? 2;
    const p = pl.project >= 0 ? list[pl.project] : null;
    occupied.push([c[0], c[1], pl.rho * 1.2 + 3]);
    if (p) {
      // a built plot: a card pad, the landmark, a tree or two and some grass
      const padTop = pl.level ? 'meadow' : 'moss';
      tiers.push(T(poly, H.pad, 'kraft', padTop, { base: lvDef, ch: 5, center: c }));
      const di = tiers.length - 1, tr = realOf(di);
      const fp = FOOTPRINT[p.landmark] ?? 12;
      props.push({ type: p.landmark, tier: tr, at: c, label: p.label, slug: p.slug, seed: seedOf(p.name) });
      const BR = rng(seedOf(p.name) ^ 0x2545f491);
      const taken = [[c[0], c[1], fp + 4]];
      const ok = (q, gap) => inPoly(q, poly) && edgeDist(q, poly) > gap && taken.every((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) > t[2] + gap);
      for (let k = 0, m = 0, want = 1 + Math.floor(BR() * 2); k < 40 && m < want; k++) {
        const q = [c[0] + (BR() - 0.5) * 60, c[1] + (BR() - 0.5) * 60];
        if (!ok(q, 6)) continue;
        taken.push([q[0], q[1], 7]); m++;
        props.push({ type: 'tree', tier: tr, at: q, s: 0.5 + BR() * 0.25, round: BR() < 0.45 });
      }
      for (let k = 0, m = 0; k < 30 && m < 3; k++) {
        const q = [c[0] + (BR() - 0.5) * 56, c[1] + (BR() - 0.5) * 56];
        if (!ok(q, 2.5)) continue;
        taken.push([q[0], q[1], 3]); m++;
        props.push({ type: 'tuft', tier: tr, at: q, s: 0.8 + BR() * 0.5 });
      }
      plotsOut.push({ id: pl.id, center: c, poly, z: zOf(di), state: 'built', slug: p.slug, level: pl.level });
    } else {
      const state = stateOf.get(pl);
      const kind = state === 'open' ? LOT_KINDS[Math.floor(PR() * LOT_KINDS.length)] : state;
      const ground = dressEmpty({ c, poly, state, kind, lvDef, PR, tiers, props, realOf, T });
      plotsOut.push({ id: pl.id, center: c, poly, z: zOf(ground), state, kind, level: pl.level });
    }
  }

  // ---- the summit's trig point (the surveyors' mark the plots are measured from) ----
  if (summit) {
    const cu = W(S.cu);
    let at = cu;
    if (!inPoly(at, summit) || edgeDist(at, summit) < 6) at = summit.reduce((a, p) => [a[0] + p[0] / summit.length, a[1] + p[1] / summit.length], [0, 0]);
    props.push({ type: 'trig', tier: realOf(levelDef[2]), at });
    occupied.push([at[0], at[1], 9]);
  }

  // ---- the meadow between the plots: copses where a slow noise is high, open grass elsewhere.
  // Seeded per grid cell, so the trees that were already there stay put when the land swells. ----
  const wood = valueNoise(hash('wood:' + seed));
  const CELL = 21;
  const meadowPoly = tiers[2].poly;
  let bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of coast) { bb = [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)]; }
  const edges = [up, summit].filter(Boolean);
  for (let gx = Math.floor(bb[0] / CELL); gx <= Math.ceil(bb[2] / CELL); gx++) {
    for (let gy = Math.floor(bb[1] / CELL); gy <= Math.ceil(bb[3] / CELL); gy++) {
      const CR = rng(hash(`cell:${seed}:${gx}:${gy}:${portrait ? 1 : 0}`));
      const q = [(gx + 0.15 + CR() * 0.7) * CELL, (gy + 0.15 + CR() * 0.7) * CELL];
      const roll = CR(), wv = wood(q[0] / 95, q[1] / 95);
      const pTree = 0.04 + 0.62 * clamp((wv - 0.52) / 0.24, 0, 1);
      const what = roll < pTree ? 'tree' : roll < pTree + 0.32 ? 'tuft' : roll > 0.985 ? 'rock' : null;
      if (!what) continue;
      if (!inPoly(q, meadowPoly) || edgeDist(q, meadowPoly) < (what === 'tree' ? 7 : 4)) continue;
      if (occupied.some(([x, y, r]) => Math.hypot(q[0] - x, q[1] - y) < r + (what === 'tree' ? 6 : 2))) continue;
      if (edges.some((poly) => edgeDist(q, poly) < (what === 'tree' ? 7 : 3))) continue;
      const tr = realOf(levelDef[levelAt(q)] ?? 2);
      if (what === 'tree') props.push({ type: 'tree', tier: tr, at: q, s: 0.62 + CR() * 0.4, round: CR() < 0.4 });
      else if (what === 'tuft') props.push({ type: 'tuft', tier: tr, at: q, s: 0.8 + CR() * 0.6 });
      else props.push({ type: 'rock', tier: tr, at: q, s: 0.45 + CR() * 0.3 });
    }
  }

  // ---- a jetty somewhere on the coast (seeded) ----
  const JR = rng(hash('jetty:' + seed));
  const jt = S.TH[Math.floor(JR() * S.TH.length)] + phi;
  props.push({ type: 'dock', edge: { tier: 0, deg: (jt * 180) / Math.PI }, rot: jt, len: 28, water: true });

  const r = Math.max(...coast.map(([x, y]) => Math.hypot(x, y)));
  /** How far the coast reaches in world direction t (smoothed: for the boat and for pushing islands). */
  const sm = smoothRing(S.coast, 3);
  const reach = (t) => ringAt(sm, t - phi);
  const free2 = S.plots.filter((q) => q.project < 0).length;
  return {
    tiers, props, r, reach, plots: plotsOut, coast,
    stats: { plots: S.plots.length, free: free2, swells: S.swells, history: S.history, seed },
    lastSwell: S.lastSwell,
  };
}

/** Props and ground patches for an EMPTY plot. state: next | staked | open (kind: meadow, allotment, orchard, hay) */
function dressEmpty({ c, poly, state, kind, lvDef, PR, tiers, props, realOf, T }) {
  const [cx, cy] = c;
  const n = poly.length;
  const toward = (p, d) => { const vx = cx - p[0], vy = cy - p[1], l = Math.hypot(vx, vy) || 1; return [p[0] + (vx / l) * d, p[1] + (vy / l) * d]; };
  const mid = (a, b, t = 0.5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  // the plot's front edge: the one nearest the viewer (largest x + y), so boards face you
  let fi = 0;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; const fa = poly[fi], fb = poly[(fi + 1) % n]; if (a[0] + a[1] + b[0] + b[1] > fa[0] + fa[1] + fb[0] + fb[1]) fi = i; }
  const front = mid(poly[fi], poly[(fi + 1) % n]);
  const frontDir = Math.atan2(cy - front[1], cx - front[0]);
  const back = poly[(fi + Math.floor(n / 2) + 1) % n];
  let tier = realOf(lvDef), ground = lvDef;
  const patch = (top, insetD = 4) => {
    tiers.push(T(poly.map((p) => toward(p, insetD)), 0.6, 'kraftDark', top, { base: lvDef, ch: 6, center: c }));
    ground = tiers.length - 1;
    tier = realOf(ground);
  };
  const used = [];
  const ok = (p, gap) => inPoly(p, poly) && edgeDist(p, poly) > gap && used.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > q[2] + gap);
  const scatter = (k, gap, make) => {
    for (let t = 0, m = 0; t < 60 && m < k; t++) {
      const p = [cx + (PR() - 0.5) * 60, cy + (PR() - 0.5) * 60];
      if (!ok(p, gap)) continue;
      used.push([p[0], p[1], gap]); make(p); m++;
    }
  };
  if (state === 'next' || state === 'staked') {
    if (state === 'next') patch('sand', 3); else patch('meadow', 3);
    const ring = poly.map((p) => toward(p, 4));
    ring.forEach((p, i) => props.push({ type: 'stake', tier, at: p, rot: frontDir + 0.6 * i }));
    ring.forEach((p, i) => props.push({ type: 'string', tier, at: p, to: ring[(i + 1) % ring.length] }));
    const sign = toward(front, 9);
    props.push({ type: 'reserved', tier, at: sign, rot: frontDir + Math.PI / 2 });
    used.push([sign[0], sign[1], 6]);
  }
  if (state === 'next') {
    // the tower crane at the back, its jib swung across the screen; a pile of card waiting
    const base = toward(back, 9);
    const toC = Math.atan2(cy - base[1], cx - base[0]);
    const right = -Math.PI / 4, left = (3 * Math.PI) / 4;
    const da = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
    props.push({ type: 'crane', tier, at: base, rot: (da(toC, right) < da(toC, left) ? right : left) + 0.25 });
    used.push([base[0], base[1], 9]);
    const pile = toward(mid(poly[(fi + 1) % n], poly[(fi + 2) % n]), 11);
    props.push({ type: 'paperStack', tier, at: pile, n: 5 });
    used.push([pile[0], pile[1], 10]);
    scatter(2, 4, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 }));
    return ground;
  }
  if (state === 'staked') {
    scatter(3 + Math.floor(PR() * 3), 4, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 + PR() * 0.5 }));
    return ground;
  }
  // open: surveyed (a painted peg at each corner), and used meanwhile
  const pegs = () => poly.forEach((p) => props.push({ type: 'peg', tier, at: toward(p, 2) }));
  if (kind === 'allotment') {
    patch(PR() < 0.5 ? 'moss' : 'olive', 5);
    pegs();
    // furrows: thin dark strips across the bed, parallel to the front edge
    const a = frontDir + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), fx = Math.cos(frontDir), fy = Math.sin(frontDir);
    const bed = poly.map((p) => toward(p, 9));
    for (let k = -3; k <= 2; k++) {
      const o = [cx + fx * k * 5.2, cy + fy * k * 5.2];
      let L = 0;
      for (let s = 2; s < 40; s += 2) { if (inPoly([o[0] + ux * s, o[1] + uy * s], bed) && inPoly([o[0] - ux * s, o[1] - uy * s], bed)) L = s; else break; }
      if (L > 4) props.push({ type: 'furrow', tier, at: o, len: L * 2, rot: a });
    }
    const shed = toward(back, 9);
    props.push({ type: 'shed', tier, at: shed, rot: frontDir, roof: PR() < 0.5 ? 'oxblood' : 'forest' });
    return ground;
  }
  if (kind === 'orchard') {
    pegs();
    const a = frontDir + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), fx = Math.cos(frontDir), fy = Math.sin(frontDir);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j += 2) {
      const p = [cx + ux * i * 14 + fx * j * 8, cy + uy * i * 14 + fy * j * 8];
      if (ok(p, 3)) { used.push([p[0], p[1], 6]); props.push({ type: 'tree', tier, at: p, s: 0.42 + PR() * 0.08, round: true, mat: 'moss' }); }
    }
    scatter(3, 3, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 }));
    return ground;
  }
  if (kind === 'hay') {
    patch('sand', 6);
    pegs();
    scatter(3 + Math.floor(PR() * 2), 6, (p) => props.push({ type: 'haybale', tier, at: p }));
    scatter(2, 3, (p) => props.push({ type: 'flowers', tier, at: p }));
    return ground;
  }
  // a wildflower meadow with saplings (each tied to a little stake), sometimes a beehive
  pegs();
  scatter(2 + Math.floor(PR() * 2), 8, (p) => props.push({ type: 'sapling', tier, at: p, s: 0.36 + PR() * 0.12 }));
  scatter(3 + Math.floor(PR() * 2), 4, (p) => props.push({ type: 'flowers', tier, at: p }));
  if (PR() < 0.6) scatter(1, 5, (p) => props.push({ type: 'beehive', tier, at: p, rot: frontDir }));
  scatter(4, 3, (p) => props.push({ type: 'tuft', tier, at: p, s: 0.8 + PR() * 0.6 }));
  return ground;
}
