// r2-12 Mainland: surveyed plots (forked from r2-09, itself from r2-06 World base): the world controller.
// r2-12 changes here: the mainland is a pre-sized core of 30 numbered lots (+ a quarter per 8 past
// 30) that bob as one; lot numbers ride on the signs, which declutter by zoom; empty lots answer a
// tap; the newest project's plot folds up when it's added, and a new quarter rises out of the sea.
//
// What lives where (see notes.md, "Tech", for the whole map):
//   projects.js  the project list            grow.js     the Projects island grown from it
//   geometry.js  islands + props as data     build.js / gl.js / shaders.js   the WebGL renderer
//   diorama.js   the Monoco diorama (data)    router.js   hash routes    mode.js   paper/dev
//   tier.js      the auto lighter tier        pages/      the project page overlays
//   debug.js     the ?debug panel (add or remove a project)
//
// This file: building the world, the camera, input, the island panel, the paper/dev switch and
// its flip, routes -> state (applyRoute), the frame loop, and the bench scene API at the bottom.
// The camera, panel and switch logic are r1-03's (via r2-bench-webgl).
import * as THREE from 'three';
import { buildWorld, buildIsland as islandFromDef, paperBoat } from './geometry.js';
import { proj, C as ISO_C, S as ISO_S } from './iso.js';
import { CONTENT, ORDER } from './content.js';
import { projectList, findProject } from './projects.js';
import * as sound from './sound.js';
import { GL, U, MAX_ISL } from './gl.js';
import { P3 } from './build.js';
import * as router from './router.js';
import { initialMode, saveMode } from './mode.js';
import { initialTier, autoTier } from './tier.js';
import { dioramaDef } from './diorama.js';
import { createPages } from './pages/index.js';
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

// ---------- WebGL ----------
let gl = null;
function makeGL() {
  try {
    gl = new GL(canvas, { dprCap: liteTier ? DPR_LITE : DPR_FULL, antialias: !liteTier });
    gl.onRestore = () => { dirty = true; wake(); };
    gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL);
    U.uGlow.value = liteTier ? 0 : GLOW;
  } catch (e) {
    gl = null;
    const p = document.createElement('p');
    p.className = 'gl-fail';
    p.textContent = 'This prototype needs WebGL 2, which this browser could not start.';
    body.appendChild(p);
  }
}
let dirty = true;
let tierCtl = null;  // tier.js controller (set at boot, outside bench mode)
let debugApi = null; // debug.js panel (?debug only)

// ---------- build the scene ----------
let vw = innerWidth, vh = innerHeight;
let R = [], W, bobs = [], portrait = null, pulseAt = [0, 0], ring = [0, 0], ringR = 232;
let lmEls = {}; // slug -> { g: label element, at: projected label point, r: island entry, lm }
let zones = [], lotZones = []; // r2-12: built plots to tap, and the empty lots (they answer with a toast)
let mainlandInfo = { count: 0, capacity: 30, free: 30 };
const LM_Z = 0.45; // r2-12: plot signs (and tapping a plot) from this zoom on
const LOT_Z = 1.05; // empty lots' numbers from this zoom on (the next lot's from LM_Z)
const labels = [];
let selected = null, prevCam = null, openTimer = 0, hovered = null, hoveredLm = null;
const fmt = (n) => n.toLocaleString('en-US');
const coords = (isl) => `[${Math.round(isl.center[0] / 10)}, ${Math.round(isl.center[1] / 10)}, ${Math.round(isl.height)}]`;

