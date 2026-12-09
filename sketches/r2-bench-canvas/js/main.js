// r2-bench-canvas: r1-03's archipelago and its paper-to-dev flip, drawn with Canvas 2D.
//
// Layers, bottom to top (all inside #stage):
//   #floor     dev-mode void + grid tile + the pulse (a masked hot grid), CSS, as r1-03
//   #paperSea  sea colour + two wave tiles    CSS, same; cut by a CSS mask during the flip
//   #cvSea     water bitmaps (foam, drop shadows); redrawn only when the camera or the flip moves
//   #cv        islands (cached bitmaps), boat, beams, lamp glows, ripples, the wavefront ring
//   #labels    HTML cards, moved with transforms
// Per frame the canvas does O(islands) drawImage calls. Every face, shadow and glow is baked
// into per-island bitmaps (raster.js) in time slices, at the zoom the camera is heading to.
import { buildWorld, paperBoat } from './geometry.js';
import { compileWorld, meshFaces, opsBounds } from './scene.js';
import { makeCanvas, freeCanvas, flush, paintPaper, paintWire, paintWireGlows, bakeGlow, glowSprite, clock, wireStyle, W as WC, SHADOW_OK, OFFSCREEN } from './raster.js';
import { TileLayer, WAVES, GRID, gridTile } from './tiles.js';
import { proj, hull, shadowOf } from './iso.js';
import { faceFill, mix, WATER } from './palette.js';
import { CONTENT, ORDER } from './content.js';
import * as sound from './sound.js';
import { registerScene, bench } from '../../_shared/bench/bench.js';

const stage = document.getElementById('stage');
const cv = document.getElementById('cv'), g = cv.getContext('2d');
const cvS = document.getElementById('cvSea'), gs = cvS.getContext('2d');
const labelsEl = document.getElementById('labels');
const paperSea = document.getElementById('paperSea');
const floorEl = document.getElementById('floor');
const panel = document.getElementById('panel');
const body = document.body;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mq.matches;
let liteTier = bench.tier === 'lite';
let still = reduced || liteTier; // lite: frozen ambient motion (no bob, waves, boat, beam, pulse)

// ---------- mode state ----------
const KEY = 'r2-bench-canvas-mode';
let dev = false;
if (!bench.mode || bench.mode === 'debug') { try { dev = localStorage.getItem(KEY) === 'dev'; } catch (e) { /* private mode */ } }
let showPaper = !dev, showWire = dev;
const syncShow = () => { body.classList.toggle('show-paper', showPaper); body.classList.toggle('show-wire', showWire); };

// ---------- sizes ----------
let vw = innerWidth, vh = innerHeight, cdpr = 1;
const dprFor = () => Math.min(devicePixelRatio || 1, liteTier ? 1.5 : 2);
function sizeCanvases() {
  cdpr = dprFor();
  for (const c of [cv, cvS]) { c.width = Math.round(vw * cdpr); c.height = Math.round(vh * cdpr); }
  dirtyIsl = dirtySea = true;
}

// ---------- tile layers ----------
const waveLayers = [...paperSea.querySelectorAll('.tile')].map((el, i) => new TileLayer(el, WAVES[i].img, WAVES[i].w, WAVES[i].h, WAVES[i].drift));
const gridLayer = new TileLayer(floorEl.querySelector(':scope > .tile'), gridTile(false), GRID.w, GRID.h);
const hotEl = floorEl.querySelector('.hot');
const hotLayer = new TileLayer(hotEl.querySelector('.tile'), gridTile(true), GRID.w, GRID.h);

// ---------- build ----------
let R = [], WB, bobs = [], ring, pulseAt, portrait = null;
let lmEls = {};
const labels = [];
let selected = null, prevCam = null, openTimer = 0, hovered = null;
const ripples = [];
const SQ3 = Math.sqrt(3);
let dirtyIsl = true, dirtySea = true;
const fmt = (n) => n.toLocaleString('en-US');
const coords = (isl) => `[${Math.round(isl.center[0] / 10)}, ${Math.round(isl.center[1] / 10)}, ${Math.round(isl.height)}]`;

function build() {
  portrait = vw < 760 && vh > vw;
  R = compileWorld(buildWorld(portrait));
  WB = [Infinity, Infinity, -Infinity, -Infinity];
  R.forEach((r, i) => {
    r.i = i;
    r.bw = opsBounds(r.water, 22);
    r.bp = opsBounds(r.body, 4);
    r.bwire = opsBounds(r.wire.ops, 16);
    r.cx = (r.bbox[0] + r.bbox[2]) / 2; r.cy = (r.bbox[1] + r.bbox[3]) / 2;
    r.ground = proj(r.isl.center[0], r.isl.center[1], 0);
    r.lift = 0;
    WB[0] = Math.min(WB[0], r.bbox[0]); WB[1] = Math.min(WB[1], r.bbox[1]); WB[2] = Math.max(WB[2], r.bbox[2]); WB[3] = Math.max(WB[3], r.bbox[3] + 30);
  });
  bobs = R.map((r, i) => ({ r, phase: i * 1.7 + r.isl.r * 0.01, period: 6.5 + (i % 3) * 0.9, lift: 0, y: 0 }));
  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  ripples.length = 0;

  labelsEl.innerHTML = '';
  labels.length = 0; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    const c = CONTENT[r.isl.group];
    const faces = R.filter((q) => q.isl.group === r.isl.group).reduce((a, q) => a + q.wire.faces, 0);
    mkLabel(r.labelAt[0], r.labelAt[1], 'label', r.isl.group,
      r.isl.sub ? [r.isl.name, r.isl.sub] : [r.isl.name],
      [`${r.isl.name.toUpperCase()} · ${coords(r.isl)}`, ...(r.isl.sub ? [r.isl.sub.toUpperCase()] : []), `NODE ${c.node} · ${fmt(faces)} FACES`]);
  }
  for (const r of R) {
    const c = CONTENT[r.isl.group];
    r.landmarks.forEach((lm, i) => {
      lmEls[lm.label] = { g: mkLabel(lm.at[0], lm.at[1], 'lm', r.isl.group, [lm.label], [`${lm.label.toUpperCase()} · ${c.node}.${String(i + 1).padStart(2, '0')}`]), at: lm.at };
    });
  }
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
  clearCaches();
  lastCam.z = -1;
}

