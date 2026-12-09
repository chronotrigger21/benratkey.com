import { buildWorld, paperBoat } from './geometry.js';
import { renderIsland, paperDefs, meshSVG } from './render-paper.js';
import { renderIslandWire, wireDefs, meshWire, GRID, gridTile } from './render-wire.js';
import { proj, hull, shadowOf, path2 } from './iso.js';
import { WATER } from './palette.js';
import { CONTENT, ORDER } from './content.js';
import * as sound from './sound.js';
// r2-bench-baseline: the shared bench harness (scene API, frame meter, auto lighter tier)
import { registerScene, bench } from '../../_shared/bench/bench.js';

const svg = document.getElementById('sea');
const panel = document.getElementById('panel');
const body = document.body;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = mq.matches;
// lighter tier: r1-03's own cheap switches only (glow off via .lite, ambient motion frozen like
// reduced motion does) — glides and the paper/dev transition stay exactly as in r1-03.
let liteTier = bench.tier === 'lite';
let still = reduced || liteTier; // freezes ambient motion (bob, waves, boat, beam, pulse, CSS loops)

// ---------- mode state ----------
const KEY = 'r2-bench-baseline-mode';
let dev = false;
// the bench always starts in paper mode and never touches the remembered mode
if (!bench.mode || bench.mode === 'debug') { try { dev = localStorage.getItem(KEY) === 'dev'; } catch (e) { /* private mode */ } }
let xray = false; // X toggles hidden-line <-> see-through (hidden-line won, see notes.md)

// ---------- build the scene ----------
const NS = 'http://www.w3.org/2000/svg';
let vw = innerWidth, vh = innerHeight;
let R, W, camG, fxG, islandsG, wireG, labelsG, waveA, waveB, bobs, beams, ring, pulseAt, portrait = null;
const floor = document.getElementById('floor'), floorHot = document.getElementById('floorHot');
floor.style.backgroundImage = gridTile(false);
floorHot.style.backgroundImage = gridTile(true);
let lmEls = {};
const labels = [];
let lastZ = -1, boatSlot = -1, boatSlotW = -1;
let selected = null, prevCam = null, openTimer = 0, hovered = null;
let animP = null, animW = null; // cached element centres for the staggered transition
const ripples = [];
const SQ3 = Math.sqrt(3);

const fmt = (n) => n.toLocaleString('en-US');
const coords = (isl) => `[${Math.round(isl.center[0] / 10)}, ${Math.round(isl.center[1] / 10)}, ${Math.round(isl.height)}]`;

