// About concept 05: the lighthouse keeper's room (turnable; docs/sections/about.md, direction e).
// The tag is on the lighthouse, not the cottage: "Climb the lighthouse". The view opens out of the
// lantern like an iris into the round room under it: windows all round showing the world's sky and
// sea (at night the beam passes over them from above), the stove where the cottage has its fire, a
// shelf over it for the clock and the season, the desk under the back window, curved shelves, the
// armchair and the pets. Drag to look round; the panels in front lift away.
// Words: the bio is in the keeper's log on the desk (tap it to open), plus name tags with a copy slot
// on everything. Claude: a little boxy paper critter by the server. The shelves are the Memex
// stand-in ("lately, from Memex"), so Ben can compare it with the 2023 books in the other concepts.
import { startAbout, worldTag } from '../_shared/concept.js';
import { createRoom } from '../_shared/room.js';
import { perch } from '../_shared/perch.js';
import { BOOKS } from '../_shared/books.js';
import { KIT } from '../../../../site/world/knicks/kit.js';
import { h, slot, smooth } from '../_shared/ui.js';
import { sfx } from '../_shared/sounds.js';
import { keeperRoom } from './keeper.js';
import './concept.css';

const TURN0 = 0.2;

startAbout({
  id: '05-keepers-room', name: 'The keeper’s room',
  panelRows: `<p class="kb-row"><span>Shelf</span><a href="?" class="c5-shelf" data-v="memex">Memex stand-in</a><a href="?" class="c5-shelf" data-v="books">2023 books</a></p>`,
  panelNote: 'Drag to look round. Tap the log on the desk for the bio. The drawer opens after the clock is wound back three times.',
  setup,
});

