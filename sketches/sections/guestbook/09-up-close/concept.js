// Guestbook round 2, variant 09: the book up close (docs/sections/guestbook.md).
// Go in and you're at the desk, close enough to touch it: the oak top under the lamp, the ink and a
// pen, the brass bell on its plate, the visitors' counter, and in the middle the guestbook, big and
// heavy, closed, its month tabs cut into the fore-edge and its ribbon hanging out. Tap it (or a tab,
// or the ribbon) and it opens where it lies and fills the view. The entries run on like a real
// guestbook's: each in full, as many as fit a page, each with its knick-knack and a printed map.
import { startConcept } from '../_shared/concept.js';
import { frontDesk, ledgerFor, ROUND2 } from '../_shared/frontdesk.js';
import { h } from '../_shared/ui.js';
import './concept.css';

startConcept({
  id: '09-up-close', name: 'The book up close', growth: 'lobes', innDefault: '03-timber', round: ROUND2,
  panelNote: 'The island grows lobes as it fills.',
  setup,
});

function setup(ctx) {
  const n = ctx.entries.length + (ctx.pending ? 1 : 0);
  const room = h(`<section class="c9-room" aria-label="The front desk" hidden>
    <div class="c9-desk" aria-hidden="true"><div class="c9-pool"></div></div>
    <div class="c9-props" aria-hidden="true">
      <div class="c9-lamp"></div>
      <div class="c9-ink"><i></i><b></b></div>
      <div class="c9-odo"><span>Visitors</span><b>${String(n).padStart(5, '0')}</b></div>
      <div class="c9-cards"><i></i><i></i><i></i></div>
      <div class="c9-vase"><i></i></div>
    </div>
    <div class="c9-bookwrap"></div>
    <button type="button" class="fd-bell c9-bell" aria-label="Ring the bell to sign the guestbook">
      <span class="fd-ring c9-dome"></span>
      <span class="c9-plate">Ring to sign</span>
    </button>
    <div class="fd-act"><button type="button" class="fd-out">‹ Step outside</button><button type="button" class="fd-shut" hidden>Close the book</button></div>
  </section>`);
  document.body.append(room);
  let fd = null;
  const book = ledgerFor(ctx, {
    layout: 'flow', cls: 'c9-book', tabs: true, title: 'Visitors',
    onSign: () => fd.sign(), onSee: (no) => fd.see(no), onOpen: (o) => fd.opened(o),
  });
  room.querySelector('.c9-bookwrap').append(book.el);
  fd = frontDesk(ctx, { room, book, onState: (s) => { if (s === 'in' && !book.isOpen()) room.classList.add('c9-hint'); } });
  // the bell glows once, a little after you come in, so it's noticed (not with reduced motion)
  room.addEventListener('animationend', (e) => { if (e.animationName === 'c9-hint') room.classList.remove('c9-hint'); });
}
