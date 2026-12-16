// The guestbook as a substantial book (round 2 of the Guestbook concepts, after Ben's ratings):
// boards, a page block with visible edges, a headband and a ribbon. It starts CLOSED; open() swings
// the cover over the spine. Several entries share a page, each with its knick-knack and a printed map
// of where it stands. Page 0 is the endpaper (the invitation, a copy slot, and the sign button).
//
//   const book = createLedger({ entries, whereOf, spotOf, map, layout, perPage, onSign, onSee, ... })
//   book.el · open({ no }) · close() · showEntry(no, { flash }) · show(page) · setPending(e) · slip(no)
//
// layout
//   'cards'  perPage entries a page; long messages are clipped, "Read on" opens the entry's slip
//   'rows'   a ruled register: perPage one-line rows a page; a row opens its slip
//   'flow'   entries run on like a real guestbook, as many as fit (measured), each in full
// Options: tabs (thumb-index tabs by month on the fore-edge), ribbon (jumps to the newest page).
import { draw } from './turntable.js';
import { local } from '../knicks/kit.js';
import { model } from './pieces/index.js';
import { drawMap, paint } from './map.js';
import { esc, slot } from './ui.js';
import './ledger.css';

const KIND = { land: 'on the meadow', beach: 'on the beach', water: 'afloat' };
const NAME = (m) => m.name.replace(/^The /, '').toLowerCase();
const SHORT = (d) => { const [dd, m, y] = d.split(' '); return `${dd} ${m.slice(0, 3)} ’${y.slice(2)}`; };
const MON = (d) => { const [, m, y] = d.split(' '); return { key: `${y}-${m}`, label: `${m.slice(0, 3)}`, year: y }; };

