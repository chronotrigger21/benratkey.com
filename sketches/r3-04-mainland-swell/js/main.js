// r3-01 World: the world controller. Forked from r2-06 (World base) and merged with
//   r2-07  the live ambience: ambctl.js (state -> look -> uniforms, CSS, weather) over ambience.js
//   r2-08  the dev console + eggs + Konami: console.js, eggs.js (search for "con" / "eggs")
//   r2-10  the paper/dev transitions: flip.js (peel by default; the console's `flip` egg picks another)
//   r2-11  Night moss, the one dev palette: devpal.js (written to the uniforms once, at boot)
// Every project page is the kraft folder (pages/folder.js). FORKING.md is the map for forks.
//
// What lives where:
//   projects.js  the project list            grow.js     the Projects island grown from it
//   geometry.js  islands + props as data     build.js / gl.js / shaders.js   the WebGL renderer
//   content.js   the islands' names + items  router.js   hash routes    mode.js   paper/dev
//   tier.js      the auto lighter tier        pages/      the project page overlays
//   debug.js     the ?debug panel (transition, projects, ambience scrubber, tier)
//
// This file: building the world, the camera, input, the island panel, the paper/dev switch and
// its flip, routes -> state (applyRoute), the frame loop, and the bench scene API at the bottom.
// The camera, panel and switch logic are r1-03's (via r2-bench-webgl).
import { buildWorld, paperBoat } from './geometry.js';
import { proj, setShadow } from './iso.js';
import { createAmbience } from './ambctl.js';
import { PRESETS as AMB_PRESETS } from './ambience.js';
import { CONTENT, ORDER } from './content.js';
import { projectList, findProject, islandSeed, PROJECTS } from './projects.js';
const PROJECT_SLUGS = PROJECTS.map((p) => p.slug);
import * as sound from './sound.js';
import { GL, U, MAX_ISL } from './gl.js';
import { P3 } from './build.js';
import * as router from './router.js';
import { initialMode, saveMode } from './mode.js';
import { applyPalette } from './devpal.js';
import { initialTier, autoTier, rememberTier } from './tier.js';
import { createConsole, createKonami } from './console.js';
import { createEggs } from './eggs.js';
import { createPages } from './pages/index.js';
import { FLIPS, initialStyle, initialSpeed, STYLE_KEY, SPEED_KEY, STYLE_NAMES } from './flip.js';
import { registerScene, bench } from '../../_shared/bench/bench.js';

const stage = document.getElementById('stage');
let canvas = document.getElementById('gl');
const labelsEl = document.getElementById('labels');
const panel = document.getElementById('panel');
const body = document.body;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const BENCH = bench.mode === 'bench';
let reduced = mq.matches;
let liteTier = (BENCH ? bench.tier : initialTier()) === 'lite';
let still = reduced || liteTier; // freezes ambient motion (bob, waves, boat, beam, pulse, lamp loops)
// Tiers (docs/perf-spike.md, real-device results): full = MSAA + pixel ratio capped at 2;
// lite = no MSAA + cap 1.25 (the bench page's lite kept MSAA and 1.5), frozen ambience, no glow.
const DPR_FULL = 2, DPR_LITE = 1.25;
const GLOW = 2.2; // r1-03's lineGlow blur (user units, so it scales with zoom)

// ---------- mode state ----------
let dev = initialMode({ bench: BENCH }) === 'dev';
let showPaper = !dev, showWire = dev;

// ---------- r2-07: the ambience ----------
let covered = false;
const amb = createAmbience({
  bench: BENCH,
  reduced: () => reduced,
  onDirty: () => { dirty = true; wake(); },
  // the sun moved to a new hourly bucket: point the shadows the new way and redraw them
  rebake: (vec) => { setShadow(vec); if (gl && R.length) { gl.rebakeShadows(R); boatDirty = true; } dirty = true; wake(); },
  // live mode waits for a moment nobody sees (the ambience also counts a hidden tab and 20 minutes)
  canRebakeNow: () => covered,
});
setShadow(amb.init());
// ---------- r3-01: Night moss, the one dev palette (r2-11's; uniforms written once) ----------
applyPalette(U);

// ---------- WebGL ----------
let gl = null;
function makeGL() {
  try {
    gl = new GL(canvas, { dprCap: liteTier ? DPR_LITE : DPR_FULL, antialias: !liteTier });
    gl.onRestore = () => { dirty = true; wake(); };
    gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL);
    U.uGlow.value = liteTier ? 0 : GLOW;
    amb.setGL(gl);
  } catch (e) {
    console.error(e);
    gl = null;
    const p = document.createElement('p');
    p.className = 'gl-fail';
    p.textContent = 'This prototype needs WebGL 2, which this browser could not start.';
    body.appendChild(p);
  }
}
let dirty = true;
let forceFrames = false; // r2-08: `stats` keeps the loop drawing for a second
let tierCtl = null;  // tier.js controller (set at boot, outside bench mode)
let tierReason = null; // r2-08: set when the console picks the tier
let debugApi = null; // debug.js panel (?debug only)

// ---------- build the scene ----------
let vw = innerWidth, vh = innerHeight;
let R = [], W, bobs = [], portrait = null, pulseAt = [0, 0], ring = [0, 0], ringR = 232;
let lmEls = {}; // slug -> { g: label element, at: projected label point, r: island entry, lm }
const labels = [];
let selected = null, prevCam = null, openTimer = 0, hovered = null, hoveredLm = null;
const fmt = (n) => n.toLocaleString('en-US');
const coords = (isl) => `[${Math.round(isl.center[0] / 10)}, ${Math.round(isl.center[1] / 10)}, ${Math.round(isl.height)}]`;

