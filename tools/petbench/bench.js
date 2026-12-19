// The About pets bench (docs/sections/about.md, phase 1): Pepper, Big Boy and Bramble on turntables,
// each with a pose strip, plus a line-up at one scale. Models: sketches/sections/about/pets/<round>/.
// Query: ?r=r1 (the round; default the newest), ?dev=1, ?night=1, ?still=1 (no turning),
// ?frozen=1 (no motion), ?t=<s> (frozen at that moment), ?<id>=<pose> (start a pet in a pose), #<id> jumps to a pet.
import './bench.css';
import { local, defaults } from '../../site/world/knicks/kit.js';
import { draw } from '../knickbench/turntable.js';
import { modelsOf, pickRound } from './models.js';

const q = new URLSearchParams(location.search);
const round = pickRound(q);
const models = modelsOf(round);
document.getElementById('round').textContent = `· round ${round.replace(/^r/, '')}`;
const FORMS = ['r1']; // rounds rated through a reply form (sketches/_forms/step-6-about-pets-<round>.html)
const formLink = document.getElementById('form-link');
if (FORMS.includes(round)) formLink.href = `../../../_forms/step-6-about-pets-${round}.html`; else formLink.remove();

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T0 = parseFloat(q.get('t')) || 0;
const S = { dev: q.get('dev') === '1', night: q.get('night') === '1', turn: !reduced && q.get('still') !== '1', move: !reduced && q.get('frozen') !== '1' };
const all = [];
const sw = (id, key) => {
  const b = document.getElementById(id);
  const paint = () => { b.setAttribute('aria-pressed', String(S[key])); document.body.classList.toggle('dev', S.dev); document.body.classList.toggle('night', S.night); };
  b.addEventListener('click', () => { S[key] = !S[key]; paint(); for (const c of all) c.dirty = true; });
  paint();
};
sw('dev', 'dev'); sw('night', 'night'); sw('turn', 'turn'); sw('move', 'move');

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const DEG = 180 / Math.PI;
const moving = (model, choices) => !!model.moves?.[choices.pose];
const poseOpt = (m) => m.options.find((o) => o.id === 'pose');

// ---------- cards ----------
const grid = document.getElementById('grid');
const cards = [];
function makeCard(model) {
  const choices = defaults(model);
  if (q.get(model.id) && poseOpt(model).values.some(([v]) => v === q.get(model.id))) choices.pose = q.get(model.id);
  const c = { model, choices, facing: -0.55, spinV: 0, dirty: true, visible: false, piece: null };
  const card = el('article', 'card'); card.id = model.id; c.el = card;
  const stage = el('div', 'stage');
  const big = el('canvas', 'big');
  const inset = el('div', 'inset floor'); const small = el('canvas'); inset.append(small, el('span', null, 'overview'));
  stage.append(big, inset); card.append(stage);
  const meta = el('div', 'meta');
  const name = el('div', 'name', model.name);
  const tags = el('div', 'tags');
  meta.append(name, tags); card.append(meta);
  if (model.coat) card.append(el('div', 'coat', model.coat));
  // the pose strip
  const strip = el('div', 'strip');
  const thumbs = poseOpt(model).values.map(([v, label]) => {
    const b = el('button'); b.type = 'button';
    const cv = el('canvas'); b.append(cv, el('div', null, label + (model.moves?.[v] ? ' ◦' : '')));
    b.addEventListener('click', () => { c.choices.pose = v; rebuild(c); });
    strip.append(b);
    const t = { v, b, cv, dirty: true }; all.push(t);
    return t;
  });
  card.append(strip);
  const chipSets = [];
  for (const opt of model.options.filter((o) => o.id !== 'pose')) {
    const box = el('div', 'opt'); box.append(el('label', null, opt.label));
    const chips = el('div', 'chips');
    const btns = opt.values.map(([v, label]) => {
      const b = el('button', 'chip', label); b.type = 'button';
      b.addEventListener('click', () => { c.choices[opt.id] = v; rebuild(c); for (const t of thumbs) t.dirty = true; });
      chips.append(b);
      return [b, v];
    });
    chipSets.push([opt.id, btns]);
    box.append(chips); card.append(box);
  }
  const tools = el('div', 'tools'); const face = el('span', 'face'); tools.append(face); card.append(tools);
  c.paint = () => {
    for (const [id, btns] of chipSets) for (const [b, v] of btns) b.setAttribute('aria-pressed', String(c.choices[id] === v));
    for (const t of thumbs) t.b.setAttribute('aria-pressed', String(t.v === c.choices.pose));
    const label = poseOpt(model).values.find(([v]) => v === c.choices.pose)?.[1];
    tags.textContent = `${label}${model.moves?.[c.choices.pose] ? ` · moves: ${model.moves[c.choices.pose]}` : ''}`;
  };
  c.face = face; c.big = big; c.small = small; c.thumbs = thumbs;

  let drag = null;
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, f: c.facing, t: performance.now(), lx: e.clientX }; c.spinV = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now();
    c.facing = drag.f + (e.clientX - drag.x) * 0.012;
    c.spinV = ((e.clientX - drag.lx) * 0.012) / Math.max(8, now - drag.t) * 1000;
    drag.lx = e.clientX; drag.t = now; c.dirty = true;
  });
  const end = () => { if (drag) { drag = null; c.held = performance.now(); } };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  grid.append(card);
  cards.push(c); all.push(c);
  rebuild(c);
}
function rebuild(c, t = 0) {
  try { c.piece = local(c.model, c.choices, t); c.err = null; }
  catch (e) { c.err = e; console.error(c.model.id, e); }
  c.paint(); c.dirty = true; lineupDirty = true;
}

