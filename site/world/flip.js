// r2-10: the three paper-to-dev transition styles. Each one is a pure function of a timeline p
// (0..1), so main.js can play it forward or rewind it when the switch is thrown back mid-flip.
//
//   start(on, ctx)      -> g, the style's state for this flip (geometry fixed at the start)
//   dur(g)              ms for p 0 -> 1 at speed 1
//   apply(g, p, U, gl)  set the shared uniforms for p (O(1): the shaders do the per-face work)
//   side(g, x, y, lag)  what a screen point shows now: 0 paper, 1 dev, 2 hidden (under the peel)
//   cover(g)            0..1, how much of the screen has gone under (drives the page background)
//
// Peel and scan are a straight front across the screen: every fragment works out its side with one
// dot product (shaders.js FRONT_FS). The wavefront is r1-03's / r2-06's, timed per face.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function bez(x, x1, y1, x2, y2) {
  let t = x;
  for (let i = 0; i < 6; i++) {
    const u = 1 - t;
    const fx = 3 * x1 * u * u * t + 3 * x2 * u * t * t + t * t * t - x;
    const dx = 3 * x1 * u * u + 6 * (x2 - x1) * u * t + 3 * (1 - x2) * t * t;
    if (Math.abs(dx) > 1e-5) t -= fx / dx;
    t = clamp(t, 0, 1);
  }
  const u = 1 - t;
  return 3 * y1 * u * u * t + 3 * y2 * u * t * t + t * t * t;
}

export const STYLE_KEY = 'brc:flip';
export const SPEED_KEY = 'brc:flip-speed';
export const DEFAULT_STYLE = 'peel';
export const STYLE_NAMES = ['peel', 'scan', 'wavefront'];

/** ?flip= wins (and is remembered for the tab), then the tab's last choice, then peel. */
export function initialStyle() {
  const q = new URLSearchParams(location.search).get('flip');
  try {
    if (STYLE_NAMES.includes(q)) { sessionStorage.setItem(STYLE_KEY, q); return q; }
    const s = sessionStorage.getItem(STYLE_KEY);
    if (STYLE_NAMES.includes(s)) return s;
  } catch (e) { /* private mode */ }
  return DEFAULT_STYLE;
}
export function initialSpeed() {
  try { return clamp(+sessionStorage.getItem(SPEED_KEY) || 1, 0.25, 3); } catch (e) { return 1; }
}

