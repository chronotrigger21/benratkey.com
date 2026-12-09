// r2-bench-svg: r1-03's papercraft archipelago and its dev-mode flip, redrawn as optimized SVG/DOM.
//   - one static <svg> per island and look (paper / wire, plus the wire's one-path hot copy), each
//     island on its own composited layer;
//   - the camera is a CSS transform on a few screen-fixed containers (never an SVG attribute);
//   - ambient motion (bob, waves, beam, lamps) is CSS animation on the compositor;
//   - every blur is baked once into a bitmap (bake.js);
//   - the flip is driven by ONE number, the wavefront radius: three screen-space masks + two
//     compositor transitions per island (paper lift, hot fade), never per-face work.
// Per-frame JS is O(islands): camera matrix, ~30 label translates, the boat, the flip masks.
import { buildWorld, paperBoat } from './geometry.js';
import { renderIsland, patternDefs, meshSVG, waveTile } from './paper.js';
import { renderIslandWire, boatWire, WGLOW, GRID, gridTile } from './wire.js';
import { proj, hull, shadowOf, C as COS, S as SIN } from './iso.js';
import { WATER } from './palette.js';
import { CONTENT, ORDER } from './content.js';
import * as sound from './sound.js';
import { bakeJob, bakeGlow, bakeInto } from './bake.js';
import { registerScene, bench } from '../../_shared/bench/bench.js';

const body = document.body;
const scene = document.getElementById('scene');
const panel = document.getElementById('panel');
const $id = (id) => document.getElementById(id);
const floorCam = $id('floorCam'), seaCam = $id('seaCam'), wireCam = $id('wireCam'), pulseCam = $id('pulseCam'), paperCam = $id('paperCam');
const floorEl = $id('floor'), floorHot = $id('floorHot'), waterSvg = $id('water'), waveA = $id('waveA'), waveB = $id('waveB');
const labelsEl = $id('labels');
const wraps = { sea: $id('seaWrap'), wire: $id('wireWrap'), paper: $id('paperWrap') };
const pulseWrap = $id('pulseWrap');
const CAMS = [floorCam, pulseCam, seaCam, wireCam, paperCam];
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mq.matches;
const benchRun = bench.mode === 'bench';
let liteTier = bench.tier === 'lite';
let still = reduced || liteTier;
const SQ3 = Math.sqrt(3);
const NS = 'http://www.w3.org/2000/svg';
const f1 = (v) => v.toFixed(1);

// ---------- mode state ----------
const KEY = 'r2-bench-svg-mode';
let dev = false;
if (!benchRun) { try { dev = localStorage.getItem(KEY) === 'dev'; } catch (e) { /* private mode */ } }

// ---------- build ----------
let vw = innerWidth, vh = innerHeight;
let R = [], W, portrait = null, ring, pulseAt;
let labels = [], lmEls = {};
let selected = null, prevCam = null, openTimer = 0, hovered = null;
const fmt = (n) => n.toLocaleString('en-US');
const coords = (isl) => `[${Math.round(isl.center[0] / 10)}, ${Math.round(isl.center[1] / 10)}, ${Math.round(isl.height)}]`;
const SHADOW_RES = 2.5; // px per world unit for baked shadows (they are soft; the clip edge stays vector)
const GLOW_RES = 1.25;
let bakeDone = Promise.resolve();
let buildN = 0;

const svgOpen = (bb, cls, pad = 6) => {
  const x = bb[0] - pad, y = bb[1] - pad, w = bb[2] - bb[0] + 2 * pad, h = bb[3] - bb[1] + 2 * pad;
  return `<svg class="${cls}" xmlns="${NS}" style="left:${f1(x)}px;top:${f1(y)}px" width="${f1(w)}" height="${f1(h)}" viewBox="${f1(x)} ${f1(y)} ${f1(w)} ${f1(h)}">`;
};

function beamHTML(at, wire) {
  const L = 170, a = 0.1;
  const p = `M0 0L${f1(Math.cos(-a) * L)} ${f1(Math.sin(-a) * L)}L${f1(Math.cos(a) * L)} ${f1(Math.sin(a) * L)}Z`;
  // outer: ground plane -> iso projection, anchored at the lamp; inner: the compositor spin
  return `<div class="beamM${wire ? ' wbeam' : ''}" style="transform:matrix(${COS},${SIN},${-COS},${SIN},${f1(at[0])},${f1(at[1])})"><div class="beamR">` +
    `<svg xmlns="${NS}" style="left:-${L}px;top:-${L}px" width="${2 * L}" height="${2 * L}" viewBox="${-L} ${-L} ${2 * L} ${2 * L}"><path d="${p}" fill="#fff6dc" fill-opacity=".2"/></svg></div></div>`;
}