let mainland = null; // r3-04: grow.js's mainland (plots, stats, reach) for the current build
let swell = null;    // r3-04: the swell in progress: { t0, dur, rise, ghost }
let reachFn = () => 200;
function build({ swellNow = false } = {}) {
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait, projectList(), { seed: islandSeed(), swell: swellNow && !reduced });
  mainland = world.mainland;
  reachFn = world.reach;
  R = world.islands.map((isl) => ({ isl }));
  R.sort((a, b) => a.isl.center[0] + a.isl.center[1] - (b.isl.center[0] + b.isl.center[1]));
  if (gl) gl.build(world, R);
  else for (const r of R) r.bbox = [0, 0, 1, 1];
  // r1-03 counts faces per island as wire paths: front prop faces + front sides + tops
  for (const r of R) {
    let f = 0;
    r.isl.tiers.forEach((t) => {
      f += 1;
      t.poly.forEach((a, i) => { const b = t.poly[(i + 1) % t.poly.length]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (dy / l - dx / l > 0.02) f++; });
    });
    r.faceCount = f + (r.propFaceCount || 0);
  }
  W = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of R) { W[0] = Math.min(W[0], r.bbox[0]); W[1] = Math.min(W[1], r.bbox[1]); W[2] = Math.max(W[2], r.bbox[2]); W[3] = Math.max(W[3], r.bbox[3] + 30); }
  if (gl) gl.buildBands(W); // r2-07: the paper fog bands drift across the world's bounds
  bobs = R.map((r, i) => ({ r, i, phase: i * 1.7 + r.isl.r * 0.01, period: 6.5 + (i % 3) * 0.9, lift: 0, dl: 0, px: proj(r.isl.center[0], r.isl.center[1], 0)[0] }));
  // r3-04: the land before a swell bobs with the new land (they're one island while it rises)
  const pb = bobs.find((b) => b.r.isl.id === 'projects');
  for (const b of bobs) if (b.r.isl.ghost) { b.phase = pb.phase; b.period = pb.period; }
  swell = null;
  if (world.swelling && gl) {
    const rise = R.find((r) => r.isl.id === 'projects'), ghost = R.find((r) => r.isl.ghost);
    swell = { t0: performance.now(), dur: 3400 * SLOW, rise, ghost };
    stepSwell(swell.t0);
  }
  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  ringR = world.projectsRadius + 70; // the paper boat sails just off the Projects coast
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  boatDirty = true;

  labelsEl.innerHTML = '';
  labels.length = 0; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    const c = CONTENT[r.isl.group];
    const faces = R.filter((q) => q.isl.group === r.isl.group).reduce((a, q) => a + q.faceCount, 0);
    mkLabel(r.labelAt[0], r.labelAt[1], 'label', { island: r.isl.group },
      r.isl.sub ? [r.isl.name, r.isl.sub] : [r.isl.name],
      [`${r.isl.name.toUpperCase()} · ${coords(r.isl)}`, ...(r.isl.sub ? [r.isl.sub.toUpperCase()] : []), `NODE ${c.node} · ${fmt(faces)} FACES`]);
  }
  for (const r of R) {
    const c = CONTENT[r.isl.group];
    (r.landmarks || []).forEach((lm, i) => {
      const g = mkLabel(lm.at[0], lm.at[1], 'lm', { island: r.isl.group, project: lm.slug }, [lm.label], [`${lm.label.toUpperCase()} · ${c.node}.${String(i + 1).padStart(2, '0')}`]);
      if (lm.slug) lmEls[lm.slug] = { g, at: lm.at, r, lm };
    });
  }
  plotHit = (mainland?.plots || []).map((pl) => ({ ...pl, hull: pl.poly.map(([x, y]) => proj(pr.center[0] + x, pr.center[1] + y, pl.z)) }));
  lastDeclutterZ = 0;
  if (cam.z) declutter(true);
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
  paintIslandStates();
  eggs.reset(); // r2-08: the sprites were rebuilt with the rest of the GPU side
  dirty = true;
}

// ---------- labels: an HTML card and a dev readout per island, crossfaded per mode ----------
function mkLabel(X, Y, cls, data, lines, devLines) {
  const el = document.createElement('div');
  el.className = cls;
  el.dataset.island = data.island;
  if (data.project) el.dataset.project = data.project;
  const pv = cls === 'label' ? lines.map((t, i) => `<span class="t${i}">${t}</span>`).join('') : `<span>${lines[0]}</span>`;
  const dv = devLines.map((t, i) => `<span class="d${i === devLines.length - 1 && i > 0 ? 'x' : i}">${t}</span>`).join('');
  el.innerHTML = `<div class="pv${lines.length > 1 ? ' two' : ''}">${pv}</div><div class="dvl">${dv}</div>`;
  labelsEl.appendChild(el);
  labels.push({ el, X, Y, cls });
  return el;
}
function placeLabels() {
  for (const l of labels) {
    const [sx, sy] = toScreen(l.X, l.Y);
    l.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
  }
}

// ---------- r3-04: project signs never collide ----------
// Signs have a fixed size on screen, so whether two collide depends only on the zoom. At each zoom
// (re-run when it changes by more than 3 %), signs are placed one by one: Ben's own projects
// first, then the rest, front to back. Each tries its usual short post, then a taller one and a
// taller one still (the sign rides up on a longer leader line); if all three would overlap a sign
// already placed, it folds down to a small pin on the landmark. A pin is still a button (tap it,
// or the building or its plot); on a mouse, hovering it shows the name. Zooming in unfolds pins.
let plotHit = [], lastDeclutterZ = 0;
const STEMS = [12, 30, 50];
function declutter(force = false) {
  if (!force && lastDeclutterZ && Math.abs(cam.z - lastDeclutterZ) / lastDeclutterZ < 0.03) return;
  lastDeclutterZ = cam.z;
  const z = cam.z, placed = [];
  const hit = (a) => placed.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  const real = new Set(PROJECT_SLUGS);
  const items = Object.entries(lmEls).map(([slug, e]) => ({ slug, e, X: e.at[0] * z, Y: e.at[1] * z, real: real.has(slug) }));
  items.sort((a, b) => (b.real - a.real) || (b.Y - a.Y));
  // Pass 1 places signs greedily. Pass 2+: a sign that covers a folded sign's pin tries another stem
  // or folds too, until nothing changes, so a sign never hides a pin and signs never touch each other.
  for (const it of items) {
    const { e } = it;
    if (!e.w) e.w = Math.max(e.g.querySelector('.pv')?.offsetWidth || 0, e.g.querySelector('.dvl')?.offsetWidth || 0) || 70;
  }
  const rectAt = (it, s) => [it.X - it.e.w / 2 - 3, it.Y - s - 17 - 3, it.X + it.e.w / 2 + 3, it.Y - s + 1];
  const pinOf = (it) => [it.X - 8, it.Y - 15, it.X + 8, it.Y + 2];
  const over = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  let pins = [];
  for (let pass = 0; pass < 6; pass++) {
    placed.length = 0;
    let changed = false;
    for (const it of items) {
      const was = it.stem;
      it.stem = 0;
      if (pass && was === 0) continue; // once folded, stays folded this round
      for (const s of STEMS) {
        const r = rectAt(it, s);
        if (!hit(r) && !pins.some((p) => p.it !== it && over(r, p.r))) { placed.push(r); it.stem = s; break; }
      }
      if (pass && it.stem !== was) changed = true;
    }
    const next = items.filter((it) => !it.stem).map((it) => ({ it, r: pinOf(it) }));
    if (pass && !changed && next.length === pins.length) break;
    pins = next;
  }
  for (const it of items) {
    it.e.g.classList.toggle('dot', !it.stem);
    if (it.stem) it.e.g.style.setProperty('--stem', it.stem + 'px');
  }
}

// ---------- camera (r1-03's, in projected units) ----------
const cam = { x: 0, y: 0, z: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phone = () => vw < 760;
let lastNear = null;
function applyCam() {
  cam.z = clamp(cam.z, 0.22, 3.4);
  cam.x = clamp(cam.x, W[0] - 150, W[2] + 150);
  cam.y = clamp(cam.y, W[1] - 150, W[3] + 150);
  if (gl) gl.setCamera(cam, vw, vh);
  placeLabels();
  declutter();
  // r3-04: project signs show close up, and whenever you've landed on the mainland
  const near = cam.z >= 1.05 || selected === 'projects' || !!pages.current;
  if (near !== lastNear) { lastNear = near; labelsEl.classList.toggle('near', near); }
  dirty = true;
}
const toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];
const toScreen = (x, y, c = cam) => [(x - c.x) * c.z + vw / 2, (y - c.y) * c.z + vh / 2];