export function createLedger({
  entries, whereOf = () => 'land', spotOf = () => null, map = null, layout = 'cards', perPage = 3,
  onSign = () => {}, onSee = null, onPage = () => {}, onOpen = () => {},
  invite = 'One or two lines: the invitation to sign', title = 'Guests', tabs = false, ribbon = true,
  reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches, cls = '', single = null,
} = {}) {
  let pending = null, isOpen = false, at = 0, pages = [[]], flash = null;
  const el = document.createElement('section');
  el.className = `gl-book gl-${layout} gl-closed ${cls}`;
  el.style.setProperty('--gl-per', String(perPage)); // a short last page keeps its rows the size of a full one's
  el.setAttribute('aria-label', 'The guestbook');
  el.innerHTML = `
    <div class="gl-body">
      <div class="gl-boards" aria-hidden="true"></div>
      <div class="gl-block">
        <div class="gl-spread"><div class="gl-pg gl-l"></div><div class="gl-pg gl-r"></div><div class="gl-pg gl-probe" aria-hidden="true"></div></div>
      </div>
      <button type="button" class="gl-cover" aria-label="Open the guestbook">
        <span class="gl-cover-front"><span class="gl-title">${esc(title)}</span><span class="gl-emblem" aria-hidden="true"></span><span class="gl-hint">Tap to open</span></span>
        <span class="gl-cover-back" aria-hidden="true"></span>
      </button>
      ${ribbon ? '<button type="button" class="gl-ribbon" aria-label="Turn to the newest entries"><span></span></button>' : ''}
      ${tabs ? '<nav class="gl-tabs" aria-label="Months"></nav>' : ''}
    </div>
    <nav class="gl-nav" aria-label="Pages">
      <button type="button" class="gl-first" aria-label="First page">«</button>
      <button type="button" class="gl-prev" aria-label="Previous page">‹</button>
      <span class="gl-count" aria-live="polite"></span>
      <button type="button" class="gl-next" aria-label="Next page">›</button>
      <button type="button" class="gl-last" aria-label="Newest entries">»</button>
      <input class="gl-edge" type="range" min="0" max="0" value="0" aria-label="Leaf through the book">
    </nav>
    <div class="gl-slip" role="dialog" aria-label="An entry" hidden></div>`;
  const $ = (s) => el.querySelector(s);
  const L = $('.gl-l'), Rp = $('.gl-r'), probe = $('.gl-probe'), spreadEl = $('.gl-spread'), slipEl = $('.gl-slip');
  const all = () => (pending ? [...entries, pending] : entries);
  const byNo = (no) => (pending && no === pending.no ? pending : entries[no - 1]);
  const two = () => (single != null ? !single() : el.clientWidth >= 640);

  // ---------- pages ----------
  function entryHtml(e, { full = false } = {}) {
    const m = model(e.piece), mine = e === pending, kind = whereOf(e.no);
    const who = e.site ? `<a href="https://${esc(e.site)}" rel="nofollow ugc noopener" target="_blank">${esc(e.name)}</a>` : esc(e.name);
    const from = [e.place && `from ${esc(e.place)}`, e.site && `<span class="gl-site">${esc(e.site)}</span>`].filter(Boolean).join(' · ');
    const msg = e.slot ? slot(e.slot, 'gl-msg') : `<p class="gl-msg">${esc(e.message)}</p>`;
    const left = mine ? 'In pencil until Ben inks it in' : `Left a ${esc(NAME(m))} ${KIND[kind] || ''}`;
    if (layout === 'rows' && !full) {
      return `<button type="button" class="gl-row${mine ? ' gl-pencil' : ''}" data-no="${e.no}">
        <span class="gl-nd"><span class="gl-no">${e.no}</span><span class="gl-date">${esc(SHORT(e.date))}</span></span>
        <canvas class="gl-thumb" aria-hidden="true"></canvas>
        <span class="gl-who"><b>${esc(e.name)}</b>${e.place ? `<small>${esc(e.place)}</small>` : ''}</span>
        <span class="gl-line">${e.slot ? `<i class="gl-slotline">${esc(e.slot)}</i>` : esc(e.message)}</span>
        <canvas class="gl-map" aria-hidden="true"></canvas>
      </button>`;
    }
    return `<article class="gl-e${mine ? ' gl-pencil' : ''}${full ? ' gl-full' : ''}" data-no="${e.no}">
      <header><span class="gl-no">No. ${e.no}</span><span class="gl-date">${esc(e.date)}</span></header>
      <div class="gl-e-body">
        <canvas class="gl-thumb" aria-hidden="true"></canvas>
        <div class="gl-e-text">
          <h3 class="gl-name">${who}</h3>
          ${from ? `<p class="gl-from">${from}</p>` : ''}
          ${msg}
        </div>
        <figure class="gl-mapfig"><canvas class="gl-map" role="img" aria-label="Where it stands on the island"></canvas><figcaption>${esc(left)}</figcaption></figure>
      </div>
      ${layout === 'cards' && !full ? '<button type="button" class="gl-more" hidden>Read on ›</button>' : ''}
    </article>`;
  }
  function endpaperHtml() {
    const n = entries.length + (pending ? 1 : 0);
    return `<div class="gl-end">
      <p class="gl-kicker">The guestbook</p>
      ${slot(invite)}
      <p class="gl-total">${el.classList.contains('gl-offline') ? 'The book can’t be reached right now. Try again in a moment.'
    : n ? `${n} ${n === 1 ? 'signature' : 'signatures'} so far` : 'No one has signed yet'}</p>
      <button type="button" class="gl-sign">Sign the guestbook</button>
      ${n ? '<p class="gl-hint2">Turn the page to read, or tap a knick-knack on the island.</p>' : ''}
    </div>`;
  }
  function pageHtml(i) {
    if (i === 0) return endpaperHtml();
    const list = pages[i];
    if (!list) return '<div class="gl-blank"></div>';
    const head = layout === 'rows' ? '<div class="gl-rowhead" aria-hidden="true"><span>No.</span><span></span><span>Guest</span><span>Their words</span><span>Where</span></div>' : '';
    return `${head}<div class="gl-entries">${list.map((no) => entryHtml(byNo(no))).join('')}</div><p class="gl-folio">${i}</p>`;
  }
  /** Split the entries into pages: fixed counts, or (flow) as many as fit a page, measured. */
  function paginate() {
    const nos = all().map((e) => e.no);
    pages = [[]];
    if (layout !== 'flow') { for (let i = 0; i < nos.length; i += perPage) pages.push(nos.slice(i, i + perPage)); return; }
    probe.style.setProperty('width', `${L.offsetWidth || 300}px`);
    probe.style.setProperty('height', `${L.offsetHeight || 400}px`);
    let cur = [];
    const fits = (list) => {
      probe.innerHTML = `<div class="gl-entries">${list.map((no) => entryHtml(byNo(no))).join('')}</div><p class="gl-folio">0</p>`;
      const box = probe.firstElementChild; // the entries' box is clipped to the page: compare its content with it
      return box.scrollHeight <= box.clientHeight + 1;
    };
    for (const no of nos) {
      if (fits([...cur, no]) || !cur.length) cur.push(no);
      else { pages.push(cur); cur = [no]; }
    }
    if (cur.length) pages.push(cur);
    probe.innerHTML = '';
  }
  const pageOf = (no) => pages.findIndex((p) => p.includes(no));
  const step = () => (two() ? 2 : 1);

  function paintIn(root) {
    for (const c of root.querySelectorAll('canvas.gl-thumb')) {
      const e = byNo(+c.closest('[data-no]').dataset.no);
      paint(c, (g, w, h) => draw(g, local(model(e.piece), e.choices), w, h, { facing: e.facing, where: whereOf(e.no) || 'land', dev: document.body.classList.contains('dev') }));
    }
    if (!map) return;
    for (const c of root.querySelectorAll('canvas.gl-map')) {
      const no = +c.closest('[data-no]').dataset.no, s = spotOf(no);
      drawMap(c, { ...map(), spot: s?.at, kind: s?.kind, pencil: no === pending?.no, dev: document.body.classList.contains('dev') });
    }
    // cards: offer "Read on" where a message is clipped
    for (const a of root.querySelectorAll('.gl-cards .gl-e, .gl-e')) {
      const msg = a.querySelector('.gl-msg'), more = a.querySelector('.gl-more');
      if (msg && more) more.hidden = msg.scrollHeight <= msg.clientHeight + 2;
    }
    if (flash != null) root.querySelector(`[data-no="${flash}"]`)?.classList.add('gl-flash');
  }
  function render() {
    const t = two();
    el.classList.toggle('gl-two', t);
    if (t) at -= at % 2;
    at = Math.max(0, Math.min(pages.length - 1, at));
    L.innerHTML = pageHtml(at);
    Rp.innerHTML = t ? pageHtml(at + 1) : '';
    Rp.hidden = !t;
    paintIn(spreadEl);
    const last = pages.length - 1;
    $('.gl-prev').disabled = $('.gl-first').disabled = at <= 0;
    $('.gl-next').disabled = $('.gl-last').disabled = at + step() > last;
    const edge = $('.gl-edge');
    edge.max = String(Math.max(0, last)); edge.value = String(at);
    const shown = [at, t ? at + 1 : null].filter((i) => i != null && i > 0 && pages[i]).flatMap((i) => pages[i]);
    $('.gl-count').textContent = shown.length
      ? `No. ${shown[0]}${shown.length > 1 ? '–' + shown.at(-1) : ''} of ${entries.length + (pending ? 1 : 0)}`
      : at === 0 ? 'Inside the cover' : `Page ${at} of ${last}`;
    if (tabs) renderTabs();
    onPage(shown);
  }
  /** Turn to page i: the leaf swings over the spine (a fade with reduced motion). */
  function show(i, { instant = false } = {}) {
    const t = two();
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (t) i -= i % 2;
    if (i === at || !isOpen) { at = i; return render(); }
    const fwd = i > at, old = at, far = Math.abs(i - old) > step();
    at = i;
    if (instant || reduced()) {
      render();
      if (!instant) spreadEl.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
      return;
    }
    const leaf = document.createElement('div');
    leaf.className = `gl-leaf ${fwd ? 'gl-fwd' : 'gl-back'}${t ? '' : ' gl-one'}`;
    const front = t ? (fwd ? pageHtml(old + 1) : pageHtml(old)) : pageHtml(old);
    const back = t ? (fwd ? pageHtml(at) : pageHtml(at + 1)) : '';
    leaf.innerHTML = `<div class="gl-face gl-front">${front}</div><div class="gl-face gl-backface">${back}</div>`;
    render();
    if (t) { if (fwd) L.innerHTML = pageHtml(old); else Rp.innerHTML = pageHtml(old + 1); paintIn(spreadEl); }
    spreadEl.append(leaf);
    paintIn(leaf);
    const a = leaf.animate(t
      ? [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${fwd ? -180 : 180}deg)` }]
      : [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: `rotateY(${fwd ? -88 : 88}deg)`, opacity: 0.6 }],
    { duration: (t ? 600 : 420) * (far ? 0.8 : 1), easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)' });
    a.finished.catch(() => {}).then(() => { leaf.remove(); if (t) { L.innerHTML = pageHtml(at); Rp.innerHTML = pageHtml(at + 1); paintIn(spreadEl); } });
  }

  // ---------- thumb-index tabs: one a month, on the fore-edge ----------
  function renderTabs() {
    const nav = $('.gl-tabs');
    const months = [];
    for (const e of all()) { const m = MON(e.date); if (!months.length || months.at(-1).key !== m.key) months.push({ ...m, no: e.no }); }
    const cur = [at, two() ? at + 1 : null].filter((i) => i && pages[i]).flatMap((i) => pages[i]);
    const curKey = cur.length ? MON(byNo(cur[0]).date).key : null;
    const html = months.map((m, k) => `<button type="button" data-no="${m.no}"${m.key === curKey ? ' aria-current="true"' : ''} title="${esc(m.label)} ${m.year}">${esc(m.label)}${k === 0 || months[k - 1].year !== m.year ? `<small>${m.year}</small>` : ''}</button>`).join('');
    if (nav.dataset.html !== html) {
      nav.dataset.html = html;
      nav.innerHTML = html;
      nav.querySelectorAll('button').forEach((b, k) => b.style.setProperty('--k', k));
      nav.style.setProperty('--n', months.length);
    } else nav.querySelectorAll('button').forEach((b) => (b.getAttribute('aria-current') ? (MON(byNo(+b.dataset.no).date).key !== curKey && b.removeAttribute('aria-current')) : MON(byNo(+b.dataset.no).date).key === curKey && b.setAttribute('aria-current', 'true')));
  }
  if (tabs) $('.gl-tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (isOpen) showEntry(+b.dataset.no); else api.open({ no: +b.dataset.no }); });

  // ---------- the slip: one entry in full, laid over the book ----------
  function slip(no) {
    const e = byNo(no);
    if (!e) return;
    slipEl.innerHTML = `<div class="gl-slip-card">${entryHtml(e, { full: true })}
      <div class="gl-slip-act">${onSee ? '<button type="button" class="gl-see">See it on the island</button>' : ''}<button type="button" class="gl-slip-x">Back to the book</button></div></div>`;
    slipEl.hidden = false;
    paintIn(slipEl);
    if (!reduced()) slipEl.firstElementChild.animate([{ transform: 'translateY(16px) rotate(-1deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
    slipEl.querySelector('.gl-slip-x').focus({ preventScroll: true });
  }
  const unslip = () => { slipEl.hidden = true; slipEl.innerHTML = ''; };
  slipEl.addEventListener('click', (e) => {
    if (e.target.closest('.gl-slip-x') || e.target === slipEl) unslip();
    else if (e.target.closest('.gl-see')) { const no = +slipEl.querySelector('[data-no]').dataset.no; unslip(); onSee?.(no); }
  });

  // ---------- open and close ----------
  function open({ no = null, instant = false } = {}) {
    if (!isOpen) {
      isOpen = true;
      el.classList.remove('gl-closed');
      el.classList.add('gl-open');
      paginate();
      at = no != null ? Math.max(0, pageOf(no)) : 0;
      if (two()) at -= at % 2;
      flash = no;
      render();
      if (!instant && !reduced()) {
        const cover = $('.gl-cover');
        el.classList.add('gl-opening');
        const end = two() ? -180 : -100;
        const a = cover.animate([{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: `rotateY(${end * 0.9}deg)`, opacity: 1, offset: 0.82 }, { transform: `rotateY(${end}deg)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(0.5, 0, 0.25, 1)' });
        spreadEl.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 900 });
        a.finished.catch(() => {}).then(() => el.classList.remove('gl-opening'));
      }
      onOpen(true);
      setTimeout(() => { flash = null; }, 2400);
      return;
    }
    if (no != null) showEntry(no);
  }
  function close({ instant = false } = {}) {
    if (!isOpen) return Promise.resolve();
    unslip();
    const done = () => { isOpen = false; el.classList.remove('gl-open'); el.classList.add('gl-closed'); onOpen(false); };
    if (instant || reduced()) { done(); return Promise.resolve(); }
    el.classList.add('gl-closing');
    const end = two() ? -180 : -100;
    const a = $('.gl-cover').animate([{ transform: `rotateY(${end}deg)`, opacity: 0 }, { transform: `rotateY(${end * 0.9}deg)`, opacity: 1, offset: 0.15 }, { transform: 'rotateY(0deg)', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
    return a.finished.catch(() => {}).then(() => { el.classList.remove('gl-closing'); done(); });
  }
  function showEntry(no, { flash: fl = true, instant = false } = {}) {
    const p = pageOf(no);
    if (p < 0) return;
    flash = fl ? no : null;
    show(p, { instant });
    setTimeout(() => { flash = null; }, 2400);
  }

  // ---------- wiring ----------
  $('.gl-cover').addEventListener('click', () => api.open());
  $('.gl-ribbon')?.addEventListener('click', () => { if (!isOpen) api.open({ no: all().at(-1)?.no ?? null }); else show(pages.length - 1); });
  $('.gl-prev').addEventListener('click', () => show(at - step()));
  $('.gl-next').addEventListener('click', () => show(at + step()));
  $('.gl-first').addEventListener('click', () => show(0));
  $('.gl-last').addEventListener('click', () => show(pages.length - 1));
  $('.gl-edge').addEventListener('input', (e) => show(+e.target.value, { instant: true }));
  el.addEventListener('click', (e) => {
    if (e.target.closest('.gl-sign')) return onSign();
    if (e.target.closest('a')) return;
    const more = e.target.closest('.gl-more, .gl-row, .gl-mapfig');
    if (more && !e.target.closest('.gl-slip')) slip(+more.closest('[data-no]').dataset.no);
  });
  el.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape' && !slipEl.hidden) { e.stopPropagation(); unslip(); }
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + step()); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - step()); }
  });
  let sx = null;
  spreadEl.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  spreadEl.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1) * step()); });
  let lastW = 0, lastH = 0;
  new ResizeObserver(() => {
    if (!isOpen) { el.classList.toggle('gl-two', two()); return; }
    const w = L.offsetWidth, h = L.offsetHeight;
    if (w === lastW && h === lastH) return;
    lastW = w; lastH = h;
    const first = at === 0 ? null : (pages[at]?.[0] ?? pages[at + 1]?.[0]); // the endpaper stays put
    paginate();
    if (first != null) at = Math.max(0, pageOf(first));
    render();
  }).observe(el);
  render();

  const api = {
    el, open, close, show, showEntry, slip, unslip,
    isOpen: () => isOpen,
    slipOpen: () => !slipEl.hidden,
    setPending(e) { pending = e; if (isOpen) { paginate(); render(); } },
    refresh() { if (isOpen) { paginate(); render(); } },
    newest: () => all().at(-1)?.no ?? null,
  };
  return api;
}