function build() {
  const n = ++buildN;
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait);
  R = world.islands.map((isl) => ({ isl, ...renderIsland(isl), wire: renderIslandWire(isl) }));
  R.sort((a, b) => a.isl.center[0] + a.isl.center[1] - (b.isl.center[0] + b.isl.center[1]));
  W = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of R) { W[0] = Math.min(W[0], r.bbox[0]); W[1] = Math.min(W[1], r.bbox[1]); W[2] = Math.max(W[2], r.bbox[2]); W[3] = Math.max(W[3], r.bbox[3] + 30); }

  // big tiled planes (sea waves, grid floor) covering everything the camera can show
  const PAD = 3200;
  const big = (el, tw, th) => {
    const x = Math.floor((W[0] - PAD) / tw) * tw, y = Math.floor((W[1] - PAD) / th) * th;
    const w = Math.ceil((W[2] - W[0] + 2 * PAD) / tw) * tw, h = Math.ceil((W[3] - W[1] + 2 * PAD) / th) * th;
    Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', backgroundSize: `${tw}px ${th}px` });
    return [x, y];
  };
  const wa = waveTile('A'), wb = waveTile('B');
  waveA.style.backgroundImage = wa.url; big(waveA, wa.W, wa.H);
  waveB.style.backgroundImage = wb.url; big(waveB, wb.W, wb.H);
  floorEl.style.backgroundImage = gridTile(false);
  floorHot.style.backgroundImage = gridTile(true);
  big(floorEl, GRID.w, GRID.h); big(floorHot, GRID.w, GRID.h);

  // water (foam rings now, baked drop shadows once ready)
  waterSvg.setAttribute('style', `left:${W[0] - 60}px;top:${W[1] - 60}px`);
  waterSvg.setAttribute('width', W[2] - W[0] + 120); waterSvg.setAttribute('height', W[3] - W[1] + 120);
  waterSvg.setAttribute('viewBox', `${W[0] - 60} ${W[1] - 60} ${W[2] - W[0] + 120} ${W[3] - W[1] + 120}`);
  waterSvg.innerHTML = R.map((r) => `<g>${r.water}</g>`).join('');

  const attr = (r) => (r.isl.deco ? '' : ` data-island="${r.isl.group}"`);
  let paper = '', wire = '';
  R.forEach((r, i) => {
    const isl = r.isl;
    const per = 6.5 + (i % 3) * 0.9, ph = i * 1.7 + isl.r * 0.01;
    const bobStyle = `--per:${(per / 2).toFixed(2)}s;--ph:${(-(((ph / (2 * Math.PI)) % 1) * per)).toFixed(2)}s`;
    const z = `z-index:${2 * (i + 1)}`;
    // paper
    let ov = '';
    for (const cls of ['blink', 'flicker']) {
      const faces = r.anim.filter((a) => a.cls === cls);
      if (!faces.length) continue;
      const col = cls === 'blink' ? '#5a5853' : '#f7c46d';
      ov += svgOpen(r.bbox, `ov ${cls}`) + faces.map((a) => `<path d="${a.d}" fill="${col}" stroke="${col}" stroke-width=".5"/>`).join('') + '</svg>';
    }
    const glows = r.lamps.map((l) => `<div class="lampglow" style="left:${f1(l.at[0] - l.r)}px;top:${f1(l.at[1] - l.r)}px;width:${2 * l.r}px;height:${2 * l.r}px"></div>`).join('');
    paper += `<div class="isl" id="isl-${isl.id}"${attr(r)} style="${z}"><div class="bob" style="${bobStyle}"><div class="peel">` +
      `${svgOpen(r.bbox, 'pp')}<defs></defs>${r.body}</svg>${ov}${glows}${r.beam ? beamHTML(r.beam.at, false) : ''}</div></div></div>`;
    // wire (+ its glow bitmap, filled in once baked)
    const wov = r.wire.blink ? `${svgOpen(r.bbox, 'ov wblink')}<path d="${r.wire.blink}" fill="none" stroke="#ee9a42"/></svg>` : '';
    wire += `<div class="isl" id="wsl-${isl.id}"${attr(r)} style="${z}"><div class="bob" style="${bobStyle}">` +
      `<img class="glowimg" alt="" hidden>${svgOpen(r.bbox, 'ww')}<defs>${WGLOW}</defs>${r.wire.body}</svg>${wov}${r.beam ? beamHTML(r.beam.at, true) : ''}` +
      `${svgOpen(r.bbox, 'hh')}<path class="halo" d="${r.wire.hot}"/><path d="${r.wire.hot}"/></svg></div></div>`;
  });
  paperCam.innerHTML = paper;
  wireCam.innerHTML = wire;
  for (const r of R) {
    r.el = { paper: $id(`isl-${r.isl.id}`), wire: $id(`wsl-${r.isl.id}`) };
    r.el.hot = r.el.wire.querySelector('.hh');
    r.el.peel = r.el.paper.querySelector('.peel');
  }
  paperCam.appendChild(boat.paper);
  wireCam.appendChild(boat.wire);
  boat.bucket = -1; boat.slot = -1;

  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  startBoatOrbit();

  // labels
  labelsEl.innerHTML = '';
  labels = []; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    const c = CONTENT[r.isl.group];
    const faces = R.filter((q) => q.isl.group === r.isl.group).reduce((a, q) => a + q.wire.faces, 0);
    mkLabel(r.labelAt, 'label', r.isl.group,
      `<b>${r.isl.name}</b>${r.isl.sub ? `<i>${r.isl.sub}</i>` : ''}`,
      `<b>${r.isl.name.toUpperCase()} · ${coords(r.isl)}</b>${r.isl.sub ? `<i>${r.isl.sub.toUpperCase()}</i>` : ''}<em>NODE ${c.node} · ${fmt(faces)} FACES</em>`, !!r.isl.sub);
  }
  for (const r of R) {
    const c = CONTENT[r.isl.group];
    r.landmarks.forEach((lm, i) => {
      lmEls[lm.label] = { g: mkLabel(lm.at, 'lm', r.isl.group, lm.label, `<b>${lm.label.toUpperCase()} · ${c.node}.${String(i + 1).padStart(2, '0')}</b>`), at: lm.at };
    });
  }
  if (selected) for (const r of R) r.sel = r.isl.group === selected;
  paintIslandStates();
  lastCamKey = '';

  // ---- bake (async, off the critical path; `ready` waits for it) ----
  const jobs = R.flatMap((r) => r.jobs.map((j) => ({ r, j })));
  const shadowP = Promise.all(jobs.map(({ j }) => bakeJob(j, SHADOW_RES))).then((outs) => {
    if (n !== buildN) return;
    const baked = {};
    jobs.forEach(({ j }, i) => { baked[j.id] = outs[i]; });
    for (const r of R) r.el.paper.querySelector('.pp > defs').innerHTML = patternDefs(r.jobs, baked);
    const imgs = R.map((r) => { const b = baked[`w-${r.isl.id}`]; return `<image href="${b.url}" x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" preserveAspectRatio="none"/>`; });
    waterSvg.innerHTML = R.map((r, i) => `<g>${r.water}${imgs[i]}</g>`).join('');
  });
  const glowP = Promise.all(R.map((r) => bakeGlow(`<defs>${WGLOW}</defs>${r.wire.body}`, r.bbox, GLOW_RES).then((g) => {
    if (n !== buildN) return;
    const img = r.el.wire.querySelector('.glowimg');
    Object.assign(img.style, { left: f1(g.x) + 'px', top: f1(g.y) + 'px', width: f1(g.w) + 'px', height: f1(g.h) + 'px' });
    img.src = g.url; img.hidden = false;
    return img.decode().catch(() => {});
  })));
  bakeDone = Promise.all([shadowP, glowP]);
}

