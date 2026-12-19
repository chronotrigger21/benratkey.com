// About concept 01: the cutaway study (a turnable diorama; docs/sections/about.md, direction a).
// Land on the About island and the cottage gets a tag: "Step into the study". The cottage rises off the
// island and grows into a big diorama on a kraft plinth; its forest roof and two parchment walls lift
// away, and inside is the study: the desk under the window, the empty chair pushed back, the fire on
// the left wall, the shelves of 2023 books, the armchair, and the three pets. Drag to turn it (the
// walls in front always lift away); tap things. Words: the bio on a card beside the diorama, plus a
// name and a copy slot on every tag (bio + captions). Claude is a paper spark on top of the shelves.
import { startAbout, worldTag } from '../_shared/concept.js';
import { createRoom } from '../_shared/room.js';
import { study, merge, ROOM } from '../_shared/furniture.js';
import { perch } from '../_shared/perch.js';
import { BOOKS } from '../_shared/books.js';
import { KIT } from '../../../../site/world/knicks/kit.js';
import { h, slot, smooth, clamp } from '../_shared/ui.js';
import { sfx } from '../_shared/sounds.js';
import './concept.css';

const TURN0 = 0.38;

startAbout({
  id: '01-cutaway', name: 'The cutaway study',
  panelRows: `<p class="kb-row"><span>Eggs</span><button type="button" class="kb-hide c1-zoom">Zoomies now</button><button type="button" class="kb-hide c1-snake">Snake now</button></p>`,
  panelNote: 'Drag the diorama to turn it. The drawer opens after the clock is wound back three times.',
  setup,
});

/** The plinth: a thick kraft board the room stands on. */
function plinth(k) {
  const { x0, x1, y0, y1 } = ROOM, m = 5;
  return { meshes: [k.bias(k.box((x0 + x1) / 2, (y0 + y1) / 2, -9, x1 - x0 + m * 2, y1 - y0 + m * 2, 7, 'kraftDark', 'kraft'), -2100)] };
}

/** The cottage's roof and the two walls that lift away (dyn meshes while it opens), lifted by `up`. */
function lid(k, up, tilt) {
  const { x0, x1, y0, y1, H } = ROOM;
  const lift = (m, dz, dx = 0, dy = 0) => k.map(m, ([x, y, z]) => [x + dx, y + dy, z + dz]);
  const roof = [k.gable(0, 0, H, x1 - x0 + 8, y1 - y0 + 8, 30, 'forest', true, 'parchment'), k.box(18, -14, H + 10, 7, 7, 26, 'kraftDark')];
  const fx = x1 + 2.04, ry = y0 - 2.04;
  const card = (p, mat) => k.card(p, mat);
  const front = k.decal(k.box(x1 + 1, 0, 0, 2, y1 - y0 + 4, H, 'parchment'),
    [card([[fx, 16, 20], [fx, 8, 20], [fx, 8, 0], [fx, 16, 0]], 'kraftDark'), card([[fx, -14, 30], [fx, -24, 30], [fx, -24, 20], [fx, -14, 20]], 'lamp')]);
  const right = k.decal(k.box(0, y0 - 1, 0, x1 - x0, 2, H, 'parchment'),
    [card([[-20, ry, 30], [-8, ry, 30], [-8, ry, 20], [-20, ry, 20]], 'lamp'), card([[14, ry, 30], [26, ry, 30], [26, ry, 20], [14, ry, 20]], 'lamp')]);
  const a = up * 1.6, b = up * 1.25;
  return [
    ...roof.map((m) => lift(m, up * 2.2)),
    lift(front, a, tilt * 30),
    lift(right, b, 0, -tilt * 30),
  ];
}