// r2-08: while the console hangs from the top, the camera frames the part of the screen below it
let con = null;
const conInset = () => {
  if (!con?.isOpen) return 0;
  const el = document.getElementById('con');
  return el.offsetTop + el.offsetHeight + 10;
};
function overview() {
  const top = Math.max(phone() ? 118 : 0, conInset()), bottom = phone() ? 58 : 0;
  const w = W[2] - W[0] + 60, h = W[3] - W[1] + 60;
  let z = Math.min(vw / w, (vh - top - bottom) / h);
  if (phone()) z = Math.max(z, 0.4);
  z = clamp(z, 0.25, 1.15);
  const cy = (top + vh - bottom) / 2;
  return { x: (W[0] + W[2]) / 2, y: (W[1] + W[3]) / 2 - (cy - vh / 2) / z, z };
}
/** The part of the screen left for the world when a card sits beside it (desktop) or below it (phone). */
function panelArea(sheet = 0.52) {
  const top = conInset();
  if (!phone()) { const pw = 420; return { w: vw - pw, h: vh - 40 - top, cx: (vw - pw) / 2 + 10, cy: (vh + top) / 2 }; }
  if (top) return { w: vw, h: vh - top - 30, cx: vw / 2, cy: (vh + top) / 2 }; // the console replaces the bottom sheet
  // r3-04: the mainland is tall on a phone, so keep it below the name card too
  const ph = Math.min(vh * sheet, 480), hd = 104;
  return { w: vw, h: vh - ph - 40 - hd, cx: vw / 2, cy: (vh - ph + hd) / 2 + 4 };
}
const fullArea = () => ({ w: vw, h: vh, cx: vw / 2, cy: vh / 2 });
function focusOn(bb, fill = 0.78, zmax = 2.4, a = panelArea()) {
  const w = bb[2] - bb[0], h = bb[3] - bb[1];
  const z = clamp(Math.min((a.w * fill) / w, (a.h * fill) / h), 0.4, zmax);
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
  if (dur <= 0) { Object.assign(cam, t); applyCam(); anim = null; settleGlide(); return; }
  if (reduced) {
    stage.classList.remove('cut'); void stage.offsetWidth; stage.classList.add('cut');
    Object.assign(cam, t); applyCam(); anim = null; settleGlide(); return;
  }
  const from = { ...cam };
  const dist = Math.hypot(t.x - from.x, t.y - from.y) * Math.min(from.z, t.z);
  anim = { from, to: t, start: performance.now(), dur, dip: clamp(dist / 2600, 0, 0.2) };
  tierCtl?.heavy.begin('glide');
  wake();
}
function stepAnim(now) {
  if (!anim) return;
  const p = clamp((now - anim.start) / anim.dur, 0, 1), e = ease(p);
  const { from: f, to: t } = anim;
  cam.x = f.x + (t.x - f.x) * e;
  cam.y = f.y + (t.y - f.y) * e;
  cam.z = Math.exp(Math.log(f.z) + (Math.log(t.z) - Math.log(f.z)) * e) * (1 - anim.dip * Math.sin(Math.PI * p));
  applyCam();
  if (p >= 1) { anim = null; tierCtl?.heavy.end(); settleGlide(); }
}

