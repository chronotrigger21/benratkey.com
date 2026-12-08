import { buildWorld, paperBoat } from './geometry.js';
import { renderIsland, paperDefs, meshSVG } from './render-paper.js';
import { proj, hull, shadowOf, path2 } from './iso.js';
import { WATER } from './palette.js';
import { CONTENT, ORDER } from './content.js';

const svg = document.getElementById('sea');
const panel = document.getElementById('panel');
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mq.matches;

// ---------- build the scene ----------
const NS = 'http://www.w3.org/2000/svg';
let vw = innerWidth, vh = innerHeight;
let R, W, camG, fxG, islandsG, labelsG, waveA, waveB, bobs, beams, ring, portrait = null;
let lmEls = {};
const labels = [];
let lastZ = -1, boatSlot = -1;
let selected = null, prevCam = null, openTimer = 0, hovered = null;
const ripples = [];

function build() {
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait);
  const defs = [];
  R = world.islands.map((isl) => ({ isl, ...renderIsland(isl, defs) }));
  R.sort((a, b) => a.isl.center[0] + a.isl.center[1] - (b.isl.center[0] + b.isl.center[1]));
  W = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of R) { W[0] = Math.min(W[0], r.bbox[0]); W[1] = Math.min(W[1], r.bbox[1]); W[2] = Math.max(W[2], r.bbox[2]); W[3] = Math.max(W[3], r.bbox[3] + 30); }

  const attr = (r) => (r.isl.deco ? '' : ` data-island="${r.isl.group}"`);
  svg.innerHTML = `<defs>${paperDefs()}${defs.join('')}</defs>
<g id="cam">
  <rect x="-6000" y="-6000" width="12000" height="12000" fill="${WATER.base}"/>
  <rect x="-6000" y="-6000" width="12000" height="12000" fill="url(#waveA)"/>
  <rect x="-6000" y="-6000" width="12000" height="12000" fill="url(#waveB)"/>
  <g id="water">${R.map((r) => `<g${attr(r)}>${r.water}</g>`).join('')}</g>
  <g id="fx"></g>
  <g id="islands">${R.map((r) => `<g class="island"${attr(r)} id="isl-${r.isl.id}"><g class="bob">${r.body}</g></g>`).join('')}</g>
  <g id="labels"></g>
</g>`;
  camG = svg.querySelector('#cam');
  fxG = svg.querySelector('#fx');
  islandsG = svg.querySelector('#islands');
  labelsG = svg.querySelector('#labels');
  waveA = svg.querySelector('#waveA'); waveB = svg.querySelector('#waveB');
  bobs = R.map((r, i) => ({ r, el: svg.querySelector(`#isl-${r.isl.id} > .bob`), phase: i * 1.7 + r.isl.r * 0.01, period: 6.5 + (i % 3) * 0.9, lift: 0, y: null }));
  beams = [...svg.querySelectorAll('.beam')];
  ring = R.find((r) => r.isl.id === 'projects').isl.center;
  boatSlot = -1; lastZ = -1;
  ripples.length = 0;
  lastFrame = 0;

  labels.length = 0; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    mkLabel(labelsG, r.labelAt[0], r.labelAt[1], 'label', r.isl.group, r.isl.sub ? [r.isl.name, r.isl.sub] : [r.isl.name]);
  }
  for (const r of R) for (const lm of r.landmarks) lmEls[lm.label] = { g: mkLabel(labelsG, lm.at[0], lm.at[1], 'lm', r.isl.group, [lm.label]), at: lm.at };
  layoutLabels();
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
}

// ---------- labels ----------
function mkLabel(parent, X, Y, cls, group, lines) {
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', cls);
  if (group) g.dataset.island = group;
  g.innerHTML = `<rect class="sh"/><rect class="card"/>` + lines.map((t, i) => `<text class="t${i}">${t}</text>`).join('');
  parent.appendChild(g);
  labels.push({ g, X, Y, lines: lines.length, cls });
  return g;
}
function layoutLabels() {
  for (const l of labels) {
    const texts = [...l.g.querySelectorAll('text')];
    const w = Math.max(...texts.map((t) => t.getComputedTextLength())) + (l.cls === 'lm' ? 12 : 22);
    const big = l.cls === 'label';
    const h = big ? (l.lines > 1 ? 40 : 26) : 17;
    const y0 = big ? 0 : -h - 12;
    texts.forEach((t, i) => { t.setAttribute('x', 0); t.setAttribute('y', big ? (i === 0 ? 17 : 32) : y0 + 12); });
    for (const [sel, dx, dy] of [['.sh', 1.5, 2.5], ['.card', 0, 0]]) {
      const rc = l.g.querySelector(sel);
      rc.setAttribute('x', -w / 2 + dx); rc.setAttribute('y', y0 + dy); rc.setAttribute('width', w); rc.setAttribute('height', h); rc.setAttribute('rx', 2);
    }
    if (!big && !l.g.querySelector('line')) {
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', 0); ln.setAttribute('y1', 0); ln.setAttribute('x2', 0); ln.setAttribute('y2', -12);
      l.g.prepend(ln);
    }
  }
}
document.fonts.ready.then(layoutLabels);

