// Guestbook concept 04: the front desk (docs/sections/guestbook.md, phase 2).
// You go into the inn. Land on the island and the camera glides to the door; the door opens (the
// interior grows out of it) onto the front desk. Behind the desk is the key rack: a pigeonhole for
// every guest, their knick-knack in it like a room key, numbered. The register lies open on the
// counter. Tap a pigeonhole and the register turns to that guest; "See it outside" steps back out and
// rings their piece on the island. To sign, ring the bell: the tray slides out of the desk drawer;
// the last step steps outside to show the spot. Filling up: the island shows the newest 40; the rack
// keeps everyone (it grows a column at a time and scrolls).
import { startConcept } from '../_shared/concept.js';
import { createBook } from '../_shared/book.js';
import { createSigner } from '../_shared/signer.js';
import { ring, drawPiece } from '../_shared/overlay.js';
import { pieceAtTap, spotBox } from '../_shared/pick.js';
import { draw } from '../../../../tools/knickbench/turntable.js';
import { local } from '../../../../site/world/knicks/kit.js';
import { model } from '../_shared/demo.js';
import { esc, h, slot } from '../_shared/ui.js';
import './concept.css';

const ON_ISLAND = 40;

startConcept({
  id: '04-front-desk', name: 'The front desk', max: ON_ISLAND, grow: false,
  panelNote: `The newest ${ON_ISLAND} stand outside; the rack behind the desk keeps everyone.`,
  setup,
});

