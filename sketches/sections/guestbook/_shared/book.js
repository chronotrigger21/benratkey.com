// The guestbook as a paper book: one entry a page. A spread of two pages where there's room, one
// page on a phone. Pages turn with a leaf that swings over the spine (a crossfade with reduced
// motion). Page 0 is the endpaper: the invitation (a copy slot) and the sign button. The visitor's
// own entry, once signed, is the last page, in pencil until Ben inks it in.
//
//   const book = createBook({ entries, whereOf, onPage, onSign, mode })
//   book.el · book.show(page) · book.showEntry(no) · book.next() · book.prev() · book.setPending(e)
import { draw } from '../../../../tools/knickbench/turntable.js';
import { local } from '../../../../site/world/knicks/kit.js';
import { model } from './demo.js';
import { esc, slot } from './ui.js';

const KIND = { land: 'on the meadow', beach: 'on the beach', water: 'afloat' };

export function createBook({ entries, whereOf = () => 'land', onPage = () => {}, onSign = () => {}, mode = 'auto', invite = 'One or two lines: the invitation to sign', reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches, cls = '' } = {}) {
  let pending = null;
  const el = document.createElement('section');
  el.className = `gb-book ${cls}`;
  el.setAttribute('aria-label', 'The guestbook');
  el.innerHTML = `
    <div class="gb-spread"><div class="gb-pg gb-l"></div><div class="gb-pg gb-r"></div></div>
    <nav class="gb-nav">
      <button type="button" class="gb-prev" aria-label="Previous page">‹</button>
      <span class="gb-count" aria-live="polite"></span>
      <button type="button" class="gb-next" aria-label="Next page">›</button>
    </nav>`;
  const L = el.querySelector('.gb-l'), Rp = el.querySelector('.gb-r'), spreadEl = el.querySelector('.gb-spread');
  const pages = () => 1 + entries.length + (pending ? 1 : 0); // the endpaper, then one an entry
  const spread = () => (mode === 'spread' ? true : mode === 'single' ? false : el.clientWidth >= 560);
  let at = 0; // the first page on show (even in a spread)

  const entryAt = (i) => (i === 0 ? null : i <= entries.length ? entries[i - 1] : pending);
  function pageHtml(i) {
    if (i >= pages()) return '<div class="gb-blank"></div>';
    if (i === 0) {
      return `<div class="gb-end">
        <p class="gb-kicker">The guestbook</p>
        ${slot(invite)}
        <p class="gb-total">${entries.length ? `${entries.length} ${entries.length === 1 ? 'signature' : 'signatures'} so far` : 'No one has signed yet'}</p>
        <button type="button" class="gb-sign">Sign the guestbook</button>
        ${entries.length ? '<p class="gb-hint">Turn the page to read, or tap a piece on the island.</p>' : ''}
      </div>`;
    }
    const e = entryAt(i), m = model(e.piece), mine = e === pending;
    return `<article class="gb-entry${mine ? ' gb-pencil' : ''}" data-no="${e.no}">
      <header><span class="gb-no">No. ${e.no}</span><span class="gb-date">${esc(e.date)}</span></header>
      <canvas class="gb-thumb" width="10" height="10" aria-hidden="true"></canvas>
      <h3 class="gb-name">${e.site ? `<a href="https://${esc(e.site)}" rel="nofollow ugc noopener" target="_blank">${esc(e.name)}</a>` : esc(e.name)}</h3>
      <p class="gb-meta">${[e.place && `from ${esc(e.place)}`, e.site && esc(e.site)].filter(Boolean).join(' · ')}</p>
      ${e.slot ? slot(e.slot, 'gb-msg') : `<p class="gb-msg">${esc(e.message)}</p>`}
      <footer>${mine ? 'Waiting for Ben to ink it in' : `Left a ${esc(m.name.replace(/^The /, '').toLowerCase())} ${KIND[whereOf(e.no)] || ''}`}</footer>
    </article>`;
  }
  function paintThumbs(root) {
    for (const c of root.querySelectorAll('.gb-thumb')) {
      const no = +c.closest('[data-no]').dataset.no, e = no === pending?.no ? pending : entries[no - 1];
      const r = { width: c.offsetWidth, height: c.offsetHeight }, dpr = Math.min(2, devicePixelRatio || 1); // layout size (the book may be scaled)
      if (!r.width) continue;
      c.width = r.width * dpr; c.height = r.height * dpr;
      const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, local(model(e.piece), e.choices), r.width, r.height, { facing: e.facing, where: whereOf(e.no) || 'land', dev: document.body.classList.contains('dev') });
    }
  }
  function render() {
    const two = spread();
    el.classList.toggle('gb-two', two);
    if (two) at -= at % 2;
    L.innerHTML = pageHtml(at);
    Rp.innerHTML = two ? pageHtml(at + 1) : '';
    Rp.hidden = !two;
    paintThumbs(spreadEl);
    const last = pages() - 1;
    el.querySelector('.gb-prev').disabled = at <= 0;
    el.querySelector('.gb-next').disabled = at + (two ? 2 : 1) > last;
    const shown = [at, two ? at + 1 : null].filter((i) => i != null && i > 0 && i < pages()).map((i) => entryAt(i).no);
    el.querySelector('.gb-count').textContent = shown.length ? `No. ${shown.join('–')} of ${entries.length}` : entries.length ? `${entries.length} signatures` : '';
    onPage(shown);
  }
  /** Turn to page i: the leaf swings over the spine. */
  function show(i, { instant = false } = {}) {
    const two = spread();
    i = Math.max(0, Math.min(pages() - 1, i));
    if (two) i -= i % 2;
    if (i === at) return render();
    const fwd = i > at, old = at;
    at = i;
    if (instant || reduced()) {
      render();
      if (!instant) spreadEl.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
      return;
    }
    // the leaf: front = the page that turns away, back = the page it becomes
    const leaf = document.createElement('div');
    leaf.className = `gb-leaf ${fwd ? 'gb-fwd' : 'gb-back'}${two ? '' : ' gb-one'}`;
    const front = two ? (fwd ? pageHtml(old + 1) : pageHtml(old)) : pageHtml(old);
    const back = two ? (fwd ? pageHtml(at) : pageHtml(at + 1)) : '';
    leaf.innerHTML = `<div class="gb-face gb-front">${front}</div><div class="gb-face gb-backface">${back}</div>`;
    // under the leaf: the new page on the side it uncovers, the old one on the side it lands on
    render();
    if (two) { if (fwd) L.innerHTML = pageHtml(old); else Rp.innerHTML = pageHtml(old + 1); paintThumbs(spreadEl); }
    spreadEl.append(leaf);
    paintThumbs(leaf);
    const a = leaf.animate(two
      ? [{ transform: `rotateY(0deg)` }, { transform: `rotateY(${fwd ? -180 : 180}deg)` }]
      : [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: `rotateY(${fwd ? -88 : 88}deg)`, opacity: 0.6 }],
    { duration: two ? 620 : 420, easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)' });
    a.finished.catch(() => {}).then(() => { leaf.remove(); if (two) { L.innerHTML = pageHtml(at); Rp.innerHTML = pageHtml(at + 1); paintThumbs(spreadEl); } });
  }
  el.querySelector('.gb-prev').addEventListener('click', () => show(at - (spread() ? 2 : 1)));
  el.querySelector('.gb-next').addEventListener('click', () => show(at + (spread() ? 2 : 1)));
  el.addEventListener('click', (e) => { if (e.target.closest('.gb-sign')) onSign(); });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + (spread() ? 2 : 1)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - (spread() ? 2 : 1)); }
  });
  // swipe to turn (phones)
  let sx = null;
  spreadEl.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  spreadEl.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1) * (spread() ? 2 : 1)); });
  new ResizeObserver(() => render()).observe(el);
  render();
  return {
    el,
    show,
    showEntry: (no, o) => show(no, o),
    next: () => show(at + (spread() ? 2 : 1)),
    prev: () => show(at - (spread() ? 2 : 1)),
    page: () => at,
    setPending(e) { pending = e; render(); },
    refresh: render,
  };
}