function build() {
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait, projectList());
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
  // the mainland's parts bob as one (same phase and period); everything else as before
  bobs = R.map((r, i) => r.isl.group === 'projects'
    ? { r, i, phase: 0.6, period: 8.2, amp: 0.8, lift: 0, dl: 0 }
    : { r, i, phase: i * 1.7 + r.isl.r * 0.01, period: 6.5 + (i % 3) * 0.9, amp: 1.4, lift: 0, dl: 0 });
  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  ringR = world.projectsRadius + 58; // the paper boat sails just off the mainland's coast
  // tap zones: every built plot's pad, projected (the newest, on its own island, first)
  zones = [];
  for (const r of R) for (const z of r.isl.zones || []) zones.push({ slug: z.slug, r, own: !!r.isl.onLand, poly: z.poly.map(([x, y]) => proj(x, y, z.z)) });
  zones.sort((a, b) => b.own - a.own);
  const pc = world.mainlandAt, ml = world.mainland;
  const coreR = R.find((r) => r.isl.id === 'projects');
  const landOf = (l) => (l.land === 'core' ? coreR : R.find((r) => r.isl.quarter === l.land)) || coreR;
  lotZones = ml.lots.filter((l) => l.state !== 'built').map((l) => ({ n: l.n, state: l.state, r: landOf(l), poly: l.poly.map(([x, y]) => proj(pc[0] + x, pc[1] + y, l.z)) }));
  mainlandInfo = { count: ml.count, capacity: ml.capacity, free: ml.capacity - ml.count };
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  boatDirty = true;

  labelsEl.innerHTML = '';
  labels.length = 0; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    const c = CONTENT[r.isl.group];
    const parts = R.filter((q) => q.isl.group === r.isl.group);
    const faces = parts.reduce((a, q) => a + q.faceCount, 0);
    // a group's label goes under its lowest coast (the mainland's districts reach further down)
    const ly = Math.max(...parts.map((q) => q.labelAt[1]));
    mkLabel(r.labelAt[0], ly, 'label', { island: r.isl.group },
      r.isl.sub ? [r.isl.name, r.isl.sub] : [r.isl.name],
      [`${r.isl.name.toUpperCase()} · ${coords(r.isl)}`, ...(r.isl.sub ? [r.isl.sub.toUpperCase()] : []), `NODE ${c.node} · ${fmt(faces)} FACES`]);
  }
  for (const r of R) {
    const c = CONTENT[r.isl.group];
    (r.landmarks || []).forEach((lm, i) => {
      const n = lm.lot || (lm.slug ? projectList().findIndex((p) => p.slug === lm.slug) + 1 : i + 1);
      const g = mkLabel(lm.at[0], lm.at[1], 'lm', { island: r.isl.group, project: lm.slug, no: n, newest: lm.newest }, [lm.label], [lm.label.toUpperCase()]);
      if (lm.slug) lmEls[lm.slug] = { g, at: lm.at, r, lm };
    });
  }
  // r2-12: the empty lots' numbers (the next lot's says so)
  for (const l of ml.lots) {
    if (l.state === 'built') continue;
    // the tag sits on the ground toward the lot's front (the next lot's crane stands at the back)
    const f = l.state === 'next' ? 0.62 : 0.2;
    const [X, Y] = proj(pc[0] + l.center[0] + (l.front[0] - l.center[0]) * f, pc[1] + l.center[1] + (l.front[1] - l.center[1]) * f, l.z + 2);
    const nn = String(l.n).padStart(2, '0');
    mkLabel(X, Y, 'lot', { island: 'projects', lot: l.n, next: l.state === 'next' }, [l.state === 'next' ? `Lot ${l.n} · next` : `Lot ${l.n}`], [l.state === 'next' ? `LOT.${nn} · NEXT` : `LOT.${nn} · FREE`]);
  }
  measureLabels();
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
  paintIslandStates();
  dirty = true;
}

