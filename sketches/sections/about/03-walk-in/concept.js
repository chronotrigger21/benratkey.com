// About concept 03: walk in (docs/sections/about.md, direction c). Land on the About island and the
// cottage's door gets a tag: "Come in". The door grows to fill the screen and swings open, and you're
// standing inside the study, close up, facing one wall: the desk. Swipe (or the arrows, or ← →) to turn
// to the next wall: the fire, the shelves, the window, round and back to the desk. Each wall carries
// one part of the bio on a card (on a phone, under the room). Tags on things carry names and facts
// only, no copy slots (the words live on the walls' cards). Claude: a sticker on the monitor. Bramble
// sits on the keyboard; Big Boy watches from under the window and does the zoomies up the bookcase.
import { startAbout, worldTag } from '../_shared/concept.js';
import { createRoom } from '../_shared/room.js';
import { BOOKS, POST } from '../_shared/books.js';
import { KIT, FRONT } from '../../../../site/world/knicks/kit.js';
import { proj } from '../../../../site/world/iso.js';
import { h, slot, smooth, lerp } from '../_shared/ui.js';
import { sfx } from '../_shared/sounds.js';
import { walkIn, STOPS } from './walkin.js';
import './concept.css';

const OFF = 0.36; // the three-quarter angle: a little of the next wall shows
const N = STOPS.length;
const mod = (a, n) => ((a % n) + n) % n;

startAbout({
  id: '03-walk-in', name: 'Walk in',
  panelRows: `<p class="kb-row"><span>Eggs</span><button type="button" class="kb-hide c3-zoom">Zoomies now</button><button type="button" class="kb-hide c3-snake">Snake now</button></p>`,
  panelNote: 'Swipe the room (or ← →) to turn to the next wall. Each wall has its part of the bio.',
  setup,
});

/** Each wall's part of the bio (copy slots; labels only). */
const CARDS = {
  desk: `<p class="k">The desk</p><h2>Ben Ratkey</h2>${slot('One line: who you are')}${slot('A short paragraph: what you do', 'tall')}`,
  fire: `<p class="k">The fire</p>${slot('A short paragraph: off the clock, what you love', 'tall')}`,
  shelves: `<p class="k">The shelves</p>${slot('One line: what you read')}<p class="c3-links"><a href="${POST.path}" data-go="${POST.path}">${POST.title} ›</a></p>`,
  window: `<p class="k">The window</p>${slot('One line: what you’re working on now')}<p class="c3-links"><a href="/contact/" data-go="/contact/">Contact ›</a><a href="/projects/" data-go="/projects/">Projects ›</a><a href="/guestbook/" data-go="/guestbook/">Sign the guestbook ›</a></p>`,
};