// ---------- labels: HTML cards, a paper one and a dev readout, crossfaded per mode ----------
function mkLabel(X, Y, cls, group, lines, devLines) {
  const el = document.createElement('div');
  el.className = cls;
  if (group) el.dataset.island = group;
  const big = cls === 'label';
  el.innerHTML =
    `<div class="pv${big && lines.length > 1 ? ' two' : ''}">${lines.map((t, i) => (big ? `<b class="t${i}">${t}</b>` : t)).join('')}</div>` +
    `<div class="dvl">${devLines.map((t, i) => `<${i ? 'i' : 'b'} class="d${i === devLines.length - 1 && i > 0 ? 'x' : i}">${t}</${i ? 'i' : 'b'}>`).join('')}</div>`;
  labelsEl.appendChild(el);
  labels.push({ el, X, Y, cls, key: '' });
  return el;
}
function placeLabels() {
  for (const l of labels) {
    const x = Math.round((l.X - cam.x) * cam.z + vw / 2), y = Math.round((l.Y - cam.y) * cam.z + vh / 2);
    const k = x + ',' + y;
    if (k !== l.key) { l.key = k; l.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
  }
  labelsEl.classList.toggle('near', cam.z >= 1.15);
}

// ---------- camera ----------
const cam = { x: 0, y: 0, z: 1 };
const lastCam = { x: 0, y: 0, z: -1 };
let lastZoomT = 0, planned = false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phone = () => vw < 760;
function applyCam() {
  cam.z = clamp(cam.z, 0.28, 3.2);
  cam.x = clamp(cam.x, WB[0] - 150, WB[2] + 150);
  cam.y = clamp(cam.y, WB[1] - 150, WB[3] + 150);
}
const toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];
const toScreen = (x, y) => [(x - cam.x) * cam.z + vw / 2, (y - cam.y) * cam.z + vh / 2];

function overview() {
  const top = phone() ? 118 : 0, bottom = phone() ? 58 : 0;
  const w = WB[2] - WB[0] + 60, h = WB[3] - WB[1] + 60;
  let z = Math.min(vw / w, (vh - top - bottom) / h);
  if (phone()) z = Math.max(z, 0.45);
  z = clamp(z, 0.3, 1.15);
  const cy = (top + vh - bottom) / 2;
  return { x: (WB[0] + WB[2]) / 2, y: (WB[1] + WB[3]) / 2 - (cy - vh / 2) / z, z };
}
function panelArea() {
  if (!phone()) { const pw = 420; return { w: vw - pw, h: vh - 40, cx: (vw - pw) / 2 + 10, cy: vh / 2 }; }
  const ph = Math.min(vh * 0.52, 480);
  return { w: vw, h: vh - ph - 60, cx: vw / 2, cy: (vh - ph) / 2 + 24 };
}
function focusOn(bb, fill = 0.78, zmax = 2.4) {
  const a = panelArea();
  const w = bb[2] - bb[0], h = bb[3] - bb[1];
  const z = clamp(Math.min((a.w * fill) / w, (a.h * fill) / h), 0.45, zmax);
  return { x: (bb[0] + bb[2]) / 2 - (a.cx - vw / 2) / z, y: (bb[1] + bb[3]) / 2 - (a.cy - vh / 2) / z, z };
}
function groupBox(group) {
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of R) if (r.isl.group === group) { bb[0] = Math.min(bb[0], r.bbox[0]); bb[1] = Math.min(bb[1], r.bbox[1]); bb[2] = Math.max(bb[2], r.bbox[2]); bb[3] = Math.max(bb[3], r.bbox[3]); }
  return bb;
}

let anim = null;
let glideWaiters = [];
const settleGlide = () => { const w = glideWaiters; glideWaiters = []; w.forEach((f) => f()); };
const glideDone = () => (anim ? new Promise((r) => glideWaiters.push(r)) : Promise.resolve());
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function glideTo(t, dur = 1400) {
  if (dur <= 0) { Object.assign(cam, t); applyCam(); anim = null; settleGlide(); planned = false; return; }
  if (reduced) {
    stage.classList.remove('cut'); void stage.offsetWidth; stage.classList.add('cut');
    Object.assign(cam, t); applyCam(); anim = null; settleGlide(); planned = false; return;
  }
  const from = { ...cam };
  const dist = Math.hypot(t.x - from.x, t.y - from.y) * Math.min(from.z, t.z);
  anim = { from, to: t, start: performance.now(), dur, dip: clamp(dist / 2600, 0, 0.2) };
  plan(t); // start baking the caches the glide will land on, in slices, while it flies
}
function stepAnim(now) {
  if (!anim) return;
  const p = clamp((now - anim.start) / anim.dur, 0, 1), e = ease(p);
  const { from: f, to: t } = anim;
  cam.x = f.x + (t.x - f.x) * e;
  cam.y = f.y + (t.y - f.y) * e;
  cam.z = Math.exp(Math.log(f.z) + (Math.log(t.z) - Math.log(f.z)) * e) * (1 - anim.dip * Math.sin(Math.PI * p));
  applyCam();
  if (p >= 1) { anim = null; settleGlide(); }
}

// ======================================================================
//  Bitmap caches: per island x look (water | paper | wire | hot) x variant x scale
// ======================================================================
const store = new Map();
let jobs = [];
let pinK = 1; // the overview scale: those caches are kept for the whole visit
const ckey = (r, look, v) => `${r.i}|${look}|${v}`;
const near = (a, b) => Math.abs(Math.log(a / b)) < 0.02;
const boundsOf = (r, look) => (look === 'water' ? r.bw : look === 'paper' ? r.bp : r.bwire);
const glowOn = () => !liteTier;

function clearCaches() {
  for (const list of store.values()) for (const e of list) freeCanvas(e.cv);
  store.clear(); jobs = [];
}
function* buildGen(r, look, v, e) {
  const c = makeCanvas(e.w, e.h), cg = c.getContext('2d');
  cg.setTransform(e.k, 0, 0, e.k, -e.ox, -e.oy);
  if (look === 'water') yield* paintPaper(cg, r.water, e.k, e.ox, e.oy);
  else if (look === 'paper') yield* paintPaper(cg, r.body, e.k, e.ox, e.oy);
  else {
    yield* paintWire(cg, r.wire, e.k, cdpr, v, r.isl.deco, look === 'hot');
    paintWireGlows(cg, r.lamps);
    if (e.glow) {
      yield;
      const out = makeCanvas(e.w, e.h);
      bakeGlow(out, c, 2.2 * e.k); // r1-03: stdDeviation 2.2 in world units
      freeCanvas(c);
      yield;
      flush(out);
      e.cv = out; e.done = true;
      return;
    }
  }
  yield;
  flush(c);
  e.cv = c; e.done = true;
}
/** Make sure a cache exists (or is being built) at scale k. Returns its entry. */
function want(r, look, v, k, prio, pinned = false) {
  const key = ckey(r, look, v);
  let list = store.get(key);
  if (!list) store.set(key, (list = []));
  const glow = (look === 'wire' || look === 'hot') && glowOn();
  for (const e of list) if (near(e.k0, k) && e.glow === glow) { if (pinned) e.pinned = true; if (!e.done) e.prio = Math.min(e.prio, prio); return e; }
  const b = boundsOf(r, look);
  let kk = k;
  const area = (b[2] - b[0]) * (b[3] - b[1]) * kk * kk;
  if (area > 4.2e6) kk *= Math.sqrt(4.2e6 / area); // cap one bitmap at ~17 MB
  const ox = Math.floor(b[0] * kk), oy = Math.floor(b[1] * kk);
  const e = { k0: k, k: kk, ox, oy, w: Math.ceil(b[2] * kk) - ox, h: Math.ceil(b[3] * kk) - oy, cv: null, done: false, used: performance.now(), pinned, prio, key, glow };
  e.gen = buildGen(r, look, v, e);
  list.push(e);
  jobs.push(e);
  return e;
}
function finishNow(e) {
  if (e.done) return;
  const d = clock.deadline; clock.deadline = Infinity;
  while (!e.gen.next().done);
  clock.deadline = d;
  jobs = jobs.filter((j) => j !== e);
}
function evict(key) {
  const list = store.get(key);
  if (!list) return;
  const done = list.filter((e) => e.done && !e.pinned).sort((a, b) => b.used - a.used);
  for (const e of done.slice(2)) { freeCanvas(e.cv); list.splice(list.indexOf(e), 1); }
}
/** The best finished cache to draw at device scale s (prefers a little too big over too small). */
function pick(r, look, v, s) {
  let best = null, bs = Infinity;
  const list = store.get(ckey(r, look, v));
  if (list) for (const e of list) {
    if (!e.done) continue;
    const d = Math.log(e.k / s), sc = d < 0 ? -d * 1.6 : d;
    if (sc < bs) { bs = sc; best = e; }
  }
  if (!best && v !== 'n') return pick(r, look, 'n', s);
  if (!best) { best = want(r, look, v, pinK, 0, true); finishNow(best); evict(best.key); SYNC.push(`${r.isl.id}:${look}:${v}@${Math.round(performance.now())}`); }
  best.used = performance.now();
  return best;
}
const variantOf = (r) => (r.sel ? 's' : hovered && r.isl.group === hovered ? 'h' : 'n');