function setup(ctx) {
  const { W } = ctx;
  const stage = h(`<section class="ab-stage c1-stage" aria-label="The study" hidden>
    <div class="c1-wash"></div>
    <div class="c1-dio"><canvas class="ab-room" aria-label="The study: a diorama. Drag to turn; tap things."></canvas></div>
    <article class="ab-bio c1-bio" aria-label="About Ben">
      <p class="k">About</p>
      <h2>Ben Ratkey</h2>
      ${slot('One line: who you are')}
      ${slot('A short paragraph: what you do, what you love', 'tall')}
      ${slot('One line: what you’re working on now')}
      <p class="c1-more"><a href="/contact/" data-go="/contact/">Contact ›</a> <span>· tap things in the study</span></p>
      <button type="button" class="c1-grip" aria-label="Show the whole card"></button>
    </article>
    <p class="ab-hint">Drag to turn · tap things</p>
    <div class="ab-act"><button type="button" class="c1-out">‹ Step outside</button><button type="button" class="c1-turn" aria-label="Turn the room">⟲ Turn</button></div>
  </section>`);
  document.body.append(stage);
  const cv = stage.querySelector('canvas'), dio = stage.querySelector('.c1-dio'), bio = stage.querySelector('.c1-bio'), hint = stage.querySelector('.ab-hint');
  for (const a of stage.querySelectorAll('a[data-go]')) a.addEventListener('click', (e) => { e.preventDefault(); goOut(() => W.go(a.dataset.go)); });
  bio.querySelector('.c1-grip').addEventListener('click', () => bio.classList.toggle('open'));

  // ---------- the camera ----------
  let turn = TURN0, vel = 0, opening = 1, lidUp = 0; // opening: 0 closed … 1 open
  const phone = () => innerWidth < 720;
  const fit = {
    turns: Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2),
    box: (w, hh) => (phone() ? { x: 6, y: 50, w: w - 12, h: hh - 60, zoom: 1.1 } : { x: 24, y: 50, w: w - 48, h: hh - 120, zoom: 1.02 }),
  };
  const room = createRoom({
    W, canvas: cv, host: stage, words: 'full',
    eggs: { zoomies: true, drawer: true, bramble: 'armchair' },
    build: (look, st) => merge(plinth(KIT), study(KIT, {
      walls: ['back', 'left', 'front', 'right'], books: BOOKS, claude: 'spark', barn: true,
      seasonal: look.seasonal, lampOn: st.lampOn, drawerOpen: st.drawerOpen, mushroom: st.mushroom, sparkSpin: st.sparkSpin || 0,
    })),
    view: () => ({
      turn, fit, center: [0, 0],
      dyn: () => (opening < 1 ? lid(KIT, lidUp * 60, lidUp) : []),
      keepWalls: false,
    }),
    claudeMoment: () => { spinSpark(); },
  });
  // Claude's spark turns once when tapped
  function spinSpark() {
    const t0 = performance.now();
    const step = () => { const e = (performance.now() - t0) / 900; room.state.sparkSpin = smooth(Math.min(1, e)) * Math.PI * 2; room.rebuild(); if (e < 1) requestAnimationFrame(step); else { room.state.sparkSpin = 0; room.rebuild(); } };
    if (!W.reduced()) step();
  }
  perch({ room, card: bio, W });

  // ---------- turning: drag, a flick keeps it going a little; taps go to the room ----------
  let down = null, moved = 0;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: turn, lx: e.clientX, lt: performance.now() }; moved = 0; vel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    room.point(e.clientX - r.left, e.clientY - r.top);
    if (!down) return;
    const dx = e.clientX - down.x; moved = Math.max(moved, Math.abs(dx), Math.abs(e.clientY - down.y));
    if (moved > 6) {
      turn = down.t - dx * 0.008;
      const now = performance.now(); vel = -(e.clientX - down.lx) * 0.008 / Math.max(8, now - down.lt) * 16; down.lx = e.clientX; down.lt = now;
      hint.classList.add('gone'); room.closeTag();
      if (W.reduced()) room.redraw();
    }
  });
  cv.addEventListener('pointerup', (e) => {
    if (down && moved <= 6) { const r = cv.getBoundingClientRect(); room.tap(e.clientX - r.left, e.clientY - r.top); }
    down = null;
  });
  cv.addEventListener('pointercancel', () => { down = null; });
  addEventListener('keydown', (e) => {
    if (stage.hidden) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { turn += e.key === 'ArrowLeft' ? 0.2 : -0.2; room.redraw(); }
    if (e.key === 'Escape') { if (room.tagOpen) room.closeTag(); else goOut(); }
  });
  stage.querySelector('.c1-turn').addEventListener('click', () => { const from = turn, t0 = performance.now(); const go = () => { const e = Math.min(1, (performance.now() - t0) / 900); turn = from + smooth(e) * Math.PI / 2; room.redraw(); if (e < 1 && !W.reduced()) requestAnimationFrame(go); else if (W.reduced()) { turn = from + Math.PI / 2; room.redraw(); } }; go(); });
  // inertia
  (function spin() { if (!down && Math.abs(vel) > 0.0005 && !stage.hidden) { turn += vel; vel *= 0.92; } requestAnimationFrame(spin); })();

  // ---------- in and out: the cottage rises into the diorama, its lid lifts away ----------
  let state = 'out';
  const tag = worldTag(ctx, { at: () => ctx.door(), html: '<span class="k">About</span><span class="a">Step into the study ›</span>', when: () => state === 'out', onClick: () => goIn() });
  void tag;
  /** Where the diorama sits on screen, and where the cottage is, for the rise. */
  function riseFrom() {
    const [cx, cy] = ctx.screen(ctx.cottage());
    const r = dio.getBoundingClientRect();
    const sc = clamp((32 * W.zoom() * 2.4) / Math.max(1, r.width * 0.62), 0.04, 0.6);
    return { dx: cx - (r.left + r.width / 2), dy: cy - (r.top + r.height * 0.52), sc };
  }
  async function goIn() {
    if (state !== 'out') return;
    state = 'going';
    await W.frame(ctx.spot(ctx.cottage(), 46), { fill: 0.8, zmax: 3, dur: 700 });
    stage.hidden = false;
    room.state.bramble.mode = room.state.bramble.mode === 'away' ? 'away' : 'armchair';
    hint.classList.remove('gone');
    turn = TURN0;
    if (W.reduced()) { opening = 1; lidUp = 1; room.start(); room.redraw(); state = 'in'; return; }
    opening = 0; lidUp = 0;
    room.start();
    const { dx, dy, sc } = riseFrom();
    stage.classList.add('rising');
    const rise = dio.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${sc})` }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    stage.querySelector('.c1-wash').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
    bio.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 1300, fill: 'backwards' });
    await rise.finished.catch(() => {});
    stage.classList.remove('rising');
    sfx.paper();
    const t0 = performance.now();
    await new Promise((res) => { const step = () => { const e = Math.min(1, (performance.now() - t0) / 1100); lidUp = smooth(e); if (e < 1) requestAnimationFrame(step); else res(); }; step(); });
    opening = 1;
    state = 'in';
  }
  async function goOut(then) {
    if (state !== 'in') { then?.(); return; }
    state = 'going';
    room.closeTag();
    if (!W.reduced()) {
      opening = 0;
      const t0 = performance.now();
      await new Promise((res) => { const step = () => { const e = Math.min(1, (performance.now() - t0) / 600); lidUp = 1 - smooth(e); if (e < 1) requestAnimationFrame(step); else res(); }; step(); });
      const { dx, dy, sc } = riseFrom();
      stage.querySelector('.c1-wash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' });
      bio.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
      await dio.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${sc})` }], { duration: 750, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' }).finished.catch(() => {});
      stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    }
    stage.hidden = true;
    room.stop();
    state = 'out';
    if (then) then(); else W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur: 900 });
  }
  stage.querySelector('.c1-out').addEventListener('click', () => goOut());

  // tapping the cottage on the island goes in too
  W.onTap((sx, sy) => {
    if (W.selected() !== 'about' || state !== 'out') return false;
    const [cx, cy] = ctx.screen(ctx.cottage());
    if (Math.hypot(cx - sx, cy - sy) < 40 * Math.max(1, W.zoom())) { goIn(); return true; }
    return false;
  });
  W.own('about', {
    enter({ dur }) { W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur }); },
    leave() { if (state !== 'out') { stage.hidden = true; room.stop(); state = 'out'; } },
  });
  // panel switches
  ctx.panel.querySelector('.c1-zoom').addEventListener('click', () => { if (state === 'in') room.zoomies(); else W.toast('Step into the study first'); });
  ctx.panel.querySelector('.c1-snake').addEventListener('click', () => { room.state.snake.next = room.t; });
  // a deep link (/about/?in) opens the study straight away
  if (ctx.q.has('in')) { const wait = () => (W.ready() && W.selected() === 'about' ? setTimeout(goIn, 900) : setTimeout(wait, 200)); wait(); }
}