// ---------- panel: a paper card on the surface, an inspector underneath (r1-03) ----------
const $ = (s) => panel.querySelector(s);
const $$ = (s) => panel.querySelectorAll(s);
const PAGE_TAG = { folder: 'kraft folder', placeholder: 'page coming' }; // r3-01: every project opens the folder
function panelItems(group) {
  if (group !== 'projects') return CONTENT[group].items;
  // r3-04: A to Z (the island doesn't show when things were made, so neither does the list)
  return projectList().slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ name: p.name, slug: p.slug, meta: PAGE_TAG[p.page], path: `/projects/${p.slug}` }));
}
function groupStats(group) {
  const rs = R.filter((r) => r.isl.group === group);
  const main = rs.find((r) => r.isl.name) || rs[0];
  const faces = rs.reduce((a, r) => a + r.faceCount, 0);
  const objects = rs.reduce((a, r) => a + r.isl.props.filter((p) => p.type !== 'tuft').length, 0);
  const verts = rs.reduce((a, r) => a + r.isl.tiers.reduce((b, t) => b + t.poly.length * 2, 0), 0);
  return { faces, objects, verts, layers: main.isl.tiers.length, pos: coords(main.isl), parts: rs.length };
}
function fillPanel(group) {
  const c = CONTENT[group], items = panelItems(group);
  $('.kicker').textContent = c.kicker;
  $('#panel-title').textContent = c.title;
  const st0 = mainland?.stats;
  $('.sub').textContent = group === 'projects' ? `${items.length} projects · ${st0 ? `${st0.free} of ${st0.plots} plots free · ` : ''}A to Z` : c.sub || '';
  $('.sub').hidden = !(c.sub || group === 'projects');
  $('.hint').textContent = c.hint || '';
  $('.hint').hidden = !c.hint;
  $('.items').innerHTML = items.map((it, i) => `<li><button class="item" data-i="${i}"><span>${it.name}</span>${it.meta ? `<em>${it.meta}</em>` : ''}</button></li>`).join('');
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
      <dt>route</dt><dd>#${c.path}</dd>
      <dt>pos</dt><dd>${st.pos}</dd>
      <dt>mesh</dt><dd>${fmt(st.verts)} verts · ${fmt(st.faces)} faces</dd>
      <dt>objects</dt><dd>${st.objects}${st.parts > 1 ? ` on ${st.parts} islets` : ''}</dd>
      <dt>layers</dt><dd>${st.layers}</dd>
      ${c.sub ? `<dt>title</dt><dd>${c.sub}</dd>` : ''}
      <dt>status</dt><dd><i class="ok"></i>online</dd>
    </dl>
    <p class="ln t-hd" ${L()}>children <span>${items.length}</span>${c.hint ? '<span class="t-hint">tap to open</span>' : ''}</p>
    <ul class="items t-items">${items.map((it, k) => `<li class="ln" ${L()}><button class="item" data-i="${k}"><span>${it.name}</span><em>${it.path || ''}</em></button></li>`).join('')}</ul>
    <div class="ln t-slot" ${L()}><div class="copy-slot">${c.slot}</div></div>
    <div class="ln row" ${L()}><a href="#" class="btn visit">open ${c.path} ↵</a><button class="btn ghost back">surface · esc</button></div>
    <p class="status" aria-live="polite"></p>
    <button type="button" class="ln cursor con-here" ${L()} title="Open the console"><b>$</b> <span class="caret"></span><span class="con-hint">open the console</span></button>`;
  setStatus('');
}
const setStatus = (t) => $$('.status').forEach((s) => (s.textContent = t));
const panelDev = () => panel.classList.contains('dv');
function openPanel() { panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); body.classList.add('has-panel'); }
function closePanel() { clearTimeout(openTimer); panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); if (!pages.current) body.classList.remove('has-panel'); }
function paintIslandStates() {
  for (const b of bobs) {
    const lm = b.r.gl?.lm;
    if (!lm) continue;
    lm.uniforms.uSel.value = b.r.sel ? 1 : 0;
    lm.uniforms.uHov.value = hovered && b.r.isl.group === hovered ? 1 : 0;
  }
  dirty = true;
}
function markSelected(group) {
  selected = group;
  for (const b of bobs) b.r.sel = !!group && b.r.isl.group === group;
  paintIslandStates();
  document.querySelectorAll('.chart button').forEach((b) => b.classList.toggle('on', b.dataset.go === group));
}
/** Land on an island: glide there and open its panel (r1-03). */
function select(group, { fromKeyboard = false, dur = 1450 } = {}) {
  if (!CONTENT[group]) return;
  if (!selected) prevCam = { ...cam };
  closePanel();
  markSelected(group);
  const go = () => {
    fillPanel(group);
    openPanel();
    if (fromKeyboard) $(panelDev() ? '.t-x' : '.head .close').focus({ preventScroll: true });
  };
  glideTo(focusOn(groupBox(group)), dur);
  if (reduced || dur <= 0) go(); else openTimer = setTimeout(go, Math.min(750, dur * 0.52));
}
/** Leave the island for the overview (or `to`). */
function back(to = null, dur = 1300) {
  if (!selected) { if (to) glideTo(to, dur); return; }
  closePanel();
  markSelected(null);
  labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
  glideTo(to || prevCam || overview(), dur);
  prevCam = null;
}
let lastKeyboard = false;
panel.addEventListener('click', (e) => {
  const it = e.target.closest('.item');
  if (it) {
    if (!selected) return; // a closing panel's stale button
    const item = panelItems(selected)[+it.dataset.i];
    $$('.item').forEach((b) => b.classList.toggle('on', b.dataset.i === it.dataset.i));
    if (item.slug) { lastKeyboard = e.detail === 0; router.go(`/projects/${item.slug}`); return; }
    setStatus(panelDev() ? `> ${item.path || item.name}: placeholder · not in this prototype` : `${item.name}: placeholder, not part of this prototype.`);
    return;
  }
  if (e.target.closest('.visit')) {
    e.preventDefault();
    const c = CONTENT[selected];
    if (c.ctaToast) toast(c.ctaToast);
    else setStatus(panelDev() ? `> open ${c.path}: not part of this prototype` : `${c.title}: the full page is not part of this prototype.`);
  }
  if (e.target.closest('.close, .back')) router.up();
  if (e.target.closest('.con-here')) con?.open(); // r2-08
});

// ---------- toast ----------
const toastEl = document.createElement('p');
toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
body.appendChild(toastEl);
let toastT = 0;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600); }

// ---------- chart (legend) and compass ----------
const chart = document.querySelector('.chart ul');
chart.innerHTML = ORDER.map((g) => `<li><button data-go="${g}"><i></i><span>${CONTENT[g].title}</span><em class="dv-only">${CONTENT[g].node}</em></button></li>`).join('');
chart.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { lastKeyboard = e.detail === 0; router.go('/' + b.dataset.go); } });
document.querySelector('.compass').addEventListener('click', () => { if (router.current() !== '/') router.go('/'); else glideTo(overview(), 1200); });

// ---------- hit testing: one projected hull per island, one per landmark (no raycasting) ----------
function inHull(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function hitIsland(sx, sy) {
  const p = toWorld(sx, sy);
  for (let i = R.length - 1; i >= 0; i--) {
    const r = R[i];
    if (r.isl.deco || r.isl.ghost || !r.hitHull) continue;
    const off = bobs[i] ? bobs[i].y || 0 : 0;
    if (inHull([p[0], p[1] - off], r.hitHull)) return r.isl.group;
  }
  return null;
}
/** A landmark under the pointer (only once you've landed on the Projects island). */
function hitLandmark(sx, sy) {
  if (selected !== 'projects') return null;
  const p = toWorld(sx, sy);
  let best = null, bestD = Infinity;
  for (const [slug, e] of Object.entries(lmEls)) {
    const off = bobs[R.indexOf(e.r)]?.y || 0, q = [p[0], p[1] - off];
    if (!inHull(q, e.lm.hull)) continue;
    const d = Math.hypot(q[0] - e.lm.base[0], q[1] - e.lm.base[1]);
    if (d < bestD) { best = slug; bestD = d; }
  }
  return best;
}

// ---------- pointer: drag, pinch, wheel, tap ----------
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
    anim = null;
  }
});
stage.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType === 'mouse') {
      const lm = e.target.closest('[data-project]')?.dataset.project || hitLandmark(e.clientX, e.clientY);
      setHoverLm(pages.current ? null : lm);
      setHover(pages.current ? null : lm ? 'projects' : e.target.closest('[data-island]')?.dataset.island || hitIsland(e.clientX, e.clientY));
    }
    return;
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()], m = mid(a, b);
    cam.z = clamp((pinch.z * dist(a, b)) / pinch.d, 0.22, 3.4);
    cam.x = pinch.w[0] - (m.x - vw / 2) / cam.z;
    cam.y = pinch.w[1] - (m.y - vh / 2) / cam.z;
    applyCam(); wake();
    return;
  }
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); anim = null; setHover(null); }
    if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; applyCam(); wake(); }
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
  anim = null;
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
  const w = toWorld(e.clientX, e.clientY);
  cam.z = clamp(cam.z * k, 0.22, 3.4);
  cam.x = w[0] - (e.clientX - vw / 2) / cam.z;
  cam.y = w[1] - (e.clientY - vh / 2) / cam.z;
  applyCam(); wake();
}, { passive: false });
function tap(target, sx, sy) {
  lastKeyboard = false;
  const pj = target.closest?.('[data-project]')?.dataset.project;
  if (pj) { router.go(`/projects/${pj}`); return; }
  if (pages.current) {
    // the world behind a page: dragging still pans; a tap leaves a small card
    if (pages.current.format === 'placeholder') router.up();
    return;
  }
  const lm = hitLandmark(sx, sy);
  if (lm) { router.go(`/projects/${lm}`); return; }
  const pl = hitPlot(sx, sy);
  if (pl) {
    if (pl.slug) router.go(`/projects/${pl.slug}`);
    else toast(PLOT_NOTE[pl.state === 'open' ? pl.kind : pl.state] || 'An empty plot');
    return;
  }
  const g = target.closest?.('[data-island]')?.dataset.island || hitIsland(sx, sy);
  if (g) { router.go('/' + g); return; }
  if (selected) router.up();
}
// r3-04: a plot answers a tap too, once you've landed on the mainland: a built one opens its
// project, an empty one says what it's used for meanwhile
const PLOT_NOTE = {
  next: 'Empty plot · cleared and staked, crane on site: the next project builds here',
  staked: 'Empty plot · staked out and reserved',
  meadow: 'Empty plot · surveyed; a wildflower meadow for now',
  allotment: 'Empty plot · surveyed; an allotment for now',
  orchard: 'Empty plot · surveyed; a little orchard for now',
  hay: 'Empty plot · surveyed; a hay meadow for now',
};
function hitPlot(sx, sy) {
  if (selected !== 'projects' || swell) return null;
  const p = toWorld(sx, sy);
  const b = bobs.find((q) => q.r.isl.id === 'projects');
  const q = [p[0], p[1] - (b?.y || 0)];
  return plotHit.find((pl) => inHull(q, pl.hull)) || null;
}
function setHover(g) {
  if (g === hovered) return;
  hovered = g;
  stage.classList.toggle('over', !!g);
  paintIslandStates();
}
function setHoverLm(slug) {
  if (slug === hoveredLm) return;
  if (hoveredLm) lmEls[hoveredLm]?.g.classList.remove('hover');
  hoveredLm = slug;
  if (slug) lmEls[slug]?.g.classList.add('hover');
}

// ======================================================================
//  PROJECT PAGES (pages/): the router opens one; this side moves the camera onto its landmark
// ======================================================================
const world = {
  /** A covering page finished opening: stop rendering the world (it stays as its last frame).
   *  r2-07: that's also the ambience's chance to rebake the shadows unseen. */
  setCovered(on) { covered = on; body.classList.toggle('covered', on); if (on) amb.quietMoment(); else { dirty = true; wake(); } },
  toast,
  up: () => router.up(),
  go: (p) => router.go(p),
  isDev: () => dev,
  reduced: () => reduced,
};
const pages = createPages(world);

/** Camera for a project page: on its landmark (a new page format with its own framing adds a branch here). */
function pageCam(p) {
  const e = lmEls[p.slug];
  if (!e) return focusOn(groupBox('projects'));
  const [x, y] = e.at;
  const box = [x - 34, y - 22, x + 34, y + 34];
  if (p.page === 'placeholder') return focusOn(box, 0.5, 2.6);
  return focusOn(box, 0.45, 2.4, fullArea());
}
async function openProject(p, { instant }) {
  if (selected !== 'projects') { if (!selected) prevCam = { ...cam }; markSelected('projects'); }
  closePanel();
  body.classList.add('has-panel');
  const e = lmEls[p.slug];
  labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
  const target = pageCam(p);
  const dur = instant ? 0 : 1300;
  glideTo(target, dur);
  const origin = e ? toScreen(e.at[0], e.at[1], target) : [vw / 2, vh / 2];
  await pages.open(p, { origin, instant: instant || reduced, delay: instant ? 0 : 620, keyboard: lastKeyboard });
}

// ======================================================================
//  ROUTES -> STATE
// ======================================================================
let navToken = 0;
async function applyRoute(route, { instant = false, invalid = false } = {}) {
  const token = ++navToken;
  if (invalid) toast('No such place on the chart: back to the overview');
  const p = route.project ? findProject(route.project) : null;
  if (route.project && !p) { toast(`No project called “${route.project}” (yet)`); router.go('/projects', { replace: true }); return; }
  // close a page that isn't the destination (page to page: the old one goes instantly)
  if (pages.current && pages.current.slug !== route.project) {
    await pages.close({ instant: instant || !!p });
    if (token !== navToken) return;
  }
  body.classList.toggle('page-open', !!p);
  if (p && con?.isOpen) con.close({ keepForPage: true }); // r2-08: it comes back when the page closes
  con?.routed(!!p);
  if (p) {
    if (pages.current?.slug === p.slug) return;
    await openProject(p, { instant });
    return;
  }
  if (route.island) {
    if (selected === route.island && panel.classList.contains('open')) { glideTo(focusOn(groupBox(route.island)), instant ? 0 : 1100); return; }
    const kb = lastKeyboard; lastKeyboard = false;
    select(route.island, { dur: instant ? 0 : selected === route.island ? 1100 : 1450, fromKeyboard: kb });
    return;
  }
  back(instant ? overview() : null, instant ? 0 : 1300);
  if (instant) glideTo(overview(), 0);
}

// ======================================================================
//  DEV MODE: the switch and the transition
//  r2-10: three transition styles (js/flip.js: peel, scan, wavefront), picked with ?flip= or the
//  ?debug panel. A transition is a timeline p (0..1) played forward, or rewound when the switch is
//  thrown back mid-way: the playback velocity eases through zero, so reversing never jumps.
//  Everything on screen is a function of p: the shaders' uniforms, the island labels and the chrome.
// ======================================================================
const plate = document.getElementById('plate');
const toggleBtn = document.getElementById('toggle');
const sndBtn = document.getElementById('snd');
const chromeEls = () => [...document.querySelectorAll('.chrome')];
const SLOW = Math.max(1, +new URLSearchParams(location.search).get('slow') || 1);
let trans = null, endTimer = 0, chromeTimers = [];
let modeWaiters = [];
let flipStyle = initialStyle(), flipSpeed = initialSpeed();

function origin() {
  const b = toggleBtn.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
}
// r2-07: the almanac line under the name: the light and weather right now, in each mode's words
const almanac = document.querySelector('.almanac');
let almanacText = '';
function reflectAlmanac() {
  const t = amb.readout(dev);
  if (t !== almanacText && almanac) { almanacText = t; almanac.textContent = t; }
}
amb.onChange(reflectAlmanac);
function reflectSwitch() {
  reflectAlmanac();
  plate.classList.toggle('on', dev);
  plate.classList.toggle('dv', dev);
  toggleBtn.setAttribute('aria-checked', String(dev));
  sndBtn.setAttribute('aria-pressed', String(!sound.isMuted()));
}

// CSS cubic-bezier, for the per-island lift (the shaders have the same function)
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

/** Flip modes. user=true means a person did it (sound + remember for this tab). */
function setMode(on, user = true) {
  if (on === dev && trans) return;
  dev = on;
  if (!BENCH) saveMode(on ? 'dev' : 'paper');
  reflectSwitch();
  if (user) sound.flip(on);
  pages.setDev?.(on);
  con?.modeChanged(on); // r2-08: the console lives in dev mode
  dirty = true;
  wake();
  // thrown back mid-flip: rewind the same transition (or play it on again)
  if (trans && !trans.quick && !reduced) { trans.vt = on === trans.on ? 1 : -1; return; }
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  document.querySelectorAll('.blip').forEach((el) => el.classList.remove('blip'));
  panel.classList.remove('crt', 'crt-in');
  showPaper = true; showWire = true;
  boatDirty = true;
  if (reduced && !BENCH) {
    // reduced motion: a quick crossfade, no wave, no stagger (every style)
    body.classList.add('quick');
    void body.offsetWidth;
    body.classList.toggle('dev', on);
    for (const el of chromeEls()) el.classList.toggle('dv', on);
    panel.classList.toggle('dv', on);
    body.classList.toggle('dvbg', on);
    trans = { quick: true, t0: performance.now(), on };
    endTimer = setTimeout(finish, 320);
    return;
  }
  body.classList.remove('quick');
  // a full-screen page hides the world and stops the frame loop: just change modes underneath it
  if (covered) { trans = null; finish(); return; }
  tierCtl?.heavy.begin('flip');
  const def = FLIPS[flipStyle];
  const ctx = { vw, vh, O: origin(), lite: liteTier, toScreen };
  trans = { style: flipStyle, def, on, p: 0, v: 1, vt: 1, last: performance.now(), g: def.start(on, ctx) };
  // chrome and labels: each remembers which side of the transition it's showing
  trans.chrome = chromeEls().map((el) => { const b = el.getBoundingClientRect(); return { el, x: b.left + b.width / 2, y: b.top + b.height / 2, d: !on }; });
  const pb = panel.getBoundingClientRect();
  trans.panel = { x: pb.left + pb.width / 2, y: pb.top + pb.height / 2, d: !on, open: panel.classList.contains('open') };
  if (!trans.panel.open) panel.classList.toggle('dv', on);
  for (const l of labels) { l.el.classList.toggle('ldev', !on); l.el.classList.remove('lhid'); }
  body.classList.add('fdrive');
  body.classList.toggle('dev', on);
  for (const b of bobs) { const [cx, cy] = proj(b.r.isl.center[0], b.r.isl.center[1], 0); b.dl = def.liftDelay ? def.liftDelay(trans.g, ...toScreen(cx, cy), on) : 0; }
  U.uStyle.value = def.id;
  U.uFlipOn.value = on ? 1 : 0;
  U.uFlipCam.value.set(cam.x, cam.y, cam.z);
  def.apply(trans.g, 0, U, gl);
  U.uFlipT.value = 0;
}

/** One frame of the transition: advance p, set the uniforms, then sync the labels and chrome. */
function stepFlip(now) {
  const t = trans;
  const dt = Math.min(64, now - t.last); t.last = now;
  t.v += (t.vt - t.v) * (1 - Math.exp(-dt / 70)); // eases through zero when the switch is thrown back
  t.p = clamp(t.p + (t.v * dt * flipSpeed) / (t.def.dur(t.g) * SLOW), 0, 1);
  if (t.hold != null) t.p = t.hold; // window.__flipHold (screenshots of a frozen frame)
  const done = t.hold == null && ((t.vt > 0 && t.p >= 1) || (t.vt < 0 && t.p <= 0));
  t.def.apply(t.g, t.p, U, gl);
  // HTML: labels (O(labels)), the chrome cards and the island panel
  for (const l of labels) {
    const [sx, sy] = toScreen(l.X, l.Y);
    const s = t.def.side(t.g, sx, sy, 120);
    l.el.classList.toggle('ldev', s === 1);
    l.el.classList.toggle('lhid', s === 2);
  }
  for (const c of t.chrome) {
    const d = t.def.side(t.g, c.x, c.y, 0) === 1;
    if (d !== c.d) { c.d = d; blip(c.el, () => t.def.side(t.g, c.x, c.y, 0) === 1); }
  }
  const pd = t.def.side(t.g, t.panel.x, t.panel.y, 0) === 1;
  if (t.panel.open && pd !== t.panel.d) {
    t.panel.d = pd;
    panel.classList.remove('crt-in'); panel.classList.add('crt');
    chromeTimers.push(setTimeout(() => { panel.classList.toggle('dv', t.def.side(t.g, t.panel.x, t.panel.y, 0) === 1); panel.classList.remove('crt'); panel.classList.add('crt-in'); }, 190));
    chromeTimers.push(setTimeout(() => panel.classList.remove('crt-in'), 650));
  }
  body.classList.toggle('dvbg', t.def.cover(t.g) >= 0.5);
  if (done) finish();
}
function blip(el, isDev) {
  el.classList.add('blip');
  chromeTimers.push(setTimeout(() => { el.classList.toggle('dv', isDev()); }, 110));
  chromeTimers.push(setTimeout(() => el.classList.remove('blip'), 130));
}
function finish() {
  const w = modeWaiters; modeWaiters = []; w.forEach((f) => f());
  if (trans && !trans.quick) tierCtl?.heavy.end();
  trans = null;
  body.classList.remove('igniting', 'quick', 'fdrive');
  body.classList.toggle('dev', dev);
  body.classList.toggle('dvbg', dev);
  for (const el of chromeEls()) { el.classList.remove('blip'); el.classList.toggle('dv', dev); }
  if (!panel.classList.contains('crt')) panel.classList.toggle('dv', dev);
  for (const l of labels) l.el.classList.remove('ldev', 'lhid');
  showPaper = !dev; showWire = dev;
  U.uFlipT.value = -1; U.uWaveMode.value = 0; U.uPaperAlpha.value = 1; U.uStyle.value = 0;
  dirty = true;
}
/** The console's `flip` egg (and ?debug): pick a style or a speed. Both last for the tab (sessionStorage);
 *  the URL is left alone, so a shared link always peels. */
function setFlipStyle(s) {
  if (!FLIPS[s]) return false;
  flipStyle = s;
  try { sessionStorage.setItem(STYLE_KEY, s); } catch (e) { /* private mode */ }
  debugApi?.refresh?.();
  return true;
}
function setFlipSpeed(k) {
  flipSpeed = clamp(+k || 1, 0.25, 3);
  try { sessionStorage.setItem(SPEED_KEY, String(flipSpeed)); } catch (e) { /* private mode */ }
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
  press = null;
  release();
  setMode(!dev);
});
sndBtn.addEventListener('click', () => { sound.setMuted(!sound.isMuted()); reflectSwitch(); });
function keyFlip() {
  plate.classList.add('pressed');
  sound.press();
  setTimeout(() => { plate.classList.remove('pressed'); setMode(!dev); }, 90);
}
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.key === 'Escape') { if (pages.current || selected) { e.preventDefault(); router.up(); } return; }
  if (pages.current && pages.current.format !== 'placeholder') return; // a covering page owns the keys
  if (e.key === '`' || e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) keyFlip(); return; }
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; applyCam(); wake(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ======================================================================
//  the frame loop: O(islands) of JavaScript, then at most a handful of render() calls.
//  It stops entirely while a full-screen page covers the world (wake() restarts it).
// ======================================================================
let t0 = performance.now(), frozenT = 0, boatDirty = true;
let firstFrame = null, renders = 0, looping = false;
const firstDrawn = new Promise((r) => { firstFrame = r; });
function wake() { if (!looping && !covered) { looping = true; requestAnimationFrame(frame); } }

function frame(now) {
  if (covered) { looping = false; return; }
  const t = still ? frozenT : (now - t0) / 1000;
  stepAnim(now);
  let active = !!anim || !!trans || !still;
  if (swell) { if (stepSwell(now)) active = true; else dirty = true; } // r3-04
  if (amb.step(now)) active = true; // r2-07: the look eases in after a change, then costs nothing
  U.uStill.value = still ? 1 : 0;
  if (forceFrames) dirty = true;
  if (gl) {
    U.uTime.value = t;
    // the flip (r2-10: any style; stepFlip may finish it)
    let wave = null, front = null;
    if (trans && !trans.quick) {
      stepFlip(now);
      if (trans && trans.style === 'wavefront') wave = { ft: trans.g.ft, on: trans.on };
      else if (trans) front = trans.style;
    } else if (trans && trans.quick) {
      const k = clamp((now - trans.t0) / 220, 0, 1);
      U.uPaperAlpha.value = trans.on ? 1 - k : k;
    }
    // islands: bob, hover/selection lift, and the paper lifting off its wireframe during the flip
    for (const b of bobs) {
      const target = b.r.isl.group === hovered ? 3.5 : b.r.sel ? 2 : 0;
      const nl = still ? target : b.lift + (target - b.lift) * 0.12;
      if (Math.abs(nl - b.lift) > 0.01) active = true;
      b.lift = nl;
      const y = -(still ? 0 : Math.sin((t * Math.PI * 2) / b.period + b.phase) * 1.4) - b.lift - eggs.hop(b.px, now); // r2-08: the Konami hop
      b.y = y;
      let lift16; // the wavefront lifts the paper off its wireframe; peel and scan keep it flat
      if (wave) { const ft = wave.ft; lift16 = wave.on ? 16 * bez(clamp((ft - b.dl) / 760, 0, 1), 0.4, 0, 0.2, 1) : 16 * (1 - bez(clamp((ft - b.dl) / 700, 0, 1), 0.2, 0.9, 0.3, 1)); }
      else if (front) lift16 = 0;
      else lift16 = dev ? 16 : 0;
      const g = b.r.gl;
      g.paper.position.y = -y + lift16;
      g.voidM.position.y = g.lines.position.y = -y;
      if (b.i < MAX_ISL) { gl.offPaper[b.i] = -y + lift16; gl.offWire[b.i] = -y; }
    }
    // r2-08: the eggs ride their islands' offsets (and rebuild only while they move)
    if (eggs.frame(now, gl, gl.offPaper, gl.offWire)) active = true;
    // the paper sea's two drifting wave tiles
    gl.seaMat.uniforms.uOffA.value.set((t * 5.2) % 240, (t * 3) % 140);
    gl.seaMat.uniforms.uOffB.value.set((-t * 3.4) % 330, (t * 1.4) % 190);
    // the sonar pulse on the dev floor, every 8 s from the Projects node
    const pu = gl.floorMat.uniforms.uPulse.value;
    pu.set(pulseAt[0], pulseAt[1], ((t % 8) / 8) * 1500 + 1, still || !showWire ? 0 : 1);
    // the boat circles the Projects island (parked in the lite tier)
    if (!still || boatDirty) {
      const th = t * ((Math.PI * 2) / 150) + 1.2;
      const rr = reachFn(th) + 62; // r3-04: the boat follows the coast, wherever it has swollen to
      const x = ring[0] + Math.cos(th) * rr, y = ring[1] + Math.sin(th) * rr;
      const z = still ? 0 : Math.sin(t * 1.6) * 0.5;
      gl.setBoat(paperBoat(x, y, z, th + Math.PI / 2, 1), x, y);
      boatDirty = false;
    }
    // the lighthouse beam (hidden in the lite tier)
    for (const bm of gl.beams) {
      bm.mesh.visible = !liteTier;
      if (liteTier) continue;
      const [x, y, z] = bm.r.beam, a = t * 0.55, L = 170;
      const pts = [[x, y, z], [x + Math.cos(a - 0.1) * L, y + Math.sin(a - 0.1) * L, z], [x + Math.cos(a + 0.1) * L, y + Math.sin(a + 0.1) * L, z]].map(P3);
      gl.setBeam(bm, pts, bm.kind ? gl.offWire[bm.r.index] : gl.offPaper[bm.r.index]);
    }
    if (active || dirty) {
      gl.render({ showPaper, showWire, ring: !!(wave && gl.ringMat.uniforms.uRingOpacity.value > 0), front, lite: liteTier });
      renders++;
      dirty = false;
      if (firstFrame) { firstFrame(); firstFrame = null; }
    }
  }
  // render on demand: with nothing moving (the lite tier at rest), the loop goes to sleep
  if (active || dirty || BENCH) requestAnimationFrame(frame);
  else looping = false;
}

mq.addEventListener('change', () => { reduced = mq.matches; still = reduced || liteTier; frozenT = 0; boatDirty = true; dirty = true; body.classList.toggle('reduced', reduced); body.classList.toggle('still', still); wake(); });
body.classList.toggle('reduced', reduced);
body.classList.toggle('still', still);
body.classList.toggle('lite', liteTier);

/** Where the camera rests for the current state (used after a resize or a rebuild). */
function restCam() {
  const p = pages.current && findProject(pages.current.slug);
  if (p) return pageCam(p);
  return selected ? focusOn(groupBox(selected)) : overview();
}
addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  if (gl) { gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL); amb.setGL(gl); }
  if ((vw < 760 && vh > vw) !== portrait) build();
  Object.assign(cam, restCam());
  anim = null; applyCam();
  if (covered && gl) gl.render({ showPaper, showWire, ring: false }); // a resize clears the canvas
  wake();
});