function mkLabel(at, cls, group, pv, dvl, two = false) {
  const el = document.createElement('div');
  el.className = `lab ${cls}`;
  el.dataset.island = group;
  el.innerHTML = `<div class="pv${two ? ' two' : ''}">${pv}</div><div class="dvl">${dvl}</div>`;
  labelsEl.appendChild(el);
  labels.push({ el, X: at[0], Y: at[1], cls });
  return el;
}

// ---------- the boat: rebuilt only when its heading crosses into a new bucket ----------
const boat = { paper: document.createElement('div'), wire: document.createElement('div'), bucket: -1, slot: -1, x: 0, y: 0 };
boat.paper.className = 'boat';
boat.paper.innerHTML = '<canvas></canvas><svg xmlns="http://www.w3.org/2000/svg"></svg>';
boat.wire.className = 'boat wboat';
boat.wire.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
const BUCKETS = 48;
const BOAT_W = (Math.PI * 2) / 150, BOAT_PH = 1.2; // r1-03: 150 s per lap around Projects, radius 232
const BOAT_OFF = ((BOAT_PH + Math.PI / 4) / BOAT_W) * 1000; // ms of animation time at t = 0
let boatAnims = [];
/** The orbit runs on the compositor: a world circle projects to an axis-aligned screen ellipse,
 *  sampled into 64 keyframes and phase-locked to the page clock (t0). */
function startBoatOrbit() {
  boatAnims.forEach((a) => a.cancel());
  const [Xc, Yc] = proj(ring[0], ring[1]);
  const Ax = 232 * COS * Math.SQRT2, Ay = 232 * SIN * Math.SQRT2, N = 64;
  const kf = Array.from({ length: N + 1 }, (_, i) => { const f = (2 * Math.PI * i) / N; return { transform: `translate(${f1(Xc + Ax * Math.cos(f))}px,${f1(Yc + Ay * Math.sin(f))}px)` }; });
  boatAnims = [boat.paper, boat.wire].map((el) => el.animate(kf, { duration: 150000, iterations: Infinity }));
  syncBoat();
}
function syncBoat() {
  for (const a of boatAnims) {
    if (still) { a.pause(); a.currentTime = (frozenT * 1000 + BOAT_OFF) % 150000; }
    else { a.play(); a.startTime = t0 - BOAT_OFF; }
  }
}
/** Per frame this only compares numbers: the boat's heading sprite and its depth slot change a few
 *  times per lap (a tiny repaint of the boat layer, a z-index restack). */
