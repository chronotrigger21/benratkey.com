// About concept 04: the tunnel book (docs/sections/about.md, direction d). Land on the About island and
// the cottage gets a tag: "Open the tunnel book". The book unfolds out of the cottage: a kraft cover
// with a cottage-shaped window cut in it, and behind it, layer on layer of cut paper, the study seen
// straight on: the fire and the window and the shelves at the back, the desk, the armchair, a plant
// and Big Boy at the front. Move the pointer, or tilt the phone, and the layers shift against each
// other (pointer parallax). Words: the bio only, on a card beside the book; nothing in the study has
// a tag (tap things and they answer: the fire crackles, Pepper's eye opens, the clock spins, Big Boy
// pounces where you tap the floor). Claude: a greeting in the console when the computer opens it.
import { startAbout, worldTag } from '../_shared/concept.js';
import { createRoom } from '../_shared/room.js';
import { frontCam } from '../_shared/paint.js';
import { perch } from '../_shared/perch.js';
import { BOOKS } from '../_shared/books.js';
import { KIT } from '../../../../site/world/knicks/kit.js';
import { h, slot, clamp, lerp } from '../_shared/ui.js';
import { sfx } from '../_shared/sounds.js';
import { slab, SLABS } from './tunnel.js';
import './concept.css';

const TILT = 0.2, P = 1000; // the camera's tip; the CSS perspective, px

startAbout({
  id: '04-tunnel-book', name: 'The tunnel book',
  panelRows: `<p class="kb-row"><span>Depth</span><a href="?" class="c4-depth" data-v="1">Shallow</a><a href="?" class="c4-depth" data-v="2">Deep</a></p>`,
  panelNote: 'Move the pointer over the book (or tilt the phone; or drag) and the layers shift. Tap things: they answer, but nothing has a tag.',
  setup,
});

/** The cut-paper frames between the layers: an outer rectangle with an opening (even-odd), in a 100×80 box. */
const FRAMES = {
  // the cover: a cottage's front, its door and window cut out as one opening under a gable
  cover: 'M0 0H100V80H0Z M14 76V30L50 7L86 30V76Z',
  // a valance of scallops across the top, a pillar each side
  D: 'M0 0H100V80H0Z M7 78V20Q13.5 26 20 20Q26.5 26 33 20Q39.5 26 46 20Q52.5 26 59 20Q65.5 26 72 20Q78.5 26 85 20Q89 24 93 20V78Z',
  // a ceiling beam and its brackets
  C: 'M0 0H100V80H0Z M3 79V17Q3 13 9 13H91Q97 13 97 17V79Z',
};