// ---------- labels: an HTML card and a dev readout per island, crossfaded per mode ----------
function mkLabel(X, Y, cls, data, lines, devLines) {
  const el = document.createElement('div');
  el.className = cls + (data.newest ? ' newest' : '') + (data.next ? ' next' : '');
  el.dataset.island = data.island;
  if (data.project) el.dataset.project = data.project;
  if (data.lot) el.dataset.lot = data.lot;
  const no = data.no ? `<b class="no">${data.no}</b>` : '';
  const pv = cls === 'label' ? lines.map((t, i) => `<span class="t${i}">${t}</span>`).join('') : `${no}<span>${lines[0]}</span>`;
  const dv = cls === 'lm' && data.no ? `<b class="no">${String(data.no).padStart(2, '0')}</b><span>${devLines[0]}</span>` : devLines.map((t, i) => `<span class="d${i === devLines.length - 1 && i > 0 ? 'x' : i}">${t}</span>`).join('');
  el.innerHTML = `<div class="pv${lines.length > 1 ? ' two' : ''}">${pv}</div><div class="dvl">${dv}</div>`;
  labelsEl.appendChild(el);
  // priority when signs collide: the newest project, then by lot (old town first), then the next lot, then the rest
  const prio = cls === 'label' ? -1 : cls === 'lm' ? (data.newest ? 0 : data.no || 50) : data.next ? 500 : 1000 + (data.lot || 0);
  labels.push({ el, X, Y, cls, prio, next: !!data.next, state: 'full' });
  return el;
}
function placeLabels() {
  for (const l of labels) {
    const [sx, sy] = toScreen(l.X, l.Y);
    l.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
  }
}
// r2-12: signs have a fixed size on screen, so whether two collide depends only on the zoom.
// Measure each sign once per build (full, and tucked down to its lot number), then on a zoom change
// place them in priority order: full if it fits, else just the number, else hidden. Island labels
// are fixed obstacles. A hidden project is still in the panel's list and its plot still answers a tap.
let clutterZ = 0;
function measureLabels() {
  const box = (l) => {
    const o = l.el.getBoundingClientRect();
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const d of l.el.children) { const q = d.getBoundingClientRect(); b[0] = Math.min(b[0], q.left - o.left); b[1] = Math.min(b[1], q.top - o.top); b[2] = Math.max(b[2], q.right - o.left); b[3] = Math.max(b[3], q.bottom - o.top); }
    return b;
  };
  for (const l of labels) l.el.classList.remove('tuck', 'hide');
  for (const l of labels) l.box = box(l);
  for (const l of labels) if (l.cls === 'lm') l.el.classList.add('tuck');
  for (const l of labels) if (l.cls === 'lm') { l.boxT = box(l); l.el.classList.remove('tuck'); }
  for (const l of labels) l.state = 'full';
  clutterZ = 0;
}
function declutter() {
  const z = cam.z;
  if (clutterZ && Math.abs(Math.log(z / clutterZ)) < 0.035) return;
  clutterZ = z;
  const rect = (l, b) => [l.X * z + b[0] - 2, l.Y * z + b[1] - 1, l.X * z + b[2] + 2, l.Y * z + b[3] + 1];
  const placed = [];
  const hit = (b) => placed.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
  const order = labels.slice().sort((a, b) => a.prio - b.prio);
  for (const l of order) {
    const shown = l.cls === 'label' || (l.cls === 'lm' ? (l.el.dataset.island !== 'projects' ? z >= 1.05 : z >= LM_Z) : z >= (l.next ? LM_Z : LOT_Z));
    if (!shown || !l.box) continue;
    if (l.cls === 'label') { placed.push(rect(l, l.box)); continue; }
    let b = rect(l, l.box), st = 'full';
    if (hit(b)) { if (l.boxT) { b = rect(l, l.boxT); st = hit(b) ? 'hide' : 'tuck'; } else st = 'hide'; }
    if (st !== 'hide') placed.push(b);
    if (st !== l.state) { l.el.classList.toggle('tuck', st === 'tuck'); l.el.classList.toggle('hide', st === 'hide'); l.state = st; }
  }
}

// ---------- camera (r1-03's, in projected units) ----------
const cam = { x: 0, y: 0, z: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phone = () => vw < 760;
let lastNear = null, lastMid = null;
function applyCam() {
  cam.z = clamp(cam.z, 0.22, 3.4);
  cam.x = clamp(cam.x, W[0] - 150, W[2] + 150);
  cam.y = clamp(cam.y, W[1] - 150, W[3] + 150);
  if (gl) gl.setCamera(cam, vw, vh);
  placeLabels();
  declutter();
  const near = cam.z >= 1.05;
  if (near !== lastNear) { lastNear = near; labelsEl.classList.toggle('near', near); }
  const mid = cam.z >= LM_Z;
  if (mid !== lastMid) { lastMid = mid; labelsEl.classList.toggle('mid', mid); }
  dirty = true;
}
const toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];
const toScreen = (x, y, c = cam) => [(x - c.x) * c.z + vw / 2, (y - c.y) * c.z + vh / 2];