// ======================================================================
//  r3-04: THE SWELL. When an added project sets off a swell, the world is built with two
//  mainlands: the land as it was (the ghost, on top) and the swollen land, sunk below the sea.
//  The new land rises (the shaders cut away whatever is still under water, so the new ground
//  emerges as the water draws back); a little later its new trees, plots and pegs push up out of
//  the ground, while anything the ghost had that the new land doesn't (a crane that moved on)
//  sinks away. What both share stays put. Then the ghost is hidden. Under reduced motion it's a
//  plain rebuild.
// ======================================================================
const SINK_LAND = 44, SINK_PROPS = 64;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function stepSwell(now) {
  const sw = swell;
  if (!sw) return false;
  const p = swellHold ?? clamp((now - sw.t0) / sw.dur, 0, 1);
  const land = SINK_LAND * (1 - easeIO(clamp(p / 0.7, 0, 1)));
  const grow = SINK_PROPS * (1 - easeIO(clamp((p - 0.5) / 0.5, 0, 1)));
  sw.rise.gl?.sink.set(Math.max(0.001, land), grow); // (x > 0 marks the rising land for the shaders)
  sw.ghost.gl?.sink.set(0, SINK_PROPS * easeIO(clamp((p - 0.4) / 0.45, 0, 1)));
  dirty = true;
  if (p >= 1) { finishSwell(); return false; }
  return true;
}
/** Testing: pin the next (or current) swell at progress p (null lets it run on). */
let swellHold = null;
window.__swellHold = (p) => { swellHold = p; if (swell && p == null) swell.t0 = performance.now() - 0.5 * swell.dur; dirty = true; wake(); };
function finishSwell() {
  if (!swell) return;
  swell.rise.gl?.sink.set(0, 0);
  const g = swell.ghost.gl;
  if (g) g.paper.visible = g.voidM.visible = g.lines.visible = false;
  swell.ghost.hidden = true;
  swell = null;
  dirty = true;
}