// ---------------------------------------------------------------- wavefront (r1-03, tightened)
// r2-06: a 1350 ms sweep, then 1100 ms of igniting and cooling (2.45 s in all). r2-10 plays the
// same timeline 1.2x faster: 1.13 s sweep, about 2.04 s in all. Debug speed 0.83 gives r2-06's.
const SWEEP = 1350, TAIL = 1100, WAVE_RATE = 1.2;
const metric = (dx, dy) => Math.hypot(dx, dy * Math.sqrt(3));
const farthest = (O, vw, vh) => Math.max(...[[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => metric(x - O[0], y - O[1])));
const wavefront = {
  id: 0,
  start(on, { vw, vh, O }) { return { on, O, dmax: farthest(O, vw, vh), ft: 0 }; },
  dur: () => (SWEEP + TAIL) / WAVE_RATE,
  apply(g, p, U, gl) {
    g.ft = p * (SWEEP + TAIL);
    U.uFlipGeo.value.set(g.O[0], g.O[1], g.dmax, SWEEP);
    U.uFlipT.value = g.ft;
    const q = g.ft / SWEEP;
    U.uWaveR.value = Math.max(0, q * g.dmax);
    U.uWaveMode.value = g.on ? 1 : 2;
    if (gl) {
      gl.ringMat.uniforms.uRingOpacity.value = q < 0.8 ? 1 : clamp((1.08 - q) / 0.28, 0, 1);
      gl.ringMat.uniforms.uBack.value = g.on ? 0 : 1;
    }
  },
  thr: (g, x, y) => clamp(metric(x - g.O[0], y - g.O[1]) / g.dmax, 0, 1.05) * SWEEP,
  side(g, x, y, lag = 0) { const t = this.thr(g, x, y) + lag; return (g.on ? g.ft >= t : g.ft < t) ? 1 : 0; },
  cover(g) { const k = g.ft >= SWEEP * 0.45 ? 1 : 0; return g.on ? k : 1 - k; },
  liftDelay(g, x, y, on) { return this.thr(g, x, y) + (on ? 0 : 60); },
};

// ---------------------------------------------------------------- peel
// The whole paper world is one sheet, peeled from the corner by the switch (top right) towards the
// opposite corner, round a cylinder of radius r: the classic page curl. The peeled part lies face
// down over the paper still stuck, showing its back; beyond the curl the wire world is uncovered.
// Surfacing lays it back down. The fold moves f = 0 -> F, where F clears the screen.
const PEEL_SPEED = 0.75;
const peel = {
  id: 1,
  start(on, { vw, vh, lite }) {
    const C = [vw, 0];
    const L = Math.hypot(vw, vh), n = [-vw / L, vh / L], m = [-n[1], n[0]];
    const cs = [[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => [(x - C[0]) * n[0] + (y - C[1]) * n[1], (x - C[0]) * m[0] + (y - C[1]) * m[1]]);
    const D = Math.max(...cs.map((c) => c[0]));
    const tMin = Math.min(...cs.map((c) => c[1])), tMax = Math.max(...cs.map((c) => c[1]));
    const R = clamp(Math.min(vw, vh) * 0.12, 34, 84);
    return { on, C, n, vw, vh, lite, D, R, sheet: [-2, D + 2, tMin - 2, tMax + 2], k: on ? 0 : 1, f: 0, r: R };
  },
  // The build: 0.75x r3-01's speed (1250 / 1100 ms there), the pace Ben picked in round 3's debug
  // slider, so the peel takes about a third longer. Reduced motion is still the 320 ms crossfade.
  dur: (g) => (g.on ? 1250 : 1100) / PEEL_SPEED,
  apply(g, p, U, gl) {
    // going under: the corner lifts slowly, the sheet pulls away, then glides off.
    // surfacing: it sweeps back in and settles into the corner.
    g.k = g.on ? bez(p, 0.42, 0.0, 0.45, 1) : 1 - bez(p, 0.35, 0.0, 0.4, 1);
    g.r = g.R * (0.3 + 0.7 * smooth(0, 0.22, g.k));
    g.f = g.k * (g.D + g.r + 6); // the curl itself spans [f - r, f]: past D + r it has left the screen
    U.uFlipT.value = 1;
    U.uFront.value.set(g.C[0], g.C[1], g.n[0], g.n[1]);
    U.uFront2.value.set(g.f, g.r, 0, g.on ? 1 : 0.6);
    if (gl) gl.flapSheet.value.set(...g.sheet);
  },
  side(g, x, y) {
    const s = (x - g.C[0]) * g.n[0] + (y - g.C[1]) * g.n[1];
    if (s < g.f - g.r) return 1;
    if (s < g.f) return 2; // under the curl
    // under the flat part of the flap? It's the sheet mirrored about the fold: find the source point
    const back = 2 * (s - g.f) + Math.PI * g.r;
    const sx = x - g.n[0] * back, sy = y - g.n[1] * back;
    return sx >= 0 && sy >= 0 && sx <= g.vw && sy <= g.vh ? 2 : 0;
  },
  cover: (g) => g.k,
};

// ---------------------------------------------------------------- scan
// A bright line crosses the screen in 0.8 s (down to go under, the way the switch throws; back up
// to surface), converting the world as it passes, with an overexposed edge in front of it and a
// short hot trail behind. Then 0.24 s for the trail to cool.
const SCAN = 800, COOL = 240;
const scan = {
  id: 2,
  start(on, { vw, vh, lite }) { return { on, lo: -8, hi: vh + 8, vw, vh, lite, k: on ? 0 : 1, pos: 0, band: lite ? 70 : 120 }; },
  dur: () => SCAN + COOL,
  apply(g, p, U, gl) {
    const tt = p * (SCAN + COOL);
    const e = bez(clamp(tt / SCAN, 0, 1), 0.4, 0.0, 0.6, 1);
    g.k = g.on ? e : 1 - e;
    g.pos = g.lo + (g.hi - g.lo) * g.k;
    U.uFlipT.value = 1;
    U.uFront.value.set(0, 0, 0, 1);
    U.uFront2.value.set(g.pos, 0, 0, 1 - smooth(SCAN - 60, SCAN + COOL, tt));
    if (gl) {
      const u = gl.scanMat.uniforms;
      u.uBand.value = g.band; u.uBack.value = g.on ? 0 : 1; u.uFlash.value = 1 - smooth(0, 180, tt);
    }
  },
  side: (g, x, y) => (y < g.pos ? 1 : 0),
  cover: (g) => g.k,
};

export const FLIPS = { peel, scan, wavefront };
