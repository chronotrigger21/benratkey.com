// Guestbook concept 05: the pop-up visitors' book (docs/sections/guestbook.md, phase 2).
// One guest a spread, and their knick-knack pops up out of the gutter as the page opens: a paper flat
// on a fold that stands up off the page (CSS 3D), folding down again as you turn on. The left page is
// printed: their name on a ribbon, the message, and a little map of the island with a dot where the
// piece stands. The book flies out of the inn's door and opens over the world; closing it sends it
// back in. Signing is the blank page at the back of the book. Filling up: seasons. The island holds
// this season's guests and last season's; older pieces leave the island but keep their page, and
// ribbon tabs down the book's edge jump between seasons.
import { startConcept } from '../_shared/concept.js';
import { createSigner } from '../_shared/signer.js';
import { ring, drawPiece } from '../_shared/overlay.js';
import { pieceAtTap, spotBox } from '../_shared/pick.js';
import { draw } from '../../../../tools/knickbench/turntable.js';
import { local } from '../../../../site/world/knicks/kit.js';
import { proj } from '../../../../site/world/iso.js';
import { model } from '../_shared/demo.js';
import { esc, h, slot } from '../_shared/ui.js';
import './concept.css';

const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'];
const seasonOf = (date) => {
  const [, mon, yy] = String(date).split(' '); // "13 December 2026"
  const m = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(mon), y = +yy;
  const s = m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3;
  const yr = s === 0 && m < 2 ? y - 1 : y; // a winter is named for its December: Winter 2026 runs into 2027
  return { key: `${yr}-${s}`, name: `${SEASONS[s]} ${yr}`, n: yr * 4 + (s === 0 ? 4 : s) };
};
const NOW = seasonOf('13 December 2026').n;
const KIND = { land: 'on the meadow', beach: 'on the beach', water: 'afloat' };

startConcept({
  id: '05-popup-book', name: 'The pop-up visitors’ book', grow: true,
  select: (entries) => entries.filter((e) => seasonOf(e.date).n >= NOW - 1),
  panelNote: 'The island holds this season’s guests and last season’s.',
  setup,
});