// ---------- the line-up ----------
const lineup = document.getElementById('lineup');
let lineupDirty = true;
const lu = [];

models.forEach(makeCard);
for (const c of cards) { const f = el('figure'); const cv = el('canvas'); f.append(cv, el('figcaption', null, c.model.name)); lineup.append(f); lu.push({ c, cv }); }

const io = new IntersectionObserver((es) => { for (const e of es) { const c = cards.find((x) => x.el === e.target); if (c) { c.visible = e.isIntersecting; c.dirty = true; } } }, { rootMargin: '100px' });
for (const c of cards) io.observe(c.el);

function size(cv) {
  const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [ctx, r.width, r.height];
}
/** A close-up scale that fits the pet's largest pose (the floor disc may run off the edges), so
 *  a pet keeps one size through its poses. */
const reach = new Map();
function fit(model, w, h) {
  if (!reach.has(model.id)) {
    let r = 0, top = 0;
    for (const [v] of poseOpt(model).values) { const p = local(model, { ...defaults(model), pose: v }, 0); r = Math.max(r, p.r); top = Math.max(top, p.top); }
    reach.set(model.id, { r, top });
  }
  const { r, top } = reach.get(model.id);
  return Math.min((w * 0.92) / (1.75 * r), (h * 0.86) / (top + 0.75 * r));
}
const OVERVIEW_ZOOM = 0.5; // main.js overview() on a desktop screen (0.36 on a phone)
let last = performance.now(), luFacing = -0.55;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = S.move ? now / 1000 : T0;
  const base = { dev: S.dev, night: S.night, where: 'floor' };
  for (const c of cards) {
    const anim = (S.move || T0) && moving(c.model, c.choices);
    if (anim) { try { c.piece = local(c.model, c.choices, t); } catch (e) { c.err = e; } c.dirty = true; lineupDirty = true; }
    if (!c.visible || !c.piece) continue;
    const idle = !c.held || now - c.held > 1500;
    if (Math.abs(c.spinV) > 0.01) { c.facing += c.spinV * dt; c.spinV *= Math.pow(0.04, dt); c.dirty = true; }
    else if (S.turn && idle) { c.facing += dt * 0.3; c.dirty = true; }
    if (!c.dirty && !S.night) continue;
    const [ctx, w, h] = size(c.big); draw(ctx, c.piece, w, h, { ...base, facing: c.facing, scale: fit(c.model, w, h) });
    const [cs, sw2, sh] = size(c.small); draw(cs, c.piece, sw2, sh, { ...base, facing: c.facing, scale: OVERVIEW_ZOOM, ground: false });
    c.face.textContent = `facing ${Math.round((((c.facing * DEG) % 360) + 360) % 360)}°`;
    c.dirty = false;
    for (const th of c.thumbs) {
      if (!th.dirty) continue;
      const p = local(c.model, { ...c.choices, pose: th.v }, 0);
      const [tc, tw, tth] = size(th.cv); draw(tc, p, tw, tth, { ...base, facing: -0.55, ground: false, scale: fit(c.model, tw, tth) * 1.1 });
      th.dirty = false;
    }
  }
  if (S.turn) { luFacing += dt * 0.3; lineupDirty = true; }
  if (lineupDirty) {
    // one scale for all three: fit the largest
    const pieces = lu.map(({ c }) => c.piece).filter(Boolean);
    const R = Math.max(...pieces.map((p) => p.r)), T = Math.max(...pieces.map((p) => p.top));
    for (const { c, cv } of lu) {
      if (!c.piece) continue;
      const [ctx, w, h] = size(cv);
      const s = Math.min((w * 0.92) / (1.8 * R), (h * 0.8) / (T + 0.8 * R));
      draw(ctx, c.piece, w, h, { ...base, facing: luFacing, scale: s, ground: false });
    }
    lineupDirty = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
// test hook: __bench.set('pepper', { pose: 'sit', facing: 0.4 }) (choices and/or facing)
window.__bench = {
  set(id, { facing, ...ch } = {}) { const c = cards.find((x) => x.model.id === id); if (!c) return false; if (facing != null) { c.facing = facing; c.spinV = 0; } Object.assign(c.choices, ch); rebuild(c); for (const th of c.thumbs) th.dirty = true; return true; },
  cards: () => cards.map((c) => ({ id: c.model.id, pose: c.choices.pose, err: c.err && String(c.err), faces: c.piece?.meshes.reduce((a, m) => a + m.faces.length, 0) })) };