function overview() {
  const top = phone() ? 118 : 0, bottom = phone() ? 58 : 0;
  const w = W[2] - W[0] + 60, h = W[3] - W[1] + 60;
  let z = Math.min(vw / w, (vh - top - bottom) / h);
  if (phone()) z = Math.max(z, 0.4);
  z = clamp(z, 0.25, 1.15);
  const cy = (top + vh - bottom) / 2;
  return { x: (W[0] + W[2]) / 2, y: (W[1] + W[3]) / 2 - (cy - vh / 2) / z, z };
}
/** The part of the screen left for the world when a card sits beside it (desktop) or below it (phone). */
function panelArea(sheet = selected === 'projects' ? 0.36 : 0.52) {
  if (!phone()) { const pw = 420; return { w: vw - pw, h: vh - 40, cx: (vw - pw) / 2 + 10, cy: vh / 2 }; }
  const ph = Math.min(vh * sheet, 480);
  // r2-09: keep the mainland clear of the name slip at the top as well (the old island was small enough)
  const top = selected === 'projects' ? 118 : 0, bottom = vh - ph - 18;
  if (top) return { w: vw, h: bottom - top, cx: vw / 2, cy: (top + bottom) / 2 };
  return { w: vw, h: vh - ph - 60, cx: vw / 2, cy: (vh - ph) / 2 + 24 };
}
const fullArea = () => ({ w: vw, h: vh, cx: vw / 2, cy: vh / 2 });
function focusOn(bb, fill = 0.78, zmax = 2.4, a = panelArea()) {
  const w = bb[2] - bb[0], h = bb[3] - bb[1];
  const z = clamp(Math.min((a.w * fill) / w, (a.h * fill) / h), 0.4, zmax);
  return { x: (bb[0] + bb[2]) / 2 - (a.cx - vw / 2) / z, y: (bb[1] + bb[3]) / 2 - (a.cy - vh / 2) / z, z };
}
/** r2-09: landing on an island. On a phone the mainland fills the width (its panel is a short sheet). */
const landCam = (group) => focusOn(groupBox(group), group === 'projects' && phone() ? 0.94 : 0.78);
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
const PAGE_TAG = { manual: 'manual', sheet: 'unfolding sheet', diorama: 'diorama', folder: 'kraft folder', placeholder: 'page coming' };
function panelItems(group) {
  if (group !== 'projects') return CONTENT[group].items;
  const list = projectList();
  return list.map((p, i) => ({ name: p.name, slug: p.slug, meta: `${i === list.length - 1 ? 'newest · ' : ''}lot ${i + 1} · ${PAGE_TAG[p.page]}`, path: `/projects/${p.slug}`, lot: i + 1 })).reverse();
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
  panel.classList.toggle('compact', group === 'projects');
  $('.kicker').textContent = c.kicker;
  $('#panel-title').textContent = c.title;
  $('.sub').textContent = group === 'projects' ? `${items.length} projects · ${mainlandInfo.free} of ${mainlandInfo.capacity} lots free · newest first` : c.sub || '';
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
      <dt>objects</dt><dd>${st.objects}${group === 'projects' ? ` · lots ${mainlandInfo.count}/${mainlandInfo.capacity}` : st.parts > 1 ? ` on ${st.parts} islets` : ''}</dd>
      <dt>layers</dt><dd>${st.layers}</dd>
      ${c.sub ? `<dt>title</dt><dd>${c.sub}</dd>` : ''}
      <dt>status</dt><dd><i class="ok"></i>online</dd>
    </dl>
    <p class="ln t-hd" ${L()}>children <span>${items.length}</span>${c.hint ? '<span class="t-hint">tap to open</span>' : ''}</p>
    <ul class="items t-items">${items.map((it, k) => `<li class="ln" ${L()}><button class="item" data-i="${k}"><span>${it.name}</span><em>${it.path || ''}</em></button></li>`).join('')}</ul>
    <div class="ln t-slot" ${L()}><div class="copy-slot">${c.slot}</div></div>
    <div class="ln row" ${L()}><a href="#" class="btn visit">open ${c.path} ↵</a><button class="btn ghost back">surface · esc</button></div>
    <p class="status" aria-live="polite"></p>
    <p class="ln cursor" ${L()}><b>$</b> <span class="caret"></span></p>`;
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
  glideTo(landCam(group), dur);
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
    if (r.isl.deco || !r.hitHull) continue;
    const off = bobs[i] ? bobs[i].y || 0 : 0;
    if (inHull([p[0], p[1] - off], r.hitHull)) return r.isl.group;
  }
  return null;
}
/** r2-09: a district under the pointer: its landmark, or its ground (an inland plateau, or a coastal
 *  terrace where the core's top doesn't cover it). Once landed on Projects, or whenever the district
 *  labels show (zoom >= LM_Z). */
function hitLandmark(sx, sy) {
  if (selected !== 'projects' && cam.z < LM_Z) return null;
  if (selected && selected !== 'projects') return null;
  const p = toWorld(sx, sy);
  const offOf = (r) => bobs[R.indexOf(r)]?.y || 0;
  let best = null, bestD = Infinity;
  for (const [slug, e] of Object.entries(lmEls)) {
    const q = [p[0], p[1] - offOf(e.r)];
    if (!inHull(q, e.lm.hull)) continue;
    const d = Math.hypot(q[0] - e.lm.base[0], q[1] - e.lm.base[1]);
    if (d < bestD) { best = slug; bestD = d; }
  }
  if (best) return best;
  for (const z of zones) {
    const q = [p[0], p[1] - offOf(z.r)];
    if (inHull(q, z.poly)) return z.slug;
  }
  return null;
}
/** r2-12: an empty lot under the pointer (same rules as hitLandmark). */
function hitLot(sx, sy) {
  if (selected !== 'projects' && cam.z < LM_Z) return null;
  if (selected && selected !== 'projects') return null;
  const p = toWorld(sx, sy);
  for (const z of lotZones) {
    const q = [p[0], p[1] - (bobs[R.indexOf(z.r)]?.y || 0)];
    if (inHull(q, z.poly)) return z;
  }
  return null;
}
function lotToast(n, state) {
  const free = mainlandInfo.free;
  if (state === 'next') toast(`Lot ${n}: cleared and staked. The next project is built here.`);
  else if (state === 'staked') toast(`Lot ${n}: staked out and reserved · ${free} lots free`);
  else toast(`Lot ${n}: surveyed, free for a future project · ${free} lots free`);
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
    // the world behind a page: dragging still pans; a tap leaves a small card, but never the diorama
    if (pages.current.format === 'placeholder') router.up();
    return;
  }
  const lm = hitLandmark(sx, sy);
  if (lm) { router.go(`/projects/${lm}`); return; }
  const lotEl = target.closest?.('[data-lot]');
  const lot = lotEl ? lotZones.find((z) => z.n === +lotEl.dataset.lot) : hitLot(sx, sy);
  if (lot) { if (selected !== 'projects') router.go('/projects'); lotToast(lot.n, lot.state); return; }
  const g = target.closest?.('[data-island]')?.dataset.island || hitIsland(sx, sy);
  if (g) { router.go('/' + g); return; }
  if (selected) router.up();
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
//  PROJECT PAGES (pages/): the router opens one; this side moves the camera and, for Monoco,
//  grows the diorama in the scene
// ======================================================================
let covered = false;
const world = {
  /** A covering page finished opening: stop rendering the world (it stays as its last frame). */
  setCovered(on) { covered = on; body.classList.toggle('covered', on); if (!on) { dirty = true; wake(); } },
  toast,
  up: () => router.up(),
  go: (p) => router.go(p),
  isDev: () => dev,
  reduced: () => reduced,
  openDiorama: (p, o) => openDiorama(p, o),
  closeDiorama: (o) => closeDiorama(o),
};
const pages = createPages(world);

/** Camera for a project page: on the landmark (or, for Monoco, framing the full-size diorama). */
function pageCam(p) {
  const e = lmEls[p.slug];
  if (!e) return landCam('projects');
  if (p.page === 'diorama' && dio) return focusOn(dio.bbFull, 0.86, 3.2, panelArea(0.46));
  const [x, y] = e.at;
  const box = [x - 34, y - 22, x + 34, y + 34];
  if (p.page === 'placeholder') {
    // r2-12: the plot and its neighbours, so the close-up shows where it sits in the town
    return focusOn([x - 80, y - 40, x + 80, y + 50], 0.8, 2.4);
  }
  return focusOn(box, 0.45, 2.4, fullArea());
}
async function openProject(p, { instant }) {
  if (selected !== 'projects') { if (!selected) prevCam = { ...cam }; markSelected('projects'); }
  closePanel();
  body.classList.add('has-panel');
  const e = lmEls[p.slug];
  labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
  if (p.page === 'diorama') prepareDiorama(p);
  const target = pageCam(p);
  const dur = instant ? 0 : 1300;
  glideTo(target, dur);
  const origin = e ? toScreen(e.at[0], e.at[1], target) : [vw / 2, vh / 2];
  await pages.open(p, { origin, instant: instant || reduced, delay: instant ? 0 : p.page === 'diorama' ? 0 : 620, keyboard: lastKeyboard });
}

// ---------- the Monoco diorama ----------
let dio = null; // { slug, s, from, to, t0, dur, bbFull, done }
function prepareDiorama(p) {
  const e = lmEls[p.slug];
  if (!gl || !e) return;
  const prop = e.r.isl.props.find((q) => q.slug === p.slug);
  const isl = islandFromDef(dioramaDef(), prop.base[0], prop.base[1]);
  const bb = gl.buildDiorama(isl, prop.base, p.name);
  const lift = prop.base[2]; // the model grows from the landmark's footing, so it sits that much higher
  dio = { slug: p.slug, s: dio?.s || 0, anim: null, bbFull: [bb[0], bb[1] - lift, bb[2], bb[3] - lift] };
}
function animDiorama(to, dur) {
  return new Promise((res) => {
    if (!dio) return res();
    if (dur <= 0 || reduced) { dio.s = to; dio.anim = null; dirty = true; wake(); return res(); }
    dio.anim = { from: dio.s, to, t0: performance.now(), dur, res };
    wake();
  });
}
function openDiorama(p, { instant }) {
  if (!dio) prepareDiorama(p);
  return animDiorama(1, instant ? 0 : 1250);
}
async function closeDiorama({ instant }) {
  if (!dio) return;
  await animDiorama(0, instant ? 0 : 750);
  if (dio && dio.s <= 0.001) { gl?.disposeDiorama(); dio = null; dirty = true; }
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
  if (p) {
    if (pages.current?.slug === p.slug) return;
    await openProject(p, { instant });
    return;
  }
  if (route.island) {
    if (selected === route.island && panel.classList.contains('open')) { glideTo(landCam(route.island), instant ? 0 : 1100); return; }
    const kb = lastKeyboard; lastKeyboard = false;
    select(route.island, { dur: instant ? 0 : selected === route.island ? 1100 : 1450, fromKeyboard: kb });
    return;
  }
  back(instant ? overview() : null, instant ? 0 : 1300);
  if (instant) glideTo(overview(), 0);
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
const SWEEP = 1350; // ms for the wavefront to cross the whole screen
let trans = null, endTimer = 0, chromeTimers = [];
let modeWaiters = [];
const SQ3 = Math.sqrt(3);

function origin() {
  const b = toggleBtn.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
}
const metric = (dx, dy) => Math.hypot(dx, dy * SQ3);
function farthest(O) { return Math.max(...[[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => metric(x - O[0], y - O[1]))); }
function reflectSwitch() {
  plate.classList.toggle('on', dev);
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
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  document.querySelectorAll('.blip').forEach((el) => el.classList.remove('blip'));
  panel.classList.remove('crt', 'crt-in');
  showPaper = true; showWire = true;
  boatDirty = true;
  dirty = true;
  wake();
  pages.setDev?.(on);
  if (reduced && !BENCH) {
    // reduced motion: a quick crossfade, no wave, no stagger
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
  tierCtl?.heavy.begin('flip');
  const O = origin(), dmax = farthest(O);
  const delayFor = (x, y) => { const [sx, sy] = toScreen(x, y); return clamp(metric(sx - O[0], sy - O[1]) / dmax, 0, 1.05) * SWEEP; };
  const css = (ms) => ms.toFixed(0) + 'ms';
  for (const l of labels) l.el.style.setProperty('--dl', css(delayFor(l.X, l.Y) + 120));
  for (const b of bobs) { const [cx, cy] = proj(b.r.isl.center[0], b.r.isl.center[1], 0); b.dl = delayFor(cx, cy) + (on ? 0 : 60); }
  body.classList.toggle('igniting', on);
  body.classList.toggle('dev', on);
  // the HTML chrome flips as the wavefront reaches it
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
  // the whole 3D side of the flip: a few uniforms (the shaders time every face and edge)
  trans = { t0: performance.now(), on, O, dmax };
  U.uFlipOn.value = on ? 1 : 0;
  U.uFlipCam.value.set(cam.x, cam.y, cam.z);
  U.uFlipGeo.value.set(O[0], O[1], dmax, SWEEP);
  U.uFlipT.value = 0;
  endTimer = later(finish, SWEEP + 1100);
}
function finish() {
  const w = modeWaiters; modeWaiters = []; w.forEach((f) => f());
  if (trans && !trans.quick) tierCtl?.heavy.end();
  trans = null;
  body.classList.remove('igniting', 'quick');
  showPaper = !dev; showWire = dev;
  U.uFlipT.value = -1; U.uWaveMode.value = 0; U.uPaperAlpha.value = 1;
  dirty = true;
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
  if (pages.current && pages.current.format !== 'diorama' && pages.current.format !== 'placeholder') return; // a covering page owns the keys
  if (e.key === '`' || e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) keyFlip(); return; }
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; applyCam(); wake(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ======================================================================
//  r2-09: a new district folds up out of the sea. Phase A: a flat card slides out of the coast;
//  phase B: it folds up into 3D, overshooting a little. One matrix per mesh per frame (the meshes
//  live in projected space, so the world-space move is conjugated by the projection, A).
// ======================================================================
const FOLD_MS = 1900;
const A_PROJ = new THREE.Matrix4().set(ISO_C, -ISO_C, 0, 0, -ISO_S, -ISO_S, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1);
const A_INV = A_PROJ.clone().invert();
const _m = new THREE.Matrix4(), _f = new THREE.Matrix4(), _t = new THREE.Matrix4();
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const backOut = (x, c = 1.35) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
function foldMatrix(isl, k) {
  const [hx, hy] = isl.hinge.p, [nx, ny] = isl.hinge.n;
  const a = clamp(k / 0.42, 0, 1), b = clamp((k - 0.3) / 0.7, 0, 1);
  const sn = 0.08 + 0.92 * easeOut(a), sz = 0.03 + 0.97 * backOut(b), e = sn - 1;
  _m.set(1 + e * nx * nx, e * nx * ny, 0, 0, e * nx * ny, 1 + e * ny * ny, 0, 0, 0, 0, sz, 0, 0, 0, 0, 1);
  const hz = isl.hinge.z || 0; // r2-12: a plot folds up from the land, a quarter from the sea
  const H = [ISO_C * (hx - hy), -ISO_S * (hx + hy) + hz, hx + hy + hz];
  _f.makeTranslation(H[0], H[1], H[2]).multiply(A_PROJ).multiply(_m).multiply(A_INV).multiply(_t.makeTranslation(-H[0], -H[1], -H[2]));
  return _f;
}
/** Pose one folding district (paper offset py, wire offset wy). Returns false once it has landed. */
function foldStep(r, now, py, wy) {
  const g = r.gl, k = window.__foldK ?? clamp((now - r.fold.t0) / r.fold.dur, 0, 1); // __foldK: hold a pose (screenshots)
  if (k >= 1) {
    r.fold = null;
    for (const m of [g.paper, g.voidM, g.lines]) m.matrixAutoUpdate = true;
    g.paper.position.y = py; g.voidM.position.y = g.lines.position.y = wy;
    lmEls[r.isl.slug]?.g.classList.remove('rising');
    dirty = true;
    return false;
  }
  const F = foldMatrix(r.isl, k);
  for (const [m, oy] of [[g.paper, py], [g.voidM, wy], [g.lines, wy]]) {
    m.matrixAutoUpdate = false;
    m.matrix.makeTranslation(0, oy, 0).multiply(F);
    m.matrixWorldNeedsUpdate = true;
  }
  return true;
}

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
  if (dio && dio.anim) {
    const a = dio.anim, p = clamp((now - a.t0) / a.dur, 0, 1);
    dio.s = a.from + (a.to - a.from) * (a.to > a.from ? 1 - Math.pow(1 - p, 3) : ease(p));
    if (p >= 1) { dio.anim = null; a.res(); }
    active = true;
  }
  if (gl) {
    U.uTime.value = t;
    if (dio) gl.setDiorama(dio.s, Math.min(1, dio.s * 1.4), dev && !trans);
    // the flip
    let ft = -1;
    if (trans && !trans.quick) {
      ft = now - trans.t0;
      U.uFlipT.value = ft;
      const p = ft / SWEEP;
      U.uWaveR.value = Math.max(0, p * trans.dmax);
      U.uWaveMode.value = trans.on ? 1 : 2;
      gl.ringMat.uniforms.uRingOpacity.value = p < 0.8 ? 1 : clamp((1.08 - p) / 0.28, 0, 1);
      gl.ringMat.uniforms.uBack.value = trans.on ? 0 : 1;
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
      const y = -(still ? 0 : Math.sin((t * Math.PI * 2) / b.period + b.phase) * b.amp) - b.lift;
      b.y = y;
      let lift16;
      if (ft >= 0) lift16 = trans.on ? 16 * bez(clamp((ft - b.dl) / 760, 0, 1), 0.4, 0, 0.2, 1) : 16 * (1 - bez(clamp((ft - b.dl) / 700, 0, 1), 0.2, 0.9, 0.3, 1));
      else lift16 = dev ? 16 : 0;
      const g = b.r.gl;
      if (b.r.fold) { if (foldStep(b.r, now, -y + lift16, -y)) active = true; }
      else {
        g.paper.position.y = -y + lift16;
        g.voidM.position.y = g.lines.position.y = -y;
      }
      if (b.i < MAX_ISL) { gl.offPaper[b.i] = -y + lift16; gl.offWire[b.i] = -y; }
    }
    // the paper sea's two drifting wave tiles
    gl.seaMat.uniforms.uOffA.value.set((t * 5.2) % 240, (t * 3) % 140);
    gl.seaMat.uniforms.uOffB.value.set((-t * 3.4) % 330, (t * 1.4) % 190);
    // the sonar pulse on the dev floor, every 8 s from the Projects node
    const pu = gl.floorMat.uniforms.uPulse.value;
    pu.set(pulseAt[0], pulseAt[1], ((t % 8) / 8) * 1500 + 1, still || !showWire ? 0 : 1);
    // the boat circles the Projects island (parked in the lite tier)
    if (!still || boatDirty) {
      const th = t * ((Math.PI * 2) / 150) + 1.2;
      const x = ring[0] + Math.cos(th) * ringR, y = ring[1] + Math.sin(th) * ringR;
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
      gl.render({ showPaper, showWire, ring: !!(trans && !trans.quick && gl.ringMat.uniforms.uRingOpacity.value > 0) });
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
  return selected ? landCam(selected) : overview();
}
addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  if (gl) gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL);
  if ((vw < 760 && vh > vw) !== portrait) { build(); if (dio) prepareDiorama(findProject(dio.slug)); }
  Object.assign(cam, restCam());
  anim = null; applyCam();
  if (covered && gl) gl.render({ showPaper, showWire, ring: false }); // a resize clears the canvas
  wake();
});

