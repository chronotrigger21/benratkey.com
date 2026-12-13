// Guestbook concept 02: at the lectern (docs/sections/guestbook.md, phase 2).
// The book lives in the world: open on a reading stand at the front of the island, the real book
// (the same pages, in the DOM) laid exactly onto the stand's slanted desk in the world's projection,
// riding the camera and the island's bob. Land on the island and the camera comes down to the stand,
// then the book lifts off it toward you to be read; put it down and it settles back onto the desk.
// Signing lifts the tray out of the stand the same way. Filling up: the island widens as people sign
// (the bench's rule), so the stand and the inn stay put and the meadow grows around them.
import { ISLANDS } from '../../../../site/world/geometry.js';
import { instance, FRONT } from '../../../../site/world/knicks/kit.js';
import { startConcept } from '../_shared/concept.js';
import { createBook } from '../_shared/book.js';
import { createSigner } from '../_shared/signer.js';
import { ring, drawPiece } from '../_shared/overlay.js';
import { pieceAtTap, spotBox } from '../_shared/pick.js';
import { h } from '../_shared/ui.js';
import './concept.css';

// ---------- the reading stand: a kit model, front +x (the reader's side) ----------
const TILT = 0.42, DESK = { d: 11, w: 17, z: 11 }; // desk depth (x), width (y), height at its centre
const PAGE = { d: 9.4, w: 15.2, lift: 0.75 };      // the open book lying on it
const STAND = {
  id: 'stand', name: 'The reading stand',
  build(k) {
    const m = [];
    m.push(k.box(0, 0, 0, 8, 8, 1.2, 'kraftDark'));
    m.push(k.box(0, 0, 1.2, 2.8, 2.8, DESK.z - 2.6, 'kraftDark'));
    m.push(k.box(1.6, 0, 6.2, 1.2, 9, 0.8, 'kraftDark')); // the shelf the tray sits on
    const desk = k.box(0, 0, -0.5, DESK.d, DESK.w, 1, 'kraft');
    const book = k.box(0, 0, 0.5, PAGE.d + 0.8, PAGE.w + 0.9, PAGE.lift - 0.35, 'oxblood');
    const pages = k.box(0, 0, 0.5 + PAGE.lift - 0.35, PAGE.d, PAGE.w, 0.3, 'cream');
    for (const x of [desk, book, pages]) m.push(k.move(k.rotY(x, TILT), 0, 0, DESK.z));
    return { meshes: m };
  },
};
export const STAND_FACING = -0.55;
// the open pages' plane, in the stand's own space: u runs left to right as the reader sees it
// (toward -y), v down the page toward the reader (+x, and down the slant)
const pageTop = 0.5 + PAGE.lift - 0.35 + 0.3 + 0.02;
const local = (u, v) => { // u, v in -0.5..0.5 of the page block
  const x = v * PAGE.d, y = -u * PAGE.w, z = pageTop;
  const c = Math.cos(TILT), s = Math.sin(TILT); // rotY(TILT): x' = x c + z s, z' = -x s + z c
  return [x * c + z * s, y, DESK.z + (-x * s + z * c)];
};

// swap the island's little lectern for the reading stand, before the world builds
{
  const def = ISLANDS.find((d) => d.id === 'guestbook');
  const lec = def.props.find((p) => p.type === 'lectern');
  lec.at = [lec.at[0] + 4, lec.at[1] + 8];
  lec.build = (X, Y, Z) => ({ ...instance(STAND, {}, X, Y, Z, STAND_FACING), stand: true, clear: 16 });
}


