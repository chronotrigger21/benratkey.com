// Guestbook concept 01: the book on the sea (docs/sections/guestbook.md, phase 2).
// Land on the island and the camera lifts it to the top of the screen while the guestbook surfaces
// out of the sea in front of it, open at the endpaper. Turn its pages and the pieces they belong to
// are ringed on the island; tap a piece and the book turns to its page. Sign, and the book sinks
// while the tray rises in its place; the last step glides to the spot and draws your piece there in
// pencil. Filling up: the island holds the newest 60, and older pieces are pressed between the
// pages (their page shows them pressed flat).
import { startConcept } from '../_shared/concept.js';
import { createBook } from '../_shared/book.js';
import { createSigner } from '../_shared/signer.js';
import { ring, drawPiece } from '../_shared/overlay.js';
import { pieceAtTap, islandBox, spotBox } from '../_shared/pick.js';
import { h } from '../_shared/ui.js';
import './concept.css';

const ON_ISLAND = 60;

startConcept({
  id: '01-book-on-the-sea', name: 'The book on the sea', max: ON_ISLAND, grow: false,
  panelNote: `The newest ${ON_ISLAND} stand on the island; older ones are pressed in the book.`,
  setup(ctx) {
    const { W } = ctx;
    const sea = h(`<div class="c1-sea" hidden><button type="button" class="c1-close" aria-label="Back to the sea">×</button><div class="c1-water" aria-hidden="true"></div></div>`);
    document.body.append(sea);
    let shown = [], mode = 'book', signer = null, draftSpot = null;

    const book = createBook({
      entries: ctx.entries, whereOf: ctx.whereOf,
      onPage: (nos) => { shown = nos; W.wake(); queueMicrotask(pressed); },
      onSign: () => startSigning(),
    });
    sea.append(book.el);
    if (ctx.pending) book.setPending(ctx.pending);
    // pages whose piece no longer stands on the island: pressed flat between the pages
    function pressed() {
      book.el.querySelectorAll('.gb-entry').forEach((p) => {
        const no = +p.dataset.no, off = no <= ctx.entries.length && !ctx.onIsland(no);
        p.classList.toggle('c1-pressed', off);
        if (off) p.querySelector('footer').textContent = 'Pressed between the pages (it stood on the island until the newer ones came)';
      });
    }

    const area = () => {
      const [vw, vh] = W.size(), phone = W.phone();
      return phone ? { w: vw, h: vh * 0.26, cx: vw / 2, cy: vh * 0.3 } : { w: vw * 0.9, h: vh * 0.44, cx: vw / 2, cy: vh * 0.26 };
    };
    const reduced = () => W.reduced();
    function rise(el) { el.hidden = false; if (!reduced()) el.animate([{ transform: 'translateY(60%) scale(0.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' }); }
    function sink(el) {
      if (reduced()) { el.hidden = true; return Promise.resolve(); }
      return el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50%) scale(0.94)', opacity: 0 }], { duration: 380, easing: 'ease-in' }).finished.then(() => { el.hidden = true; });
    }

    W.own('guestbook', {
      enter({ dur }) {
        W.frame(islandBox(ctx), { area: area(), fill: 0.9, zmax: 1.8, dur });
        sea.hidden = false;
        sea.classList.add('on');
        if (mode === 'book') { book.el.hidden = false; rise(book.el); book.refresh(); }
        setTimeout(() => book.el.querySelector('.gb-sign, .gb-next')?.focus({ preventScroll: true }), reduced() ? 0 : 700);
      },
      leave() {
        sea.classList.remove('on');
        if (signer) { signer.el.remove(); signer = null; mode = 'book'; draftSpot = null; ctx.ghost.show = true; }
        sink(book.el).then(() => { if (!sea.classList.contains('on')) sea.hidden = true; });
      },
    });
    sea.querySelector('.c1-close').addEventListener('click', () => W.up());

    // the pieces on the open pages are ringed on the island
    ctx.overlay.add((c, t) => {
      if (W.selected() !== 'guestbook' || mode !== 'book') return;
      for (const no of shown) {
        const p = ctx.piece(no);
        if (p) ring(c, [p.base[0], p.base[1], p.base[2] + 0.2], 7.5, { width: 2, dash: [5, 4], alpha: 0.9 });
      }
    });
    // while signing: the draft's piece at its spot, in pencil, live as it changes
    ctx.overlay.add((c) => {
      if (!draftSpot || W.selected() !== 'guestbook') return;
      drawPiece(c, draftSpot.e, draftSpot.at);
      ring(c, draftSpot.at, 9, { color: '#4b4741', width: 1, dash: [2, 4] });
    });
    W.onTap((sx, sy) => {
      if (W.selected() !== 'guestbook' || mode !== 'book') return false;
      const p = pieceAtTap(ctx, sx, sy);
      if (!p) return false;
      book.showEntry(p.entry);
      return true;
    });

    function startSigning() {
      mode = 'sign';
      sink(book.el);
      signer = createSigner({
        no: ctx.entries.length + 1,
        onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
        onStep: (step, d) => {
          sea.classList.toggle('c1-placing', step === 'place');
          if (step === 'place') {
            const s = ctx.spotFor(d.piece);
            if (!s) { W.toast('The island is full'); return; }
            draftSpot = { e: { ...d }, at: s.at, kind: s.kind };
            ctx.ghost.show = false;
            const [vw, vh] = W.size();
            W.frame(spotBox(s.at, 70), { area: W.phone() ? { w: vw, h: vh * 0.55, cx: vw / 2, cy: vh * 0.3 } : { w: vw, h: vh * 0.6, cx: vw / 2, cy: vh * 0.32 }, fill: 0.8, zmax: 2.6, dur: 1100 });
          } else if (draftSpot) {
            draftSpot = null; ctx.ghost.show = true;
            W.frame(islandBox(ctx), { area: area(), fill: 0.9, zmax: 1.8, dur: 900 });
          }
        },
        onCancel: () => endSigning(),
        onDone: (e) => {
          const s = draftSpot;
          ctx.setPending({ ...e, no: ctx.entries.length + 1, kind: s.kind, at: [s.at[0] - W.island('guestbook').isl.center[0], s.at[1] - W.island('guestbook').isl.center[1]], z: s.at[2] });
          book.setPending(ctx.pending);
          endSigning();
          book.showEntry(ctx.pending.no);
          W.toast('Signed, in pencil for now (a prototype: nothing is saved)');
        },
      });
      sea.append(signer.el);
      rise(signer.el);
    }
    function endSigning() {
      mode = 'book'; draftSpot = null; ctx.ghost.show = true;
      sea.classList.remove('c1-placing');
      const s = signer; signer = null;
      sink(s.el).then(() => s.el.remove());
      book.el.hidden = false; rise(book.el); book.refresh();
      W.frame(islandBox(ctx), { area: area(), fill: 0.9, zmax: 1.8, dur: 900 });
    }
  },
});