function drawBoat(t) {
  const th = t * BOAT_W + BOAT_PH;
  const x = ring[0] + Math.cos(th) * 232, y = ring[1] + Math.sin(th) * 232;
  const head = th + Math.PI / 2;
  const b = ((Math.round(head / ((Math.PI * 2) / BUCKETS)) % BUCKETS) + BUCKETS) % BUCKETS;
  if (b !== boat.bucket) {
    boat.bucket = b;
    const meshes = paperBoat(0, 0, 0, (b * Math.PI * 2) / BUCKETS, 1);
    const box = 'viewBox="-26 -26 52 52" width="52" height="52" style="left:-26px;top:-26px"';
    boat.paper.querySelector('svg').outerHTML = `<svg xmlns="${NS}" ${box}><ellipse rx="15" ry="7" fill="${WATER.foam}" fill-opacity=".35"/>${meshes.map((m) => meshSVG(m, false)).join('')}</svg>`;
    const verts = meshes.flatMap((m) => m.faces.flatMap((f) => f.p));
    const sh = hull(verts.map((v) => shadowOf(v, 0))).map(([u, v]) => proj(u, v, 0));
    const cv = boat.paper.querySelector('canvas');
    bakeInto(cv, [{ pts: sh, color: [36, 51, 46, 0.25], sigma: 1.3 }], [-26, -26, 26, 26], 3);
    Object.assign(cv.style, { left: '-26px', top: '-26px', width: '52px', height: '52px' });
    boat.wire.querySelector('svg').outerHTML = `<svg xmlns="${NS}" ${box}><ellipse class="wake" rx="13" ry="7.5"/>${boatWire(meshes)}</svg>`;
  }
  // painter's order between islands: a z-index slot, not a DOM move
  let slot = R.findIndex((r) => r.isl.center[0] + r.isl.center[1] > x + y);
  if (slot < 0) slot = R.length;
  if (slot !== boat.slot) { boat.slot = slot; boat.paper.style.zIndex = boat.wire.style.zIndex = 2 * slot + 1; }
}

// ---------- camera ----------
const cam = { x: 0, y: 0, z: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phone = () => vw < 760;
let lastCamKey = '', near = null;
let zRaster = 1; // the zoom the layers were last rastered (and the wire strokes sized) at

function applyCam() {
  cam.z = clamp(cam.z, 0.28, 3.2);
  cam.x = clamp(cam.x, W[0] - 150, W[2] + 150);
  cam.y = clamp(cam.y, W[1] - 150, W[3] + 150);
  const tx = vw / 2 - cam.x * cam.z, ty = vh / 2 - cam.y * cam.z;
  const key = `${cam.z.toFixed(5)},${tx.toFixed(2)},${ty.toFixed(2)}`;
  if (key === lastCamKey) return;
  lastCamKey = key;
  const m = `matrix(${cam.z},0,0,${cam.z},${tx.toFixed(2)},${ty.toFixed(2)})`;
  for (const c of CAMS) c.style.transform = m;
  for (const l of labels) l.el.style.transform = `translate(${(tx + l.X * cam.z).toFixed(1)}px,${(ty + l.Y * cam.z).toFixed(1)}px)`;
  const nr = cam.z >= 1.15;
  if (nr !== near) { near = nr; scene.classList.toggle('near', nr); }
}
const toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];
const toScreen = (x, y) => [(x - cam.x) * cam.z + vw / 2, (y - cam.y) * cam.z + vh / 2];

/** After a glide or a pinch settles: re-raster at the new zoom if it changed a lot, and resize the
 *  wire strokes to ~0.9 screen px (r1-03 used non-scaling strokes; we can't without repainting). */
function settleZoom(force = false) {
  if (!force && Math.abs(Math.log(cam.z / zRaster)) < Math.log(1.25)) return;
  zRaster = cam.z;
  const sw = (0.9 / cam.z).toFixed(3);
  wireCam.style.setProperty('--sw', sw);
  body.classList.add('reraster');
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('reraster')));
}