/** Rebuild after the project list changed (debug panel). The camera reframes the island.
 *  r3-04: animate = true lets an added project's swell play. */
function rebuildProjects({ animate = false } = {}) {
  build({ swellNow: animate });
  const r = router.parse();
  if (r.project && !findProject(r.project)) { router.go('/projects', { replace: true }); return; }
  if (selected === 'projects' && !pages.current) { fillPanel('projects'); glideTo(focusOn(groupBox('projects')), 900); }
  else applyCam();
  wake();
}

// ---------- boot ----------
// r2-08: the eggs exist before the first build
const eggs = createEggs({
  islands: () => R,
  view: () => ({ x0: cam.x - vw / 2 / cam.z, x1: cam.x + vw / 2 / cam.z, y0: cam.y - vh / 2 / cam.z, y1: cam.y + vh / 2 / cam.z, z: cam.z }),
  reduced: () => reduced,
});
makeGL();
build();
Object.assign(cam, overview());
applyCam();
body.classList.toggle('dev', dev);
body.classList.toggle('dvbg', dev);
for (const el of chromeEls()) el.classList.toggle('dv', dev);
panel.classList.toggle('dv', dev);
pages.setDev?.(dev);
reflectSwitch();
requestAnimationFrame(() => document.documentElement.classList.remove('boot-dev'));
wake();
if (BENCH) router.disable();
else router.start((route, o) => applyRoute(route, o));

