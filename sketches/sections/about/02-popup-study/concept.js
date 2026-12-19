// About concept 02: the pop-up study (docs/sections/about.md, direction b). Land on the About island and
// the cottage gets a tag: "Open the folder". A kraft folder flies out of the cottage, like a project's;
// its cover swings over to the left and the study folds up off its inside, piece by piece, back to
// front, like a pop-up book. Then the pop-up book's own tricks, which the project pop-ups don't use:
//   lift-the-flaps  the blind over the window, the note against the monitor, the fire screen: each
//                   hides a part of the bio (a paper slip with a copy slot)
//   a pull-tab      at the page's edge: pull it and Big Boy creeps along a slot cut in the floor, his
//                   tail going; let go and he slides back
//   a volvelle      a paper wheel on the facing page: turn it and the room changes season (the mantel,
//                   the fire)
// Words: the bio split across the flaps, and the name with one line on the facing page; tags on
// things carry names only. Claude: a postcard on the mantel.
import { startAbout, worldTag } from '../_shared/concept.js';
import { createRoom } from '../_shared/room.js';
import { ROOM, merge } from '../_shared/furniture.js';
import { petMeshes } from '../_shared/pets.js';
import { perch } from '../_shared/perch.js';
import { fireOf, seasonalOf } from '../_shared/live.js';
import { BOOKS } from '../_shared/books.js';
import { KIT, FRONT } from '../../../../site/world/knicks/kit.js';
import { proj } from '../../../../site/world/iso.js';
import { h, slot, clamp, smooth, lerp } from '../_shared/ui.js';
import { sfx } from '../_shared/sounds.js';
import { ground, pieces, fold, angleAt, standing, note, screen, blind, FLAP_HITS, SLOT, BLIND_SLIP } from './popup.js';
import './concept.css';

const TURN0 = 0.38;
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const FLAPS = {
  blind: { label: 'Under the blind', slot: () => slot('One line: who you are') },
  note: { label: 'The note on the desk', slot: () => slot('A short paragraph: what you do', 'tall') },
  screen: { label: 'Behind the fire screen', slot: () => slot('A short paragraph: off the clock, what you love', 'tall') },
};

startAbout({
  id: '02-popup-study', name: 'The pop-up study',
  panelRows: `<p class="kb-row"><span>Pop-up</span><button type="button" class="kb-hide c2-fold">Fold and open</button></p>`,
  panelNote: 'Lift the flaps (the blind, the note, the fire screen), pull the tab at the page’s edge, turn the wheel on the facing page.',
  setup,
});