function setup(ctx) {
  const { W } = ctx;
  const door = () => ctx.world(ctx.isl.innAnchor('door'));
  const room = h(`<section class="c4-room" aria-label="The front desk" hidden>
    <div class="c4-wall">
      <p class="c4-plaque">Guests</p>
      <div class="c4-rack-wrap"><ol class="c4-rack"></ol></div>
    </div>
    <div class="c4-counter">
      <div class="c4-top">
        <button type="button" class="c4-bell" aria-label="Ring the bell to sign"><span></span></button>
        <div class="c4-lamp" aria-hidden="true"></div>
      </div>
      <div class="c4-front"><span class="c4-drawer" aria-hidden="true"></span></div>
    </div>
    <div class="c4-book"></div>
    <nav class="c4-nav">
      <button type="button" class="c4-out">‹ Step outside</button>
      <button type="button" class="c4-see" hidden>See it outside</button>
    </nav>
  </section>`);
  document.body.append(room);
  const rack = room.querySelector('.c4-rack');
  let state = 'out', signer = null, draftSpot = null, focusNo = null, ringNo = null;

  const book = createBook({
    entries: ctx.entries, whereOf: ctx.whereOf, mode: 'auto',
    onPage: (nos) => {
      focusNo = nos.at(-1) ?? null;
      rack.querySelectorAll('.c4-hole.on').forEach((x) => x.classList.remove('on'));
      for (const n of nos) rack.querySelector(`[data-no="${n}"]`)?.classList.add('on');
      const see = room.querySelector('.c4-see');
      see.hidden = !nos.some((n) => ctx.onIsland(n) || n === ctx.pending?.no);
    },
    onSign: () => startSigning(),
  });
  room.querySelector('.c4-book').append(book.el);
  if (ctx.pending) book.setPending(ctx.pending);

  // ---------- the key rack ----------
  function hole(e, mine = false) {
    const out = ctx.onIsland(e.no);
    return `<li><button type="button" class="c4-hole${mine ? ' c4-mine' : ''}${out ? ' c4-out-now' : ''}" data-no="${e.no}" aria-label="No. ${e.no}, ${esc(e.name)}${out ? ' (its piece stands on the island)' : ''}">
      <canvas aria-hidden="true"></canvas><span class="c4-tag">${e.no}</span></button></li>`;
  }
  function renderRack() {
    rack.innerHTML = ctx.entries.map((e) => hole(e)).join('') + (ctx.pending ? hole(ctx.pending, true) : '') +
      (ctx.entries.length ? '' : `<li class="c4-none">${slot('One line: the empty rack, before anyone has signed')}</li>`);
    requestAnimationFrame(paintRack);
  }
  const painted = new WeakSet();
  function paintRack() { // only the holes in view: the rack can hold hundreds
    const wrap = room.querySelector('.c4-rack-wrap').getBoundingClientRect();
    for (const b of rack.querySelectorAll('.c4-hole')) {
      const c = b.querySelector('canvas');
      if (painted.has(c)) continue;
      const r = b.getBoundingClientRect();
      if (r.right < wrap.left - 200 || r.left > wrap.right + 200 || r.bottom < wrap.top - 200 || r.top > wrap.bottom + 200) continue;
      const no = +b.dataset.no, e = no === ctx.pending?.no ? ctx.pending : ctx.entries[no - 1];
      const dpr = Math.min(2, devicePixelRatio || 1), w = c.offsetWidth, hh = c.offsetHeight;
      c.width = w * dpr; c.height = hh * dpr;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(g, local(model(e.piece), e.choices), w, hh, { facing: e.facing, ground: false, dev: W.isDev() });
      painted.add(c);
    }
  }
  room.querySelector('.c4-rack-wrap').addEventListener('scroll', () => requestAnimationFrame(paintRack), { passive: true });
  rack.addEventListener('click', (e) => { const b = e.target.closest('.c4-hole'); if (b) book.showEntry(+b.dataset.no); });
  renderRack();

  // ---------- in and out of the door ----------
  const reveal = (on) => {
    const [x, y] = W.toScreen(door(), 'guestbook', { paper: !W.isDev() });
    const R = Math.hypot(innerWidth, innerHeight);
    if (W.reduced()) { room.hidden = !on; return Promise.resolve(); }
    room.hidden = false;
    const a = room.animate([{ clipPath: `circle(6px at ${x}px ${y}px)`, opacity: 0.6 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }], { duration: on ? 750 : 520, easing: on ? 'cubic-bezier(0.5, 0, 0.2, 1)' : 'cubic-bezier(0.6, 0, 0.8, 0.4)', direction: on ? 'normal' : 'reverse' });
    return a.finished.catch(() => {}).then(() => { if (!on) room.hidden = true; });
  };
  const frameDoor = (dur) => W.frame(spotBox(door(), 30), { area: 'full', fill: 0.85, zmax: 3.2, dur });
  async function goIn(dur = 1300) {
    state = 'going';
    await frameDoor(dur);
    if (W.selected() !== 'guestbook') return;
    renderRackOnce();
    await reveal(true);
    state = 'in';
    room.querySelector('.c4-bell').focus({ preventScroll: true });
    requestAnimationFrame(paintRack);
  }
  let rendered = false;
  const renderRackOnce = () => { if (!rendered) { rendered = true; renderRack(); } };
  async function goOut(then) {
    state = 'going';
    await reveal(false);
    state = 'out';
    if (then) await then();
    else await W.frame(W.groupBox('guestbook'), { area: W.phone() ? { w: innerWidth, h: innerHeight * 0.6, cx: innerWidth / 2, cy: innerHeight * 0.42 } : 'full', fill: 0.8, zmax: 2, dur: 1100 });
  }
  const outBar = h(`<div class="c4-outbar" hidden><button type="button" class="c4-in">Go in to the front desk ›</button></div>`);
  document.body.append(outBar);
  outBar.querySelector('.c4-in').addEventListener('click', () => { outBar.hidden = true; ringNo = null; goIn(900); });
  room.querySelector('.c4-out').addEventListener('click', () => { goOut().then(() => { outBar.hidden = false; }); });
  room.querySelector('.c4-see').addEventListener('click', () => {
    const p = ctx.piece(focusNo) || (focusNo === ctx.pending?.no ? null : null);
    const at = p ? p.base : ctx.pending && focusNo === ctx.pending.no ? ctx.world([ctx.pending.at[0], ctx.pending.at[1], ctx.pending.z]) : null;
    if (!at) return;
    ringNo = focusNo;
    goOut(() => W.frame(spotBox(at, 45), { area: 'full', fill: 0.7, zmax: 2.8, dur: 1000 })).then(() => { outBar.hidden = false; });
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && state === 'in' && !signer) { e.stopPropagation(); room.querySelector('.c4-out').click(); } }, true);

  ctx.overlay.add((c) => {
    if (W.selected() !== 'guestbook' || state !== 'out' || ringNo == null) return;
    const p = ctx.piece(ringNo);
    const at = p ? [p.base[0], p.base[1], p.base[2] + 0.2] : ctx.pending && ringNo === ctx.pending.no ? ctx.world([ctx.pending.at[0], ctx.pending.at[1], ctx.pending.z]) : null;
    if (at) ring(c, at, 8, { width: 2.5 });
  });
  ctx.overlay.add((c) => {
    if (!draftSpot || W.selected() !== 'guestbook') return;
    drawPiece(c, draftSpot.e, draftSpot.at);
    ring(c, draftSpot.at, 9, { color: '#4b4741', width: 1, dash: [2, 4] });
  });
  // outside, a tapped piece goes in to its page
  W.onTap((sx, sy) => {
    if (W.selected() !== 'guestbook' || state !== 'out' || signer) return false;
    const p = pieceAtTap(ctx, sx, sy);
    if (!p) return false;
    outBar.hidden = true; ringNo = null;
    book.showEntry(p.entry, { instant: true });
    goIn(700);
    return true;
  });

  W.own('guestbook', {
    enter({ dur }) { outBar.hidden = true; goIn(dur); },
    leave() {
      outBar.hidden = true; ringNo = null;
      if (signer) { signer.el.remove(); signer = null; draftSpot = null; ctx.ghost.show = true; }
      if (state !== 'out') { room.hidden = true; state = 'out'; }
    },
  });

  // ---------- signing: ring the bell, the tray slides out of the drawer ----------
  room.querySelector('.c4-bell').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!W.reduced()) b.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'translateY(0)' }], { duration: 160 });
    startSigning();
  });
  function startSigning() {
    if (signer) return;
    room.classList.add('c4-signing');
    signer = createSigner({
      no: ctx.entries.length + 1,
      onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
      onStep: async (step, d) => {
        if (step === 'place') {
          const s = ctx.spotFor(d.piece);
          if (!s) return W.toast('The island is full');
          draftSpot = { e: { ...d }, at: s.at, kind: s.kind };
          ctx.ghost.show = false;
          signer.el.classList.add('c4-placing');
          await goOut(() => W.frame(spotBox(s.at, 60), { area: { w: innerWidth, h: innerHeight * 0.6, cx: innerWidth / 2, cy: innerHeight * 0.34 }, fill: 0.8, zmax: 2.6, dur: 1000 }));
        } else if (draftSpot) {
          draftSpot = null; ctx.ghost.show = true;
          signer.el.classList.remove('c4-placing');
          goIn(700);
        }
      },
      onCancel: () => endSigning(),
      onDone: (e) => {
        const s = draftSpot, c = W.island('guestbook').isl.center;
        ctx.setPending({ ...e, no: ctx.entries.length + 1, kind: s.kind, at: [s.at[0] - c[0], s.at[1] - c[1]], z: s.at[2] });
        book.setPending(ctx.pending);
        endSigning();
        renderRack();
        book.showEntry(ctx.pending.no, { instant: true });
        goIn(800).then(() => rack.querySelector('.c4-mine')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
        W.toast('Signed, in pencil for now (a prototype: nothing is saved)');
      },
    });
    signer.el.classList.add('c4-signer');
    document.body.append(signer.el);
    if (!W.reduced()) signer.el.animate([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
  }
  function endSigning() {
    room.classList.remove('c4-signing');
    signer?.el.remove(); signer = null;
    draftSpot = null; ctx.ghost.show = true;
    if (state === 'out' && W.selected() === 'guestbook') goIn(700);
  }
}