// ======================================================================
//  tiers: the auto lighter tier (tier.js) and the scene API for the shared bench harness
// ======================================================================
function setTier(t) {
  const lite = t === 'lite';
  const was = still;
  liteTier = lite;
  still = reduced || liteTier;
  body.classList.toggle('lite', liteTier);
  body.classList.toggle('still', still);
  if (still && !was) { frozenT = (performance.now() - t0) / 1000; boatDirty = true; }
  if (!still && was) t0 = performance.now() - frozenT * 1000;
  if (gl && gl.antialias === lite) {
    // MSAA is fixed when a WebGL context is made: swap in a fresh canvas and rebuild the GPU side
    gl.destroy();
    const c = canvas.cloneNode(false);
    canvas.replaceWith(c); canvas = c;
    makeGL();
    build();
  } else if (gl) { gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL); U.uGlow.value = liteTier ? 0 : GLOW; }
  applyCam();
  dirty = true;
  wake();
  debugApi?.refresh();
}
function jumpMode(on) {
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  dev = on;
  reflectSwitch();
  finish();
  body.classList.toggle('dev', on);
  body.classList.toggle('dvbg', on);
  for (const el of chromeEls()) el.classList.toggle('dv', on);
  panel.classList.toggle('dv', on);
  showPaper = !on; showWire = on;
  boatDirty = true; dirty = true; wake();
}
const sceneReady = gl
  ? document.fonts.ready.then(() => firstDrawn).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  : Promise.reject(new Error('WebGL 2 is not available in this browser'));
