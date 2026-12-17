// The front desk (from the Guestbook concepts' shared layer: Ben's pick, concept 04, refined in round 2).
// Outside, the Guestbook is just the island: every knick-knack in view, no book on screen, and a tag
// at the inn's door ("Go in"). Going in grows the variant's room out of the door. Inside, the book
// waits closed on the desk; tap it to open. The bell signs. A knick-knack tapped outside goes straight
// in, opens the book and turns to its guest.
//
//   frontDesk(ctx, { room, book, onState })
//     room   the variant's interior: a full-screen element (hidden), with a .fd-bell (or several),
//            a .fd-out ("Step outside") and optionally a .fd-shut ("Close the book")
//     book   createLedger(...) (its onSign and onSee should call the returned sign() and see())
// Returns { goIn, goOut, sign, see, state }.
import { createSigner } from './signer.js';
import { createLedger } from './ledger.js';
import { ring, drawPiece } from './overlay.js';
import { pieceAtTap, spotBox } from './pick.js';
import { h } from './ui.js';
import { isMuted } from '../sound.js';
import './frontdesk.css';

/** The ledger, wired to this island: each entry's printed map shows where its piece stands. */
export function ledgerFor(ctx, opts) {
  const placed = new Map(ctx.isl.placed.map((p) => [p.entry.no, p]));
  const dots = ctx.isl.placed.map((p) => p.at);
  const book = createLedger({
    entries: ctx.entries, whereOf: ctx.whereOf,
    spotOf: (no) => {
      const p = placed.get(no);
      if (p) return { at: p.at, kind: p.kind };
      return ctx.pending && no === ctx.pending.no ? { at: ctx.pending.at, kind: ctx.pending.kind } : null;
    },
    map: () => ({ polys: ctx.isl.polys, innFoot: ctx.isl.innFoot, dots }),
    ...opts,
  });
  if (ctx.pending) book.setPending(ctx.pending);
  return book;
}

