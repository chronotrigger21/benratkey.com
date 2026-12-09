// r2-bench-webgl: r1-03's papercraft archipelago and its paper-to-dev flip, drawn with WebGL
// (three.js r187). The HTML chrome (slip, chart, compass, switch plate, panel) and the camera,
// panel and switch logic are r1-03's (via r2-bench-baseline); only the scene drawing is new.
import { buildWorld, paperBoat } from './geometry.js';
import { proj } from './iso.js';
import { CONTENT, ORDER } from './content.js';
import * as sound from './sound.js';
import { GL, U, MAX_ISL } from './gl.js';
import { P3 } from './build.js';
import { registerScene, bench } from '../../_shared/bench/bench.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('gl');
const labelsEl = document.getElementById('labels');
const panel = document.getElementById('panel');
const body = document.body;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mq.matches;
let liteTier = bench.tier === 'lite';
let still = reduced || liteTier; // freezes ambient motion (bob, waves, boat, beam, pulse, lamp loops)
const DPR_FULL = 2, DPR_LITE = 1.5;
const GLOW = 2.2; // r1-03's lineGlow blur (user units, so it scales with zoom)

// ---------- mode state ----------
const KEY = 'r2-bench-webgl-mode';
let dev = false;
if (!bench.mode || bench.mode === 'debug') { try { dev = localStorage.getItem(KEY) === 'dev'; } catch (e) { /* private mode */ } }
let showPaper = !dev, showWire = dev;

// ---------- WebGL ----------
let gl = null;
try {
  gl = new GL(canvas, { dprCap: liteTier ? DPR_LITE : DPR_FULL });
} catch (e) {
  const p = document.createElement('p');
  p.className = 'gl-fail';
  p.textContent = 'This bench page needs WebGL 2, which this browser could not start.';
  body.appendChild(p);
}
let dirty = true;
if (gl) gl.onRestore = () => { dirty = true; };

// ---------- build the scene ----------
let vw = innerWidth, vh = innerHeight;
let R = [], W, bobs = [], portrait = null, pulseAt = [0, 0], ring = [0, 0];
let lmEls = {};
const labels = [];
let selected = null, prevCam = null, openTimer = 0, hovered = null;
const fmt = (n) => n.toLocaleString('en-US');
const coords = (isl) => `[${Math.round(isl.center[0] / 10)}, ${Math.round(isl.center[1] / 10)}, ${Math.round(isl.height)}]`;

function build() {
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait);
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
  bobs = R.map((r, i) => ({ r, i, phase: i * 1.7 + r.isl.r * 0.01, period: 6.5 + (i % 3) * 0.9, lift: 0, dl: 0 }));
  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  boatDirty = true;

  labelsEl.innerHTML = '';
  labels.length = 0; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    const c = CONTENT[r.isl.group];
    const faces = R.filter((q) => q.isl.group === r.isl.group).reduce((a, q) => a + q.faceCount, 0);
    mkLabel(r.labelAt[0], r.labelAt[1], 'label', r.isl.group,
      r.isl.sub ? [r.isl.name, r.isl.sub] : [r.isl.name],
      [`${r.isl.name.toUpperCase()} · ${coords(r.isl)}`, ...(r.isl.sub ? [r.isl.sub.toUpperCase()] : []), `NODE ${c.node} · ${fmt(faces)} FACES`]);
  }
  for (const r of R) {
    const c = CONTENT[r.isl.group];
    (r.landmarks || []).forEach((lm, i) => {
      lmEls[lm.label] = { g: mkLabel(lm.at[0], lm.at[1], 'lm', r.isl.group, [lm.label], [`${lm.label.toUpperCase()} · ${c.node}.${String(i + 1).padStart(2, '0')}`]), at: lm.at };
    });
  }
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
  paintIslandStates();
  dirty = true;
}