sceneReady.catch(() => {});

tierCtl = BENCH ? null : autoTier({ ready: sceneReady, onLite: () => setTier('lite') });

/** Testing: start a flip (towards `on`) and pin it at progress p; release lets it run on. */
window.__flipHold = (p, on = !dev) => { if (!trans) setMode(on, false); if (trans && !trans.quick) { trans.hold = p; dirty = true; wake(); } };
window.__flipRelease = () => { if (trans) { trans.hold = null; wake(); } };
window.__flipState = () => trans && !trans.quick ? { style: trans.style, on: trans.on, p: +trans.p.toFixed(3), v: +trans.v.toFixed(2), vt: trans.vt } : null;
// ======================================================================
//  r2-08: the console, the Konami code, the hit counter
// ======================================================================
function bumpHits() {
  try { const n = (+localStorage.getItem('r3-04:hits') || 0) + 1; localStorage.setItem('r3-04:hits', String(n)); return n; } catch (e) { return 1; }
}
const hits = BENCH ? 0 : bumpHits();
/** One second of forced redraws, then the renderer's own counters. */
async function stats() {
  const ms = []; let last = 0;
  forceFrames = true; wake();
  await new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => { if (last) ms.push(now - last); last = now; if (now - t0 < 1000) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  forceFrames = false;
  const info = window.__glInfo() || { calls: 0, triangles: 0, lineInstances: 0, textureMB: 0, textures: 0, islands: R.length, dpr: 1, msaa: false, renders, mode: dev ? 'dev' : 'paper', tier: liteTier ? 'lite' : 'full' };
  const sorted = ms.slice().sort((a, b) => a - b);
  const mean = ms.reduce((a, b) => a + b, 0) / Math.max(1, ms.length);
  const out = Object.entries(eggs.status()).filter(([, v]) => v).map(([k]) => k);
  return {
    ...info,
    fps: Math.round(1000 / Math.max(1, mean)), p95: (sorted[Math.floor(sorted.length * 0.95)] || 0).toFixed(1), frames: ms.length,
    dpr: (+info.dpr).toFixed(2), res: `${canvas.width}×${canvas.height}`,
    reason: tierReason || tierCtl?.status().reason || 'bench',
    eggs: out.length ? `eggs out: ${out.join(', ')}` : '',
  };
}
const ISLAND_LIST = () => ORDER.map((id) => ({ id, title: CONTENT[id].title, sub: CONTENT[id].sub, path: CONTENT[id].path, node: CONTENT[id].node, items: id === 'projects' ? [] : CONTENT[id].items }));
con = createConsole({
  islands: ISLAND_LIST,
  projects: projectList,
  pageTag: (pg) => PAGE_TAG[pg] || pg,
  route: () => router.current(),
  go: (p) => { lastKeyboard = false; router.go(p); },
  up: () => router.up(),
  isDev: () => dev,
  pageOpen: () => !!pages.current || body.classList.contains('page-open'),
  setMode: (on) => setMode(on),
  // r3-01: the console's `ambience` drives r2-07's real model (ambctl.js), and `flip` picks the transition
  amb,
  ambPresets: AMB_PRESETS,
  flip: { names: STYLE_NAMES, get: () => flipStyle, set: setFlipStyle },
  stats,
  tier: () => ({ live: liteTier ? 'lite' : 'full', reason: tierReason || tierCtl?.status().reason || '' }),
  setTier: (t) => { tierReason = 'set from the console'; rememberTier(t); setTier(t); },
  eggs: { pepper: () => { const r = eggs.pepper(); wake(); return r; }, cats: () => { const r = eggs.cats(); dirty = true; wake(); return r; }, snake: () => { const r = eggs.snake(); wake(); return r; }, flinch: () => { eggs.flinch(); wake(); } },
  hits: () => hits,
  sound: { isMuted: sound.isMuted, setMuted: (m) => { sound.setMuted(m); reflectSwitch(); } },
  reduced: () => reduced,
  onLayout: () => { if (selected || router.current() === '/') glideTo(restCam(), reduced ? 0 : 700); },
});
if (!BENCH) createKonami({
  compass: document.querySelector('.compass'),
  onDone: () => {
    eggs.konami(); wake();
    toast('↑↑↓↓←→←→BA · paper cranes');
    if (con.isOpen) con.exec('cat .konami', { record: false });
  },
});
// r3-04: for the test scripts: plots (screen centre, state) and the sign layout
window.__r304 = {
  plots: () => plotHit.map((pl) => { const c = pl.hull.reduce((a, q) => [a[0] + q[0] / pl.hull.length, a[1] + q[1] / pl.hull.length], [0, 0]); return { state: pl.state, kind: pl.kind, slug: pl.slug, at: toScreen(c[0], c[1]) }; }),
  signs: () => Object.entries(lmEls).map(([slug, e]) => ({ slug, dot: e.g.classList.contains('dot'), at: toScreen(e.at[0], e.at[1]) })),
  stats: () => mainland?.stats,
  swelling: () => !!swell,
};
window.__r208 = { eggs: () => eggs.status(), con: () => con.isOpen, amb: () => amb.readout(true), flip: () => flipStyle }; // for the test scripts
// ?console (with ?mode=dev) opens it on load, for screenshots
if (dev && !BENCH && new URLSearchParams(location.search).has('console')) con.open({ focus: false });

/** Debug: draw calls and triangles of the current view (window.__glInfo()). */
window.__glInfo = () => {
  if (!gl) return null;
  const info = gl.measure({ showPaper, showWire, ring: false });
  const inst = R.reduce((a, r) => a + r.gl.lines.geometry.instanceCount, 0);
  const tris = R.reduce((a, r) => a + r.gl.paper.geometry.attributes.position.count / 3, 0);
  return { mode: dev ? 'dev' : 'paper', tier: liteTier ? 'lite' : 'full', msaa: gl.antialias, renders, looping, covered, ...info, lineInstances: inst, paperTriangles: tris, textureMB: +(gl.textureBytes() / 1048576).toFixed(1), islands: R.length, dpr: U.uDpr.value };
};

// ?debug: the add/remove-project control (loaded only when asked for)
if (bench.mode === 'debug') {
  import('./debug.js').then(({ mountDebug }) => {
    debugApi = mountDebug({
      amb,
      isDev: () => dev,
      onChange: rebuildProjects,
      mainland: () => mainland,
      tier: () => ({ ...tierCtl.status(), live: liteTier ? 'lite' : 'full', msaa: gl?.antialias, dpr: U.uDpr.value }),
      go: (p) => router.go(p),
      flip: {
        names: STYLE_NAMES,
        get: () => flipStyle, set: setFlipStyle,
        speed: () => flipSpeed, setSpeed: setFlipSpeed,
        flip: () => keyFlip(),
      },
    });
  });
}

registerScene({
  name: 'r3-04-mainland-swell',
  renderer: 'webgl',
  ready: sceneReady,
  islands: ORDER,
  autoTier: false, // r2-06 runs its own, stricter auto tier (tier.js)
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
    if (land) select(id, { dur: ms });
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