function overview() {
  const top = phone() ? 118 : 0, bottom = phone() ? 58 : 0;
  const w = W[2] - W[0] + 60, h = W[3] - W[1] + 60;
  let z = Math.min(vw / w, (vh - top - bottom) / h);
  if (phone()) z = Math.max(z, 0.45);
  z = clamp(z, 0.3, 1.15);
  const cy = (top + vh - bottom) / 2;
  return { x: (W[0] + W[2]) / 2, y: (W[1] + W[3]) / 2 - (cy - vh / 2) / z, z };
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
  if (dur <= 0) { Object.assign(cam, t); applyCam(); anim = null; settleZoom(); settleGlide(); return; }
  if (reduced && !benchRun) {
    scene.classList.remove('cut'); void scene.offsetWidth; scene.classList.add('cut');
    Object.assign(cam, t); applyCam(); anim = null; settleZoom(); settleGlide(); return;
  }
  const from = { ...cam };
  const dist = Math.hypot(t.x - from.x, t.y - from.y) * Math.min(from.z, t.z);
  anim = { from, to: t, start: performance.now(), dur, dip: clamp(dist / 2600, 0, 0.2) };
}
function stepAnim(now) {
  if (!anim) return;
  const p = clamp((now - anim.start) / anim.dur, 0, 1), e = ease(p);
  const { from: f, to: t } = anim;
  cam.x = f.x + (t.x - f.x) * e;
  cam.y = f.y + (t.y - f.y) * e;
  cam.z = Math.exp(Math.log(f.z) + (Math.log(t.z) - Math.log(f.z)) * e) * (1 - anim.dip * Math.sin(Math.PI * p));
  applyCam();
  if (p >= 1) { anim = null; settleZoom(); settleGlide(); }
}

// ---------- panel: a paper card on the surface, an inspector underneath (r1-03, unchanged) ----------
const $ = (s) => panel.querySelector(s);
const $$ = (s) => panel.querySelectorAll(s);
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
const setStatus = (t) => $$('.status').forEach((s) => (s.textContent = t));
const panelDev = () => panel.classList.contains('dv');
function openPanel() { panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); body.classList.add('has-panel'); }
function closePanel() { clearTimeout(openTimer); panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); body.classList.remove('has-panel'); }

/** Hover/selection: a small lift of the whole island (CSS transition) and the wire's colour. */
function paintIslandStates() {
  for (const r of R) {
    const hov = !!hovered && r.isl.group === hovered;
    const lift = hov ? 3.5 : r.sel ? 2 : 0;
    if (r.lift !== lift) {
      r.lift = lift;
      const tr = lift ? `translateY(${-lift}px)` : '';
      r.el.paper.style.transform = r.el.wire.style.transform = tr;
    }
    if (r.wsel !== !!r.sel) { r.wsel = !!r.sel; r.el.wire.classList.toggle('wsel', r.wsel); }
    if (r.whov !== hov) { r.whov = hov; r.el.wire.classList.toggle('whov', hov); }
  }
}
function select(group, fromKeyboard = false, dur = 1450) {
  if (!CONTENT[group]) return;
  if (selected === group) { glideTo(focusOn(groupBox(group))); return; }
  if (!selected) prevCam = { ...cam };
  closePanel();
  selected = group;
  for (const r of R) r.sel = r.isl.group === group;
  paintIslandStates();
  document.querySelectorAll('.chart button').forEach((b) => b.classList.toggle('on', b.dataset.go === group));
  const go = () => { fillPanel(group); openPanel(); if (fromKeyboard) $(panelDev() ? '.t-x' : '.head .close').focus({ preventScroll: true }); };
  glideTo(focusOn(groupBox(group)), dur);
  if (reduced && !benchRun) go(); else openTimer = setTimeout(go, 750);
}
function back(to = null, dur = 1300) {
  if (!selected) return;
  closePanel();
  selected = null;
  for (const r of R) r.sel = false;
  paintIslandStates();
  labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
  document.querySelectorAll('.chart button').forEach((b) => b.classList.remove('on'));
  glideTo(to || prevCam || overview(), dur);
}
panel.addEventListener('click', (e) => {
  const it = e.target.closest('.item');
  if (it) {
    const c = CONTENT[selected], item = c.items[+it.dataset.i];
    $$('.item').forEach((b) => b.classList.toggle('on', b.dataset.i === it.dataset.i));
    const d = panelDev();
    if (item.lm && lmEls[item.lm]) {
      const { at, g } = lmEls[item.lm];
      glideTo(focusOn([at[0] - 40, at[1] - 20, at[0] + 40, at[1] + 50], 0.6, 2.6), 1200);
      labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
      g.classList.add('hi');
      setStatus(d ? `> locate ${item.path} · route 404 (page not built) · camera → landmark` : `${item.name}: its own page comes later. Flying you to its landmark.`);
    } else {
      setStatus(d ? `> ${item.path || item.name}: placeholder · home page only` : `${item.name}: placeholder, this sketch is the home page only.`);
    }
    return;
  }
  if (e.target.closest('.visit')) { e.preventDefault(); setStatus(panelDev() ? `> open ${CONTENT[selected].path}: not part of this sketch` : `${CONTENT[selected].title}: the full page is not part of this sketch.`); }
  if (e.target.closest('.close, .back')) back();
});