// ---------- labels: an HTML card and a dev readout per island, crossfaded per mode ----------
function mkLabel(X, Y, cls, group, lines, devLines) {
  const el = document.createElement('div');
  el.className = cls;
  el.dataset.island = group;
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

// ---------- camera (r1-03's, in projected units) ----------
const cam = { x: 0, y: 0, z: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phone = () => vw < 760;
let lastNear = null;
function applyCam() {
  cam.z = clamp(cam.z, 0.28, 3.2);
  cam.x = clamp(cam.x, W[0] - 150, W[2] + 150);
  cam.y = clamp(cam.y, W[1] - 150, W[3] + 150);
  if (gl) gl.setCamera(cam, vw, vh);
  placeLabels();
  const near = cam.z >= 1.15;
  if (near !== lastNear) { lastNear = near; labelsEl.classList.toggle('near', near); }
  dirty = true;
}
const toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];
const toScreen = (x, y) => [(x - cam.x) * cam.z + vw / 2, (y - cam.y) * cam.z + vh / 2];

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
  if (dur <= 0) { Object.assign(cam, t); applyCam(); anim = null; settleGlide(); return; }
  if (reduced) {
    stage.classList.remove('cut'); void stage.offsetWidth; stage.classList.add('cut');
    Object.assign(cam, t); applyCam(); anim = null; settleGlide(); return;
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
  if (p >= 1) { anim = null; settleGlide(); }
}

// ---------- panel: a paper card on the surface, an inspector underneath (r1-03) ----------
const $ = (s) => panel.querySelector(s);
const $$ = (s) => panel.querySelectorAll(s);
function groupStats(group) {
  const rs = R.filter((r) => r.isl.group === group);
  const main = rs.find((r) => r.isl.name) || rs[0];
  const faces = rs.reduce((a, r) => a + r.faceCount, 0);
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
function paintIslandStates() {
  for (const b of bobs) {
    const lm = b.r.gl?.lm;
    if (!lm) continue;
    lm.uniforms.uSel.value = b.r.sel ? 1 : 0;
    lm.uniforms.uHov.value = hovered && b.r.isl.group === hovered ? 1 : 0;
  }
  dirty = true;
}
function select(group, fromKeyboard = false, dur = 1450) {
  if (!CONTENT[group]) return;
  if (selected === group) { glideTo(focusOn(groupBox(group))); return; }
  if (!selected) prevCam = { ...cam };
  closePanel();
  selected = group;
  for (const b of bobs) b.r.sel = b.r.isl.group === group;
  paintIslandStates();
  document.querySelectorAll('.chart button').forEach((b) => b.classList.toggle('on', b.dataset.go === group));
  const go = () => {
    fillPanel(group);
    openPanel();
    if (fromKeyboard) $(panelDev() ? '.t-x' : '.head .close').focus({ preventScroll: true });
  };
  glideTo(focusOn(groupBox(group)), dur);
  if (reduced) go(); else openTimer = setTimeout(go, 750);
}
function back(to = null, dur = 1300) {
  if (!selected) return;
  closePanel();
  selected = null;
  for (const b of bobs) b.r.sel = false;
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

// ---------- chart (legend) and compass ----------
const chart = document.querySelector('.chart ul');
chart.innerHTML = ORDER.map((g) => `<li><button data-go="${g}"><i></i><span>${CONTENT[g].title}</span><em class="dv-only">${CONTENT[g].node}</em></button></li>`).join('');
chart.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.go, e.detail === 0); });
document.querySelector('.compass').addEventListener('click', () => { if (selected) back(); else glideTo(overview(), 1200); });