export function frontDesk(ctx, { room, book, onState = () => {}, signerCls = '' }) {
  const { W } = ctx;
  const door = () => ctx.world(ctx.isl.innAnchor('door'));
  let state = 'out', signer = null, draftSpot = null, ringNo = null;
  const set = (s) => { state = s; document.body.dataset.fd = s; onState(s); };
  set('out');

  // ---------- outside: the tag at the door ----------
  const tag = h(`<button type="button" class="fd-door"><span class="fd-door-k">Guestbook</span><span class="fd-door-a">Go in to read &amp; sign ›</span></button>`);
  document.body.append(tag);
  tag.addEventListener('click', () => { ringNo = null; goIn(900); });
  ctx.overlay.add(() => {
    const on = W.selected() === 'guestbook' && state === 'out' && !signer && W.zoom() > 0.75;
    tag.classList.toggle('on', on);
    if (!on) return;
    const [x, y] = W.toScreen(door(), 'guestbook', { paper: !W.isDev() });
    tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });

  // ---------- in and out of the door ----------
  const reveal = (on) => {
    const [x, y] = W.toScreen(door(), 'guestbook', { paper: !W.isDev() });
    const R = Math.hypot(innerWidth, innerHeight);
    if (W.reduced()) { room.hidden = !on; return Promise.resolve(); }
    room.hidden = false;
    const a = room.animate([{ clipPath: `circle(6px at ${x}px ${y}px)`, opacity: 0.6 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }], { duration: on ? 750 : 520, easing: on ? 'cubic-bezier(0.5, 0, 0.2, 1)' : 'cubic-bezier(0.6, 0, 0.8, 0.4)', direction: on ? 'normal' : 'reverse' });
    return a.finished.catch(() => {}).then(() => { if (!on) room.hidden = true; });
  };
  const islandArea = () => (W.phone() ? { w: innerWidth, h: innerHeight * 0.66, cx: innerWidth / 2, cy: innerHeight * 0.42 } : 'full');
  const frameIsland = (dur) => W.frame(W.groupBox('guestbook'), { area: islandArea(), fill: 0.86, zmax: 2, dur });
  /** Go in. With `no`, the book opens at that guest. */
  async function goIn(dur = 1300, { no = null } = {}) {
    if (state === 'going') return;
    set('going');
    await W.frame(spotBox(door(), 30), { area: 'full', fill: 0.85, zmax: 3.2, dur });
    if (W.selected() !== 'guestbook') { set('out'); return; }
    await reveal(true);
    set('in');
    if (no != null) book.open({ no });
    else room.querySelector(book.isOpen() ? '.gl-next' : '.gl-cover')?.focus({ preventScroll: true });
  }
  async function goOut(then) {
    set('going');
    book.unslip();
    await reveal(false);
    set('out');
    if (then) await then();
    else await frameIsland(1100);
  }
  room.querySelector('.fd-out')?.addEventListener('click', () => goOut());
  room.querySelector('.fd-shut')?.addEventListener('click', () => book.close());
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || state !== 'in' || signer || book.slipOpen()) return;
    e.stopPropagation();
    if (book.isOpen()) book.close(); else goOut();
  }, true);

  /** "See it on the island": step out and ring the guest's piece. */
  function see(no) {
    const p = ctx.piece(no);
    const at = p ? p.base : ctx.pending && no === ctx.pending.no ? ctx.world([ctx.pending.at[0], ctx.pending.at[1], ctx.pending.z]) : null;
    if (!at) return W.toast('Their knick-knack isn’t on the island');
    ringNo = no;
    goOut(() => W.frame(spotBox(at, 45), { area: islandArea(), fill: 0.7, zmax: 2.8, dur: 1000 }));
  }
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

  // outside: a knick-knack goes in to its guest; the inn's door goes in
  W.onTap((sx, sy) => {
    if (W.selected() !== 'guestbook' || state !== 'out' || signer) return false;
    const p = pieceAtTap(ctx, sx, sy);
    if (p) { ringNo = null; goIn(800, { no: p.entry }); return true; }
    const [dx, dy] = W.toScreen(door(), 'guestbook', { paper: !W.isDev() });
    if (Math.hypot(dx - sx, dy - sy) < 34 * Math.max(1, W.zoom())) { ringNo = null; goIn(800); return true; }
    return false;
  });
  W.own('guestbook', {
    enter({ dur }) { ringNo = null; frameIsland(dur); },
    leave() {
      ringNo = null;
      if (signer) { signer.el.remove(); signer = null; draftSpot = null; ctx.ghost.show = true; room.classList.remove('fd-signing'); }
      if (state !== 'out') { room.hidden = true; set('out'); }
    },
  });

  // ---------- signing: the bell ----------
  for (const b of room.querySelectorAll('.fd-bell')) {
    b.addEventListener('click', () => {
      if (!W.reduced()) (b.querySelector('.fd-ring') || b).animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 320 });
      ding();
      sign();
    });
  }
  function sign() {
    if (signer) return;
    book.unslip();
    room.classList.add('fd-signing');
    ctx.opened?.(); // the API's ticket: the signer opened now
    signer = createSigner({
      no: ctx.entries.length + 1,
      prompts: ctx.copy,
      onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
      onStep: async (step, d) => {
        if (step === 'place') {
          const s = ctx.spotFor(d.piece);
          if (!s) return W.toast('The island is full');
          draftSpot = { e: { ...d }, at: s.at, kind: s.kind };
          ctx.ghost.show = false;
          signer.el.classList.add('fd-placing');
          await goOut(() => W.frame(spotBox(s.at, 60), { area: { w: innerWidth, h: innerHeight * 0.6, cx: innerWidth / 2, cy: innerHeight * 0.34 }, fill: 0.8, zmax: 2.6, dur: 1000 }));
        } else if (draftSpot) {
          draftSpot = null; ctx.ghost.show = true;
          signer.el.classList.remove('fd-placing');
          goIn(700);
        }
      },
      onCancel: () => endSigning(),
      onDone: async (e) => {
        const s = draftSpot, c = W.island('guestbook').isl.center;
        const want = { kind: s.kind, at: [s.at[0] - c[0], s.at[1] - c[1]] }; // the spot they were shown: theirs at approval if still free
        await ctx.submit({ ...e, want }); // throws with a message the signer shows; the entry stays as it is
        ctx.setPending({ ...e, no: ctx.entries.length + 1, ...want, z: s.at[2] });
        book.setPending(ctx.pending);
        endSigning(true);
        goIn(800, { no: ctx.pending.no });
        if (ctx.copy.signed?.v) W.toast(ctx.copy.signed.v);
      },
    });
    signer.el.classList.add('fd-signer');
    if (signerCls) signer.el.classList.add(signerCls);
    document.body.append(signer.el);
    if (!W.reduced()) signer.el.animate([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
  }
  function endSigning(signed = false) {
    room.classList.remove('fd-signing');
    signer?.el.remove(); signer = null;
    draftSpot = null; ctx.ghost.show = true;
    if (!signed && state === 'out' && W.selected() === 'guestbook') goIn(700);
  }

  /** The book opened or closed: the room knows (variants restage around it). */
  function opened(o) {
    room.classList.toggle('fd-reading', o);
    const shut = room.querySelector('.fd-shut');
    if (shut) shut.hidden = !o;
  }
  return { goIn, goOut, sign, see, opened, state: () => state };
}

/** The desk bell's ding: a short sine with a quick decay (only after a tap, so audio may start). */
let actx = null;
function ding() {
  if (isMuted()) return; // the world's sound switch
  try {
    actx ||= new AudioContext();
    const t = actx.currentTime, g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    g.connect(actx.destination);
    for (const [f, v] of [[1568, 1], [3920, 0.3]]) {
      const o = actx.createOscillator(), k = actx.createGain();
      o.frequency.value = f; k.gain.value = v; o.connect(k); k.connect(g); o.start(t); o.stop(t + 1.25);
    }
  } catch { /* no audio: fine */ }
}