/** The volvelle: a season wheel under a cover with a window cut in it, a brass fastener in the middle. */
function volvelle() {
  const wedge = (i, fill) => { const a0 = (-135 + i * 90) * Math.PI / 180, a1 = a0 + Math.PI / 2; return `<path d="M0 0L${(Math.cos(a0) * 96).toFixed(2)} ${(Math.sin(a0) * 96).toFixed(2)}A96 96 0 0 1 ${(Math.cos(a1) * 96).toFixed(2)} ${(Math.sin(a1) * 96).toFixed(2)}Z" fill="${fill}"/>`; };
  const at = (i, r) => { const a = (-90 + i * 90) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const label = (i, t) => { const [x, y] = at(i, 74); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${i * 90} ${x.toFixed(1)} ${y.toFixed(1)})" text-anchor="middle" dominant-baseline="middle">${t}</text>`; };
  const icon = (i, svg) => { const [x, y] = at(i, 46); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${i * 90})">${svg}</g>`; };
  const icons = [
    // spring: three flowers
    '<g><circle cx="-9" cy="2" r="4.5" fill="#d98b9a"/><circle cx="0" cy="-4" r="5" fill="#f3e3b0"/><circle cx="9" cy="2" r="4.5" fill="#d98b9a"/><circle cx="0" cy="-4" r="1.8" fill="#c9a24a"/></g>',
    // summer: a shell
    '<path d="M-11 6Q0 -16 11 6Z" fill="#f0c7a4"/><path d="M0 6V-8M-5 6L-2 -6M5 6L2 -6" stroke="#c98f68" stroke-width="1.2"/>',
    // autumn: a pumpkin
    '<ellipse cx="0" cy="2" rx="11" ry="8" fill="#d9822b"/><path d="M0 -6V-11" stroke="#4c6a33" stroke-width="2.4"/><path d="M-4 -5Q-6 2 -4 9M4 -5Q6 2 4 9" stroke="#b5671d" stroke-width="1.2" fill="none"/>',
    // winter: holly
    '<path d="M-12 0Q-6 -8 0 0Q-6 6 -12 0Z" fill="#4c6a33"/><path d="M12 0Q6 -8 0 0Q6 6 12 0Z" fill="#4c6a33"/><circle cx="-2" cy="-3" r="2.6" fill="#b2322b"/><circle cx="2.6" cy="-1" r="2.6" fill="#b2322b"/>',
  ];
  return `<div class="c2-volv" role="slider" tabindex="0" aria-label="The season wheel" aria-valuemin="0" aria-valuemax="3">
    <svg class="c2-disc" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle r="98" fill="#e9dcc0" stroke="#a5865a" stroke-width="1.5"/>
      ${wedge(0, '#dfe8cf')}${wedge(1, '#f3e2b4')}${wedge(2, '#efc79a')}${wedge(3, '#dde6ea')}
      ${icons.map((s, i) => icon(i, s)).join('')}
      ${['Spring', 'Summer', 'Autumn', 'Winter'].map((t, i) => label(i, t)).join('')}
    </svg>
    <svg class="c2-cover-disc" viewBox="-100 -100 200 200" aria-hidden="true">
      <path fill-rule="evenodd" d="M-100 -100H100V100H-100Z M0 0L-40 -88A96 96 0 0 1 40 -88Z" fill="none"/>
      <path fill-rule="evenodd" d="M0 -100A100 100 0 1 1 0 100A100 100 0 1 1 0 -100Z M0 -6L-42 -86A95 95 0 0 1 42 -86Z" fill="#b48a5a"/>
      <circle r="9" fill="#c9a24a"/><circle r="5" fill="#e0bf6a"/>
    </svg>
  </div>`;
}

function setup(ctx) {
  const { W } = ctx;
  const stage = h(`<section class="ab-stage c2-stage" aria-label="The pop-up study" hidden>
    <div class="c2-wash"></div>
    <div class="c2-folder">
      <div class="c2-page c2-left"><canvas class="ab-room" aria-label="The study, a pop-up: tap things; lift the flaps."></canvas>
        <button type="button" class="c2-tab" aria-label="Pull the tab (Big Boy creeps along the slot)"><span>Pull</span></button>
      </div>
      <div class="c2-page c2-right">
        <article class="c2-face">
          <p class="k">About</p>
          <h2>Ben Ratkey</h2>
          ${slot('One line: what you’re working on now')}
          ${volvelle()}
          <p class="c2-volv-l">Turn the wheel: <b class="c2-season"></b></p>
          <ul class="c2-how"><li>Lift the flaps: the blind, the note on the desk, the fire screen</li><li>Pull the tab at the page’s edge</li></ul>
          <p class="c2-more"><a href="/contact/" data-go="/contact/">Contact ›</a></p>
        </article>
        <div class="c2-cover"><p>About</p><span>Ben Ratkey</span></div>
      </div>
    </div>
    <div class="c2-slips"></div>
    <div class="ab-act"><button type="button" class="c2-out">‹ Close the folder</button></div>
  </section>`);
  document.body.append(stage);
  const folder = stage.querySelector('.c2-folder'), left = stage.querySelector('.c2-left'), right = stage.querySelector('.c2-right'), cover = stage.querySelector('.c2-cover');
  const cv = left.querySelector('canvas'), tab = stage.querySelector('.c2-tab'), slipsEl = stage.querySelector('.c2-slips'), face = stage.querySelector('.c2-face');
  for (const a of stage.querySelectorAll('a[data-go]')) a.addEventListener('click', (e) => { e.preventDefault(); goOut(() => W.go(a.dataset.go)); });

  // ---------- the pop-up's state ----------
  let u = 1;                                   // 0 folded flat … 1 standing
  const flaps = { blind: 0, note: 0, screen: 0 }; // 0 closed … 1 open
  const want = { blind: 0, note: 0, screen: 0 };
  let pull = 0, season = null;                 // the volvelle's season (null: the live one)
  let P = pieces(KIT, { books: BOOKS });       // rebuilt when the season or the lamp changes
  let pKey = '';
  const piecesFor = (look, st) => { const k = `${look.seasonal}|${st.lampOn}|${st.mushroom}`; if (k !== pKey) { pKey = k; P = pieces(KIT, { books: BOOKS, seasonal: look.seasonal, lampOn: st.lampOn, mushroom: st.mushroom }); } return P; };

  // the camera: a fixed fit for the whole room on the left page
  const fit = { fixed: true, s: 1, ox: 0, oy: 0 };
  function fitPage() {
    const w = cv.clientWidth, hh = cv.clientHeight;
    const a = TURN0 + FRONT, c = Math.cos(a), s = Math.sin(a);
    let X0 = Infinity, X1 = -Infinity, Y0 = Infinity, Y1 = -Infinity;
    for (const x of [ROOM.x0, ROOM.x1]) for (const y of [ROOM.y0, ROOM.y1]) for (const z of [0, ROOM.H]) {
      const [X, Y] = proj(x * c - y * s, x * s + y * c, z);
      X0 = Math.min(X0, X); X1 = Math.max(X1, X); Y0 = Math.min(Y0, Y); Y1 = Math.max(Y1, Y);
    }
    const sc = Math.min((w * 0.94) / (X1 - X0), (hh * 0.88) / (Y1 - Y0));
    Object.assign(fit, { s: sc, ox: w / 2 - ((X0 + X1) / 2) * sc, oy: hh * 0.5 - ((Y0 + Y1) / 2) * sc });
    return fit;
  }
  const room = createRoom({
    W, canvas: cv, host: stage, words: 'name',
    eggs: { zoomies: false, drawer: false, bramble: 'armchair' },
    adjust: (L) => (season ? { ...L, season, seasonal: seasonalOf(season), fire: fireOf({ hour: L.hour, season, rain: L.rain, snow: L.snow, fog: L.fog }) } : L),
    build: (look, st) => {
      const Pc = piecesFor(look, st);
      if (st.extraKey !== 'up') { const g = merge(ground(KIT)); g.room = ROOM; return g; }
      const out = standing(KIT, Pc);
      for (const hh of FLAP_HITS) out.hits.push(hh);
      return out;
    },
    view: () => ({
      turn: TURN0, fit: fitPage(), center: [0, 0],
      dyn: () => {
        const out = [];
        if (u < 1) for (const p of P) out.push(...fold(KIT, p, angleAt(p, u)));
        if (u >= 1) out.push(...blind(KIT, flaps.blind).meshes, ...note(KIT, flaps.note).meshes, ...screen(KIT, flaps.screen).meshes);
        if (u >= 1 && room.state.bigboy.mode === 'held') {
          const [a, b] = [SLOT.from, SLOT.to];
          const at = [lerp(a[0], b[0], pull), lerp(a[1], b[1], pull), 0];
          out.push(...petMeshes('bigboy', { pose: 'pounce' }, 1.4 + pull * 1.1 + (W.reduced() ? 0 : Math.sin(performance.now() / 160) * 0.02), at, Math.atan2(b[1] - a[1], b[0] - a[0])));
        }
        return out;
      },
      after: placeSlips,
    }),
    onTapExtra: (hit) => {
      const id = hit?.id || '';
      // the window is behind the blind: the first tap lifts the blind; the window's own tag once it's up
      if (id === 'window' && !want.blind) { flip('blind', 1); return true; }
      if (!id.startsWith('flap:')) return false;
      const f = id.slice(5);
      flip(f, want[f] ? 0 : 1);
      return true;
    },
  });
  room.state.bigboy.heading = Math.atan2(SLOT.to[1] - SLOT.from[1], SLOT.to[0] - SLOT.from[0]);
  window.__popup = { room, flaps, get u() { return u; } };
  perch({ room, card: face, W });

  // ---------- the flaps and their slips ----------
  const slips = {};
  for (const [id, f] of Object.entries(FLAPS)) {
    const el = h(`<div class="c2-slip" data-f="${id}" hidden><p class="k">${f.label}</p>${f.slot()}</div>`);
    slipsEl.append(el); slips[id] = el;
  }
  // each slip's spot, and which corner of the slip sits there ([0, 0] its top left … [1, 0.5] its right middle)
  const flapAt = { blind: () => BLIND_SLIP, note: () => note(KIT, 1).at, screen: () => screen(KIT, 1).at };
  const flapAlign = { blind: [1, 0.5, -8, 0], note: [0, 0, -40, 10], screen: [0, 0, -40, 10] };
  function placeSlips(painter) {
    const r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    for (const [id, el] of Object.entries(slips)) {
      const on = u >= 1 && flaps[id] > 0.55;
      if (el.hidden === on) el.hidden = !on;
      if (!on) continue;
      const [x, y] = painter.P(flapAt[id]());
      const [ax, ay, dx, dy] = flapAlign[id], w = el.offsetWidth, hh = el.offsetHeight;
      const L = clamp(r.left - sr.left + x - ax * w + dx, 8, sr.width - w - 8);
      el.style.transform = `translate(${L.toFixed(1)}px, ${(r.top - sr.top + stage.scrollTop + y - ay * hh + dy).toFixed(1)}px)`;
      el.style.opacity = clamp((flaps[id] - 0.55) / 0.35).toFixed(2);
    }
  }
  function flip(id, to) {
    // one flap at a time: their slips would cover each other (and the other flaps)
    if (to) for (const k of Object.keys(want)) if (k !== id && want[k]) flip(k, 0);
    want[id] = to; room.closeTag();
    sfx.paper();
    if (W.reduced()) { flaps[id] = to; room.redraw(); return; }
    const from = flaps[id], t0 = performance.now();
    const step = () => { const e = Math.min(1, (performance.now() - t0) / 520); flaps[id] = from + (to - from) * smooth(e); if (e < 1 && want[id] === to) requestAnimationFrame(step); };
    step();
  }
  slipsEl.addEventListener('click', (e) => { const s = e.target.closest('.c2-slip'); if (s) flip(s.dataset.f, 0); });

  // ---------- the pull-tab ----------
  let pd = null;
  const tabMax = () => Math.min(150, left.clientWidth * 0.3);
  tab.addEventListener('pointerdown', (e) => {
    if (u < 1) return;
    pd = { x: e.clientX, p: pull }; tab.setPointerCapture(e.pointerId);
    room.state.bigboy.mode = 'held'; room.closeTag();
  });
  tab.addEventListener('pointermove', (e) => {
    if (!pd) return;
    pull = clamp(pd.p + (e.clientX - pd.x) / tabMax());
    tab.style.setProperty('--pull', (pull * tabMax()).toFixed(1) + 'px');
    if (W.reduced()) room.redraw();
  });
  const letGo = () => {
    if (!pd) return; pd = null;
    if (pull > 0.85) sfx.thump();
    const from = pull, t0 = performance.now();
    const step = () => {
      const e = Math.min(1, (performance.now() - t0) / 380);
      pull = from * (1 - smooth(e)); tab.style.setProperty('--pull', (pull * tabMax()).toFixed(1) + 'px');
      if (e < 1 && !W.reduced()) requestAnimationFrame(step); else { pull = 0; tab.style.setProperty('--pull', '0px'); room.state.bigboy.mode = 'crouch'; room.redraw(); }
    };
    step();
  };
  tab.addEventListener('pointerup', letGo);
  tab.addEventListener('pointercancel', letGo);
  // a click without a drag gives it a little tug
  tab.addEventListener('click', () => {
    if (u < 1 || pull) return;
    room.state.bigboy.mode = 'held';
    const t0 = performance.now();
    const step = () => { const e = (performance.now() - t0) / 900; pull = Math.sin(Math.min(1, e) * Math.PI) * 0.6; tab.style.setProperty('--pull', (pull * tabMax()).toFixed(1) + 'px'); if (e < 1 && !W.reduced()) requestAnimationFrame(step); else { pull = 0; tab.style.setProperty('--pull', '0px'); room.state.bigboy.mode = 'crouch'; } };
    step();
  });

  // ---------- the volvelle ----------
  const volv = stage.querySelector('.c2-volv'), disc = volv.querySelector('.c2-disc'), seasonEl = stage.querySelector('.c2-season');
  let rot = 0, vd = null;
  const idxAt = (r) => ((Math.round(-r / 90) % 4) + 4) % 4;
  function setRot(r, snap) {
    rot = r; disc.style.transform = `rotate(${r}deg)`;
    const s = SEASONS[idxAt(r)];
    seasonEl.textContent = s[0].toUpperCase() + s.slice(1);
    volv.setAttribute('aria-valuenow', idxAt(r)); volv.setAttribute('aria-valuetext', s);
    if (snap && s !== (season || room.state.look.season)) { season = s; sfx.ratchet(); room.relook(); }
  }
  const angleOf = (e) => { const r = volv.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  volv.addEventListener('pointerdown', (e) => { vd = { a: angleOf(e), r: rot }; volv.setPointerCapture(e.pointerId); disc.style.transition = 'none'; });
  volv.addEventListener('pointermove', (e) => { if (!vd) return; let d = angleOf(e) - vd.a; setRot(vd.r + d, false); });
  const vEnd = () => { if (!vd) return; vd = null; disc.style.transition = ''; setRot(Math.round(rot / 90) * 90, true); };
  volv.addEventListener('pointerup', vEnd);
  volv.addEventListener('pointercancel', vEnd);
  volv.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setRot(rot + (e.key === 'ArrowRight' ? -90 : 90), true); } });
  setRot(-SEASONS.indexOf(room.state.look.season) * 90, false);

  // ---------- in and out: the folder flies out of the cottage, the cover swings, the study folds up ----------
  let state = 'out';
  worldTag(ctx, { at: () => ctx.door(), html: '<span class="k">About</span><span class="a">Open the folder ›</span>', when: () => state === 'out', onClick: () => goIn() });
  const wide = () => innerWidth >= 760 && innerHeight >= 500;
  function fromCottage() {
    const [x, y] = ctx.screen(ctx.cottage());
    const r = right.getBoundingClientRect();
    const sc = clamp((26 * Math.max(0.6, W.zoom()) * 2.2) / Math.max(1, r.width), 0.03, 0.5);
    return `translate(${x - (r.left + r.width / 2)}px, ${y - (r.top + r.height / 2)}px) scale(${sc})`;
  }
  function setU(to, dur) {
    if (to < 1) room.closeTag();
    if (W.reduced()) { u = to; room.state.extraKey = to >= 1 ? 'up' : 'folding'; room.rebuild(); room.redraw(); return Promise.resolve(); }
    room.state.extraKey = 'folding'; room.rebuild();
    const from = u, t0 = performance.now();
    return new Promise((done) => {
      const step = () => {
        const e = Math.min(1, (performance.now() - t0) / dur); u = from + (to - from) * e;
        if (e < 1) requestAnimationFrame(step);
        else { if (to >= 1) { room.state.extraKey = 'up'; room.rebuild(); } done(); }
      };
      step();
    });
  }
  async function goIn() {
    if (state !== 'out') return;
    state = 'going';
    await W.frame(ctx.spot(ctx.cottage(), 40), { fill: 0.8, zmax: 3, dur: 700 });
    stage.hidden = false;
    for (const k of Object.keys(flaps)) flaps[k] = want[k] = 0;
    room.start();
    if (W.reduced()) { u = 1; room.state.extraKey = 'up'; room.rebuild(); stage.classList.add('open'); state = 'in'; return; }
    u = 0; room.state.extraKey = 'folding'; room.rebuild();
    stage.classList.remove('open'); stage.classList.add('closed');
    stage.querySelector('.c2-wash').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    await folder.animate([{ transform: fromCottage() }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }).finished.catch(() => {});
    // the cover swings over: on a wide screen to the left (about the spine), on a phone upward
    sfx.paper();
    const turn = wide() ? [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }] : [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }];
    const swing = cover.animate(turn, { duration: 750, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' });
    setTimeout(() => { stage.classList.remove('closed'); stage.classList.add('open'); }, 360);
    await swing.finished.catch(() => {});
    await setU(1, 1500);
    swing.cancel();
    state = 'in';
  }
  async function goOut(then) {
    if (state !== 'in') { then?.(); return; }
    state = 'going';
    room.closeTag();
    if (!W.reduced()) {
      for (const k of Object.keys(flaps)) if (flaps[k]) flip(k, 0);
      await new Promise((r) => setTimeout(r, Object.values(flaps).some(Boolean) ? 450 : 0));
      await setU(0, 900);
      const turn = wide() ? [{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)' }] : [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }];
      const swing = cover.animate(turn, { duration: 650, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' });
      setTimeout(() => { stage.classList.remove('open'); stage.classList.add('closed'); }, 320);
      await swing.finished.catch(() => {});
      sfx.thump();
      stage.querySelector('.c2-wash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: 'forwards' });
      await folder.animate([{ transform: 'none' }, { transform: fromCottage() }], { duration: 650, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)', fill: 'forwards' }).finished.catch(() => {});
      stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    }
    stage.hidden = true; stage.classList.remove('closed', 'open');
    room.stop();
    state = 'out';
    if (then) then(); else W.frame(ctx.box(), { fill: 0.8, zmax: 2.2, dur: 900 });
  }
  stage.querySelector('.c2-out').addEventListener('click', () => goOut());
  addEventListener('keydown', (e) => { if (!stage.hidden && e.key === 'Escape') { if (room.tagOpen) room.closeTag(); else goOut(); } });

  // taps on the page: the room (flaps, things); tapping the floor near Big Boy makes him pounce
  cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); room.point(e.clientX - r.left, e.clientY - r.top); });
  cv.addEventListener('click', (e) => { if (u < 1) return; const r = cv.getBoundingClientRect(); room.tap(e.clientX - r.left, e.clientY - r.top); });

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
  ctx.panel.querySelector('.c2-fold').addEventListener('click', async () => { if (state !== 'in') return; state = 'going'; await setU(0, 900); await new Promise((r) => setTimeout(r, 300)); await setU(1, 1500); state = 'in'; });
  if (ctx.q.has('in')) { const wait = () => (W.ready() && W.selected() === 'about' ? setTimeout(goIn, 900) : setTimeout(wait, 200)); wait(); }
}