/** Rebuild after the project list changed (debug panel). The camera reframes the island. */
let knownSlugs = new Set(projectList().map((p) => p.slug));
function rebuildProjects() {
  const beforeQ = new Set(R.filter((r) => r.isl.quarter != null).map((r) => r.isl.quarter));
  const before = knownSlugs;
  knownSlugs = new Set(projectList().map((p) => p.slug));
  build();
  // r2-12: a project that wasn't in the list before folds up on its plot; a quarter that wasn't
  // there before is reclaimed first (it rises out of the sea), then the plot on it folds up
  if (!reduced) {
    const now = performance.now();
    let delay = 550;
    for (const r of R) if (r.isl.quarter != null && !beforeQ.has(r.isl.quarter)) {
      r.fold = { t0: now + delay * SLOW, dur: FOLD_MS * 1.15 * SLOW };
      delay += FOLD_MS * 0.8;
    }
    for (const r of R) if (r.isl.onLand && r.isl.slug && !before.has(r.isl.slug)) {
      r.fold = { t0: now + delay * SLOW, dur: FOLD_MS * SLOW }; // ?slow=N slows it down
      lmEls[r.isl.slug]?.g.classList.add('rising');
    }
  }
  if (dio) prepareDiorama(findProject(dio.slug));
  const r = router.parse();
  if (r.project && !findProject(r.project)) { router.go('/projects', { replace: true }); return; }
  if (selected === 'projects' && !pages.current) { fillPanel('projects'); glideTo(landCam('projects'), 900); }
  else applyCam();
  wake();
}