function setup(ctx) {
  const { W, q } = ctx;
  const memex = q.get('shelf') !== 'books';
  for (const a of ctx.panel.querySelectorAll('.c5-shelf')) {
    const p = new URLSearchParams(location.search); p.set('shelf', a.dataset.v); a.href = `${location.pathname}?${p}`;
    if ((a.dataset.v === 'memex') === memex) a.setAttribute('aria-current', 'true');
  }
  const stage = h(`<section class="ab-stage c5-stage" aria-label="The keeper’s room" hidden>
    <canvas class="ab-room" aria-label="The keeper’s room, round, under the lantern. Drag to look round; tap things."></canvas>
    <article class="c5-log" aria-label="The keeper’s log" hidden>
      <div class="c5-pages">
        <section class="c5-page">
          <p class="c5-k">The keeper’s log</p>
          <h2>Ben Ratkey</h2>
          <p class="c5-col">Who keeps this light</p>${slot('One line: who you are')}
          <p class="c5-col">The work</p>${slot('A short paragraph: what you do, what you love', 'tall')}
        </section>
        <section class="c5-page">
          <p class="c5-col">On the desk lately</p>${slot('One line: what you’re working on now')}
          <p class="c5-col">Signals</p>
          <p class="c5-sig"><a href="/contact/" data-go="/contact/">Contact ›</a> <a href="/projects/" data-go="/projects/">Projects ›</a> <a href="/guestbook/" data-go="/guestbook/">Sign the guestbook ›</a></p>
        </section>
      </div>
      <button type="button" class="ab-btn c5-close">Close the log</button>
    </article>
    <p class="ab-hint">Drag to look round · tap things · the log on the desk</p>
    <div class="ab-act"><button type="button" class="c5-out">‹ Climb down</button></div>
  </section>`);
  document.body.append(stage);
  const cv = stage.querySelector('canvas'), log = stage.querySelector('.c5-log'), hint = stage.querySelector('.ab-hint');
  for (const a of stage.querySelectorAll('a[data-go]')) a.addEventListener('click', (e) => { e.preventDefault(); goOut(() => W.go(a.dataset.go)); });

  let turn = TURN0, vel = 0;
  const fit = { turns: Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), box: (w, hh) => (w < 720 ? { x: 6, y: 70, w: w - 12, h: hh - 150, zoom: 0.97 } : { x: 40, y: 50, w: w - 80, h: hh - 110, zoom: 1 }) };
  const room = createRoom({
    W, canvas: cv, host: stage, words: 'full',
    eggs: { zoomies: false, drawer: true, bramble: 'armchair' },
    build: (look, st) => keeperRoom(KIT, { books: BOOKS, memex, claude: 'critter', seasonal: look.seasonal, lampOn: st.lampOn, drawerOpen: st.drawerOpen, mushroom: st.mushroom }),
    view: () => ({ turn, fit, center: [0, 0], bg: null }),
    onTapExtra: (hit) => { if (hit?.id === 'logbook') { openLog(); return true; } return false; },
    claudeMoment: () => hop(),
  });
  // Claude's critter hops when tapped (the whole room's canvas gives a little jump where it stands)
  function hop() { if (W.reduced()) return; stage.classList.remove('c5-hop'); void stage.offsetWidth; stage.classList.add('c5-hop'); }
  perch({ room, card: log.querySelector('.c5-page:last-child'), W, after: 7, bottom: 14 });

  // ---------- the log ----------
  function openLog() {
    sfx.paper(); room.closeTag();
    log.hidden = false; hint.classList.add('gone');
    if (!W.reduced()) log.animate([{ opacity: 0, transform: 'translate(-50%, -46%) scale(0.92)' }, { opacity: 1, transform: 'translate(-50%, -50%)' }], { duration: 380, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  }
  const closeLog = () => { log.hidden = true; sfx.paper(); };
  stage.querySelector('.c5-close').addEventListener('click', closeLog);

  // ---------- looking round ----------
  let down = null, moved = 0;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: turn, lx: e.clientX, lt: performance.now() }; moved = 0; vel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    room.point(e.clientX - r.left, e.clientY - r.top);
    if (!down) return;
    const dx = e.clientX - down.x; moved = Math.max(moved, Math.abs(dx), Math.abs(e.clientY - down.y));
    if (moved > 6) {
      turn = down.t - dx * 0.008;
      const now = performance.now(); vel = (-(e.clientX - down.lx) * 0.008 / Math.max(8, now - down.lt)) * 16; down.lx = e.clientX; down.lt = now;
      hint.classList.add('gone'); room.closeTag();
      if (W.reduced()) room.redraw();
    }
  });
  cv.addEventListener('pointerup', (e) => { if (down && moved <= 6) { const r = cv.getBoundingClientRect(); room.tap(e.clientX - r.left, e.clientY - r.top); } down = null; });
  cv.addEventListener('pointercancel', () => { down = null; });
  addEventListener('keydown', (e) => {
    if (stage.hidden) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { turn += e.key === 'ArrowLeft' ? 0.2 : -0.2; room.redraw(); }
    if (e.key === 'Escape') { if (!log.hidden) closeLog(); else if (room.tagOpen) room.closeTag(); else goOut(); }
  });
  (function spin() { if (!down && Math.abs(vel) > 0.0005 && !stage.hidden) { turn += vel; vel *= 0.92; } requestAnimationFrame(spin); })();

  // ---------- up and down the lighthouse: an iris out of the lantern ----------
  let state = 'out';
  const lantern = () => { const b = ctx.lighthouse(); return [b[0], b[1], b[2] + 40]; };
  worldTag(ctx, { at: lantern, html: '<span class="k">About</span><span class="a">Climb the lighthouse ›</span>', when: () => state === 'out', onClick: () => goIn() });
  const iris = (on) => {
    const [x, y] = ctx.screen(lantern());
    const R = Math.hypot(innerWidth, innerHeight);
    if (W.reduced()) return Promise.resolve();
    const a = stage.animate([{ clipPath: `circle(4px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], { duration: on ? 900 : 600, easing: on ? 'cubic-bezier(0.5, 0, 0.2, 1)' : 'cubic-bezier(0.6, 0, 0.8, 0.4)', direction: on ? 'normal' : 'reverse' });
    return a.finished.catch(() => {});
  };
  async function goIn() {
    if (state !== 'out') return;
    state = 'going';
    await W.frame(ctx.spot(lantern(), 34), { fill: 0.8, zmax: 3.2, dur: 900 });
    stage.hidden = false; turn = TURN0; log.hidden = true; hint.classList.remove('gone');
    room.start(); room.redraw();
    sfx.paper();
    await iris(true);
    state = 'in';
  }
  async function goOut(then) {
    if (state !== 'in') { then?.(); return; }
    state = 'going'; room.closeTag();
    await iris(false);
    stage.hidden = true; room.stop(); state = 'out';
    if (then) then(); else W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur: 900 });
  }
  stage.querySelector('.c5-out').addEventListener('click', () => goOut());
  W.onTap((sx, sy) => {
    if (W.selected() !== 'about' || state !== 'out') return false;
    const b = ctx.lighthouse(), [x0, y0] = ctx.screen([b[0], b[1], b[2] + 4]), [x1, y1] = ctx.screen([b[0], b[1], b[2] + 46]);
    if (Math.abs(sx - x0) < 16 * Math.max(1, W.zoom()) && sy < y0 + 8 && sy > y1 - 12) { goIn(); return true; }
    return false;
  });
  W.own('about', {
    enter({ dur }) { W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur }); },
    leave() { if (state !== 'out') { stage.hidden = true; room.stop(); state = 'out'; } },
  });
  if (q.has('in')) { const wait = () => (W.ready() && W.selected() === 'about' ? setTimeout(goIn, 900) : setTimeout(wait, 200)); wait(); }
}
