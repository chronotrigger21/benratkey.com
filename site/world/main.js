// The world: benratkey.com's papercraft archipelago (build step 2 of docs/build-plan.md).
// Ported from sketches/r3-03-mainland-lobes (r3-01's world with the lobed mainland), onto real paths:
//   - routes are real paths (router.js), each also a prerendered HTML page (tools/prerender/)
//   - the mainland is grown at build time (projects.js mainland(); grow.js only loads for previews:
//     the `grow` console egg and ?debug)
//   - projects, island cards and copy come from content/ through virtual:world-data
//   - the peel runs at 0.75x r3-01's speed (flip.js)
//
// r3-03 Mainland: lobes. Forked from r3-01 (the world controller below). r3-03 changes: the mainland
// grown in seeded lobes (grow.js), labels that declutter into pins (declutter()), taps on plots,
// the boat sailing an offset of the coast, the rise / build animation (U.uRise, U.uBuild) and the seed.
//
// r3-01 World: the world controller. Forked from r2-06 (World base) and merged with
//   r2-07  the live ambience: ambctl.js (state -> look -> uniforms, CSS, weather) over ambience.js
//   r2-08  the dev console + eggs + Konami: console.js, eggs.js (search for "con" / "eggs")
//   r2-10  the paper/dev transitions: flip.js (peel by default; the console's `flip` egg picks another)
//   r2-11  Night moss, the one dev palette: devpal.js (written to the uniforms once, at boot)
// Every project page is the kraft folder (pages/folder.js). sketches/r3-01-world/FORKING.md is the map.
//
// What lives where:
//   projects.js  the project list + mainland grow.js     the grower (build time, previews)
//   geometry.js  islands + props as data     build.js / gl.js / shaders.js   the WebGL renderer
//   content.js   the islands' names + items  router.js   real paths     mode.js   paper/dev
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
import { projectList, findProject, isReal, isPreview, mainland, regrow, fillTo, addProject, resetProjects, resetSeed, BUILT_SEED, currentSeed, DATA, HOOKS } from './projects.js';
import { hash, MEADOW_TOP } from './land.js';
import { slot as slotHtml, esc } from './pages/util.js';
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
import { registerScene, bench } from './benchmode.js';
import { createHandoff } from './handoff.js';
import { start as startGuestbook } from './guestbook/index.js';

const stage = document.getElementById('stage');
let canvas = document.getElementById('gl');
const labelsEl = document.getElementById('labels');
const panel = document.getElementById('panel');
const body = document.body;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const BENCH = bench.mode === 'bench';
let reduced = mq.matches;
let liteTier = (BENCH ? bench.tier : initialTier()) === 'lite';
const root = document.documentElement;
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

let ML = null; // r3-03: the mainland as grown (lands, capacity, seed, kinds)
let plotHits = []; // r3-03: every plot's outline in projected space (taps)
let boat = null;   // r3-03: the boat's course, an offset of the coast
function build() {
  portrait = vw < 760 && vh > vw;
  const world = buildWorld(portrait, mainland());
  ML = world.mainland;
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
  const pr = R.find((r) => r.isl.id === 'projects').isl;
  ring = pr.center;
  ringR = world.projectsRadius + 70; // the paper boat sails just off the Projects coast
  pulseAt = proj(pr.center[0], pr.center[1], 0);
  boat = null;
  if (pr.boatPath) {
    const pts = pr.boatPath, cum = [0];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    boat = { pts, cum, total: cum[cum.length - 1] };
  }
  plotHits = (pr.plots || []).map((pl) => ({ ...pl, hp: pl.poly.map(([x, y]) => proj(x, y, MEADOW_TOP)) }));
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
      if (lm.slug) {
        lmEls[lm.slug] = { g, at: lm.at, r, lm };
        const ld = document.createElement('span'); ld.className = 'ld'; g.prepend(ld);
        const L = labels[labels.length - 1];
        // r3-03: real projects get first claim on space, then the rest in a seeded (not dated) order
        L.lm = true; L.ld = ld; L.slug = lm.slug;
        L.prio = (isReal(lm.slug) ? 0 : 1) + (hash('prio:' + lm.slug) % 1000) / 1000;
      }
    });
  }
  if (selected) for (const b of bobs) b.r.sel = b.r.isl.group === selected;
  paintIslandStates();
  eggs.reset(); // r2-08: the sprites were rebuilt with the rest of the GPU side
  declutterZ = 0; placeLabels(); declutter();
  dirty = true;
}