/** Queue the caches the camera will need at target t (default: where it is now). */
function plan(t = cam) {
  const k = t.z * cdpr;
  // drop queued builds at scales nobody wants any more
  jobs = jobs.filter((e) => {
    if (e.pinned || near(e.k0, k)) return true;
    const list = store.get(e.key); list.splice(list.indexOf(e), 1);
    return false;
  });
  const hw = (vw / 2 / t.z) * 1.1, hh = (vh / 2 / t.z) * 1.1;
  const vis = (b) => b[2] > t.x - hw && b[0] < t.x + hw && b[3] > t.y - hh && b[1] < t.y + hh;
  for (const r of R) {
    if (!vis(r.bw)) continue;
    const v = variantOf(r);
    const pp = dev ? 2 : 0, wp = dev ? 0 : 2;
    want(r, 'paper', 'n', k, pp); want(r, 'water', 'n', k, pp);
    want(r, 'wire', v, k, wp);
    if (!dev) want(r, 'hot', 'n', k, 3);
  }
  for (const r of R) { want(r, 'wire', 'n', pinK, 4, true); want(r, 'hot', 'n', pinK, 5, true); }
  jobs.sort((a, b) => a.prio - b.prio);
}
/** Run cache-building slices until the budget is spent (always at least one step). */
function runJobs(budget, maxPrio = Infinity) {
  if (!jobs.length || jobs[0].prio > maxPrio) return;
  const end = performance.now() + budget;
  clock.deadline = end;
  let first = true;
  while (jobs.length && jobs[0].prio <= maxPrio && (first || performance.now() < end)) {
    first = false;
    const e = jobs[0];
    if (e.gen.next().done) { jobs.shift(); evict(e.key); dirtyIsl = dirtySea = true; }
  }
}
function pinCaches() {
  pinK = overview().z * cdpr;
  for (const r of R) {
    finishNow(want(r, 'water', 'n', pinK, 0, true));
    finishNow(want(r, 'paper', 'n', pinK, 0, true));
    if (dev) finishNow(want(r, 'wire', variantOf(r), pinK, 0, true));
  }
}

// ======================================================================
//  Drawing
// ======================================================================
const GLOW = glowSprite(64);
let s = 1, CX = 0, CY = 0; // device scale and centre this frame

function drawEntry(ctx, e, offY, alpha) {
  const sc = s / e.k;
  const dx = (e.ox / e.k - cam.x) * s + CX, dy = (e.oy / e.k + offY - cam.y) * s + CY;
  const dw = e.w * sc, dh = e.h * sc;
  if (dx > cv.width || dy > cv.height || dx + dw < 0 || dy + dh < 0 || alpha <= 0) return;
  ctx.globalAlpha = alpha;
  if (Math.abs(sc - 1) < 1e-3) ctx.drawImage(e.cv, Math.round(dx), Math.round(dy));
  else ctx.drawImage(e.cv, dx, dy, dw, dh);
  ctx.globalAlpha = 1;
}
/** Set the transform so world coordinates (with a vertical offset) map to device px. */
const worldXf = (ctx, offY = 0) => ctx.setTransform(s, 0, 0, s, CX - cam.x * s, CY - (cam.y - offY) * s);
const devXf = (ctx) => ctx.setTransform(1, 0, 0, 1, 0, 0);
function tracePts(ctx, a) { ctx.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]); ctx.closePath(); }

// ---- the flip: one number (time since the switch) drives everything ----
const SWEEP = 1350;
let trans = null, quick = null;
// Bands of "ms since the wavefront passed this point" and the alpha each layer has there.
// They stand in for r1-03's per-face delays and transitions (paper faces dissolving, edges
// drawing on, the white-hot ignite cooling to sage), evaluated per island, not per face.
const BANDS = {
  under: { paper: [[-1e9, 250, 1], [250, 400, 0.7], [400, 520, 0.4], [520, 620, 0.15]], wire: [[70, 150, 0.45], [150, 1e9, 1]], hot: [[70, 250, 1], [250, 500, 0.55], [500, 850, 0.22]] },
  back: { paper: [[110, 170, 0.35], [170, 260, 0.7], [260, 1e9, 1]], wire: [[-1e9, 60, 1], [60, 200, 0.6], [200, 330, 0.25]], hot: [] },
};
const metric = (dx, dy) => Math.hypot(dx, dy * SQ3); // distance on the iso ground plane
let F = null; // this frame's flip state
function flipFrame(now) {
  if (!trans) { F = null; return; }
  const t = now - trans.t0;
  F = { t, O: trans.O, dmax: trans.dmax, B: trans.on ? BANDS.under : BANDS.back, on: trans.on };
  F.Rad = (lag) => Math.max(0, ((t - lag) / SWEEP) * trans.dmax);
}
const bandAlpha = (bands, tau) => { for (const [a, b, al] of bands) if (tau >= a && tau < b) return al; return 0; };
function islandRange(r, offY) {
  // the island's screen rect in "metric" distance from the switch: [nearest, farthest]
  const b = r.bwire; // the largest of the looks' bounds (it has the glow margin)
  const x0 = (b[0] - cam.x) * cam.z + vw / 2, x1 = (b[2] - cam.x) * cam.z + vw / 2;
  const y0 = (b[1] + offY - 16 - cam.y) * cam.z + vh / 2, y1 = (b[3] + offY - cam.y) * cam.z + vh / 2;
  const [ox, oy] = F.O;
  const mn = metric(clamp(ox, x0, x1) - ox, clamp(oy, y0, y1) - oy);
  const mx = Math.max(metric(x0 - ox, y0 - oy), metric(x1 - ox, y0 - oy), metric(x0 - ox, y1 - oy), metric(x1 - ox, y1 - oy));
  return [mn, mx, x0, y0, x1, y1];
}
function regionClip(ctx, inner, outer) {
  devXf(ctx);
  ctx.beginPath();
  const ox = F.O[0] * cdpr, oy = F.O[1] * cdpr;
  if (outer === Infinity) ctx.rect(0, 0, cv.width, cv.height);
  else ctx.ellipse(ox, oy, outer * cdpr, (outer * cdpr) / SQ3, 0, 0, Math.PI * 2);
  if (inner > 0) { ctx.moveTo(ox + inner * cdpr, oy); ctx.ellipse(ox, oy, inner * cdpr, (inner * cdpr) / SQ3, 0, 0, Math.PI * 2); }
  ctx.clip('evenodd');
}
/** Draw fn(alpha) once per band that touches [mn, mx], clipped to that band's ring. */
function banded(ctx, bands, [mn, mx, x0, y0, x1, y1], fn) {
  for (const [a, b, al] of bands) {
    const outer = a < -1e8 ? Infinity : F.Rad(a), inner = b > 1e8 ? 0 : F.Rad(b);
    if (outer <= inner || mx <= inner || mn > outer) continue;
    if (mn > inner && mx <= outer) { fn(al); continue; } // wholly inside: no clip needed
    ctx.save();
    // a plain rect clip first keeps the anti-aliased ellipse clip mask as small as the island
    devXf(ctx); ctx.beginPath(); ctx.rect(x0 * cdpr, y0 * cdpr, (x1 - x0) * cdpr, (y1 - y0) * cdpr); ctx.clip();
    regionClip(ctx, inner, outer); fn(al); ctx.restore();
  }
}