// ---------- camera ----------
const cam = { x: 0, y: 0, z: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phone = () => vw < 760;

function applyCam() {
  cam.z = clamp(cam.z, 0.28, 3.2);
  cam.x = clamp(cam.x, W[0] - 150, W[2] + 150);
  cam.y = clamp(cam.y, W[1] - 150, W[3] + 150);
  camG.setAttribute('transform', `translate(${vw / 2} ${vh / 2}) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`);
  if (Math.abs(cam.z - lastZ) > 1e-4) {
    lastZ = cam.z;
    const s = 1 / cam.z;
    for (const l of labels) l.g.setAttribute('transform', `translate(${l.X} ${l.Y}) scale(${s})`);
    svg.classList.toggle('near', cam.z >= 1.15);
  }
}
const toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];

function overview() {
  // leave room for the name slip (top) and the chart strip (bottom) on phones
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
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function glideTo(t, dur = 1400) {
  if (reduced) {
    svg.classList.remove('cut'); void svg.getBBox(); svg.classList.add('cut');
    Object.assign(cam, t); applyCam(); anim = null; return;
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
  if (p >= 1) anim = null;
}

// ---------- panel ----------
const $ = (s) => panel.querySelector(s);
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
  $('.status').textContent = '';
}
function openPanel() {
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  document.body.classList.add('has-panel');
}
function closePanel() {
  clearTimeout(openTimer);
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('has-panel');
}
function select(group, fromKeyboard = false) {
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
    if (fromKeyboard) $('.close').focus({ preventScroll: true });
  };
  glideTo(focusOn(groupBox(group)), 1450);
  if (reduced) go(); else openTimer = setTimeout(go, 750);
}
function back() {
  if (!selected) return;
  closePanel();
  selected = null;
  for (const b of bobs) b.r.sel = false;
  document.querySelectorAll('.chart button').forEach((b) => b.classList.remove('on'));
  glideTo(prevCam || overview(), 1300);
}
panel.addEventListener('click', (e) => {
  const it = e.target.closest('.item');
  if (it) {
    const c = CONTENT[selected], item = c.items[+it.dataset.i];
    panel.querySelectorAll('.item').forEach((b) => b.classList.toggle('on', b === it));
    if (item.lm && lmEls[item.lm]) {
      const { at, g } = lmEls[item.lm];
      glideTo(focusOn([at[0] - 40, at[1] - 20, at[0] + 40, at[1] + 50], 0.6, 2.6), 1200);
      labelsG.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
      g.classList.add('hi');
      $('.status').textContent = `${item.name}: its own page comes later. Flying you to its landmark.`;
    } else {
      $('.status').textContent = `${item.name}: placeholder, this sketch is the home page only.`;
    }
    return;
  }
  if (e.target.closest('.visit')) { e.preventDefault(); $('.status').textContent = `${CONTENT[selected].title}: the full page is not part of this sketch.`; }
  if (e.target.closest('.close, .back')) back();
});

// ---------- chart (legend) ----------
const chart = document.querySelector('.chart ul');
chart.innerHTML = ORDER.map((g) => `<li><button data-go="${g}"><i></i>${CONTENT[g].title}</button></li>`).join('');
chart.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.go, e.detail === 0); });
document.querySelector('.compass').addEventListener('click', () => { if (selected) back(); else glideTo(overview(), 1200); });