// ---------- r3-03: project labels that never collide ----------
// The calm strategy: when the labels are shown (landed on Projects, or zoomed in), each takes the
// first free spot of a few: straight above its landmark, then beside it or a step higher on a short
// leader line. A label with no free spot folds into a PIN (a small paper dot on its landmark) that
// opens on hover, focus or zoom; the Projects panel lists every project. Real projects claim space
// first. It runs only when the zoom settles (not every frame), so labels don't flicker while gliding.
let declutterZ = 0, declutterT = 0, declutterAt = [0, 0];
const LM_H = 17;
function declutter() {
  declutterZ = cam.z; declutterAt = [cam.x, cam.y];
  const on = selected === 'projects' || !!pages.current || cam.z >= 1.05;
  labelsEl.classList.toggle('lmon', on);
  if (!on) { labels.forEach((l) => l.el.classList.remove('under')); return; }
  const lms = labels.filter((l) => l.lm).sort((a, b) => a.prio - b.prio);
  for (const l of lms) l.w = Math.max(l.el.querySelector('.pv').offsetWidth, l.el.querySelector('.dvl').offsetWidth) || 60;
  const boxes = [];
  // every landmark's own anchor is kept clear, so no label sits on another landmark's leader
  const anchors = lms.map((l) => { const [sx, sy] = toScreen(l.X, l.Y); return { l, sx, sy }; });
  for (const a of anchors) boxes.push([a.sx - 5, a.sy - 5, a.sx + 5, a.sy + 5]);
  // the panel (desktop: right; phone: the bottom sheet), the cards, the switch and the islands' own
  // names aren't free space either; a landmark under a card shows nothing at all
  const cards = [];
  const rectOf = (n) => { const r = n.getBoundingClientRect(); return r.width && r.height ? [r.left - 3, r.top - 3, r.right + 3, r.bottom + 3] : null; };
  if (panel.classList.contains('open')) cards.push(rectOf(panel));
  document.querySelectorAll('.chrome, #plate').forEach((n) => { if (getComputedStyle(n).visibility !== 'hidden' && +getComputedStyle(n).opacity > 0.1) cards.push(rectOf(n)); });
  const covered = cards.filter(Boolean);
  // an island's name that a card half covers just goes (it's back when you leave): no pile-up at the edges
  const hitsCard = (r) => covered.some((b) => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]);
  labels.forEach((l) => { if (l.cls === 'label') { l.el.classList.remove('under'); const r = rectOf(l.el.querySelector('.pv')); l.el.classList.toggle('under', !!r && hitsCard(r)); } });
  boxes.push(...covered);
  const isDev = document.body.classList.contains('dev');
  labels.forEach((l) => { if (l.cls === 'label' && !l.el.classList.contains('under')) boxes.push(rectOf(l.el.querySelector(isDev ? '.dvl' : '.pv'))); });
  for (let i = boxes.length - 1; i >= 0; i--) if (!boxes[i]) boxes.splice(i, 1);
  const inside = (x, y, b) => x > b[0] && x < b[2] && y > b[1] && y < b[3];
  for (const { l, sx, sy } of anchors) {
    const off = sx < 4 || sy < 4 || sx > vw - 4 || sy > vh - 4 || covered.some((b) => inside(sx, sy, b));
    l.el.classList.toggle('off', off);
    if (off) continue;
    const w = l.w + 4, own = [sx - 5, sy - 5, sx + 5, sy + 5];
    const tries = [[0, 0], [-(w / 2 + 6), -4], [w / 2 + 6, -4], [0, -20], [-(w / 2 + 8), -22], [w / 2 + 8, -22], [0, -40]];
    let pick = null;
    for (const [dx, dy] of tries) {
      const y1 = sy - 12 + dy, b = [sx + dx - w / 2, y1 - LM_H - 2, sx + dx + w / 2, y1 + 1];
      if (b[0] < 2 || b[1] < 2 || b[2] > vw - 2) continue; // off the screen's edge
      const others = boxes.filter((q) => q !== own && !(q[0] === own[0] && q[1] === own[1]));
      if (!others.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { pick = { dx, dy, b }; break; }
    }
    l.el.classList.toggle('pin', !pick);
    if (pick) {
      boxes.push(pick.b);
      l.el.style.setProperty('--dx', pick.dx + 'px'); l.el.style.setProperty('--dy', pick.dy + 'px');
      const ex = pick.dx, ey = pick.dy - 12, len = Math.hypot(ex, ey);
      l.ld.style.width = len.toFixed(1) + 'px';
      l.ld.style.transform = `rotate(${Math.atan2(ey, ex).toFixed(4)}rad)`;
    }
  }
}
function scheduleDeclutter() { clearTimeout(declutterT); declutterT = setTimeout(declutter, 140); }
document.fonts?.addEventListener?.('loadingdone', () => scheduleDeclutter()); // label widths change when the fonts arrive
{ // ...and when the world flips between paper and dev (the dev labels are wider)
  let wasDev = null;
  new MutationObserver(() => { const d = document.body.classList.contains('dev'); if (d !== wasDev) { wasDev = d; setTimeout(scheduleDeclutter, 450); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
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
  const near = cam.z >= 1.05;
  if (near !== lastNear) { lastNear = near; labelsEl.classList.toggle('near', near); }
  // r3-03: labels re-place once a zoom or a long drag settles (the cards stay put while the sea moves)
  if (declutterZ && !anim && (Math.abs(cam.z - declutterZ) / cam.z > 0.035 || Math.hypot(cam.x - declutterAt[0], cam.y - declutterAt[1]) * cam.z > 30)) scheduleDeclutter();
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
  if (phone()) z = Math.max(z, 0.32); // r3-03: 0.4 in r3-01; a grown mainland needs a little more room
  z = clamp(z, 0.25, 1.15);
  const cy = (top + vh - bottom) / 2;
  return { x: (W[0] + W[2]) / 2, y: (W[1] + W[3]) / 2 - (cy - vh / 2) / z, z };
}
/** The part of the screen left for the world when a card sits beside it (desktop) or below it (phone). */
function panelArea(sheet = 0.52) {
  const top = conInset();
  if (!phone()) { const pw = 420; return { w: vw - pw, h: vh - 40 - top, cx: (vw - pw) / 2 + 10, cy: (vh + top) / 2 }; }
  if (top) return { w: vw, h: vh - top - 30, cx: vw / 2, cy: (vh + top) / 2 }; // the console replaces the bottom sheet
  const ph = Math.min(vh * sheet, 480);
  return { w: vw, h: vh - ph - 60, cx: vw / 2, cy: (vh - ph) / 2 + 24 };
}
const fullArea = () => ({ w: vw, h: vh, cx: vw / 2, cy: vh / 2 });
function focusOn(bb, fill = 0.78, zmax = 2.4, a = panelArea(), refit = true) {
  const w = bb[2] - bb[0], h = bb[3] - bb[1];
  const z = clamp(Math.min((a.w * fill) / w, (a.h * fill) / h), 0.3, zmax); // r3-03: 0.4 in r3-01
  const v = { x: (bb[0] + bb[2]) / 2 - (a.cx - vw / 2) / z, y: (bb[1] + bb[3]) / 2 - (a.cy - vh / 2) / z, z };
  // r3-03: a grown mainland can reach under the cards (desktop: the intro and the chart on the left;
  // phone: the intro on top). If it would, frame it again in the space the cards leave.
  if (refit && !conInset()) {
    const s0 = [(bb[0] - v.x) * z + vw / 2, (bb[1] - v.y) * z + vh / 2], s1 = [(bb[2] - v.x) * z + vw / 2, (bb[3] - v.y) * z + vh / 2];
    if (!phone() && s0[0] < 250 && (s1[1] > 620 || s0[1] < 180)) return focusOn(bb, fill, zmax, { ...a, w: a.w - 240, cx: a.cx + 120 }, false);
    if (phone() && s0[1] < 140) return focusOn(bb, fill, zmax, { ...a, h: a.h - 110, cy: a.cy + 55 }, false);
  }
  return v;
}
function groupBox(group) {
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of R) if (r.isl.group === group) { bb[0] = Math.min(bb[0], r.bbox[0]); bb[1] = Math.min(bb[1], r.bbox[1]); bb[2] = Math.max(bb[2], r.bbox[2]); bb[3] = Math.max(bb[3], r.bbox[3]); }
  return bb;
}

let anim = null;
let glideWaiters = [];
const settleGlide = () => { const w = glideWaiters; glideWaiters = []; w.forEach((f) => f()); if (typeof declutter === 'function' && R.length) scheduleDeclutter(); };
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
const PAGE_TAG = { folder: 'kraft folder', popup: 'pop-up folder' };
function panelItems(group) {
  if (group !== 'projects') return CONTENT[group].items;
  // r3-03: A–Z, not newest first (the map shows no chronology, so the list doesn't either)
  return projectList().slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ name: p.name, slug: p.slug, meta: PAGE_TAG[p.page], path: `/projects/${p.slug}/` }));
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
  $('.sub').textContent = group === 'projects' ? `${items.length} projects · ${ML ? ML.capacity - items.length : 0} empty plots · A–Z` : c.sub || '';
  $('.sub').hidden = !(c.sub || group === 'projects');
  $('.hint').textContent = c.hint || '';
  $('.hint').hidden = !c.hint;
  $('.items').innerHTML = items.map((it, i) => `<li><button class="item" data-i="${i}"><span>${esc(it.name)}</span>${it.meta ? `<em>${esc(it.meta)}</em>` : ''}</button></li>`).join('');
  $('.slot').innerHTML = slotHtml(c.blurb);
  $('.visit').textContent = c.cta + ' →';
  const st = groupStats(group);
  const L = () => 'data-ln'; // the stagger index is set below (CSP: no inline style attributes)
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
    <p class="ln t-hd" ${L()}>children <span>${items.length}</span>${c.hint ? '<span class="t-hint">tap to open</span>' : ''}</p>
    <ul class="items t-items">${items.map((it, k) => `<li class="ln" ${L()}><button class="item" data-i="${k}"><span>${esc(it.name)}</span><em>${esc(it.path || it.href || '')}</em></button></li>`).join('')}</ul>
    <div class="ln t-slot" ${L()}>${slotHtml(c.blurb)}</div>
    <div class="ln row" ${L()}><a href="#" class="btn visit">open ${c.path} ↵</a><button class="btn ghost back">surface · esc</button></div>
    <p class="status" aria-live="polite"></p>
    <button type="button" class="ln cursor con-here" ${L()} title="Open the console"><b>$</b> <span class="caret"></span><span class="con-hint">open the console</span></button>`;
  $$('[data-ln]').forEach((n, i) => n.style.setProperty('--i', i));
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
  scheduleDeclutter();
}
/** Land on an island: glide there and open its panel (r1-03). */
function select(group, { fromKeyboard = false, dur = 1450 } = {}) {
  if (!CONTENT[group]) return;
  if (!selected) prevCam = { ...cam };
  closePanel();
  markSelected(group);
  if (hook.islands[group]) { hook.islands[group].enter({ dur, fromKeyboard }); return; } // a section concept lands instead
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
  hook.islands[selected]?.leave?.();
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
    if (item.slug) { lastKeyboard = e.detail === 0; router.go(`/projects/${item.slug}/`); return; }
    if (item.href) { open(item.href, '_blank', 'noopener'); return; }
    setStatus(panelDev() ? `> ${item.name}: not built yet` : `${item.name}: not built yet.`);
    return;
  }
  if (e.target.closest('.visit')) {
    e.preventDefault();
    const c = CONTENT[selected];
    if (selected === 'projects') { $('.items .item')?.focus(); return; }
    setStatus(panelDev() ? `> open ${c.path}: not built yet` : `${c.title}: its full page comes later in the build.`);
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
chart.innerHTML = ORDER.map((g) => `<li><button data-go="${g}"><i></i><span>${esc(CONTENT[g].title)}</span><em class="dv-only">${esc(CONTENT[g].node)}</em></button></li>`).join('');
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
    const q = [p[0], p[1] - off];
    if (r.hitPolys ? r.hitPolys.some((hp) => inHull(q, hp)) : inHull(q, r.hitHull)) return r.isl.group;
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

/** r3-03: a plot under the pointer (once you've landed on Projects): its whole ground is a target. */
function hitPlot(sx, sy) {
  if (selected !== 'projects') return null;
  const pr = R.find((r) => r.isl.id === 'projects');
  const off = bobs[R.indexOf(pr)]?.y || 0;
  const p = toWorld(sx, sy), q = [p[0], p[1] - off];
  return plotHits.find((pl) => inHull(q, pl.hp)) || null;
}
const PLOT_KIND = { staked: 'staked out', meadow: 'a wildflower meadow for now', allotment: 'allotments for now', orchard: 'an orchard for now', hay: 'a hay meadow for now', crane: 'a crane on site' };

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
      const lm = e.target.closest('[data-project]')?.dataset.project || hitLandmark(e.clientX, e.clientY) || hitPlot(e.clientX, e.clientY)?.slug;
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
  for (const f of hook.taps) if (f(sx, sy, target)) return; // a section concept took the tap
  const lm = hitLandmark(sx, sy);
  if (lm) { router.go(`/projects/${lm}`); return; }
  const pl = hitPlot(sx, sy);
  if (pl && pl.slug) { router.go(`/projects/${pl.slug}/`); return; }
  if (pl) { toast(dev ? `> plot ${pl.id}: empty · ${pl.kind}` : `An empty plot: ${PLOT_KIND[pl.kind] || 'surveyed'}`); return; }
  const g = target.closest?.('[data-island]')?.dataset.island || hitIsland(sx, sy);
  if (g) { router.go('/' + g); return; }
  if (selected) router.up();
}
function setHover(g) {
  if (g === hovered) return;
  hovered = g;
  const page = g && router.externalPage(`/${g}/`);
  if (page) handoff.prefetch(page); // a pointer on the Writing island: fetch the Gazette now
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
  go: (p, o) => router.go(p, o),
  isDev: () => dev,
  reduced: () => reduced,
};
const pages = createPages(world);

// ======================================================================
//  SECTIONS: the site's own sections (the Guestbook) and, outside production, the concepts in
//  sketches/sections/ (through window.__world) drive the world through this hook. It can take over an island's landing (enter/leave instead of the
//  card), take taps before the world does, draw over every frame, read the camera and frame a box.
// ======================================================================
const hook = { islands: {}, taps: [], frames: [], konami: [] };
{
  const bobOf = (group) => bobs.find((b) => b.r.isl.group === group && b.r.isl.name) || bobs.find((b) => b.r.isl.group === group);
  const W = {
    /** island(group): its main island (center, tiers, props as built) and its bbox in projected space. */
    island: (group) => { const b = bobOf(group); return b && { isl: b.r.isl, bbox: b.r.bbox }; },
    /** Every island in a group (the Guestbook's annexes, Friends' two). */
    islands: (group) => bobs.filter((b) => b.r.isl.group === group).map((b) => ({ isl: b.r.isl, bbox: b.r.bbox })),
    groupBox,
    /** A world point [x, y, z] to the screen, riding its island's bob (and, in dev mode, the paper's lift if paper). */
    toScreen(p, group, { paper = true } = {}) { // group: a group's id, or one island (an isl object)
      const [X, Y] = proj(p[0], p[1], p[2]), b = group && (typeof group === 'object' ? bobs.find((q) => q.r.isl === group) : bobOf(group));
      return toScreen(X, Y + (b ? b.y - (paper && dev ? 16 : 0) : 0));
    },
    screenToWorld: (sx, sy) => toWorld(sx, sy),
    zoom: () => cam.z,
    camera: () => ({ ...cam }),
    size: () => [vw, vh],
    phone,
    /** Glide to frame a projected-space box: area 'full' | 'panel' | {w,h,cx,cy}. Resolves when it lands. */
    frame(bb, { fill = 0.78, zmax = 2.4, area = 'full', dur = 1300 } = {}) {
      const a = area === 'full' ? fullArea() : area === 'panel' ? panelArea() : area;
      glideTo(focusOn(bb, fill, zmax, a, false), dur);
      return glideDone();
    },
    overview,
    own(group, handlers) { hook.islands[group] = handlers; },
    /** Run an owned island's landing again (a section that loaded after its landing began). */
    landing(group, o = {}) { hook.islands[group]?.enter(o); },
    onTap(f) { hook.taps.push(f); },
    onFrame(f) { hook.frames.push(f); wake(); },
    selected: () => selected,
    isDev: () => dev,
    reduced: () => reduced,
    still: () => still,
    wake: () => { dirty = true; wake(); },
    toast,
    go: (p, o) => router.go(p, o),
    up: () => router.up(),
    ready: () => firstDrawn, // the first frame is on screen
    /** Build the world again from ISLANDS (a concept changed a def's props). The camera stays put. */
    rebuild: () => { build(); applyCam(); wake(); },
    /** The live ambience (ambctl.js): its state { hour, season, kind, rain, snow, … } and look; onAmb(f) on each change. */
    amb: () => ({ state: amb.state(), look: amb.look() }),
    onAmb: (f) => amb.onChange(f),
    /** The dev console (console.js; it only opens in dev mode) and the paper/dev switch. */
    console: () => con,
    setMode: (on) => setMode(on),
    /** The Konami code was entered (after the world's own cranes). */
    onKonami(f) { hook.konami.push(f); },
  };
  // The site's own sections use it (the Guestbook: site/world/guestbook/); outside production, so do
  // the section concepts in sketches/sections/ (as window.__world).
  if (HOOKS) { window.__world = W; window.dispatchEvent(new Event('world:hook')); }
  // (A page with data-base is a concept or a bench built from sketches/: it brings its own Guestbook.)
  if (!document.documentElement.dataset.base) startGuestbook(W);
}

// ======================================================================
//  THE HAND-OFF (handoff.js): an island whose page lives outside the world (Writing -> the Gazette)
// ======================================================================
const handoff = createHandoff({
  head: DATA.gazette,
  reduced: () => reduced,
  onCovered: () => { if (!pages.current) world.setCovered(true); },
  // back from the Gazette with the back button (the page came out of the back/forward cache)
  onReturn: () => { if (pages.current) return; world.setCovered(false); back(overview(), reduced ? 0 : 1300); },
});
router.setExternal((page, island) => handoff.leave(page, () => {
  if (pages.current || !CONTENT[island]) return 0; // a folder is open (the console's `go`): just the sheet
  closePanel();
  if (!selected) prevCam = { ...cam };
  markSelected(island);
  glideTo(focusOn(groupBox(island)), 1100);
  return 560;
}));

/** Camera for a project page: on its landmark (a new page format with its own framing adds a branch here). */
function pageCam(p) {
  const e = lmEls[p.slug];
  if (!e) return focusOn(groupBox('projects'));
  const [x, y] = e.at;
  const box = [x - 34, y - 22, x + 34, y + 34];
  return focusOn(box, 0.45, 2.4, fullArea());
}
async function openProject(p, { instant, tab }) {
  if (selected !== 'projects') { if (!selected) prevCam = { ...cam }; markSelected('projects'); }
  closePanel();
  body.classList.add('has-panel');
  const e = lmEls[p.slug];
  labelsEl.querySelectorAll('.lm.hi').forEach((n) => n.classList.remove('hi'));
  const target = pageCam(p);
  const dur = instant ? 0 : 1300;
  glideTo(target, dur);
  const origin = e ? toScreen(e.at[0], e.at[1], target) : [vw / 2, vh / 2];
  await pages.open(p, { origin, instant: instant || reduced, delay: instant ? 0 : 620, keyboard: lastKeyboard, tab });
}

// ======================================================================
//  ROUTES -> STATE
// ======================================================================
let navToken = 0;
/** The tab's title, like the prerendered page's (site/pages/world.mjs). */
function titleFor(route, p) {
  const tab = route.tab && DATA.tabs.find((t) => t.path === route.tab);
  const t = p ? (tab ? `${p.name}: ${tab.label}` : p.name) : route.island ? CONTENT[route.island].title : null;
  return t ? `${t} · ${DATA.title}` : DATA.title;
}
async function applyRoute(route, { instant = false, invalid = false } = {}) {
  const token = ++navToken;
  if (invalid) { toast('No such place on the chart: back to the overview'); router.go('/', { replace: true }); return; }
  const p = route.project ? findProject(route.project) : null;
  if (route.project && !p) { toast(`No project called “${route.project}” (yet)`); router.go('/projects/', { replace: true }); return; }
  document.title = titleFor(route, p);
  // close a page that isn't the destination (page to page: the old one goes instantly)
  if (pages.current && pages.current.slug !== route.project) {
    await pages.close({ instant: instant || !!p });
    if (token !== navToken) return;
  }
  body.classList.toggle('page-open', !!p);
  if (p && con?.isOpen) con.close({ keepForPage: true }); // r2-08: it comes back when the page closes
  con?.routed(!!p);
  if (p) {
    if (pages.current?.slug === p.slug) { pages.setTab(route.tab); return; }
    await openProject(p, { instant, tab: route.tab });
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
  if (pages.current) return; // a covering page owns the keys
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
  stepGrowth(now);
  let active = !!anim || !!trans || !still || !!growth;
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
      const z = still ? 0 : Math.sin(t * 1.6) * 0.5;
      if (boat) { // r3-03: along an offset of the coast, about 16 units a second
        let d = ((t * 16 + boat.total * 0.3) % boat.total + boat.total) % boat.total, i = 0;
        while (boat.cum[i + 1] < d) i++;
        const a = boat.pts[i], b = boat.pts[(i + 1) % boat.pts.length], k = (d - boat.cum[i]) / (boat.cum[i + 1] - boat.cum[i] || 1);
        const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
        gl.setBoat(paperBoat(x, y, z, Math.atan2(b[1] - a[1], b[0] - a[0]), 1), x, y);
      } else {
        const th = t * ((Math.PI * 2) / 150) + 1.2;
        const x = ring[0] + Math.cos(th) * ringR, y = ring[1] + Math.sin(th) * ringR;
        gl.setBoat(paperBoat(x, y, z, th + Math.PI / 2, 1), x, y);
      }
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
  for (const f of hook.frames) if (f({ t, now })) active = true; // section concepts draw over the frame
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

// ---------- r3-03: new land rises out of the sea; a newly built plot pops up out of the meadow ----------
let growth = null;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
function stepGrowth(now) {
  if (!growth) return;
  const g = growth, t = now - g.t0;
  if (g.rise) U.uRise.value = clamp(easeOut(clamp(t / 2600, 0, 1)), 0, 1);
  if (g.build) U.uBuild.value = clamp(easeOut(clamp((t - g.buildAt) / 950, 0, 1)), 0, 1);
  dirty = true;
  if ((!g.rise || t >= 2600) && (!g.build || t >= g.buildAt + 950)) { U.uRise.value = 1; U.uBuild.value = 1; growth = null; }
}

/** Rebuild after the project list changed (debug panel). The camera reframes the island.
 *  r3-03: lands that arrived rise out of the sea, and a single new project's plot pops up. */
async function rebuildProjects({ fresh = false } = {}) {
  const before = ML ? { lands: ML.lands, count: ML.count } : null;
  const list = projectList();
  const added = !fresh && before && list.length === before.count + 1 ? list[list.length - 1].slug : null;
  await regrow(fresh || !before ? {} : { riseFrom: before.lands, buildSlug: added });
  build();
  const rise = !fresh && before && ML.lands > before.lands;
  growth = null; U.uRise.value = 1; U.uBuild.value = 1;
  if (!reduced && (rise || added)) {
    growth = { t0: performance.now(), rise, build: !!added, buildAt: rise ? 1900 : 150 };
    if (rise) U.uRise.value = 0;
    if (added) U.uBuild.value = 0;
  }
  const r = router.parse();
  if (r.project && !findProject(r.project)) { router.go('/projects/', { replace: true }); return; }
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
if (!gl) {
  // WebGL 2 passed the entry's check but wouldn't start here: show the plain page instead
  root.classList.remove('world', 'boot-dev', 'from-gazette');
  throw new Error('WebGL 2 could not start: showing the plain page');
}
build();
Object.assign(cam, overview());
applyCam();
body.classList.toggle('dev', dev);
body.classList.toggle('dvbg', dev);
for (const el of chromeEls()) el.classList.toggle('dv', dev);
panel.classList.toggle('dv', dev);
pages.setDev?.(dev);
reflectSwitch();
requestAnimationFrame(() => root.classList.remove('boot-dev'));
wake();
if (BENCH) router.disable();
else router.start((route, o) => applyRoute(route, o));
{
  // back from the Gazette's "← benratkey.com": start on the island under the paper, then pull out
  const from = handoff.arriving();
  if (from && CONTENT[from] && router.current() === '/' && !BENCH) {
    Object.assign(cam, focusOn(groupBox(from)));
    applyCam();
  }
  if (root.classList.contains('from-gazette')) {
    firstDrawn.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).then(() => {
      handoff.arrive();
      if (from && router.current() === '/' && !selected && !pages.current) setTimeout(() => glideTo(overview(), 1700), reduced ? 0 : 280);
    });
  }
}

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
  try { const n = (+localStorage.getItem('brc:hits') || 0) + 1; localStorage.setItem('brc:hits', String(n)); return n; } catch (e) { return 1; }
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

// ---------- the `grow` egg: preview future islands (dev mode, this page only) ----------
// `grow` adds one imaginary project, `grow 30` fills to 30, `grow reset` puts the real island back.
// New land rises out of the sea; the real island is whatever the build grew.
async function growEgg(arg) {
  const a = String(arg || '').trim().toLowerCase();
  const real = DATA.projects.length;
  if (a === 'reset' || a === 'back') {
    if (projectList().length === real && currentSeed() === BUILT_SEED) return { done: 'already the real island' };
    resetProjects(); resetSeed();
    await rebuildProjects({ fresh: true });
    return { done: 'back to the real island', count: real, ml: ML };
  }
  let n;
  if (!a) n = projectList().length + 1;
  else if (/^\+\d+$/.test(a)) n = projectList().length + +a.slice(1);
  else if (/^\d+$/.test(a)) n = +a;
  else return { usage: true };
  n = Math.max(1, Math.min(60, n));
  if (n === projectList().length) return { done: 'no change', count: n, ml: ML };
  if (n === projectList().length + 1) addProject(`Project ${n}`); else fillTo(n);
  await rebuildProjects();
  if (router.current() !== '/projects/') router.go('/projects/');
  return { count: n, ml: ML, real };
}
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
  grow: growEgg,
  copy: DATA.console,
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
    for (const f of hook.konami) f();
  },
});
window.__declutter = () => declutter(); // r3-03, for tests
window.__freeze = (rise, bld) => { growth = null; U.uRise.value = rise; U.uBuild.value = bld; dirty = true; wake(); }; // r3-03, for tests: hold the rise / build mid-way
window.__ml = () => ML && { preview: isPreview(), seed: ML.seed, lands: ML.lands, capacity: ML.capacity, count: ML.count, kinds: ML.kinds, labels: labels.filter((l) => l.lm).length, pins: labels.filter((l) => l.lm && l.el.classList.contains('pin')).length,
  // the screen centre of each plot's ground (for tests: tap an empty plot)
  plots: plotHits.map((pl) => { const off = bobs[R.findIndex((r) => r.isl.id === 'projects')]?.y || 0, c = pl.hp.reduce((a, q) => [a[0] + q[0] / pl.hp.length, a[1] + q[1] / pl.hp.length], [0, 0]); return { slug: pl.slug || null, kind: pl.kind, at: toScreen(c[0], c[1] + off) }; }),
  growing: !!growth }; // r3-03, for tests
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
      tier: () => ({ ...tierCtl.status(), live: liteTier ? 'lite' : 'full', msaa: gl?.antialias, dpr: U.uDpr.value }),
      go: (p) => router.go(p),
      mainland: () => ML && { seed: ML.seed, lands: ML.lands, capacity: ML.capacity, count: ML.count, kinds: ML.kinds },
      onSeed: () => rebuildProjects({ fresh: true }),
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
  name: 'benratkey.com',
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