function setup(ctx) {
  const { W } = ctx;
  const stage = h(`<section class="ab-stage c3-stage" aria-label="Inside the study" hidden>
    <canvas class="ab-room" aria-label="Inside the study, facing one wall. Swipe to turn to the next; tap things."></canvas>
    <article class="ab-bio c3-card" aria-live="polite"><div class="c3-body"></div>
      <nav class="c3-nav" aria-label="The walls">
        <button type="button" class="c3-prev" aria-label="Turn left">‹</button>
        <span class="c3-dots">${STOPS.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.name}"><span>${s.name.replace('The ', '')}</span></button>`).join('')}</span>
        <button type="button" class="c3-next" aria-label="Turn right">›</button>
      </nav>
    </article>
    <p class="ab-hint">Swipe to turn round · tap things</p>
    <div class="ab-act"><button type="button" class="c3-out">‹ Step outside</button></div>
    <div class="c3-door" aria-hidden="true"><div class="c3-leaf"><i></i><i></i><i></i><i></i><b></b></div></div>
  </section>`);
  document.body.append(stage);
  const cv = stage.querySelector('canvas'), card = stage.querySelector('.c3-card'), body = stage.querySelector('.c3-body'), hint = stage.querySelector('.ab-hint');
  const door = stage.querySelector('.c3-door'), leaf = stage.querySelector('.c3-leaf');
  stage.addEventListener('click', (e) => { const a = e.target.closest('.c3-card a[data-go]'); if (a) { e.preventDefault(); goOut(() => W.go(a.dataset.go)); } });

  // ---------- the camera: pos is the wall you face (0 desk … 3 window), fractional while turning ----------
  let pos = 0, target = 0, shown = -1;
  const phone = () => innerWidth < 720;
  function area(w, hh) { return phone() ? { x: 0, y: 56, w, h: Math.max(200, card.offsetTop) - 70 } : { x: 0, y: 30, w: w - Math.min(420, w * 0.34), h: hh - 70 }; }
  const fit = { fixed: true, s: 1, ox: 0, oy: 0 };
  function camera() {
    const i0 = Math.floor(pos), f = pos - i0;
    const A = STOPS[mod(i0, N)], B = STOPS[mod(i0 + 1, N)];
    const turn = pos * (Math.PI / 2) + OFF;
    const F = A.focus.map((v, j) => lerp(v, B.focus[j], f));
    // stepping back a little mid-turn, as if turning on the spot
    const back = 1 + 0.28 * Math.sin(Math.PI * f);
    const span = [lerp(A.span[0], B.span[0], f) * back, lerp(A.span[1], B.span[1], f) * back];
    const w = cv.clientWidth, hh = cv.clientHeight, ar = area(w, hh);
    const s = Math.min(ar.w / span[0], ar.h / span[1]);
    const a = turn + FRONT, c = Math.cos(a), sn = Math.sin(a);
    const [X, Y] = proj(F[0] * c - F[1] * sn, F[0] * sn + F[1] * c, F[2]);
    Object.assign(fit, { s, ox: ar.x + ar.w / 2 - X * s, oy: ar.y + ar.h / 2 - Y * s });
    return turn;
  }
  const room = createRoom({
    W, canvas: cv, host: stage, words: 'name',
    eggs: { zoomies: false, drawer: false, bramble: 'keyboard' },
    build: (look, st) => walkIn(KIT, { books: BOOKS, seasonal: look.seasonal, lampOn: st.lampOn, mushroom: st.mushroom }),
    view: () => ({ turn: camera(), fit, center: [0, 0], bg: '#3a2f24' }),
  });

  // ---------- the card: the wall's part of the bio ----------
  function showCard(i, dir = 0) {
    if (i === shown) return;
    shown = i;
    body.innerHTML = CARDS[STOPS[i].id];
    for (const b of stage.querySelectorAll('.c3-dots button')) b.toggleAttribute('aria-current', +b.dataset.i === i);
    if (!W.reduced() && dir) body.animate([{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }

  // ---------- turning: a settle toward `target`, swipes and buttons move it ----------
  let anim = 0;
  function go(to) {
    const dir = Math.sign(to - target) || 0;
    target = to; room.closeTag(); hint.classList.add('gone');
    showCard(mod(Math.round(to), N), dir);
    if (W.reduced()) { pos = target; room.redraw(); return; }
    sfx.paper();
    const from = pos, t0 = performance.now(), dur = 650 + 250 * Math.min(2, Math.abs(to - from));
    cancelAnimationFrame(anim);
    const step = () => { const e = Math.min(1, (performance.now() - t0) / dur); pos = from + (target - from) * smooth(e); if (W.reduced()) room.redraw(); if (e < 1) anim = requestAnimationFrame(step); };
    step();
    clearTimeout(zoomTimer); if (STOPS[mod(Math.round(to), N)].id === 'shelves') zoomTimer = setTimeout(maybeZoom, 5000);
  }
  stage.querySelector('.c3-prev').addEventListener('click', () => go(Math.round(target) - 1));
  stage.querySelector('.c3-next').addEventListener('click', () => go(Math.round(target) + 1));
  for (const b of stage.querySelectorAll('.c3-dots button')) b.addEventListener('click', () => {
    // the shortest way round to that wall
    const cur = Math.round(target), want = +b.dataset.i; let d = mod(want - mod(cur, N), N); if (d > N / 2) d -= N;
    go(cur + d);
  });
  let down = null, moved = 0;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, p: pos }; moved = 0; cancelAnimationFrame(anim); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    room.point(e.clientX - r.left, e.clientY - r.top);
    if (!down) return;
    const dx = e.clientX - down.x; moved = Math.max(moved, Math.abs(dx), Math.abs(e.clientY - down.y));
    if (moved > 6) { pos = down.p - dx / Math.max(260, cv.clientWidth * 0.7); target = pos; room.closeTag(); if (W.reduced()) room.redraw(); }
  });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (moved <= 6) {
      if (Math.abs(pos - Math.round(pos)) > 1e-3) go(Math.round(pos)); // a tap mid-turn finishes the turn
      const r = cv.getBoundingClientRect(); room.tap(e.clientX - r.left, e.clientY - r.top);
    }
    else go(Math.abs(dx) > 40 ? Math.round(down.p) - Math.sign(dx) : Math.round(down.p));
    down = null;
  });
  cv.addEventListener('pointercancel', () => { if (down) go(Math.round(down.p)); down = null; });
  addEventListener('keydown', (e) => {
    if (stage.hidden || state !== 'in') return;
    if (e.key === 'ArrowLeft') go(Math.round(target) - 1);
    if (e.key === 'ArrowRight') go(Math.round(target) + 1);
    if (e.key === 'Escape') { if (room.tagOpen) room.closeTag(); else goOut(); }
  });

  // the zoomies: once in a while when you're at the shelves (and from the panel)
  let zoomTimer = 0, zoomed = 0;
  function maybeZoom() { if (state === 'in' && STOPS[mod(Math.round(target), N)].id === 'shelves' && !room.tagOpen && performance.now() - zoomed > 40000) { zoomed = performance.now(); room.zoomies(); } }

  // ---------- in and out: the door grows to fill the screen and swings open ----------
  let state = 'out';
  worldTag(ctx, { at: () => ctx.door(), html: '<span class="k">About</span><span class="a">Come in ›</span>', when: () => state === 'out', onClick: () => goIn() });
  // the door at rest: a portrait leaf the screen's height, in the middle; the doorway is where it stands
  const doorRect = () => { const dw = Math.min(innerWidth, innerHeight * 0.58); return { l: (innerWidth - dw) / 2, w: dw }; };
  function doorFrom() {
    const [x, y] = ctx.screen(ctx.door());
    const s = (16 * Math.max(0.6, W.zoom()) * 2.2) / innerHeight; // about the cottage door's height on screen
    return `translate(${x - innerWidth / 2}px, ${y - innerHeight / 2}px) scale(${s})`;
  }
  const through = (open) => { const { l } = doorRect(); return open ? 'inset(0px 0px)' : `inset(0px ${l}px)`; };
  async function goIn() {
    if (state !== 'out') return;
    state = 'going';
    await W.frame(ctx.spot(ctx.door(), 34), { fill: 0.8, zmax: 3.2, dur: 700 });
    stage.hidden = false;
    pos = target = 0; shown = -1; showCard(0);
    hint.classList.remove('gone');
    room.start();
    if (W.reduced()) { door.hidden = true; state = 'in'; return; }
    // 1. the door grows from the cottage's over the world
    door.hidden = false; leaf.style.transform = '';
    stage.classList.add('entering'); cv.style.visibility = 'hidden';
    await door.animate([{ transform: doorFrom() }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' }).finished.catch(() => {});
    // 2. it stands in the cottage's wall; it swings open on the room
    stage.classList.add('doorway'); cv.style.clipPath = through(false); cv.style.visibility = '';
    sfx.drawer();
    await leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-104deg)' }], { duration: 800, easing: 'cubic-bezier(0.5, 0, 0.3, 1)', fill: 'forwards' }).finished.catch(() => {});
    // 3. through it: the doorway opens out to the whole screen
    door.hidden = true;
    await cv.animate([{ clipPath: through(false) }, { clipPath: through(true) }], { duration: 450, easing: 'ease-in' }).finished.catch(() => {});
    cv.style.clipPath = '';
    stage.classList.remove('entering', 'doorway');
    leaf.getAnimations().forEach((x) => x.cancel());
    card.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
    state = 'in';
  }
  async function goOut(then) {
    if (state !== 'in') { then?.(); return; }
    state = 'going';
    room.closeTag(); clearTimeout(zoomTimer);
    if (!W.reduced()) {
      stage.classList.add('entering', 'doorway');
      await cv.animate([{ clipPath: through(true) }, { clipPath: through(false) }], { duration: 400, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
      door.hidden = false;
      await leaf.animate([{ transform: 'rotateY(-104deg)' }, { transform: 'rotateY(0deg)' }], { duration: 550, easing: 'ease-in' }).finished.catch(() => {});
      sfx.thump();
      room.stop();
      cv.style.visibility = 'hidden'; cv.getAnimations().forEach((x) => x.cancel());
      stage.classList.remove('doorway');
      await door.animate([{ transform: 'none' }, { transform: doorFrom() }], { duration: 650, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)', fill: 'forwards' }).finished.catch(() => {});
      door.getAnimations().forEach((x) => x.cancel());
      cv.style.visibility = '';
      stage.classList.remove('entering');
    }
    stage.hidden = true; door.hidden = true;
    room.stop();
    state = 'out';
    if (then) then(); else W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur: 900 });
  }
  stage.querySelector('.c3-out').addEventListener('click', () => goOut());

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
  ctx.panel.querySelector('.c3-zoom').addEventListener('click', () => {
    if (state !== 'in') { W.toast('Come in first'); return; }
    const want = STOPS.findIndex((s) => s.id === 'shelves'), cur = Math.round(target);
    let d = mod(want - mod(cur, N), N); if (d > N / 2) d -= N;
    if (d) go(cur + d);
    setTimeout(() => { zoomed = performance.now(); room.zoomies(); }, d ? 1100 : 0);
  });
  ctx.panel.querySelector('.c3-snake').addEventListener('click', () => { room.state.snake.next = room.t; });
  // /about/?in walks straight in; ?wall=fire (desk, fire, shelves, window) starts at that wall
  if (ctx.q.has('in')) {
    const wi = Math.max(0, STOPS.findIndex((s) => s.id === ctx.q.get('wall')));
    const wait = () => (W.ready() && W.selected() === 'about' ? setTimeout(async () => { await goIn(); if (wi) { pos = target = wi; showCard(wi); } }, 900) : setTimeout(wait, 200));
    wait();
  }
}