// ---------- hit testing: one projected hull per island (no raycasting) ----------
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
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); anim = null; setHover(null); }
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
  anim = null;
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
  const w = toWorld(e.clientX, e.clientY);
  cam.z = clamp(cam.z * k, 0.28, 3.2);
  cam.x = w[0] - (e.clientX - vw / 2) / cam.z;
  cam.y = w[1] - (e.clientY - vh / 2) / cam.z;
  applyCam();
}, { passive: false });
function tap(target, sx, sy) {
  const g = target.closest?.('[data-island]')?.dataset.island || hitIsland(sx, sy);
  if (g) { select(g); return; }
  if (selected) back();
}
function setHover(g) {
  if (g === hovered) return;
  hovered = g;
  stage.classList.toggle('over', !!g);
  paintIslandStates();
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

/** Flip modes. user=true means a person did it (sound + remember). */
function setMode(on, user = true) {
  if (on === dev && trans) return;
  dev = on;
  if (bench.mode !== 'bench') { try { localStorage.setItem(KEY, on ? 'dev' : 'paper'); } catch (e) { /* ignore */ } }
  reflectSwitch();
  if (user) sound.flip(on);
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  document.querySelectorAll('.blip').forEach((el) => el.classList.remove('blip'));
  panel.classList.remove('crt', 'crt-in');
  showPaper = true; showWire = true;
  boatDirty = true;
  dirty = true;
  if (reduced && bench.mode !== 'bench') {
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
  if (e.key === '`' || e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) keyFlip(); return; }
  if (e.key === 'Escape') { back(); return; }
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; applyCam(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ======================================================================
//  the frame loop: O(islands) of JavaScript, then at most 5 render() calls
// ======================================================================
let t0 = performance.now(), frozenT = 0, boatDirty = true;
let firstFrame = null, renders = 0;
const firstDrawn = new Promise((r) => { firstFrame = r; });

function frame(now) {
  const t = still ? frozenT : (now - t0) / 1000;
  stepAnim(now);
  let active = !!anim || !!trans || !still;
  if (gl) {
    U.uTime.value = t;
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
      const y = -(still ? 0 : Math.sin((t * Math.PI * 2) / b.period + b.phase) * 1.4) - b.lift;
      b.y = y;
      let lift16;
      if (ft >= 0) lift16 = trans.on ? 16 * bez(clamp((ft - b.dl) / 760, 0, 1), 0.4, 0, 0.2, 1) : 16 * (1 - bez(clamp((ft - b.dl) / 700, 0, 1), 0.2, 0.9, 0.3, 1));
      else lift16 = dev ? 16 : 0;
      const g = b.r.gl;
      g.paper.position.y = -y + lift16;
      g.voidM.position.y = g.lines.position.y = -y;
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
      const x = ring[0] + Math.cos(th) * 232, y = ring[1] + Math.sin(th) * 232;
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
  requestAnimationFrame(frame);
}

mq.addEventListener('change', () => { reduced = mq.matches; still = reduced || liteTier; frozenT = 0; boatDirty = true; dirty = true; body.classList.toggle('reduced', reduced); body.classList.toggle('still', still); });
body.classList.toggle('reduced', reduced);
body.classList.toggle('still', still);
body.classList.toggle('lite', liteTier);

addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  if (gl) gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL);
  if ((vw < 760 && vh > vw) !== portrait) build();
  Object.assign(cam, selected ? focusOn(groupBox(selected)) : overview());
  anim = null; applyCam();
});

// ---------- boot ----------
if (gl) { gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL); U.uGlow.value = liteTier ? 0 : GLOW; }
build();
Object.assign(cam, overview());
applyCam();
body.classList.toggle('dev', dev);
body.classList.toggle('dvbg', dev);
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
  body.classList.toggle('lite', liteTier);
  body.classList.toggle('still', still);
  if (still && !was) { frozenT = (performance.now() - t0) / 1000; boatDirty = true; }
  if (!still && was) t0 = performance.now() - frozenT * 1000;
  if (gl) { gl.resize(vw, vh, liteTier ? DPR_LITE : DPR_FULL); U.uGlow.value = liteTier ? 0 : GLOW; gl.setCamera(cam, vw, vh); }
  dirty = true;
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
  boatDirty = true; dirty = true;
}
const sceneReady = gl
  ? document.fonts.ready.then(() => firstDrawn).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  : Promise.reject(new Error('WebGL 2 is not available in this browser'));
sceneReady.catch(() => {});

/** Debug: draw calls and triangles of the current view (window.__glInfo()). */
window.__glInfo = () => {
  if (!gl) return null;
  const info = gl.measure({ showPaper, showWire, ring: false });
  const inst = R.reduce((a, r) => a + r.gl.lines.geometry.instanceCount, 0);
  const tris = R.reduce((a, r) => a + r.gl.paper.geometry.attributes.position.count / 3, 0);
  return { mode: dev ? 'dev' : 'paper', tier: liteTier ? 'lite' : 'full', renders, ...info, lineInstances: inst, paperTriangles: tris, textureMB: +(gl.textureBytes() / 1048576).toFixed(1), islands: R.length, dpr: U.uDpr.value };
};

registerScene({
  name: 'r2-bench-webgl',
  renderer: 'webgl',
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
    settleGlide();
    return Promise.resolve();
  },
});