function build() {
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait);
  const defs = [];
  R = world.islands.map((isl) => ({ isl, ...renderIsland(isl, defs), wire: renderIslandWire(isl, xray) }));
  R.sort((a, b) => a.isl.center[0] + a.isl.center[1] - (b.isl.center[0] + b.isl.center[1]));
  W = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of R) { W[0] = Math.min(W[0], r.bbox[0]); W[1] = Math.min(W[1], r.bbox[1]); W[2] = Math.max(W[2], r.bbox[2]); W[3] = Math.max(W[3], r.bbox[3] + 30); }

  const attr = (r) => (r.isl.deco ? '' : ` data-island="${r.isl.group}"`);
  const SEA = `x="-6000" y="-6000" width="12000" height="12000"`;
  svg.innerHTML = `<defs>${paperDefs()}${wireDefs()}${defs.join('')}</defs>
<g id="cam">
  <g id="paperSea">
    <rect ${SEA} fill="${WATER.base}"/>
    <rect ${SEA} fill="url(#waveA)"/>
    <rect ${SEA} fill="url(#waveB)"/>
    <g id="water">${R.map((r) => `<g${attr(r)}>${r.water}</g>`).join('')}</g>
  </g>
  <g id="fx"></g>
  <g id="wire">${R.map((r) => `<g class="island${r.isl.deco ? ' deco' : ''}"${attr(r)} id="wsl-${r.isl.id}"><g class="bob">${r.wire.body}</g></g>`).join('')}</g>
  <g id="islands">${R.map((r) => `<g class="island"${attr(r)} id="isl-${r.isl.id}"><g class="bob">${r.body}</g></g>`).join('')}</g>
  <g id="labels"></g>
</g>`;
  camG = svg.querySelector('#cam');
  fxG = svg.querySelector('#fx');
  islandsG = svg.querySelector('#islands');
  wireG = svg.querySelector('#wire');
  labelsG = svg.querySelector('#labels');
  waveA = svg.querySelector('#waveA'); waveB = svg.querySelector('#waveB');
  bobs = R.map((r, i) => ({
    r, el: svg.querySelector(`#isl-${r.isl.id} > .bob`), wel: svg.querySelector(`#wsl-${r.isl.id} > .bob`),
    wg: svg.querySelector(`#wsl-${r.isl.id}`), phase: i * 1.7 + r.isl.r * 0.01, period: 6.5 + (i % 3) * 0.9, lift: 0, y: null,
  }));
  beams = [...svg.querySelectorAll('.beam')];
  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  boatSlot = -1; boatSlotW = -1; lastZ = -1;
  ripples.length = 0;
  lastFrame = 0;
  animP = animW = null;

  for (const el of svg.querySelectorAll('#islands .bob > *')) el.classList.add('f');

  labels.length = 0; lmEls = {};
  for (const r of R) {
    if (r.isl.deco || !r.isl.name) continue;
    const c = CONTENT[r.isl.group];
    const faces = R.filter((q) => q.isl.group === r.isl.group).reduce((a, q) => a + q.wire.faces, 0);
    mkLabel(labelsG, r.labelAt[0], r.labelAt[1], 'label', r.isl.group,
      r.isl.sub ? [r.isl.name, r.isl.sub] : [r.isl.name],
      [`${r.isl.name.toUpperCase()} · ${coords(r.isl)}`, ...(r.isl.sub ? [r.isl.sub.toUpperCase()] : []), `NODE ${c.node} · ${fmt(faces)} FACES`]);
  }
  for (const r of R) {
    const c = CONTENT[r.isl.group];
    r.landmarks.forEach((lm, i) => {
      lmEls[lm.label] = { g: mkLabel(labelsG, lm.at[0], lm.at[1], 'lm', r.isl.group, [lm.label], [`${lm.label.toUpperCase()} · ${c.node}.${String(i + 1).padStart(2, '0')}`]), at: lm.at };
    });
  }
  layoutLabels();
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
  paintIslandStates();
}