// ---------- boot ----------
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
    if (dio && gl) { const s = dio.s; prepareDiorama(findProject(dio.slug)); dio.s = s; }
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

/** Debug: draw calls and triangles of the current view (window.__glInfo()). */
window.__glInfo = () => {
  if (!gl) return null;
  const info = gl.measure({ showPaper, showWire, ring: false });
  const inst = R.reduce((a, r) => a + r.gl.lines.geometry.instanceCount, 0);
  const tris = R.reduce((a, r) => a + r.gl.paper.geometry.attributes.position.count / 3, 0);
  return { mode: dev ? 'dev' : 'paper', tier: liteTier ? 'lite' : 'full', msaa: gl.antialias, renders, looping, covered, ...info, lineInstances: inst, paperTriangles: tris, textureMB: +(gl.textureBytes() / 1048576).toFixed(1), islands: R.length, dpr: U.uDpr.value };
};

/** Tests (r2-12): put the camera on a lot (its number) at a zoom, or anywhere: __look({ x, y, z }). */
window.__look = (o, zoom = 2.4) => {
  if (typeof o === 'number') { const z = lotZones.find((q) => q.n === o) || zones.find((q) => lmEls[q.slug]?.lm.lot === o); if (!z) return null; const n = z.poly.length; o = { x: z.poly.reduce((a, p) => a + p[0], 0) / n, y: z.poly.reduce((a, p) => a + p[1], 0) / n, z: zoom }; }
  anim = null; Object.assign(cam, o); applyCam(); wake(); return { ...cam };
};
/** Tests: the screen point of a district's ground (the middle of its tap zone). */
window.__zoneAt = (slug) => {
  const z = zones.find((q) => q.slug === slug);
  if (!z) return null;
  const n = z.poly.length, c = z.poly.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  return toScreen(c[0], c[1] + (bobs[R.indexOf(z.r)]?.y || 0));
};

// ?debug: the add/remove-project control (loaded only when asked for)
if (bench.mode === 'debug') {
  import('./debug.js').then(({ mountDebug }) => {
    debugApi = mountDebug({
      onChange: rebuildProjects,
      tier: () => ({ ...tierCtl.status(), live: liteTier ? 'lite' : 'full', msaa: gl?.antialias, dpr: U.uDpr.value }),
      go: (p) => router.go(p),
    });
  });
}

registerScene({
  name: 'r2-12-island-plots',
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