// ---- cubic-bezier for the lift transitions ----
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const f = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(d) < 1e-6) break; t -= f / d; }
    return ((ay * t + by) * t + cy) * t;
  };
}
const liftUp = bezier(0.4, 0, 0.2, 1), liftDown = bezier(0.2, 0.9, 0.3, 1);
function flipLift(r) {
  if (!F) return dev ? 16 : 0;
  const [sx, sy] = toScreen(r.ground[0], r.ground[1]);
  const dl = clamp(metric(sx - F.O[0], sy - F.O[1]) / F.dmax, 0, 1.05) * SWEEP;
  return F.on ? 16 * liftUp((F.t - dl) / 760) : 16 * (1 - liftDown((F.t - dl - 60) / 700));
}

// ---- per-frame overlays (few, tiny): lamp glows, beams, blinking faces ----
let T = 0; // ambient clock (s), frozen in lite
function paperOverlays(ctx, r, offY, alpha) {
  if (!r.lamps.length && !r.beams.length && !r.anim.length) return;
  worldXf(ctx, offY);
  ctx.globalAlpha = alpha;
  if (!still) {
    for (const f of r.anim) {
      let c = f.fill;
      if (f.cls === 'blink') { if ((T % 2.6) >= 1.3) c = '#5a5853'; else continue; }
      else if (f.cls === 'flicker') { const u = (T / 1.3) % 2, k = u < 1 ? u : 2 - u; c = mix(f.fill, '#f7c46d', k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); }
      ctx.beginPath(); tracePts(ctx, f.pts); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 0.5; ctx.stroke();
    }
  }
  const ga = still || dev ? 1 : 0.775 + 0.225 * Math.sin((T / 4.5) * Math.PI - Math.PI / 2);
  for (const l of r.lamps) { ctx.globalAlpha = alpha * ga; ctx.drawImage(GLOW, l.X - l.r, l.Y - l.r, 2 * l.r, 2 * l.r); }
  if (!still) {
    for (const bm of r.beams) {
      const p = beamTri(bm);
      ctx.globalAlpha = alpha * 0.2; ctx.fillStyle = '#fff6dc';
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  devXf(ctx);
}
function wireOverlays(ctx, r, offY, alpha) {
  if (still || (!r.beams.length && !r.wire.anim.length)) return;
  worldXf(ctx, offY);
  ctx.globalAlpha = alpha;
  const u = cdpr / s;
  if ((T % 2.6) >= 1.3) for (const f of r.wire.anim) { ctx.beginPath(); tracePts(ctx, f.pts); ctx.strokeStyle = WC.lamp; ctx.lineWidth = 0.9 * u; ctx.stroke(); }
  for (const bm of r.beams) {
    const p = beamTri(bm);
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.closePath();
    ctx.globalAlpha = alpha * 0.05; ctx.fillStyle = WC.lamp; ctx.fill();
    ctx.globalAlpha = alpha * 0.35; ctx.strokeStyle = WC.lamp; ctx.lineWidth = 0.8 * u; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  devXf(ctx);
}
function beamTri([x, y, z]) {
  const a = T * 0.55, L = 170;
  return [[x, y, z], [x + Math.cos(a - 0.1) * L, y + Math.sin(a - 0.1) * L, z], [x + Math.cos(a + 0.1) * L, y + Math.sin(a + 0.1) * L, z]].map((q) => proj(...q));
}

// ---- the boat: a handful of faces, drawn directly each frame ----
function boatState() {
  const th = T * ((Math.PI * 2) / 150) + 1.2;
  const x = ring[0] + Math.cos(th) * 232, y = ring[1] + Math.sin(th) * 232;
  const z = still ? 0 : Math.sin(T * 1.6) * 0.5;
  const meshes = paperBoat(x, y, z, th + Math.PI / 2, 1);
  return { x, y, d: x + y, meshes, faces: meshes.flatMap((m) => meshFaces(m)), at: proj(x, y) };
}
function drawBoat(ctx, B, look, alpha) {
  if (alpha <= 0) return;
  worldXf(ctx);
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  if (look === 'paper') {
    const verts = B.meshes.flatMap((m) => m.faces.flatMap((f) => f.p));
    const sh = hull(verts.map((v) => proj(...shadowOf(v, 0), 0)));
    ctx.beginPath(); sh.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
    ctx.globalAlpha = alpha * 0.18; ctx.fillStyle = WATER.shadow; ctx.fill();
    ctx.beginPath(); ctx.ellipse(B.at[0], B.at[1], 15, 7, 0, 0, Math.PI * 2);
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = WATER.foam; ctx.fill();
    ctx.globalAlpha = alpha; ctx.lineWidth = 0.5;
    for (const { f, n } of B.faces) {
      const c = faceFill(f.mat, n, 0);
      ctx.beginPath(); f.p.forEach((q, i) => { const [X, Y] = proj(...q); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = c; ctx.stroke();
    }
  } else {
    const u = cdpr / s;
    ctx.beginPath(); ctx.ellipse(B.at[0], B.at[1], 13, 7.5, 0, 0, Math.PI * 2);
    ctx.setLineDash([2 * u, 3 * u]); ctx.globalAlpha = alpha * 0.35; ctx.strokeStyle = WC.sage; ctx.lineWidth = 0.8 * u; ctx.stroke(); ctx.setLineDash([]);
    for (const { f } of B.faces) {
      ctx.beginPath(); f.p.forEach((q, i) => { const [X, Y] = proj(...q); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath();
      ctx.globalAlpha = alpha * 0.95; ctx.fillStyle = WC.void2; ctx.fill();
      if (glowOn()) { ctx.globalAlpha = alpha * 0.14; ctx.strokeStyle = WC.cream; ctx.lineWidth = 3.5 * u; ctx.stroke(); }
      ctx.globalAlpha = alpha; ctx.strokeStyle = WC.cream; ctx.lineWidth = 0.9 * u; ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  devXf(ctx);
}

/** One island in one look, at an alpha: its cached bitmap plus its overlays. */
function drawIsland(ctx, r, look, bob, alpha) {
  if (look === 'paper') {
    const offY = bob - r.lift;
    drawEntry(ctx, pick(r, 'paper', 'n', s), offY, alpha);
    paperOverlays(ctx, r, offY, alpha);
  } else if (look === 'wire') {
    drawEntry(ctx, pick(r, 'wire', variantOf(r), s), bob, alpha);
    wireOverlays(ctx, r, bob, alpha);
  } else drawEntry(ctx, pick(r, 'hot', 'n', s), bob, alpha);
}

function drawIslands(now) {
  devXf(g);
  g.clearRect(0, 0, cv.width, cv.height);
  g.imageSmoothingEnabled = true;
  const B = boatState();
  let qa = 1;
  if (quick) qa = clamp((now - quick.t0) / 220, 0, 1);
  for (const look of ['wire', 'paper']) {
    if (look === 'wire' ? !showWire : !showPaper) continue;
    const qAlpha = quick ? (look === 'wire' ? (quick.on ? qa : 1 - qa) : (quick.on ? 1 - qa : qa)) : 1;
    let boatDone = false;
    const boat = () => {
      boatDone = true;
      if (F) { const [bx, by] = toScreen(B.at[0], B.at[1]); const tau = F.t - clamp(metric(bx - F.O[0], by - F.O[1]) / F.dmax, 0, 1.05) * SWEEP; drawBoat(g, B, look, bandAlpha(F.B[look], tau)); }
      else drawBoat(g, B, look, qAlpha);
    };
    for (const b of bobs) {
      const r = b.r;
      if (!boatDone && r.isl.center[0] + r.isl.center[1] > B.d) boat();
      if (!F) { drawIsland(g, r, look, b.y, qAlpha); continue; }
      const offY = b.y - (look === 'paper' ? r.lift : 0);
      const rg = islandRange(r, offY);
      banded(g, F.B[look], rg, (al) => drawIsland(g, r, look, b.y, al));
      if (look === 'wire' && F.B.hot.length) banded(g, F.B.hot, rg, (al) => drawIsland(g, r, 'hot', b.y, al));
    }
    if (!boatDone) boat();
  }
  // tap ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i], age = (now - rp.t0) / 1500;
    if (age >= 1) { ripples.splice(i, 1); continue; }
    const rr = 5 + age * 34, X = rp.x, Y = rp.y;
    worldXf(g);
    g.beginPath(); g.ellipse(X, Y, rr * 1.22, rr * 0.707, 0, 0, Math.PI * 2);
    g.globalAlpha = (1 - age) * 0.8; g.strokeStyle = dev ? WC.lamp : '#efe6d2'; g.lineWidth = (1.4 * cdpr) / s; g.stroke();
    g.globalAlpha = 1; devXf(g);
  }
  if (F) drawRing();
}
function drawRing() {
  const p = F.t / SWEEP, Rr = Math.max(0.01, p * F.dmax);
  const op = p < 0.8 ? 1 : clamp((1.08 - p) / 0.28, 0, 1);
  if (op <= 0) return;
  g.setTransform(cdpr, 0, 0, cdpr, 0, 0);
  g.globalAlpha = op;
  g.save(); g.translate(F.O[0], F.O[1]); g.scale(1, 1 / SQ3);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, Rr);
  gr.addColorStop(0.6, 'rgba(232,150,60,0)'); gr.addColorStop(0.97, 'rgba(232,150,60,0.16)'); gr.addColorStop(1, 'rgba(232,150,60,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, Rr, 0, Math.PI * 2); g.fill();
  g.restore();
  const halo = F.on ? WC.lamp : '#a3ae8a';
  for (const [w, c, a] of [[14, halo, 0.1], [5, halo, 0.28], [1.4, F.on ? '#fff4df' : '#efe6d2', 1]]) {
    g.beginPath(); g.ellipse(F.O[0], F.O[1], Rr, Rr / SQ3, 0, 0, Math.PI * 2);
    g.globalAlpha = op * a; g.strokeStyle = c; g.lineWidth = w; g.stroke();
  }
  g.globalAlpha = 1; devXf(g);
}

// ---- the sea canvas: water bitmaps (paper look only) ----
function drawSea(now) {
  devXf(gs);
  gs.clearRect(0, 0, cvS.width, cvS.height);
  gs.imageSmoothingEnabled = true;
  if (!showPaper) return;
  let alpha = 1;
  if (quick) { const qa = clamp((now - quick.t0) / 220, 0, 1); alpha = quick.on ? 1 - qa : qa; }
  if (F) { gs.save(); const Rr = F.Rad(0); if (F.on) regionClip(gs, Rr, Infinity); else regionClip(gs, 0, Rr); }
  for (const r of R) drawEntry(gs, pick(r, 'water', 'n', s), 0, alpha);
  if (F) gs.restore();
}
// ======================================================================
//  Panel (r1-03's, unchanged): a paper card on the surface, an inspector underneath
// ======================================================================
const $ = (q) => panel.querySelector(q);
const $$ = (q) => panel.querySelectorAll(q);
function groupStats(group) {
  const rs = R.filter((r) => r.isl.group === group);
  const main = rs.find((r) => r.isl.name) || rs[0];
  const faces = rs.reduce((a, r) => a + r.wire.faces, 0);
  const objects = rs.reduce((a, r) => a + r.isl.props.filter((p) => p.type !== 'tuft').length, 0);
  const verts = rs.reduce((a, r) => a + r.isl.tiers.reduce((b, t) => b + t.poly.length * 2, 0), 0);
  return { faces, objects, verts, layers: main.isl.tiers.length, pos: coords(main.isl), parts: rs.length };
}
function fillPanel(group) {
  const c = CONTENT[group];
  $('.kicker').textContent = c.kicker;
  $('#panel-title').textContent = c.title;
  $('.sub').textContent = c.sub || '';
  $('.sub').hidden = !c.sub;
  $('.hint').textContent = c.hint || '';
  $('.hint').hidden = !c.hint;
  $('.items').innerHTML = c.items.map((it, i) => `<li><button class="item" data-i="${i}"><span>${it.name}</span>${it.meta ? `<em>${it.meta}</em>` : ''}</button></li>`).join('');
  $('.slot').innerHTML = `<div class="copy-slot">${c.slot}</div>`;
  $('.visit').textContent = c.cta + ' →';
  const st = groupStats(group);
  let i = 0;
  const L = () => `style="--i:${i++}"`;
  $('.t-path').textContent = `~/benratkey.com${c.path}`;
  $('.t-body').innerHTML = `
    <p class="ln cmd" ${L()}><b>$</b> inspect ${c.path}</p>
    <h2 class="ln t-title" ${L()}>${c.title}</h2>
    <dl class="ln kv" ${L()}>
      <dt>node</dt><dd>${c.node}</dd>
      <dt>route</dt><dd>${c.path}</dd>
      <dt>pos</dt><dd>${st.pos}</dd>
      <dt>mesh</dt><dd>${fmt(st.verts)} verts · ${fmt(st.faces)} faces</dd>
      <dt>objects</dt><dd>${st.objects}${st.parts > 1 ? ` on ${st.parts} islets` : ''}</dd>
      <dt>layers</dt><dd>${st.layers}</dd>
      ${c.sub ? `<dt>title</dt><dd>${c.sub}</dd>` : ''}
      <dt>status</dt><dd><i class="ok"></i>online</dd>
    </dl>
    <p class="ln t-hd" ${L()}>children <span>${c.items.length}</span>${c.hint ? '<span class="t-hint">tap to locate</span>' : ''}</p>
    <ul class="items t-items">${c.items.map((it, k) => `<li class="ln" ${L()}><button class="item" data-i="${k}"><span>${it.name}</span><em>${it.path || ''}</em></button></li>`).join('')}</ul>
    <div class="ln t-slot" ${L()}><div class="copy-slot">${c.slot}</div></div>
    <div class="ln row" ${L()}><a href="#" class="btn visit">open ${c.path} ↵</a><button class="btn ghost back">surface · esc</button></div>
    <p class="status" aria-live="polite"></p>
    <p class="ln cursor" ${L()}><b>$</b> <span class="caret"></span></p>`;
  setStatus('');
}
const setStatus = (t) => $$('.status').forEach((el) => (el.textContent = t));
const panelDev = () => panel.classList.contains('dv');
function openPanel() { panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); body.classList.add('has-panel'); }
function closePanel() { clearTimeout(openTimer); panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); body.classList.remove('has-panel'); }
function select(group, fromKeyboard = false, dur = 1450) {
  if (!CONTENT[group]) return;
  if (selected === group) { glideTo(focusOn(groupBox(group))); return; }
  if (!selected) prevCam = { ...cam };
  closePanel();
  selected = group;
  for (const b of bobs) b.r.sel = b.r.isl.group === group;
  document.querySelectorAll('.chart button').forEach((b) => b.classList.toggle('on', b.dataset.go === group));
  const go = () => {
    fillPanel(group);
    openPanel();
    if (fromKeyboard) $(panelDev() ? '.t-x' : '.head .close').focus({ preventScroll: true });
  };
  glideTo(focusOn(groupBox(group)), dur);
  dirtyIsl = true;
  if (reduced) go(); else openTimer = setTimeout(go, 750);
}
function back(to = null, dur = 1300) {
  if (!selected) return;
  closePanel();
  selected = null;
  for (const b of bobs) b.r.sel = false;
  labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
  document.querySelectorAll('.chart button').forEach((b) => b.classList.remove('on'));
  glideTo(to || prevCam || overview(), dur);
  dirtyIsl = true;
}
panel.addEventListener('click', (e) => {
  const it = e.target.closest('.item');
  if (it) {
    const c = CONTENT[selected], item = c.items[+it.dataset.i];
    $$('.item').forEach((b) => b.classList.toggle('on', b.dataset.i === it.dataset.i));
    const d = panelDev();
    if (item.lm && lmEls[item.lm]) {
      const { at, g: el } = lmEls[item.lm];
      glideTo(focusOn([at[0] - 40, at[1] - 20, at[0] + 40, at[1] + 50], 0.6, 2.6), 1200);
      labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
      el.classList.add('hi');
      setStatus(d ? `> locate ${item.path} · route 404 (page not built) · camera → landmark` : `${item.name}: its own page comes later. Flying you to its landmark.`);
    } else {
      setStatus(d ? `> ${item.path || item.name}: placeholder · home page only` : `${item.name}: placeholder, this sketch is the home page only.`);
    }
    return;
  }
  if (e.target.closest('.visit')) { e.preventDefault(); setStatus(panelDev() ? `> open ${CONTENT[selected].path}: not part of this sketch` : `${CONTENT[selected].title}: the full page is not part of this sketch.`); }
  if (e.target.closest('.close, .back')) back();
});

// ---------- chart (legend) and compass ----------
const chart = document.querySelector('.chart ul');
chart.innerHTML = ORDER.map((gr) => `<li><button data-go="${gr}"><i></i><span>${CONTENT[gr].title}</span><em class="dv-only">${CONTENT[gr].node}</em></button></li>`).join('');
chart.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.go, e.detail === 0); });
document.querySelector('.compass').addEventListener('click', () => { if (selected) back(); else glideTo(overview(), 1200); });

// ---------- pointer: drag, pinch, wheel, tap (hit test: one hull per island) ----------
const inPoly = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
function hitIsland(sx, sy) {
  const w = toWorld(sx, sy);
  for (let i = R.length - 1; i >= 0; i--) {
    const r = R[i];
    if (r.isl.deco) continue;
    if (inPoly([w[0], w[1] - bobs[i].y], r.hull)) return r.isl.group;
  }
  return null;
}
const pointers = new Map();
let drag = null, pinch = null;
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
stage.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, target: e.target };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], m = mid(a, b);
    pinch = { d: dist(a, b), z: cam.z, w: toWorld(m.x, m.y) };
    if (drag) drag.moved = true;
    anim = null; settleGlide();
  }
});
stage.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType === 'mouse') setHover(e.target.closest('[data-island]')?.dataset.island || hitIsland(e.clientX, e.clientY));
    return;
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()], m = mid(a, b);
    cam.z = clamp((pinch.z * dist(a, b)) / pinch.d, 0.28, 3.2);
    cam.x = pinch.w[0] - (m.x - vw / 2) / cam.z;
    cam.y = pinch.w[1] - (m.y - vh / 2) / cam.z;
    applyCam();
    return;
  }
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); anim = null; settleGlide(); setHover(null); }
    if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; applyCam(); }
  }
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pinch) {
    if (pointers.size < 2) {
      pinch = null;
      const rest = [...pointers.entries()][0];
      drag = rest ? { id: rest[0], sx: rest[1].x, sy: rest[1].y, cx: cam.x, cy: cam.y, moved: true } : null;
    }
    return;
  }
  if (drag && e.pointerId === drag.id) {
    if (!drag.moved && e.type === 'pointerup') tap(drag.target, e.clientX, e.clientY);
    drag = null;
    stage.classList.remove('dragging');
  }
}
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', endPointer);
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  anim = null; settleGlide();
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
  const w = toWorld(e.clientX, e.clientY);
  cam.z = clamp(cam.z * k, 0.28, 3.2);
  cam.x = w[0] - (e.clientX - vw / 2) / cam.z;
  cam.y = w[1] - (e.clientY - vh / 2) / cam.z;
  applyCam();
}, { passive: false });
function tap(target, sx, sy) {
  const gr = target.closest?.('[data-island]')?.dataset.island || hitIsland(sx, sy);
  if (gr) { select(gr); return; }
  if (!reduced) { const w = toWorld(sx, sy); ripples.push({ x: w[0], y: w[1], t0: performance.now() }); }
  if (selected) back();
}
function setHover(gr) {
  if (gr === hovered) return;
  hovered = gr;
  stage.classList.toggle('over', !!gr);
  dirtyIsl = true;
  if (dev) plan();
}