function setup(ctx) {
  const { W, q } = ctx;
  const deep = q.get('depth') === '2' ? 1.7 : 1;
  for (const a of ctx.panel.querySelectorAll('.c4-depth')) {
    const p = new URLSearchParams(location.search); p.set('depth', a.dataset.v); a.href = `${location.pathname}?${p}`;
    if ((a.dataset.v === '2') === (deep > 1)) a.setAttribute('aria-current', 'true');
  }
  const frame = (id, cls) => `<svg class="c4-frame ${cls}" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd" d="${FRAMES[id]}"/></svg>`;
  const stage = h(`<section class="ab-stage c4-stage" aria-label="The tunnel book" hidden>
    <div class="c4-wash"></div>
    <div class="c4-book" aria-label="The study as a tunnel book: layers of cut paper. Move the pointer or tilt to look in; tap things.">
      ${SLABS.map((s) => `<div class="c4-layer" data-slab="${s.id}" style="--d:${s.depth * deep}"><canvas></canvas>${s.id === 'C' ? frame('C', 'f-c') : s.id === 'D' ? frame('D', 'f-d') : ''}</div>`).join('')}
      <div class="c4-layer c4-cover" style="--d:0">${frame('cover', 'f-cover')}</div>
      <div class="c4-touch"></div>
    </div>
    <article class="ab-bio c4-bio" aria-label="About Ben">
      <p class="k">About</p>
      <h2>Ben Ratkey</h2>
      ${slot('One line: who you are')}
      ${slot('A short paragraph: what you do, what you love', 'tall')}
      ${slot('One line: what you’re working on now')}
      <p class="c4-more"><a href="/contact/" data-go="/contact/">Contact ›</a></p>
    </article>
    <p class="ab-hint">Move to look in · tap things</p>
    <div class="ab-act"><button type="button" class="c4-out">‹ Close the book</button></div>
  </section>`);
  document.body.append(stage);
  const book = stage.querySelector('.c4-book'), bio = stage.querySelector('.c4-bio'), hint = stage.querySelector('.ab-hint'), touch = stage.querySelector('.c4-touch');
  for (const a of stage.querySelectorAll('a[data-go]')) a.addEventListener('click', (e) => { e.preventDefault(); goOut(() => W.go(a.dataset.go)); });

  // ---------- the layers: one room per slab, all with the same straight-on camera and fit ----------
  const cam = frontCam(TILT);
  const fit = { fixed: true, s: 1, ox: 0, oy: 0 };
  function fitTo(cv) {
    const w = cv.clientWidth, hh = cv.clientHeight;
    const s = w / 98;
    // centre on the room's middle at the back wall: y 0, z 23
    Object.assign(fit, { s, ox: w / 2, oy: hh * 0.5 + (23 * Math.cos(TILT) - -36 * Math.sin(TILT)) * s });
    return fit;
  }
  const rooms = SLABS.map((S) => {
    const cv = stage.querySelector(`.c4-layer[data-slab="${S.id}"] canvas`);
    return createRoom({
      W, canvas: cv, host: stage, words: 'none', cam,
      eggs: { zoomies: false, drawer: false, bramble: S.id === 'C' ? 'armchair' : 'away' },
      build: (lk, st) => slab(KIT, S.id, { books: BOOKS, seasonal: lk.seasonal, lampOn: st.lampOn, mushroom: st.mushroom }),
      view: () => ({ turn: 0, fit: fitTo(cv), center: [0, 0], keepWalls: true, bg: null }),
      onTapExtra: (hit) => {
        if (hit?.id !== 'computer') return false;
        // the computer: dev mode, the console, and a line from Claude in it
        const go = () => { W.console()?.open(); setTimeout(greet, 250); };
        if (!W.isDev()) { W.setMode(true); setTimeout(go, W.reduced() ? 50 : 1300); } else go();
        return true;
      },
    });
  });
  const [rA, rB, rC, rD] = rooms;
  rD.state.bigboy.heading = -Math.PI / 2; // side on, facing right
  window.__tunnel = { rooms, slabs: SLABS };
  function greet() {
    const log = document.querySelector('.cx-log');
    if (!log || log.querySelector('.c4-claude')) return;
    log.insertAdjacentHTML('beforeend', `<div class="cx-entry c4-claude"><div class="cx-out"><b class="c4-claude-n">claude</b> › ${slot('One line: Claude’s hello in the console')}</div></div>`);
    log.scrollTop = log.scrollHeight;
  }
  perch({ room: rC, card: bio, W });

  // ---------- parallax: the pointer (or the phone's tilt, or a drag) moves the eye ----------
  let ex = 0, ey = 0, tx = 0, ty = 0, raf = 0, drag = null;
  const setEye = () => {
    ex = lerp(ex, tx, 0.14); ey = lerp(ey, ty, 0.14);
    book.style.perspectiveOrigin = `${50 + ex * 42}% ${46 + ey * 30}%`;
    if (Math.abs(ex - tx) + Math.abs(ey - ty) > 0.002 && !stage.hidden) raf = requestAnimationFrame(setEye); else raf = 0;
  };
  const aim = (x, y) => { if (W.reduced()) return; tx = clamp(x, -1, 1); ty = clamp(y, -1, 1); if (!raf) raf = requestAnimationFrame(setEye); };
  stage.addEventListener('pointermove', (e) => {
    if (drag) { aim(drag.tx - (e.clientX - drag.x) / 160, drag.ty - (e.clientY - drag.y) / 160); return; }
    if (e.pointerType !== 'mouse') return;
    const r = book.getBoundingClientRect();
    aim(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
    // Big Boy watches the pointer
    const lr = layerXY(3, e.clientX, e.clientY);
    if (lr) rD.state.bigboy.look = [22, -(lr.x - fit.ox) / fit.s, 0];
  });
  addEventListener('deviceorientation', (e) => {
    if (stage.hidden || e.gamma == null || drag) return;
    aim(e.gamma / 25, (e.beta - 45) / 25);
  });

  // ---------- taps: ask the layers front to back what's under the finger ----------
  function layerXY(i, cx, cy) {
    const cv = rooms[i].canvas, r = cv.getBoundingClientRect();
    if (!r.width) return null;
    return { x: (cx - r.left) * (cv.clientWidth / r.width), y: (cy - r.top) * (cv.clientHeight / r.height) };
  }
  touch.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, tx, ty, moved: 0 }; touch.setPointerCapture(e.pointerId); });
  touch.addEventListener('pointermove', (e) => { if (drag) drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); });
  touch.addEventListener('pointerup', (e) => {
    const d = drag; drag = null;
    if (!d || d.moved > 8) return;
    hint.classList.add('gone');
    for (let i = rooms.length - 1; i >= 0; i--) {
      const p = layerXY(i, e.clientX, e.clientY);
      if (p && rooms[i].hitAt(p.x, p.y)) { rooms[i].tap(p.x, p.y); return; }
    }
    // nothing there: Big Boy pounces toward where you tapped
    const p = layerXY(3, e.clientX, e.clientY), B = rD.state.bigboy;
    if (p && B.mode === 'crouch') { const y = -(p.x - fit.ox) / fit.s; if (Math.abs(y - B.at[1]) > 3) rD.pounce([B.at[0], clamp(y, B.at[1] - 26, B.at[1] + 26), 0]); }
  });
  touch.addEventListener('pointercancel', () => { drag = null; });

  // ---------- in and out: the book unfolds out of the cottage ----------
  let state = 'out';
  worldTag(ctx, { at: () => ctx.door(), html: '<span class="k">About</span><span class="a">Open the tunnel book ›</span>', when: () => state === 'out', onClick: () => goIn() });
  function fromCottage() {
    const [x, y] = ctx.screen(ctx.cottage());
    const r = book.getBoundingClientRect();
    const sc = clamp((30 * Math.max(0.6, W.zoom()) * 2.2) / Math.max(1, r.width), 0.03, 0.5);
    return `translate(${x - (r.left + r.width / 2)}px, ${y - (r.top + r.height / 2)}px) scale(${sc})`;
  }
  const layers = [...stage.querySelectorAll('.c4-layer')];
  // an animation's end, or a deadline (a custom-property animation has been seen to hang in a busy tab)
  const settled = (an, ms) => Promise.race([an.finished.catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
  async function goIn() {
    if (state !== 'out') return;
    state = 'going';
    await W.frame(ctx.spot(ctx.cottage(), 40), { fill: 0.8, zmax: 3, dur: 700 });
    stage.hidden = false;
    hint.classList.remove('gone');
    tx = ty = ex = ey = 0; book.style.perspectiveOrigin = '';
    for (const r of rooms) r.start();
    if (W.reduced()) { state = 'in'; return; }
    stage.classList.add('opening');
    stage.querySelector('.c4-wash').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800 });
    // the book comes out of the cottage closed (the layers flat together), then opens out like a concertina
    for (const l of layers) l.style.setProperty('--open', '0');
    await book.animate([{ transform: fromCottage() }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }).finished.catch(() => {});
    sfx.paper();
    await Promise.all(layers.map((l) => settled(l.animate([{ '--open': 0 }, { '--open': 1 }], { duration: 900, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }), 1400)));
    for (const l of layers) l.style.removeProperty('--open');
    stage.classList.remove('opening');
    bio.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
    // a little look round, so you see it's deep
    aim(0.5, -0.2); setTimeout(() => aim(-0.3, 0.1), 700); setTimeout(() => aim(0, 0), 1400);
    state = 'in';
  }
  async function goOut(then) {
    if (state !== 'in') { then?.(); return; }
    state = 'going';
    for (const r of rooms) r.closeTag();
    if (!W.reduced()) {
      stage.classList.add('opening');
      aim(0, 0);
      await Promise.all(layers.map((l) => settled(l.animate([{ '--open': 1 }, { '--open': 0 }], { duration: 500, easing: 'ease-in', fill: 'forwards' }), 900)));
      sfx.thump();
      stage.querySelector('.c4-wash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: 'forwards' });
      bio.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      await book.animate([{ transform: 'none' }, { transform: fromCottage() }], { duration: 650, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)', fill: 'forwards' }).finished.catch(() => {});
      stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      stage.classList.remove('opening');
    }
    stage.hidden = true;
    for (const r of rooms) r.stop();
    state = 'out';
    if (then) then(); else W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur: 900 });
  }
  stage.querySelector('.c4-out').addEventListener('click', () => goOut());
  addEventListener('keydown', (e) => { if (!stage.hidden && e.key === 'Escape') goOut(); });

  W.onTap((sx, sy) => {
    if (W.selected() !== 'about' || state !== 'out') return false;
    const [cx, cy] = ctx.screen(ctx.cottage());
    if (Math.hypot(cx - sx, cy - sy) < 40 * Math.max(1, W.zoom())) { goIn(); return true; }
    return false;
  });
  W.own('about', {
    enter({ dur }) { W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur }); },
    leave() { if (state !== 'out') { stage.hidden = true; for (const r of rooms) r.stop(); state = 'out'; } },
  });
  if (q.has('in')) { const wait = () => (W.ready() && W.selected() === 'about' ? setTimeout(goIn, 900) : setTimeout(wait, 200)); wait(); }
  void rA; void rB;
}