function setup(ctx) {
  const { W } = ctx;
  const door = () => ctx.world(ctx.isl.innAnchor('door'));
  const pages = () => [...ctx.entries, ...(ctx.pending ? [ctx.pending] : [])];
  // the book's leaves: 0 the cover's inside (the invitation), 1..n a guest each, n+1 your page
  let at = 0, open = false, signer = null, draftSpot = null, ringNo = null;

  const scrim = h(`<div class="c5-scrim" hidden></div>`);
  const book = h(`<section class="c5-book" aria-label="The visitors' book" hidden>
    <div class="c5-spread">
      <div class="c5-pg c5-left"></div>
      <div class="c5-pg c5-right"><div class="c5-stage"><div class="c5-pop"><canvas aria-hidden="true"></canvas></div><div class="c5-fold" aria-hidden="true"></div></div><div class="c5-rp"></div></div>
      <div class="c5-tabs" role="tablist" aria-label="Seasons"></div>
    </div>
    <nav class="c5-nav">
      <button type="button" class="c5-prev" aria-label="Previous page">‹</button>
      <span class="c5-count" aria-live="polite"></span>
      <button type="button" class="c5-next" aria-label="Next page">›</button>
      <button type="button" class="c5-close">Back to the island</button>
    </nav>
  </section>`);
  document.body.append(scrim, book);
  const L = book.querySelector('.c5-left'), RP = book.querySelector('.c5-rp'), pop = book.querySelector('.c5-pop'), cv = pop.querySelector('canvas');
  const tabs = book.querySelector('.c5-tabs');

  // seasons: a ribbon tab at the first page of each
  const seasons = [];
  ctx.entries.forEach((e, i) => { const s = seasonOf(e.date); if (!seasons.length || seasons.at(-1).key !== s.key) seasons.push({ ...s, page: i + 1 }); });
  tabs.innerHTML = seasons.map((s, i) => `<button type="button" role="tab" class="c5-tab c5-t${i % 4}" data-page="${s.page}">${esc(s.name)}</button>`).join('');

  /** A printed map: the island from above (the world's projection, flattened), a dot at the piece. */
  function mapHtml(no) { return `<canvas class="c5-map" data-no="${no}" aria-hidden="true"></canvas>`; }
  function paintMap(c) {
    const no = +c.dataset.no, isl = W.island('guestbook').isl, w = c.offsetWidth, hh = c.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr; c.height = hh * dpr;
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pts = isl.tiers[0].poly.map(([x, y]) => proj(x, y, 0));
    const bb = pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
    const s = Math.min((w - 12) / (bb[2] - bb[0]), (hh - 12) / (bb[3] - bb[1])), ox = w / 2 - ((bb[0] + bb[2]) / 2) * s, oy = hh / 2 - ((bb[1] + bb[3]) / 2) * s;
    const P = (x, y) => { const [X, Y] = proj(x, y, 0); return [ox + X * s, oy + Y * s]; };
    const dev = W.isDev(), ink = dev ? '#aebf8f' : '#6f5a3a';
    const poly = (ps, fill) => { g.beginPath(); ps.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = ink; g.lineWidth = 0.8; g.stroke(); };
    poly(isl.tiers[0].poly, dev ? 'transparent' : 'rgba(214, 187, 140, 0.35)');
    poly(isl.tiers.at(-1).poly, dev ? 'transparent' : 'rgba(163, 174, 138, 0.35)');
    for (const p of isl.props) {
      if (p.type === 'tuft') continue;
      const [x, y] = P(p.base[0], p.base[1]);
      g.fillStyle = ink; g.globalAlpha = p.entry ? 0.35 : 0.7;
      if (p.type === 'inn' || p.type === 'house') g.fillRect(x - 4, y - 3, 8, 6); else { g.beginPath(); g.arc(x, y, p.entry ? 1 : 1.4, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
    }
    const me = no === ctx.pending?.no ? { base: [isl.center[0] + ctx.pending.at[0], isl.center[1] + ctx.pending.at[1]] } : isl.props.find((p) => p.entry === no);
    if (me) {
      const [x, y] = P(me.base[0], me.base[1]);
      g.strokeStyle = dev ? '#f5a84e' : '#a3391f'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x - 3, y); g.moveTo(x + 3, y); g.lineTo(x + 8, y); g.stroke();
    }
  }

  function leftHtml(i) {
    const list = pages();
    if (i === 0) {
      return `<div class="c5-inside"><p class="gb-kicker">The visitors’ book</p>${slot('One or two lines: the invitation to sign')}
        <p class="gb-total">${ctx.entries.length ? `${ctx.entries.length} guests` : 'No one has signed yet'}</p>
        <button type="button" class="gb-sign">Sign the guestbook</button></div>`;
    }
    const e = list[i - 1], mine = e === ctx.pending, on = ctx.onIsland(e.no) || mine;
    return `<article class="c5-entry${mine ? ' gb-pencil' : ''}">
      <p class="c5-ribbon"><span>No. ${e.no}</span></p>
      <h3 class="gb-name">${e.site ? `<a href="https://${esc(e.site)}" rel="nofollow ugc noopener" target="_blank">${esc(e.name)}</a>` : esc(e.name)}</h3>
      <p class="gb-meta">${[e.place && `from ${esc(e.place)}`, esc(e.date)].filter(Boolean).join(' · ')}</p>
      ${e.slot ? slot(e.slot, 'gb-msg') : `<p class="gb-msg">${esc(e.message)}</p>`}
      <figure class="c5-where">${on ? mapHtml(e.no) : '<div class="c5-gone"></div>'}<figcaption>${mine ? 'Where it will stand, once inked in' : on ? `Its ${esc(model(e.piece).name.replace(/^The /, '').toLowerCase())} stands ${KIND[ctx.whereOf(e.no)]}` : `Its ${esc(model(e.piece).name.replace(/^The /, '').toLowerCase())} stood on the island in ${esc(seasonOf(e.date).name)}`}</figcaption></figure>
      ${on && !mine ? '<button type="button" class="c5-find">Find it on the island</button>' : ''}
    </article>`;
  }
  function paintPop(e) {
    const w = cv.offsetWidth, hh = cv.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = hh * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (e) draw(g, local(model(e.piece), e.choices), w, hh, { facing: e.facing, ground: false, dev: W.isDev() });
  }
  /** Fold the pop-up down (0) or up (1). */
  const fold = (up, dur) => {
    if (W.reduced() || !dur) { pop.style.transform = up ? 'rotateX(0deg)' : 'rotateX(88deg)'; return Promise.resolve(); }
    const kf = up ? [{ transform: 'rotateX(88deg)' }, { transform: 'rotateX(-8deg)', offset: 0.75 }, { transform: 'rotateX(0deg)' }] : [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(88deg)' }];
    const a = pop.animate(kf, { duration: dur, easing: up ? 'cubic-bezier(0.3, 0.2, 0.2, 1)' : 'ease-in' });
    return a.finished.catch(() => {}).then(() => { pop.style.transform = up ? 'rotateX(0deg)' : 'rotateX(88deg)'; });
  };
  function render() {
    const list = pages(), last = list.length + 1;
    at = Math.max(0, Math.min(last, at));
    book.classList.toggle('c5-signing', at === last && !!signer);
    if (at === last && !signer) at = last - 1; // your page only opens when you sign
    L.innerHTML = leftHtml(at);
    const e = at > 0 ? list[at - 1] : null;
    RP.innerHTML = e ? '' : `<p class="c5-cover-note">${ctx.entries.length ? 'Turn the page: each guest’s knick-knack pops up off theirs.' : ''}</p>`;
    pop.classList.toggle('c5-mine', e === ctx.pending);
    pop.hidden = !e;
    paintPop(e);
    requestAnimationFrame(() => book.querySelectorAll('.c5-map').forEach(paintMap));
    book.querySelector('.c5-prev').disabled = at <= 0;
    book.querySelector('.c5-next').disabled = at >= list.length;
    book.querySelector('.c5-count').textContent = e ? `No. ${e.no} of ${ctx.entries.length}` : `${ctx.entries.length} guests`;
    const cur = seasons.findLast((s) => s.page <= at);
    tabs.querySelectorAll('.c5-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.page == cur?.page)));
  }
  let turning = false;
  async function show(i, { instant = false } = {}) {
    if (turning || i === at) return;
    turning = true;
    const fwd = i > at;
    if (!instant && !pop.hidden) await fold(false, 260);
    at = i;
    if (!instant && !W.reduced()) book.querySelector('.c5-spread').animate([{ transform: `translateX(${fwd ? 18 : -18}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
    render();
    if (!pop.hidden) { pop.style.transform = 'rotateX(88deg)'; await fold(true, instant ? 0 : 620); }
    turning = false;
  }
  book.querySelector('.c5-prev').addEventListener('click', () => show(at - 1));
  book.querySelector('.c5-next').addEventListener('click', () => show(at + 1));
  tabs.addEventListener('click', (e) => { const t = e.target.closest('.c5-tab'); if (t) show(+t.dataset.page); });
  book.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  book.addEventListener('click', (e) => {
    if (e.target.closest('.gb-sign')) startSigning();
    if (e.target.closest('.c5-find')) { ringNo = pages()[at - 1].no; close().then(() => { const p = ctx.piece(ringNo); if (p) W.frame(spotBox(p.base, 45), { area: 'full', fill: 0.7, zmax: 2.8, dur: 1000 }); }); }
  });
  { let sx = null; book.querySelector('.c5-spread').addEventListener('pointerdown', (e) => { sx = e.clientX; }); book.querySelector('.c5-spread').addEventListener('pointerup', (e) => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 45) show(at + (d < 0 ? 1 : -1)); }); }

  // ---------- out of the door and back ----------
  async function openBook(page = at) {
    ringNo = null;
    at = page;
    render();
    book.hidden = false; scrim.hidden = false; open = true;
    pop.style.transform = 'rotateX(88deg)';
    if (!W.reduced()) {
      const [x, y] = W.toScreen(door(), 'guestbook', { paper: !W.isDev() }), r = book.getBoundingClientRect();
      const s = 0.06, tx = x - (r.left + r.width / 2), ty = y - (r.top + r.height / 2);
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      await book.animate([{ transform: `translate(${tx}px, ${ty}px) scale(${s})`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' }).finished.catch(() => {});
    }
    if (!pop.hidden) await fold(true, 620);
    book.querySelector('.c5-next').focus({ preventScroll: true });
  }
  async function close() {
    if (!open) return;
    open = false;
    if (!W.reduced()) {
      if (!pop.hidden) await fold(false, 220);
      const [x, y] = W.toScreen(door(), 'guestbook', { paper: !W.isDev() }), r = book.getBoundingClientRect();
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420 });
      await book.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x - (r.left + r.width / 2)}px, ${y - (r.top + r.height / 2)}px) scale(0.06)`, opacity: 0.2 }], { duration: 480, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' }).finished.catch(() => {});
    }
    book.hidden = true; scrim.hidden = true;
    reopen.hidden = W.selected() !== 'guestbook';
  }
  const reopen = h(`<div class="c5-reopen" hidden><button type="button">Open the visitors’ book</button></div>`);
  document.body.append(reopen);
  reopen.querySelector('button').addEventListener('click', () => { reopen.hidden = true; openBook(); });
  book.querySelector('.c5-close').addEventListener('click', () => close());
  scrim.addEventListener('click', () => close());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !signer) { e.stopPropagation(); close(); } }, true);

  ctx.overlay.add((c) => {
    if (W.selected() !== 'guestbook' || open || ringNo == null) return;
    const p = ctx.piece(ringNo);
    if (p) ring(c, [p.base[0], p.base[1], p.base[2] + 0.2], 8, { width: 2.5 });
  });
  ctx.overlay.add((c) => {
    if (!draftSpot || W.selected() !== 'guestbook') return;
    drawPiece(c, draftSpot.e, draftSpot.at);
    ring(c, draftSpot.at, 9, { color: '#4b4741', width: 1, dash: [2, 4] });
  });
  W.onTap((sx, sy) => {
    if (W.selected() !== 'guestbook' || open || signer) return false;
    const p = pieceAtTap(ctx, sx, sy);
    if (!p) return false;
    reopen.hidden = true;
    openBook(p.entry);
    return true;
  });

  W.own('guestbook', {
    async enter({ dur }) {
      reopen.hidden = true;
      await W.frame(W.groupBox('guestbook'), { area: 'full', fill: 0.85, zmax: 2, dur });
      if (W.selected() === 'guestbook') openBook(0);
    },
    leave() {
      reopen.hidden = true; ringNo = null; open = false;
      if (signer) { signer.el.remove(); signer = null; draftSpot = null; ctx.ghost.show = true; }
      book.hidden = true; scrim.hidden = true; book.classList.remove('c5-signing', 'c5-placing');
    },
  });

  // ---------- signing: your page, at the back of the book ----------
  function startSigning() {
    signer = createSigner({
      no: ctx.entries.length + 1,
      onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
      onStep: async (step, d) => {
        book.classList.toggle('c5-placing', step === 'place');
        if (step === 'place') {
          const s = ctx.spotFor(d.piece);
          if (!s) return W.toast('The island is full');
          draftSpot = { e: { ...d }, at: s.at, kind: s.kind };
          ctx.ghost.show = false; scrim.hidden = true;
          W.frame(spotBox(s.at, 60), { area: { w: innerWidth, h: innerHeight * 0.6, cx: innerWidth / 2, cy: innerHeight * 0.32 }, fill: 0.8, zmax: 2.6, dur: 1000 });
        } else if (draftSpot) { draftSpot = null; ctx.ghost.show = true; scrim.hidden = false; }
      },
      onCancel: () => endSigning(),
      onDone: (e) => {
        const s = draftSpot, c = W.island('guestbook').isl.center;
        ctx.setPending({ ...e, no: ctx.entries.length + 1, kind: s.kind, at: [s.at[0] - c[0], s.at[1] - c[1]], z: s.at[2] });
        endSigning();
        show(pages().length);
        W.toast('Signed, in pencil for now (a prototype: nothing is saved)');
      },
    });
    book.querySelector('.c5-spread').append(signer.el);
    at = pages().length + 1;
    book.classList.add('c5-signing');
  }
  function endSigning() {
    signer?.el.remove(); signer = null; draftSpot = null; ctx.ghost.show = true;
    book.classList.remove('c5-signing', 'c5-placing');
    scrim.hidden = false;
    W.frame(W.groupBox('guestbook'), { area: 'full', fill: 0.85, zmax: 2, dur: 900 });
    render();
  }
}