// ---------- chart ----------
const chart = document.querySelector('.chart ul');
chart.innerHTML = ORDER.map((g) => `<li><button data-go="${g}"><i></i><span>${CONTENT[g].title}</span><em class="dv-only">${CONTENT[g].node}</em></button></li>`).join('');
chart.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.go, e.detail === 0); });
document.querySelector('.compass').addEventListener('click', () => { if (selected) back(); else glideTo(overview(), 1200); });

// ---------- hit testing: one hull per island, in JS (faces never take pointer events) ----------
function inPoly([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function islandAt(sx, sy, target) {
  const lab = target?.closest?.('.lab');
  if (lab) return lab.dataset.island;
  const w = toWorld(sx, sy);
  for (let i = R.length - 1; i >= 0; i--) {
    const r = R[i];
    if (r.isl.deco) continue;
    const p = [w[0], w[1] + (r.lift || 0)];
    if (inPoly(p, r.hullPts)) return r.isl.group;
  }
  return null;
}

// ---------- pointer: drag, pinch, wheel, tap ----------
const pointers = new Map();
let drag = null, pinch = null, settleT = 0;
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const settleSoon = () => { clearTimeout(settleT); settleT = setTimeout(() => settleZoom(), 220); };
scene.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, target: e.target };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], m = mid(a, b);
    pinch = { d: dist(a, b), z: cam.z, w: toWorld(m.x, m.y) };
    if (drag) drag.moved = true;
    anim = null; settleGlide();
  }
});
scene.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) { if (e.pointerType === 'mouse') setHover(islandAt(e.clientX, e.clientY, e.target)); return; }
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
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; scene.setPointerCapture(e.pointerId); scene.classList.add('dragging'); anim = null; settleGlide(); setHover(null); }
    if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; applyCam(); }
  }
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pinch) {
    if (pointers.size < 2) {
      pinch = null; settleSoon();
      const rest = [...pointers.entries()][0];
      drag = rest ? { id: rest[0], sx: rest[1].x, sy: rest[1].y, cx: cam.x, cy: cam.y, moved: true } : null;
    }
    return;
  }
  if (drag && e.pointerId === drag.id) {
    if (!drag.moved && e.type === 'pointerup') tap(drag.target, e.clientX, e.clientY);
    drag = null;
    scene.classList.remove('dragging');
  }
}
scene.addEventListener('pointerup', endPointer);
scene.addEventListener('pointercancel', endPointer);
scene.addEventListener('wheel', (e) => {
  e.preventDefault();
  anim = null; settleGlide();
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
  const w = toWorld(e.clientX, e.clientY);
  cam.z = clamp(cam.z * k, 0.28, 3.2);
  cam.x = w[0] - (e.clientX - vw / 2) / cam.z;
  cam.y = w[1] - (e.clientY - vh / 2) / cam.z;
  applyCam();
  settleSoon();
}, { passive: false });

function tap(target, sx, sy) {
  const g = islandAt(sx, sy, target);
  if (g) { select(g); return; }
  ripple(...toWorld(sx, sy));
  if (selected) back();
}
function setHover(g) {
  if (g === hovered) return;
  hovered = g;
  scene.classList.toggle('over', !!g);
  paintIslandStates();
}
function ripple(X, Y) {
  if (reduced) return;
  const el = document.createElement('div');
  el.className = 'ripple';
  const rx = 39 * 1.22, ry = 39 * 0.707;
  Object.assign(el.style, { left: f1(X - rx) + 'px', top: f1(Y - ry) + 'px', width: f1(2 * rx) + 'px', height: f1(2 * ry) + 'px', zIndex: 999 });
  el.addEventListener('animationend', () => el.remove());
  paperCam.appendChild(el);
}

// ======================================================================
//  DEV MODE: the switch and the transition
// ======================================================================
const plate = $id('plate'), toggleBtn = $id('toggle'), sndBtn = $id('snd');
const waveSvg = $id('wave');
const ringEls = [...waveSvg.querySelectorAll('ellipse')];
const chromeEls = () => [...document.querySelectorAll('.chrome'), plate];
const SWEEP = 1350;
let trans = null, endTimer = 0, chromeTimers = [];
let modeWaiters = [];

