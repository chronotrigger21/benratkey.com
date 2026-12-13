// The knick-knack bench's turntables (docs/sections/guestbook.md, phase 1). Every model in a round
// folder (sketches/sections/guestbook/knick-knacks/<round>/<id>.js) on its own card: drag to turn,
// the visitor's choices as chips, and an inset at the overview's scale.
// Query: ?r=r1 (the round; default the newest), ?dev=1, ?night=1, ?still=1, #<id> jumps to a piece.
import './bench.css';
import { local, defaults, randomChoices } from '../../site/world/knicks/kit.js';
import { MATS } from '../../site/world/palette.js';
import { draw } from './turntable.js';
import { GROUPS, modelsOf, pickRound } from './models.js';

const q = new URLSearchParams(location.search);
const round = pickRound(q);
const models = modelsOf(round);
document.getElementById('round').textContent = `· round ${round.replace(/^r/, '')} · ${models.length} pieces`;
document.getElementById('island-link').href = `./island/?r=${round}`;
document.getElementById('form-link').href = `../../../_forms/step-6-knick-knacks-${round}.html`;

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { dev: q.get('dev') === '1', night: q.get('night') === '1', turn: !reduced && q.get('still') !== '1', group: null };
const sw = (id, key) => {
  const b = document.getElementById(id);
  const paint = () => { b.setAttribute('aria-pressed', String(S[key])); document.body.classList.toggle('dev', S.dev); document.body.classList.toggle('night', S.night); };
  b.addEventListener('click', () => { S[key] = !S[key]; paint(); for (const c of cards) c.dirty = true; });
  paint();
};
sw('dev', 'dev'); sw('night', 'night'); sw('turn', 'turn');

// ---------- filters ----------
const filters = document.getElementById('filters');
const fbtns = [['All', null], ...GROUPS.filter((g) => models.some((m) => m.group === g)).map((g) => [g, g])].map(([label, g]) => {
  const b = document.createElement('button');
  b.className = 'chip'; b.type = 'button'; b.textContent = label;
  b.addEventListener('click', () => { S.group = g; paintFilters(); });
  filters.append(b);
  return [b, g];
});
function paintFilters() {
  for (const [b, g] of fbtns) b.setAttribute('aria-pressed', String(S.group === g));
  for (const c of cards) c.el.classList.toggle('hidden', !!S.group && c.model.group !== S.group);
}

// ---------- cards ----------
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const grid = document.getElementById('grid');
const cards = [];
const DEG = 180 / Math.PI;

function makeCard(model) {
  const c = { model, choices: defaults(model), facing: -0.55, spinV: 0, dirty: true, visible: false, piece: null };
  const card = el('article', 'card'); card.id = model.id; c.el = card;
  const stage = el('div', 'stage');
  const big = el('canvas', 'big');
  const inset = el('div', 'inset ' + (model.where?.[0] || 'land')); const small = el('canvas'); inset.append(small, el('span', null, 'overview'));
  stage.append(big, inset);
  card.append(stage);
  const meta = el('div', 'meta');
  const name = el('div', 'name', model.name); name.append(el('span', 'mark', model.mark || ''));
  const where = (model.where || ['land']).join(' or ');
  const tags = [where, model.glows ? 'glows at night' : '', model.moves || '', model.season ? `in season ${model.season}` : '', model.secret ? `secret: ${model.secret}` : ''].filter(Boolean).join(' · ');
  meta.append(name, el('div', 'tags', `${model.group} · ${tags}`));
  card.append(meta);
  const chipSets = [];
  for (const opt of model.options || []) {
    const box = el('div', 'opt'); box.append(el('label', null, opt.label));
    const chips = el('div', 'chips');
    const vals = opt.type === 'choice' ? opt.values : opt.values.map((v) => [v, v]);
    const btns = vals.map(([v, label]) => {
      const b = el('button', opt.type === 'colour' ? 'swatch' : 'chip', opt.type === 'colour' ? '' : label);
      b.type = 'button';
      if (opt.type === 'colour') { b.style.background = MATS[v]?.top || MATS[v]?.emit || '#888'; b.title = v; b.setAttribute('aria-label', `${opt.label}: ${v}`); }
      b.addEventListener('click', () => { c.choices[opt.id] = v; rebuild(c); });
      chips.append(b);
      return [b, v];
    });
    chipSets.push([opt.id, btns]);
    box.append(chips); card.append(box);
  }
  const tools = el('div', 'tools');
  const rnd = el('button', 'tool', '↻ Random'); rnd.type = 'button';
  rnd.addEventListener('click', () => { c.choices = randomChoices(model, Math.random); rebuild(c); });
  const rst = el('button', 'tool', 'Defaults'); rst.type = 'button';
  rst.addEventListener('click', () => { c.choices = defaults(model); rebuild(c); });
  const face = el('span', 'face');
  tools.append(rnd, rst, face);
  card.append(tools);
  c.paintChips = () => { for (const [id, btns] of chipSets) for (const [b, v] of btns) b.setAttribute('aria-pressed', String(c.choices[id] === v)); };
  c.face = face; c.big = big; c.small = small;

  // drag to turn (horizontal drags; vertical ones scroll the page on a phone)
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
  cards.push(c);
  rebuild(c);
}
function rebuild(c) {
  try { c.piece = local(c.model, c.choices); c.err = null; }
  catch (e) { c.err = e; console.error(c.model.id, e); }
  c.paintChips(); c.dirty = true;
}
models.forEach(makeCard);
paintFilters();

// only draw what's on screen
const io = new IntersectionObserver((es) => { for (const e of es) { const c = cards.find((x) => x.el === e.target); if (c) { c.visible = e.isIntersecting; c.dirty = true; } } }, { rootMargin: '100px' });
for (const c of cards) io.observe(c.el);

function size(cv) {
  const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [ctx, r.width, r.height];
}
const OVERVIEW_ZOOM = 0.5; // main.js overview() on a desktop screen (0.36 on a phone)
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = reduced ? 0 : now / 1000;
  for (const c of cards) {
    if (!c.visible || !c.piece) continue;
    const idle = !c.held || now - c.held > 1500;
    if (Math.abs(c.spinV) > 0.01) { c.facing += c.spinV * dt; c.spinV *= Math.pow(0.04, dt); c.dirty = true; }
    else if (S.turn && idle) { c.facing += dt * 0.35; c.dirty = true; }
    const animated = !reduced && c.piece.meshes.some((m) => m.motion);
    if (!c.dirty && !animated && !S.night) continue;
    const opts = { facing: c.facing, t, dev: S.dev, night: S.night, where: c.model.where?.[0] || 'land' };
    const [ctx, w, h] = size(c.big); draw(ctx, c.piece, w, h, opts);
    const [cs, sw2, sh] = size(c.small); draw(cs, c.piece, sw2, sh, { ...opts, scale: OVERVIEW_ZOOM, ground: false });
    const deg = Math.round((((c.facing * DEG) % 360) + 360) % 360);
    c.face.textContent = `facing ${deg}°`;
    c.dirty = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
window.__bench = { cards: () => cards.map((c) => ({ id: c.model.id, err: c.err && String(c.err), faces: c.piece?.meshes.reduce((a, m) => a + m.faces.length, 0) })) };