// ======================================================================
//  DEV MODE: the switch and the transition
// ======================================================================
const plate = document.getElementById('plate');
const toggleBtn = document.getElementById('toggle');
const sndBtn = document.getElementById('snd');
const chromeEls = () => [...document.querySelectorAll('.chrome'), plate];
const SLOW = Math.max(1, +new URLSearchParams(location.search).get('slow') || 1);
const later = (fn, ms) => setTimeout(fn, ms * SLOW);
let endTimer = 0, chromeTimers = [];
let modeWaiters = [];

function origin() { const b = toggleBtn.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }
function farthest(O) { return Math.max(...[[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => metric(x - O[0], y - O[1]))); }
function reflectSwitch() {
  plate.classList.toggle('on', dev);
  toggleBtn.setAttribute('aria-checked', String(dev));
  sndBtn.setAttribute('aria-pressed', String(!sound.isMuted()));
}
const setMask = (v) => { paperSea.style.webkitMaskImage = v; paperSea.style.maskImage = v; };

/** Flip modes. user=true means a person did it (sound + remember). */
function setMode(on, user = true) {
  if (on === dev && (trans || quick)) return;
  dev = on;
  if (bench.mode !== 'bench') { try { localStorage.setItem(KEY, on ? 'dev' : 'paper'); } catch (e) { /* ignore */ } }
  reflectSwitch();
  if (user) sound.flip(on);
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  document.querySelectorAll('.blip').forEach((el) => el.classList.remove('blip'));
  panel.classList.remove('crt', 'crt-in');
  showPaper = showWire = true; syncShow();
  setMask('');
  plan();
  dirtyIsl = dirtySea = true;
  lastCam.z = -1; // place the tile layer that is about to show
  if (reduced) {
    // reduced motion: a quick crossfade, no wave, no stagger
    body.classList.add('quick');
    void body.offsetWidth;
    body.classList.toggle('dev', on);
    for (const el of chromeEls()) el.classList.toggle('dv', on);
    panel.classList.toggle('dv', on);
    body.classList.toggle('dvbg', on);
    trans = null;
    quick = { t0: performance.now(), on };
    endTimer = setTimeout(finish, 320);
    return;
  }
  body.classList.remove('quick');
  quick = null;
  const O = origin(), dmax = farthest(O);
  const delayFor = (x, y) => { const [sx, sy] = toScreen(x, y); return clamp(metric(sx - O[0], sy - O[1]) / dmax, 0, 1.05) * SWEEP; };
  for (const l of labels) l.el.style.setProperty('--dl', (delayFor(l.X, l.Y) + 120).toFixed(0) + 'ms');
  body.classList.toggle('dev', on);
  for (const el of chromeEls()) {
    const b = el.getBoundingClientRect();
    const t = clamp(metric(b.left + b.width / 2 - O[0], b.top + b.height / 2 - O[1]) / dmax, 0, 1) * SWEEP;
    if (el === plate) { el.classList.toggle('dv', on); continue; }
    chromeTimers.push(later(() => el.classList.add('blip'), t));
    chromeTimers.push(later(() => el.classList.toggle('dv', on), t + 125));
    chromeTimers.push(later(() => el.classList.remove('blip'), t + 140));
  }
  chromeTimers.push(later(() => body.classList.toggle('dvbg', on), SWEEP * 0.45));
  const pb = panel.getBoundingClientRect();
  const pt = panel.classList.contains('open') ? clamp(metric(pb.left + pb.width / 2 - O[0], pb.top + pb.height / 2 - O[1]) / dmax, 0, 1) * SWEEP : 0;
  if (panel.classList.contains('open')) {
    chromeTimers.push(later(() => panel.classList.add('crt'), pt));
    chromeTimers.push(later(() => { panel.classList.toggle('dv', on); panel.classList.remove('crt'); panel.classList.add('crt-in'); }, pt + 190));
    chromeTimers.push(later(() => panel.classList.remove('crt-in'), pt + 650));
  } else panel.classList.toggle('dv', on);
  trans = { t0: performance.now(), on, O, dmax };
  stepMask(trans.t0);
  endTimer = later(finish, SWEEP + 1100);
}
function stepMask(now) {
  if (!trans) return;
  const Rr = Math.max(0.5, ((now - trans.t0) / SWEEP) * trans.dmax);
  const [ox, oy] = trans.O;
  const e = `radial-gradient(ellipse ${Rr.toFixed(1)}px ${(Rr / SQ3).toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, `;
  setMask(e + (trans.on ? 'transparent 100%, #000 100%)' : '#000 100%, transparent 100%)'));
}
function finish() {
  const w = modeWaiters; modeWaiters = []; w.forEach((f) => f());
  trans = null; quick = null; F = null;
  body.classList.remove('quick');
  showPaper = !dev; showWire = dev; syncShow();
  setMask('');
  for (const r of R) r.lift = dev ? 16 : 0;
  dirtyIsl = dirtySea = true;
  lastCam.z = -1; // re-place the tile layer that just became visible
  plan();
}

// --- the physical switch: press, throw, or drag the lever ---
let press = null;
toggleBtn.addEventListener('pointerdown', (e) => {
  press = { y: e.clientY, flipped: false };
  plate.classList.add('pressed');
  sound.press();
  try { toggleBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
toggleBtn.addEventListener('pointermove', (e) => {
  if (!press || press.flipped) return;
  const dy = e.clientY - press.y;
  if ((!dev && dy > 14) || (dev && dy < -14)) { press.flipped = true; plate.classList.remove('pressed'); setMode(!dev); }
});
const release = () => plate.classList.remove('pressed');
toggleBtn.addEventListener('pointerup', release);
toggleBtn.addEventListener('pointercancel', () => { release(); press = null; });
toggleBtn.addEventListener('click', () => {
  if (press && press.flipped) { press = null; return; }
  press = null; release(); setMode(!dev);
});
sndBtn.addEventListener('click', () => { sound.setMuted(!sound.isMuted()); reflectSwitch(); });
function keyFlip() { plate.classList.add('pressed'); sound.press(); setTimeout(() => { plate.classList.remove('pressed'); setMode(!dev); }, 90); }
let toastT = 0;
function toast(t) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('p'); el.className = 'toast'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  el.textContent = t; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800);
}
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.key === '`' || e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) keyFlip(); return; }
  if (e.key === 'Escape') { back(); return; }
  if ((e.key === 'x' || e.key === 'X') && dev) { toast('this bench page draws hidden-line only'); return; }
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; settleGlide(); applyCam(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ======================================================================
//  The frame loop: draw only what changed (in lite at rest: nothing)
// ======================================================================
let t0 = performance.now(), frozenT = 0;
const PROF = [], SYNC = [];
function frame(now) {
  const fs = performance.now();
  T = still ? frozenT : (now - t0) / 1000;
  stepAnim(now);
  flipFrame(now);
  stepMask(now);
  s = cam.z * cdpr; CX = (vw / 2) * cdpr; CY = (vh / 2) * cdpr;

  const camMoved = cam.x !== lastCam.x || cam.y !== lastCam.y || cam.z !== lastCam.z;
  if (camMoved) {
    if (cam.z !== lastCam.z) { lastZoomT = now; planned = false; }
    Object.assign(lastCam, cam);
    placeLabels();
    dirtyIsl = dirtySea = true;
  }
  if (showPaper && (camMoved || !still)) waveLayers.forEach((l) => l.update(cam, vw, vh, T));
  if (showWire && camMoved) { gridLayer.update(cam, vw, vh); if (!still) hotLayer.update(cam, vw, vh); }
  if (showWire && !still) {
    // r1-03's scanning pulse: an iso ring expanding from the Projects node every 8 s (a CSS mask)
    const pr = (((T % 8) / 8) * 1500 + 1) * cam.z;
    const [px, py] = toScreen(pulseAt[0], pulseAt[1]);
    const st = hotEl.style;
    st.setProperty('--px', px.toFixed(1) + 'px'); st.setProperty('--py', py.toFixed(1) + 'px');
    st.setProperty('--rx', pr.toFixed(1) + 'px'); st.setProperty('--ry', (pr / SQ3).toFixed(1) + 'px');
  }

  for (const b of bobs) {
    const target = b.r.isl.group === hovered ? 3.5 : b.r.sel ? 2 : 0;
    b.lift = still ? target : b.lift + (target - b.lift) * 0.12;
    const y = -(still ? 0 : Math.sin((T * Math.PI * 2) / b.period + b.phase) * 1.4) - b.lift;
    if (Math.abs(y - b.y) > 0.005) { b.y = y; dirtyIsl = true; }
  }
  if (F) for (const r of R) r.lift = flipLift(r);
  if (!still) dirtyIsl = true;
  if (F || quick || ripples.length) { dirtyIsl = true; if (F || quick) dirtySea = true; }

  const f0 = performance.now();
  if (dirtySea) { drawSea(now); dirtySea = false; }
  const f1 = performance.now();
  if (dirtyIsl) { drawIslands(now); dirtyIsl = false; }
  const f2 = performance.now();

  if (!anim && !pinch && !planned && now - lastZoomT > 200) { planned = true; plan(); }
  // bake caches in the time left over (less while something is moving)
  const spent = performance.now() - fs;
  // While the camera glides, only the landing view's current look is baked; during the flip,
  // nothing (it draws whatever is cached); the rest waits until the camera is at rest.
  if (!F && !quick) runJobs(Math.max(1, (anim || pinch || drag?.moved ? 6 : 11) - spent), anim || pinch || drag?.moved ? 0 : Infinity);
  const f3 = performance.now();
  // cost log for profiling (read by test scripts): [rAF time, pre, sea, islands, cache jobs] in ms
  PROF.push([now, f0 - fs, f1 - f0, f2 - f1, f3 - f2]); if (PROF.length > 1200) PROF.splice(0, 600);
  requestAnimationFrame(frame);
}

mq.addEventListener('change', () => { reduced = mq.matches; still = reduced || liteTier; frozenT = 0; body.classList.toggle('reduced', reduced); body.classList.toggle('still', still); dirtyIsl = dirtySea = true; lastCam.z = -1; });
body.classList.toggle('reduced', reduced);
body.classList.toggle('still', still);

addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  sizeCanvases();
  if ((vw < 760 && vh > vw) !== portrait) build();
  else clearCaches();
  Object.assign(cam, selected ? focusOn(groupBox(selected)) : overview());
  anim = null; settleGlide(); applyCam();
  pinCaches(); planned = false; lastCam.z = -1;
});