function origin() { const b = toggleBtn.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }
const metric = (dx, dy) => Math.hypot(dx, dy * SQ3);
const farthest = (O) => Math.max(...[[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => metric(x - O[0], y - O[1])));
function reflectSwitch() {
  plate.classList.toggle('on', dev);
  toggleBtn.setAttribute('aria-checked', String(dev));
  sndBtn.setAttribute('aria-pressed', String(!sound.isMuted()));
}

function setMode(on, user = true) {
  if (on === dev && trans) return;
  dev = on;
  if (!benchRun) { try { localStorage.setItem(KEY, on ? 'dev' : 'paper'); } catch (e) { /* ignore */ } }
  reflectSwitch();
  if (user) sound.flip(on);
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  document.querySelectorAll('.blip').forEach((el) => el.classList.remove('blip'));
  panel.classList.remove('crt', 'crt-in');
  clearMasks();
  body.classList.add('show-paper', 'show-wire');

  if (reduced && !benchRun) {
    // reduced motion: a quick crossfade, no wave, no stagger
    trans = null;
    body.classList.remove('igniting');
    body.classList.add('quick');
    void body.offsetWidth;
    body.classList.toggle('dev', on);
    for (const el of chromeEls()) el.classList.toggle('dv', on);
    panel.classList.toggle('dv', on);
    body.classList.toggle('dvbg', on);
    endTimer = setTimeout(finish, 320);
    return;
  }
  body.classList.remove('quick');
  const O = origin(), dmax = farthest(O);
  const delayFor = (X, Y) => { const [sx, sy] = toScreen(X, Y); return clamp(metric(sx - O[0], sy - O[1]) / dmax, 0, 1.05) * SWEEP; };
  const css = (ms) => ms.toFixed(0) + 'ms';
  // per island: the paper skin lifts / settles as the front reaches the island's centre
  for (const r of R) {
    const [cx, cy] = proj(r.isl.center[0], r.isl.center[1], 0);
    r.el.peel.style.setProperty('--dl', css(delayFor(cx, cy) + (on ? 0 : 60)));
    // the white-hot copy fades per island (the wire mask already crops its leading edge at the front)
    r.el.hot.style.setProperty('--hd', css(delayFor(cx, cy) + 120));
  }
  for (const l of labels) l.el.style.setProperty('--dl', css(delayFor(l.X, l.Y) + 120));
  body.classList.toggle('igniting', on);
  body.classList.toggle('dev', on);

  for (const el of chromeEls()) {
    const b = el.getBoundingClientRect();
    const t = clamp(metric(b.left + b.width / 2 - O[0], b.top + b.height / 2 - O[1]) / dmax, 0, 1) * SWEEP;
    if (el === plate) { el.classList.toggle('dv', on); continue; }
    chromeTimers.push(setTimeout(() => el.classList.add('blip'), t));
    chromeTimers.push(setTimeout(() => el.classList.toggle('dv', on), t + 125));
    chromeTimers.push(setTimeout(() => el.classList.remove('blip'), t + 140));
  }
  chromeTimers.push(setTimeout(() => body.classList.toggle('dvbg', on), SWEEP * 0.45));
  const pb = panel.getBoundingClientRect();
  if (panel.classList.contains('open')) {
    const pt = clamp(metric(pb.left + pb.width / 2 - O[0], pb.top + pb.height / 2 - O[1]) / dmax, 0, 1) * SWEEP;
    chromeTimers.push(setTimeout(() => panel.classList.add('crt'), pt));
    chromeTimers.push(setTimeout(() => { panel.classList.toggle('dv', on); panel.classList.remove('crt'); panel.classList.add('crt-in'); }, pt + 190));
    chromeTimers.push(setTimeout(() => panel.classList.remove('crt-in'), pt + 650));
  } else panel.classList.toggle('dv', on);

  trans = { t0: performance.now(), on, O, dmax, k: dmax / SWEEP };
  stepFlip(trans.t0);
  waveSvg.classList.add('run');
  waveSvg.classList.toggle('back', !on);
  endTimer = setTimeout(finish, SWEEP + 1100);
}
function finish() {
  trans = null;
  clearMasks();
  body.classList.remove('igniting', 'quick');
  body.classList.toggle('show-paper', !dev);
  body.classList.toggle('show-wire', dev);
  waveSvg.classList.remove('run');
  const w = modeWaiters; modeWaiters = []; w.forEach((f) => f());
}
function setMask(el, g) { el.style.maskImage = g; el.style.webkitMaskImage = g; }
function clearMasks() { for (const el of Object.values(wraps)) setMask(el, ''); }

/** One number drives the whole flip: R, the wavefront's radius on the ground plane (screen px,
 *  iso ellipse rx = R, ry = R/sqrt 3). Each look is cut by one screen-space gradient mask whose
 *  soft bands reproduce r1-03's per-face timings (k = px the front travels per ms). */
function stepFlip(now) {
  if (!trans) return;
  const p = (now - trans.t0) / SWEEP;
  const Rr = Math.max(0, p * trans.dmax), k = trans.k;
  const [ox, oy] = trans.O;
  const g = (stops) => `radial-gradient(ellipse 10000px ${(10000 / SQ3).toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, ${stops.map(([c, d]) => `${c} ${d.toFixed(1)}px`).join(', ')})`;
  const A = (a) => `rgba(0,0,0,${a})`;
  if (trans.on) {
    // going under: the paper sea is cut away inside the front; paper faces dissolve ~80-600 ms behind
    // it (ease-in); edges draw on just behind it, flashing white-hot, cooling over ~1.1 s
    setMask(wraps.sea, g([['transparent', Rr], ['#000', Rr + 1]]));
    setMask(wraps.paper, g([['transparent', Rr - 600 * k], [A(0.5), Rr - 470 * k], [A(0.8), Rr - 340 * k], ['#000', Rr - 80 * k]]));
    setMask(wraps.wire, g([['#000', Rr - 210 * k], [A(0.65), Rr - 110 * k], ['transparent', Rr - 40 * k]]));
  } else {
    // surfacing: the paper sea comes back inside the front; edges retract (ease-in, ~380 ms) and the
    // paper fades back in ~110-530 ms behind it
    setMask(wraps.sea, g([['#000', Rr], ['transparent', Rr + 1]]));
    setMask(wraps.wire, g([['transparent', Rr - 380 * k], [A(0.7), Rr - 250 * k], ['#000', Rr]]));
    setMask(wraps.paper, g([['#000', Rr - 530 * k], [A(0.7), Rr - 320 * k], ['transparent', Rr - 110 * k]]));
  }
  for (const el of ringEls) {
    el.setAttribute('cx', ox.toFixed(1)); el.setAttribute('cy', oy.toFixed(1));
    el.setAttribute('rx', Rr.toFixed(1)); el.setAttribute('ry', (Rr / SQ3).toFixed(1));
  }
  waveSvg.style.opacity = p < 0.8 ? 1 : clamp((1.08 - p) / 0.28, 0, 1).toFixed(3);
}

// --- the physical switch ---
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
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.key === '`' || e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) keyFlip(); return; }
  if (e.key === 'Escape') { back(); return; }
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; settleGlide(); applyCam(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ---------- the frame loop: only what moves (camera, boat, flip, pulse) ----------
let t0 = performance.now(), frozenT = 0;
function frame(now) {
  const t = still ? frozenT : (now - t0) / 1000;
  stepAnim(now);
  stepFlip(now);
  if (!still) {
    drawBoat(t);
    if ((dev || trans) && !reduced) {
      // the scanning pulse on the grid floor (world-space mask on the floor layer)
      const pr = (((t % 8) / 8) * 1500 + 1) * cam.z;
      const [px, py] = toScreen(pulseAt[0], pulseAt[1]);
      const st = pulseWrap.style;
      st.setProperty('--px', px.toFixed(1) + 'px'); st.setProperty('--py', py.toFixed(1) + 'px');
      st.setProperty('--rx', pr.toFixed(1) + 'px'); st.setProperty('--ry', (pr / SQ3).toFixed(1) + 'px');
    }
  }
  requestAnimationFrame(frame);
}

function applyStill() {
  body.classList.toggle('reduced', reduced);
  body.classList.toggle('still', still);
  body.classList.toggle('lite', liteTier);
  syncBoat();
  drawBoat(still ? frozenT : (performance.now() - t0) / 1000);
}
mq.addEventListener('change', () => { reduced = mq.matches; setTier(liteTier ? 'lite' : 'full'); });

addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  if ((vw < 760 && vh > vw) !== portrait) { build(); applyStill(); }
  Object.assign(cam, selected ? focusOn(groupBox(selected)) : overview());
  anim = null; lastCamKey = ''; applyCam(); settleZoom(true); settleGlide();
});