// ---------- pointer: drag, pinch, wheel, tap ----------
const pointers = new Map();
let drag = null, pinch = null;
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
svg.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, target: e.target };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], m = mid(a, b);
    pinch = { d: dist(a, b), z: cam.z, w: toWorld(m.x, m.y) };
    if (drag) drag.moved = true;
    anim = null;
  }
});
svg.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) { if (e.pointerType === 'mouse') setHover(e.target.closest('[data-island]')?.dataset.island || null); return; }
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
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; svg.setPointerCapture(e.pointerId); svg.classList.add('dragging'); anim = null; setHover(null); }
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
    svg.classList.remove('dragging');
  }
}
svg.addEventListener('pointerup', endPointer);
svg.addEventListener('pointercancel', endPointer);
svg.addEventListener('wheel', (e) => {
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
  const g = target.closest?.('[data-island]');
  if (g) { select(g.dataset.island); return; }
  ripple(...toWorld(sx, sy));
  if (selected) back();
}
function setHover(g) {
  if (g === hovered) return;
  hovered = g;
  svg.classList.toggle('over', !!g);
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { back(); return; }
  if (e.target.closest && e.target.closest('input, textarea')) return;
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; applyCam(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ---------- ambient: water, bob, boat, beam, ripples ----------
function ripple(x, y) {
  if (reduced) return;
  const el = document.createElementNS(NS, 'ellipse');
  el.setAttribute('class', 'ripple');
  fxG.appendChild(el);
  ripples.push({ el, x, y, t0: performance.now() });
}
const boatG = document.createElementNS(NS, 'g');
boatG.setAttribute('class', 'boat');
function drawBoat(t) {
  const th = t * ((Math.PI * 2) / 150) + 1.2;
  const x = ring[0] + Math.cos(th) * 232, y = ring[1] + Math.sin(th) * 232;
  const z = reduced ? 0 : Math.sin(t * 1.6) * 0.5;
  const meshes = paperBoat(x, y, z, th + Math.PI / 2, 1);
  const verts = meshes.flatMap((m) => m.faces.flatMap((f) => f.p));
  boatG.innerHTML = `<path d="${path2(hull(verts.map((v) => shadowOf(v, 0))))}" fill="${WATER.shadow}" opacity=".25" filter="url(#blurS)"/>` +
    `<ellipse cx="${proj(x, y)[0]}" cy="${proj(x, y)[1]}" rx="15" ry="7" fill="${WATER.foam}" opacity=".35"/>` +
    meshes.map((m) => meshSVG(m, false)).join('');
  const d = x + y;
  let slot = R.findIndex((r) => r.isl.center[0] + r.isl.center[1] > d);
  if (slot < 0) slot = R.length;
  if (slot !== boatSlot) {
    boatSlot = slot;
    islandsG.insertBefore(boatG, slot < R.length ? svg.querySelector(`#isl-${R[slot].isl.id}`) : null);
  }
}

let t0 = performance.now(), frozenT = 0, lastFrame = 0;
function frame(now) {
  const t = reduced ? frozenT : (now - t0) / 1000;
  stepAnim(now);
  for (const b of bobs) {
    const target = b.r.isl.group === hovered ? 3.5 : b.r.sel ? 2 : 0;
    b.lift = reduced ? target : b.lift + (target - b.lift) * 0.12;
    const y = -(reduced ? 0 : Math.sin((t * Math.PI * 2) / b.period + b.phase) * 1.4) - b.lift;
    if (b.y === null || Math.abs(y - b.y) > 0.02) { b.y = y; b.el.setAttribute('transform', `translate(0 ${y.toFixed(2)})`); }
  }
  if (!reduced || lastFrame === 0) {
    waveA.setAttribute('patternTransform', `translate(${((t * 5.2) % 240).toFixed(2)} ${((t * 3) % 140).toFixed(2)})`);
    waveB.setAttribute('patternTransform', `translate(${((-t * 3.4) % 330).toFixed(2)} ${((t * 1.4) % 190).toFixed(2)})`);
    if (now - lastFrame > 30 || lastFrame === 0) { drawBoat(t); lastFrame = now; }
    for (const el of beams) {
      const x = +el.dataset.x, y = +el.dataset.y, z = +el.dataset.z, a = t * 0.55, L = 170;
      const p = [[x, y, z], [x + Math.cos(a - 0.1) * L, y + Math.sin(a - 0.1) * L, z], [x + Math.cos(a + 0.1) * L, y + Math.sin(a + 0.1) * L, z]].map((q) => proj(...q));
      el.setAttribute('d', `M${p[0]}L${p[1]}L${p[2]}Z`);
    }
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i], age = (now - rp.t0) / 1500;
    if (age >= 1) { rp.el.remove(); ripples.splice(i, 1); continue; }
    const r = 5 + age * 34, [X, Y] = proj(rp.x, rp.y);
    rp.el.setAttribute('cx', X); rp.el.setAttribute('cy', Y);
    rp.el.setAttribute('rx', r * 1.22); rp.el.setAttribute('ry', r * 0.707);
    rp.el.setAttribute('opacity', ((1 - age) * 0.8).toFixed(2));
  }
  requestAnimationFrame(frame);
}

mq.addEventListener('change', () => { reduced = mq.matches; frozenT = 0; lastFrame = 0; document.body.classList.toggle('reduced', reduced); });
document.body.classList.toggle('reduced', reduced);

addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  if ((vw < 760 && vh > vw) !== portrait) build();
  Object.assign(cam, selected ? focusOn(groupBox(selected)) : overview());
  anim = null; lastZ = -1; applyCam();
});

build();
Object.assign(cam, overview());
applyCam();
requestAnimationFrame(frame);