// ---------- labels: a paper card and a dev readout, crossfaded per mode ----------
function mkLabel(parent, X, Y, cls, group, lines, devLines) {
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', cls);
  if (group) g.dataset.island = group;
  g.innerHTML =
    `<g class="pv"><rect class="sh"/><rect class="card"/>${lines.map((t, i) => `<text class="t${i}">${t}</text>`).join('')}</g>` +
    `<g class="dvl"><rect class="card"/>${devLines.map((t, i) => `<text class="d${i === devLines.length - 1 && i > 0 ? 'x' : i}">${t}</text>`).join('')}</g>`;
  parent.appendChild(g);
  labels.push({ g, X, Y, cls });
  return g;
}
function layoutLabels() {
  for (const l of labels) {
    const big = l.cls === 'label';
    for (const part of ['.pv', '.dvl']) {
      const pg = l.g.querySelector(part);
      const texts = [...pg.querySelectorAll('text')];
      const n = texts.length;
      const w = Math.max(...texts.map((t) => t.getComputedTextLength())) + (big ? 22 : 12);
      const lh = part === '.pv' ? 15 : 13;
      const h = big ? (part === '.pv' ? (n > 1 ? 40 : 26) : 12 + n * lh) : 17;
      const y0 = big ? 0 : -h - 12;
      texts.forEach((t, i) => { t.setAttribute('x', 0); t.setAttribute('y', big ? (part === '.pv' ? (i === 0 ? 17 : 32) : 16 + i * lh) : y0 + 12); });
      const rects = part === '.pv' ? [['.sh', 1.5, 2.5], ['.card', 0, 0]] : [['.card', 0, 0]];
      for (const [sel, dx, dy] of rects) {
        const rc = pg.querySelector(sel);
        rc.setAttribute('x', -w / 2 + dx); rc.setAttribute('y', y0 + dy); rc.setAttribute('width', w); rc.setAttribute('height', h); rc.setAttribute('rx', part === '.pv' ? 2 : 0);
      }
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
  // the grid floor follows the camera as a background tile
  const tw = GRID.w * cam.z, th = GRID.h * cam.z;
  const ox = vw / 2 - cam.x * cam.z, oy = vh / 2 - cam.y * cam.z;
  const pos = `${(((ox % tw) + tw) % tw).toFixed(1)}px ${(((oy % th) + th) % th).toFixed(1)}px`;
  const size = `${tw.toFixed(2)}px ${th.toFixed(2)}px`;
  for (const f of [floor, floorHot]) { f.style.backgroundSize = size; f.style.backgroundPosition = pos; }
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
/** Resolves when the current camera glide ends (or at once if none is running). */
const glideDone = () => (anim ? new Promise((r) => glideWaiters.push(r)) : Promise.resolve());
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function glideTo(t, dur = 1400) {
  if (dur <= 0) { Object.assign(cam, t); applyCam(); anim = null; settleGlide(); return; }
  if (reduced) {
    svg.classList.remove('cut'); void svg.getBBox(); svg.classList.add('cut');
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

// ---------- panel: a paper card on the surface, an inspector underneath ----------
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
function openPanel() {
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  body.classList.add('has-panel');
}
function closePanel() {
  clearTimeout(openTimer);
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  body.classList.remove('has-panel');
}
function paintIslandStates() {
  for (const b of bobs || []) {
    b.wg.classList.toggle('sel', !!b.r.sel);
    b.wg.classList.toggle('hov', !!hovered && b.r.isl.group === hovered);
  }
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
  labelsG.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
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
      labelsG.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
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

// ---------- chart (legend) ----------
const chart = document.querySelector('.chart ul');
chart.innerHTML = ORDER.map((g) => `<li><button data-go="${g}"><i></i><span>${CONTENT[g].title}</span><em class="dv-only">${CONTENT[g].node}</em></button></li>`).join('');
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
  paintIslandStates();
}

// ======================================================================
//  DEV MODE: the switch and the transition
// ======================================================================
const plate = document.getElementById('plate');
const toggleBtn = document.getElementById('toggle');
const sndBtn = document.getElementById('snd');
const waveSvg = document.getElementById('wave');
const wRing = waveSvg.querySelector('.w-ring'), wHalo = waveSvg.querySelector('.w-halo'), wHalo2 = waveSvg.querySelector('.w-halo2'), wFill = waveSvg.querySelector('.w-fill');
const chromeEls = () => [...document.querySelectorAll('.chrome'), plate];
// Testing aid: with the page's animation clock slowed (DevTools > Animations), ?slow=N stretches the
// few setTimeout-driven steps by the same factor. The wave itself runs on the animation clock.
const SLOW = Math.max(1, +new URLSearchParams(location.search).get('slow') || 1);
const later = (fn, ms) => setTimeout(fn, ms * SLOW);
const SWEEP = 1350; // ms for the wavefront to cross the whole screen
let trans = null, endTimer = 0, chromeTimers = [];
let modeWaiters = [];

function cacheCentres() {
  // centre of every animated element, in camera (unscaled world-projected) space
  const read = (sel) => [...svg.querySelectorAll(sel)].map((el) => {
    let b; try { b = el.getBBox(); } catch (e) { b = { x: 0, y: 0, width: 0, height: 0 }; }
    return { el, x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  animP = read('#islands .bob > *');
  animW = read('#wire .bob > *');
}
function origin() {
  const b = toggleBtn.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
}
const metric = (dx, dy) => Math.hypot(dx, dy * SQ3); // distance on the iso ground plane
function farthest(O) {
  return Math.max(...[[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => metric(x - O[0], y - O[1])));
}

function reflectSwitch() {
  plate.classList.toggle('on', dev);
  toggleBtn.setAttribute('aria-checked', String(dev));
  sndBtn.setAttribute('aria-pressed', String(!sound.isMuted()));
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

  body.classList.add('show-paper', 'show-wire');
  if (still) lastFrame = 0; // redraw the frozen boat into the layer that is about to show
  if (reduced) {
    // reduced motion: a quick crossfade, no wave, no stagger
    body.classList.add('quick');
    void body.offsetWidth;
    body.classList.toggle('dev', on);
    for (const el of chromeEls()) el.classList.toggle('dv', on);
    panel.classList.toggle('dv', on);
    body.classList.toggle('dvbg', on);
    endTimer = setTimeout(finish, 320);
    trans = null;
    return;
  }
  body.classList.remove('quick');
  if (!animP) cacheCentres();
  void body.offsetWidth; // make the newly shown layer's current state the transition start

  const O = origin(), dmax = farthest(O);
  const delayFor = (x, y) => {
    const [sx, sy] = toScreen(x, y);
    return clamp(metric(sx - O[0], sy - O[1]) / dmax, 0, 1.05) * SWEEP;
  };
  const css = (ms) => ms.toFixed(0) + 'ms';
  for (const a of animP) a.el.style.setProperty('--dl', css(delayFor(a.x, a.y) + (on ? 0 : 110)));
  for (const a of animW) a.el.style.setProperty('--dl', css(delayFor(a.x, a.y) + (on ? 70 : 0)));
  for (const l of labels) l.g.style.setProperty('--dl', css(delayFor(l.X, l.Y) + 120));
  for (const r of R) {
    const [cx, cy] = proj(r.isl.center[0], r.isl.center[1], 0);
    svg.querySelector(`#isl-${r.isl.id}`).style.setProperty('--dl', css(delayFor(cx, cy) + (on ? 0 : 60)));
  }

  body.classList.toggle('igniting', on);
  body.classList.toggle('dev', on);

  // the HTML chrome flips as the wavefront reaches it
  for (const el of chromeEls()) {
    const b = el.getBoundingClientRect();
    const t = (clamp(metric(b.left + b.width / 2 - O[0], b.top + b.height / 2 - O[1]) / dmax, 0, 1)) * SWEEP;
    if (el === plate) { el.classList.toggle('dv', on); continue; }
    chromeTimers.push(later(() => el.classList.add('blip'), t));
    chromeTimers.push(later(() => el.classList.toggle('dv', on), t + 125));
    chromeTimers.push(later(() => el.classList.remove('blip'), t + 140));
  }
  chromeTimers.push(later(() => body.classList.toggle('dvbg', on), SWEEP * 0.45));
  // the panel switches like a monitor: collapse to a line, swap, open again
  const pb = panel.getBoundingClientRect();
  const pt = panel.classList.contains('open') ? clamp(metric(pb.left + pb.width / 2 - O[0], pb.top + pb.height / 2 - O[1]) / dmax, 0, 1) * SWEEP : 0;
  if (panel.classList.contains('open')) {
    chromeTimers.push(later(() => panel.classList.add('crt'), pt));
    chromeTimers.push(later(() => { panel.classList.toggle('dv', on); panel.classList.remove('crt'); panel.classList.add('crt-in'); }, pt + 190));
    chromeTimers.push(later(() => panel.classList.remove('crt-in'), pt + 650));
  } else panel.classList.toggle('dv', on);

  // sea mask: the paper sea is cut away (or restored) inside the growing ellipse
  // sea: clipped to outside (going under) or inside (surfacing) of the growing ground ellipse
  svg.querySelector('#paperSea').setAttribute('clip-path', 'url(#seaClip)');
  trans = { t0: document.timeline.currentTime, on, O, dmax };
  stepWave(trans.t0);
  waveSvg.classList.add('run');
  waveSvg.classList.toggle('back', !on);
  endTimer = later(finish, SWEEP + 1100);
}
function finish() {
  const w = modeWaiters; modeWaiters = []; w.forEach((f) => f());
  trans = null;
  body.classList.remove('igniting', 'quick');
  body.classList.toggle('show-paper', !dev);
  body.classList.toggle('show-wire', dev);
  svg.querySelector('#paperSea')?.removeAttribute('clip-path');
  waveSvg.classList.remove('run');
}
function stepWave(now) {
  if (!trans) return;
  const p = (now - trans.t0) / SWEEP;
  const Rr = Math.max(0, p * trans.dmax);
  const [ox, oy] = trans.O;
  for (const el of [wRing, wHalo, wHalo2, wFill]) {
    el.setAttribute('cx', ox); el.setAttribute('cy', oy);
    el.setAttribute('rx', Rr); el.setAttribute('ry', Rr / SQ3);
  }
  waveSvg.style.opacity = p < 0.8 ? 1 : clamp((1.08 - p) / 0.28, 0, 1);
  // ellipse in camera space, as a path; the big rectangle + evenodd turns it into a hole
  const [wx, wy] = toWorld(ox, oy);
  const rx = Math.max(0.01, Rr / cam.z), ry = rx / SQ3;
  const ell = `M${wx - rx} ${wy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  svg.querySelector('#seaClipPath').setAttribute('d', (trans.on ? 'M-6000 -6000H6000V6000H-6000Z' : '') + ell);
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
  if ((e.key === 'x' || e.key === 'X') && dev && !trans) {
    xray = !xray; body.classList.toggle('xray', xray); build(); applyCam(); toast(xray ? 'render: x-ray (see-through)' : 'render: hidden-line');
    return;
  }
  const step = 70 / cam.z;
  const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; anim = null; applyCam(); }
  if (e.key === '+' || e.key === '=') glideTo({ ...cam, z: cam.z * 1.3 }, 300);
  if (e.key === '-') glideTo({ ...cam, z: cam.z / 1.3 }, 300);
});

// ---------- ambient: water / grid pulse, bob, boat, beam, ripples ----------
function ripple(x, y) {
  if (reduced) return;
  const el = document.createElementNS(NS, 'ellipse');
  el.setAttribute('class', 'ripple');
  fxG.appendChild(el);
  ripples.push({ el, x, y, t0: performance.now() });
}
const boatG = document.createElementNS(NS, 'g');
boatG.setAttribute('class', 'boat');
const boatW = document.createElementNS(NS, 'g');
boatW.setAttribute('class', 'boat wboat');
function placeBoat(g, layer, d, slotRef, prefix) {
  let slot = R.findIndex((r) => r.isl.center[0] + r.isl.center[1] > d);
  if (slot < 0) slot = R.length;
  if (slot !== slotRef || g.parentNode !== layer) layer.insertBefore(g, slot < R.length ? layer.querySelector(`#${prefix}-${R[slot].isl.id}`) : null);
  return slot;
}
function drawBoat(t) {
  const th = t * ((Math.PI * 2) / 150) + 1.2;
  const x = ring[0] + Math.cos(th) * 232, y = ring[1] + Math.sin(th) * 232;
  const z = still ? 0 : Math.sin(t * 1.6) * 0.5;
  const meshes = paperBoat(x, y, z, th + Math.PI / 2, 1);
  const showP = body.classList.contains('show-paper'), showW = body.classList.contains('show-wire');
  if (showP) {
    const verts = meshes.flatMap((m) => m.faces.flatMap((f) => f.p));
    boatG.innerHTML = `<path d="${path2(hull(verts.map((v) => shadowOf(v, 0))))}" fill="${WATER.shadow}" opacity=".25" filter="url(#blurS)"/>` +
      `<ellipse cx="${proj(x, y)[0]}" cy="${proj(x, y)[1]}" rx="15" ry="7" fill="${WATER.foam}" opacity=".35"/>` +
      meshes.map((m) => meshSVG(m, false)).join('');
    boatSlot = placeBoat(boatG, islandsG, x + y, boatSlot, 'isl');
  }
  if (showW) {
    const [X, Y] = proj(x, y);
    boatW.innerHTML = `<ellipse class="wake" cx="${X}" cy="${Y}" rx="13" ry="7.5"/>` + meshes.map((m) => meshWire(m, 'k', xray)).join('');
    boatSlotW = placeBoat(boatW, wireG, x + y, boatSlotW, 'wsl');
  }
}

// Glow is an SVG blur over the whole wire layer. If a device can't keep up (sustained < ~22 fps
// in dev mode), drop to plain lines for the rest of the visit. ?glow=1 keeps it on regardless.
const keepGlow = new URLSearchParams(location.search).has('glow');
let slowFrames = 0, prevNow = 0;
function watchFps(now) {
  if (keepGlow || bench.mode === 'bench' || body.classList.contains('lite') || trans || !dev) { prevNow = now; return; }
  const dt = now - prevNow; prevNow = now;
  if (dt > 250) return; // tab was hidden
  slowFrames = dt > 45 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
  if (slowFrames > 60) body.classList.add('lite');
}

let t0 = performance.now(), frozenT = 0, lastFrame = 0;
function frame(now) {
  watchFps(now);
  const t = still ? frozenT : (now - t0) / 1000;
  stepAnim(now);
  stepWave(now);
  for (const b of bobs) {
    const target = b.r.isl.group === hovered ? 3.5 : b.r.sel ? 2 : 0;
    b.lift = still ? target : b.lift + (target - b.lift) * 0.12;
    const y = -(still ? 0 : Math.sin((t * Math.PI * 2) / b.period + b.phase) * 1.4) - b.lift;
    if (b.y === null || Math.abs(y - b.y) > 0.02) {
      b.y = y;
      const tr = `translate(0 ${y.toFixed(2)})`;
      b.el.setAttribute('transform', tr); b.wel.setAttribute('transform', tr);
    }
  }
  if (!still || lastFrame === 0) {
    if (body.classList.contains('show-paper')) {
      waveA.setAttribute('patternTransform', `translate(${((t * 5.2) % 240).toFixed(2)} ${((t * 3) % 140).toFixed(2)})`);
      waveB.setAttribute('patternTransform', `translate(${((-t * 3.4) % 330).toFixed(2)} ${((t * 1.4) % 190).toFixed(2)})`);
    }
    if (body.classList.contains('show-wire') && !still) {
      // the scanning pulse: an iso ring expanding from the Projects node every 8 s
      const pr = (((t % 8) / 8) * 1500 + 1) * cam.z;
      const [px, py] = toScreen(pulseAt[0], pulseAt[1]);
      const st = floorHot.style;
      st.setProperty('--px', px.toFixed(1) + 'px'); st.setProperty('--py', py.toFixed(1) + 'px');
      st.setProperty('--rx', pr.toFixed(1) + 'px'); st.setProperty('--ry', (pr / SQ3).toFixed(1) + 'px');
    }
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

mq.addEventListener('change', () => { reduced = mq.matches; still = reduced || liteTier; frozenT = 0; lastFrame = 0; body.classList.toggle('reduced', reduced); body.classList.toggle('still', still); });
body.classList.toggle('reduced', reduced);
body.classList.toggle('still', still);
body.classList.toggle('lite', liteTier);

addEventListener('resize', () => {
  vw = innerWidth; vh = innerHeight;
  if ((vw < 760 && vh > vw) !== portrait) build();
  Object.assign(cam, selected ? focusOn(groupBox(selected)) : overview());
  anim = null; lastZ = -1; applyCam();
  animP = null; // centres are camera-independent, but a rebuild replaces the elements
});

// ---------- boot ----------
build();
Object.assign(cam, overview());
applyCam();
body.classList.toggle('dev', dev);
body.classList.toggle('dvbg', dev);
body.classList.add(dev ? 'show-wire' : 'show-paper');
for (const el of chromeEls()) el.classList.toggle('dv', dev);
panel.classList.toggle('dv', dev);
reflectSwitch();
requestAnimationFrame(() => document.documentElement.classList.remove('boot-dev'));
requestAnimationFrame(frame);


// ======================================================================
//  r2-bench-baseline: the scene API for the shared bench harness
// ======================================================================
function setTier(t) {
  liteTier = t === 'lite';
  const was = still;
  still = reduced || liteTier;
  body.classList.toggle('lite', liteTier);
  body.classList.toggle('still', still);
  if (still && !was) { frozenT = (performance.now() - t0) / 1000; lastFrame = 0; }
  if (!still && was) t0 = performance.now() - frozenT * 1000;
}
/** Jump to a mode with no transition (used by reset). */
function jumpMode(on) {
  clearTimeout(endTimer);
  chromeTimers.forEach(clearTimeout); chromeTimers = [];
  dev = on;
  reflectSwitch();
  finish();
  body.classList.toggle('dev', on);
  body.classList.toggle('dvbg', on);
  body.classList.toggle('show-paper', !on);
  body.classList.toggle('show-wire', on);
  for (const el of chromeEls()) el.classList.toggle('dv', on);
  panel.classList.toggle('dv', on);
  if (still) lastFrame = 0;
}
const sceneReady = document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
registerScene({
  name: 'r2-bench-baseline',
  renderer: 'svg-baseline',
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