// ---------- boot ----------
sizeCanvases();
build();
Object.assign(cam, overview());
applyCam();
for (const r of R) r.lift = dev ? 16 : 0;
body.classList.toggle('dev', dev);
body.classList.toggle('dvbg', dev);
syncShow();
for (const el of chromeEls()) el.classList.toggle('dv', dev);
panel.classList.toggle('dv', dev);
reflectSwitch();
pinCaches();
plan();
requestAnimationFrame(() => document.documentElement.classList.remove('boot-dev'));
requestAnimationFrame(frame);
window.__canvasBench = { OFFSCREEN, SHADOW_OK, caches: () => [...store.entries()].map(([k, l]) => [k, l.map((e) => `${e.k.toFixed(2)}${e.done ? '' : '…'}${e.pinned ? '*' : ''}`)]), jobs: () => jobs.length, prof: PROF, sync: SYNC };

// ======================================================================
//  The scene API for the shared bench harness
// ======================================================================
function setTier(t) {
  const lite = t === 'lite';
  if (lite === liteTier) return;
  liteTier = lite;
  const was = still;
  still = reduced || liteTier;
  body.classList.toggle('still', still);
  if (still && !was) frozenT = (performance.now() - t0) / 1000;
  if (!still && was) t0 = performance.now() - frozenT * 1000;
  sizeCanvases();
  clearCaches();
  pinCaches();
  planned = false;
  lastCam.z = -1; // re-place the tile layers (the pulse layer may have just appeared)
}
function jumpMode(on) {
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  dev = on;
  reflectSwitch();
  body.classList.toggle('dev', on);
  body.classList.toggle('dvbg', on);
  for (const el of chromeEls()) el.classList.toggle('dv', on);
  panel.classList.toggle('dv', on);
  finish();
}
const sceneReady = document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
registerScene({
  name: 'r2-bench-canvas',
  renderer: 'canvas2d',
  ready: sceneReady,
  islands: ORDER,
  setTier,
  setMode(m, { instant = false } = {}) {
    const on = m === 'dev';
    if (instant) { jumpMode(on); return Promise.resolve(); }
    if (on === dev && !trans && !quick) return Promise.resolve();
    const p = new Promise((r) => modeWaiters.push(r));
    setMode(on, false);
    return p;
  },
  glideTo(id, ms = 1400, { land = false } = {}) {
    if (land) select(id, false, ms);
    else glideTo(focusOn(groupBox(id)), ms);
    return glideDone();
  },
  home(ms = 1300) {
    if (selected) back(overview(), ms);
    else glideTo(overview(), ms);
    return glideDone();
  },
  reset() {
    if (selected) back(overview(), 0);
    closePanel();
    jumpMode(false);
    anim = null;
    Object.assign(cam, overview());
    applyCam();
    settleGlide();
    return Promise.resolve();
  },
});