// ---------- boot ----------
build();
Object.assign(cam, overview());
applyCam();
settleZoom(true);
applyStill();
body.classList.toggle('dev', dev);
body.classList.toggle('dvbg', dev);
body.classList.add(dev ? 'show-wire' : 'show-paper');
for (const el of chromeEls()) el.classList.toggle('dv', dev);
panel.classList.toggle('dv', dev);
reflectSwitch();
requestAnimationFrame(() => document.documentElement.classList.remove('boot-dev'));
requestAnimationFrame(frame);

// ======================================================================
//  the scene API for the shared bench harness
// ======================================================================
function setTier(t) {
  liteTier = t === 'lite';
  const was = still;
  still = reduced || liteTier;
  if (still && !was) frozenT = (performance.now() - t0) / 1000;
  if (!still && was) t0 = performance.now() - frozenT * 1000;
  applyStill();
}
function jumpMode(on) {
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  dev = on;
  reflectSwitch();
  body.classList.toggle('dev', on);
  body.classList.toggle('dvbg', on);
  for (const el of chromeEls()) el.classList.remove('blip');
  for (const el of chromeEls()) el.classList.toggle('dv', on);
  panel.classList.remove('crt', 'crt-in');
  panel.classList.toggle('dv', on);
  finish();
}
const sceneReady = Promise.all([document.fonts.ready, bakeDone]).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
registerScene({
  name: 'r2-bench-svg',
  renderer: 'svg',
  ready: sceneReady,
  islands: ORDER,
  setTier,
  setMode(m, { instant = false } = {}) {
    const on = m === 'dev';
    if (instant) { jumpMode(on); return Promise.resolve(); }
    if (on === dev && !trans) return Promise.resolve();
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
    settleZoom(true);
    settleGlide();
    return Promise.resolve();
  },
});
