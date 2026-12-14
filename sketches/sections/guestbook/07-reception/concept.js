// Guestbook round 2, variant 07: the reception (docs/sections/guestbook.md).
// The front desk of the tall timber inn, painted in paper and CSS: limewash between black timbers, a
// leaded window onto the sea, the stair, a lantern, the visitors' counter on the wall. No key rack:
// the book is the thing. It lies closed on the counter; tap it and it rises, upright, and opens to
// centre stage. Three guests a page, each with their knick-knack and a printed map. The bell sits
// beside it on its card: "Ring to sign".
import { startConcept } from '../_shared/concept.js';
import { frontDesk, ledgerFor, ROUND2 } from '../_shared/frontdesk.js';
import { h } from '../_shared/ui.js';
import './concept.css';

startConcept({
  id: '07-reception', name: 'The reception', growth: 'lobes', innDefault: '03-timber', round: ROUND2,
  panelNote: 'The island grows lobes as it fills.',
  setup,
});

function setup(ctx) {
  const n = ctx.entries.length + (ctx.pending ? 1 : 0);
  const room = h(`<section class="c7-room" aria-label="The front desk" hidden>
    <div class="c7-wall" aria-hidden="true">
      <div class="c7-beam"></div>
      <div class="c7-window"><div class="c7-sea"></div><div class="c7-lead"></div></div>
      <div class="c7-counter"><span>Visitors</span><b>${String(n).padStart(5, '0')}</b></div>
      <div class="c7-lantern"><i></i></div>
      <div class="c7-stair"><i></i></div>
      <div class="c7-clock"><i></i></div>
      <div class="c7-board"><i></i><i></i><i></i><i></i></div>
      <div class="c7-chart"></div>
      <div class="c7-shelf"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="c7-hooks"><i></i><b></b></div>
    </div>
    <div class="c7-desk" aria-hidden="true"><div class="c7-top"></div><div class="c7-front"></div></div>
    <div class="c7-props" aria-hidden="true"><div class="c7-lamp"></div><div class="c7-ink"><i></i></div><div class="c7-plant"><i></i></div></div>
    <div class="c7-bookwrap"></div>
    <p class="c7-tip" aria-hidden="true">Tap the book to open it</p>
    <button type="button" class="fd-bell c7-bell" aria-label="Ring the bell to sign the guestbook">
      <span class="fd-ring c7-dome"></span>
      <span class="c7-card"><b>Ring to sign</b><small>the guestbook</small></span>
    </button>
    <div class="fd-act"><button type="button" class="fd-out">‹ Step outside</button><button type="button" class="fd-shut" hidden>Close the book</button></div>
  </section>`);
  document.body.append(room);
  let fd = null;
  const book = ledgerFor(ctx, {
    layout: 'cards', perPage: 3, cls: 'c7-book',
    onSign: () => fd.sign(), onSee: (no) => fd.see(no), onOpen: (o) => fd.opened(o),
  });
  room.querySelector('.c7-bookwrap').append(book.el);
  fd = frontDesk(ctx, { room, book });
}