startConcept({
  id: '02-at-the-lectern', name: 'At the lectern', grow: true,
  panelNote: 'The island widens as people sign.',
  setup,
});
function setup(ctx) {
  const { W } = ctx;
  const stand = () => W.island('guestbook').isl.props.find((p) => p.stand);
  const toWorld = (p) => { // the stand's space -> the world
    const b = stand().base, a = STAND_FACING + FRONT, c = Math.cos(a), s = Math.sin(a);
    return [b[0] + p[0] * c - p[1] * s, b[1] + p[0] * s + p[1] * c, b[2] + p[2]];
  };
  /** The page quad on screen: [top-left, top-right, bottom-left], for the spread or the right page. */
  const quad = (one) => {
    const u0 = one ? 0 : -0.5;
    return [[u0, -0.5], [0.5, -0.5], [u0, 0.5]].map(([u, v]) => W.toScreen(toWorld(local(u, v)), 'guestbook', { paper: !W.isDev() }));
  };
  const matrixTo = (el, q) => {
    const w = el.offsetWidth, hh = el.offsetHeight, [p0, p1, p3] = q;
    return `matrix(${(p1[0] - p0[0]) / w}, ${(p1[1] - p0[1]) / w}, ${(p3[0] - p0[0]) / hh}, ${(p3[1] - p0[1]) / hh}, ${p0[0]}, ${p0[1]})`;
  };

  const wrap = h(`<div class="c2-book c2-down" hidden></div>`);
  const close = h(`<button type="button" class="c2-close" aria-label="Put the book down" hidden>Put it down</button>`);
  const hint = h(`<p class="c2-hint" hidden>Tap the book to read it</p>`);
  document.body.append(wrap, close, hint);
  let shown = [], state = 'away', signer = null, draftSpot = null;
  const book = createBook({
    entries: ctx.entries, whereOf: ctx.whereOf,
    onPage: (nos) => { shown = nos; W.wake(); },
    onSign: () => startSigning(),
  });
  wrap.append(book.el);
  if (ctx.pending) book.setPending(ctx.pending);
  const one = () => !book.el.classList.contains('gb-two');

  const upMatrix = (el) => {
    const [vw, vh] = W.size(), w = el.offsetWidth, hh = el.offsetHeight;
    const s = Math.min(1, (vw - 16) / w, (vh * (W.phone() ? 0.66 : 0.7)) / hh);
    return `matrix(${s}, 0, 0, ${s}, ${(vw - w * s) / 2}, ${Math.max(10, vh * (W.phone() ? 0.04 : 0.06))})`;
  };
  // on the desk: follow the camera every frame
  ctx.overlay.add(() => { if (state === 'down') wrap.style.transform = matrixTo(wrap, quad(one())); });
  ctx.overlay.add((c) => { // the pages on show are ringed on the island
    if (W.selected() !== 'guestbook' || signer) return;
    for (const no of shown) { const p = ctx.piece(no); if (p) ring(c, [p.base[0], p.base[1], p.base[2] + 0.2], 7.5, { width: 2, dash: [5, 4] }); }
  });
  ctx.overlay.add((c) => {
    if (!draftSpot || W.selected() !== 'guestbook') return;
    drawPiece(c, draftSpot.e, draftSpot.at);
    ring(c, draftSpot.at, 9, { color: '#4b4741', width: 1, dash: [2, 4] });
  });

  const anim = (el, from, to, dur) => {
    if (W.reduced()) { el.style.transform = to; return Promise.resolve(); }
    const a = el.animate([{ transform: from }, { transform: to }], { duration: dur, easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)' });
    return a.finished.catch(() => {}).then(() => { el.style.transform = to; });
  };
  async function lift() {
    if (state !== 'down') return;
    state = 'lifting';
    const from = matrixTo(wrap, quad(one())), to = upMatrix(wrap);
    wrap.classList.remove('c2-down');
    hint.hidden = true;
    await anim(wrap, from, to, 750);
    state = 'up';
    close.hidden = false;
    book.el.querySelector('.gb-sign, .gb-next')?.focus({ preventScroll: true });
  }
  async function putDown() {
    if (state !== 'up') return;
    state = 'lowering';
    close.hidden = true;
    await anim(wrap, wrap.style.transform, matrixTo(wrap, quad(one())), 650);
    wrap.classList.add('c2-down');
    state = 'down';
    hint.hidden = false;
  }
  const frameStand = (dur) => {
    const [vw, vh] = W.size(), at = toWorld([0, 0, DESK.z]);
    return W.frame(spotBox(at, 26), { area: { w: vw * 0.5, h: vh * 0.36, cx: vw / 2, cy: vh * (W.phone() ? 0.78 : 0.8) }, fill: 0.9, zmax: 3.4, dur });
  };

  W.own('guestbook', {
    async enter({ dur }) {
      wrap.hidden = false;
      state = 'down';
      wrap.classList.add('c2-down');
      await frameStand(dur);
      if (W.selected() === 'guestbook' && state === 'down' && !signer) lift();
    },
    leave() {
      close.hidden = true; hint.hidden = true;
      if (signer) { signer.el.remove(); signer = null; draftSpot = null; ctx.ghost.show = true; }
      wrap.hidden = true; state = 'away';
    },
  });
  close.addEventListener('click', putDown);
  wrap.addEventListener('click', (e) => { if (state === 'down') { e.preventDefault(); e.stopPropagation(); lift(); } }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && state === 'up') { e.stopPropagation(); putDown(); } }, true);
  W.onTap((sx, sy) => {
    if (W.selected() !== 'guestbook' || signer) return false;
    const p = pieceAtTap(ctx, sx, sy);
    if (!p) return false;
    book.showEntry(p.entry, { instant: state !== 'up' });
    if (state === 'down') lift();
    return true;
  });

  // ---------- signing: the tray comes up out of the stand ----------
  async function startSigning() {
    await putDown();
    wrap.hidden = true;
    signer = createSigner({
      no: ctx.entries.length + 1,
      onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
      onStep: (step, d) => {
        signer?.el.classList.toggle('c2-placing', step === 'place');
        if (step === 'place') {
          const s = ctx.spotFor(d.piece);
          if (!s) return W.toast('The island is full');
          draftSpot = { e: { ...d }, at: s.at, kind: s.kind };
          ctx.ghost.show = false;
          const [vw, vh] = W.size();
          W.frame(spotBox(s.at, 60), { area: { w: vw, h: vh * 0.55, cx: vw / 2, cy: vh * 0.32 }, fill: 0.8, zmax: 2.8, dur: 1100 });
        } else if (draftSpot) { draftSpot = null; ctx.ghost.show = true; }
      },
      onCancel: () => endSigning(),
      onDone: (e) => {
        const s = draftSpot, c = W.island('guestbook').isl.center;
        ctx.setPending({ ...e, no: ctx.entries.length + 1, kind: s.kind, at: [s.at[0] - c[0], s.at[1] - c[1]], z: s.at[2] });
        book.setPending(ctx.pending);
        book.showEntry(ctx.pending.no, { instant: true });
        endSigning(true);
        W.toast('Signed, in pencil for now (a prototype: nothing is saved)');
      },
    });
    signer.el.classList.add('c2-signer');
    document.body.append(signer.el);
    if (!W.reduced()) {
      const q = quad(false), r = signer.el.getBoundingClientRect();
      const from = `matrix(${(q[1][0] - q[0][0]) / r.width}, ${(q[1][1] - q[0][1]) / r.width}, ${(q[2][0] - q[0][0]) / r.height}, ${(q[2][1] - q[0][1]) / r.height}, ${q[0][0] - r.left}, ${q[0][1] - r.top})`;
      signer.el.animate([{ transform: from, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)' });
    }
  }
  async function endSigning(signed = false) {
    draftSpot = null; ctx.ghost.show = true;
    const s = signer; signer = null;
    s?.el.remove();
    wrap.hidden = false; wrap.classList.add('c2-down'); state = 'down';
    await frameStand(1000);
    if (signed || W.selected() === 'guestbook') lift();
  }
}
