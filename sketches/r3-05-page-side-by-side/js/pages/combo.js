// r3-05: the combined project page, Ben's own sketch built faithfully: the diorama (the delight)
// and the kraft folder (the content), together.
//
//   desktop  side by side: the model on the left (a third of the width at most), the folder on
//            the right. The folder's paper scrolls inside itself; the model stays put.
//   phone    the model floats above the folder. Scrolling down into the folder lifts it, tilts it
//            back and flies it off the top edge (an eased, physical move, driven by the scroll
//            position, so scrolling back up brings it down again). Under reduced motion it simply
//            scrolls away with the page.
//
// The model is a small three.js canvas (js/modelgl.js) drawing js/models.js with the world's own
// materials, so it has the card stock, the baked shadows, the live light and, in dev mode, Night
// moss wireframe. It renders on demand; every motion on it is a CSS transform of the canvas.
//
// The folder fixes round 2's sparse page: four tabs (Story, Screenshots, How it's built, Notes),
// each a full set of copy slots. Labels and facts from projects.js (name, url, private line, stack)
// are the only filled-in words. Screenshots are paper-clipped placeholder frames (never real app
// data); tapping one enlarges it into a lightbox big enough to read, with ← → and swipe.
//
// URLs: #/projects/<slug> opens on Story; #/projects/<slug>/<tab> on another tab (replaceState, so
// tabs never add history entries). The lightbox pushes one history entry of its own, so the phone's
// back button closes it before it closes the page. ×, Escape and Back always agree.
import { fly, fade, esc } from './index.js';
import { ModelView } from '../modelgl.js';
import { MODELS } from '../models.js';
import * as router from '../router.js';
import { PROJECTS } from '../projects.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TABS = [['story', 'Story'], ['screenshots', 'Screenshots'], ['built', 'How it’s built'], ['notes', 'Notes']];
const TAB_IDS = TABS.map(([id]) => id);
const SHOTS = ['phone', 'phone', 'desktop', 'desktop'];
const CLIP = `<svg class="cb-clip" viewBox="0 0 22 60" aria-hidden="true"><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#8d8a92" stroke-width="2.6" stroke-linecap="round"/><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#e9e7ec" stroke-width="1" stroke-linecap="round" transform="translate(-.6 -.6)"/></svg>`;
const phoneMq = matchMedia('(max-width: 859px)');

/** A placeholder screenshot: a labelled frame with a neutral app skeleton. Never real data. */
const frame = (kind, big = false) => `
  <div class="cb-frame k-${kind}${big ? ' big' : ''}" aria-hidden="true">
    <div class="sk">
      <i class="sk-top"></i>
      ${kind === 'desktop' ? '<i class="sk-side"></i>' : ''}
      <span class="sk-body"><i></i><i></i><i class="s"></i><i></i><i class="s"></i>${kind === 'desktop' ? '<i></i><i class="s"></i>' : ''}</span>
    </div>
    <span class="cb-frame-l">screenshot · ${kind}</span>
  </div>`;

export function create({ host, world }) {
  const el = document.createElement('section');
  el.className = 'cb';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.hidden = true;
  el.innerHTML = `
    <div class="cb-desk" aria-hidden="true"></div>
    <div class="cb-scroll">
      <div class="cb-layout">
        <figure class="cb-dio">
          <div class="cb-fly">
            <div class="cb-floor" aria-hidden="true"></div>
            <div class="cb-float">
              <canvas class="cb-canvas" role="img"></canvas>
              <div class="cb-parts" aria-hidden="true"></div>
            </div>
            <figcaption class="cb-tag"></figcaption>
          </div>
        </figure>
        <div class="cb-file" tabindex="-1"></div>
      </div>
    </div>
    <button class="cb-x2" type="button" aria-label="Close the file, back to the Projects island">×</button>
    <div class="cb-lb" role="dialog" aria-modal="true" aria-label="Screenshot, enlarged" hidden>
      <div class="cb-lb-scrim"></div>
      <figure class="cb-lb-fig">
        <div class="cb-lb-holder"></div>
        <figcaption class="cb-lb-cap"></figcaption>
      </figure>
      <button class="cb-lb-nav prev" type="button" aria-label="Previous screenshot">←</button>
      <button class="cb-lb-nav next" type="button" aria-label="Next screenshot">→</button>
      <button class="cb-lb-x" type="button" aria-label="Close the screenshot"><span>×</span> Close</button>
    </div>`;
  host.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const scroller = $('.cb-scroll'), dio = $('.cb-dio'), flyEl = $('.cb-fly'), floatEl = $('.cb-float'), floor = $('.cb-floor');
  const canvas = $('.cb-canvas'), partsEl = $('.cb-parts'), tagEl = $('.cb-tag'), file = $('.cb-file');
  const lbEl = $('.cb-lb'), lbHolder = $('.cb-lb-holder'), lbCap = $('.cb-lb-cap'), lbFig = $('.cb-lb-fig');

  let view = null, glFailed = false, info = null;
  let cur = null, active = 'story', busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2];
  let showParts = false;
  const reduced = () => world.reduced();
  const phone = () => phoneMq.matches;

  // ---------- the model ----------
  function drawModel() {
    if (!cur) return;
    const m = MODELS[cur.slug];
    if (!m) return;
    if (!view && !glFailed) {
      try {
        view = new ModelView(canvas, { lite: world.lite() });
        view.onRestore = () => { view.models.clear(); drawModel(); };
      } catch (e) { glFailed = true; el.classList.add('no-gl'); }
    }
    if (!view) return;
    const r = floatEl.getBoundingClientRect();
    // the canvas is sized by CSS; a WAAPI scale mid-animation would skew the rect, so use offset sizes
    view.resize(floatEl.offsetWidth || r.width, floatEl.offsetHeight || r.height);
    info = view.build(cur.slug, m.def());
    view.show(cur.slug);
    view.render(world.isDev());
    canvas.setAttribute('aria-label', `${cur.name}: a papercraft model of ${m.tag}`);
    placeParts();
    reflectTag();
  }
  function placeParts() {
    if (!view || !info) { partsEl.innerHTML = ''; return; }
    const dev = world.isDev();
    partsEl.innerHTML = view.partsPx().map((p, i) => `<span class="cb-part" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;--d:${i * 40}ms"><b>${esc(dev ? p.label.toLowerCase().replace(/\s+/g, '_') : p.label)}</b></span>`).join('');
  }
  function reflectTag() {
    if (!cur) return;
    const m = MODELS[cur.slug];
    const dev = world.isDev();
    tagEl.innerHTML = dev
      ? `<span class="cb-tag-dv">~/projects/${esc(cur.slug)}/model <i>${info ? `${info.faces.toLocaleString('en-US')} faces · ${info.edges.toLocaleString('en-US')} edges` : 'no gl'}</i></span><button class="cb-parts-btn" type="button" aria-pressed="${showParts}">--parts</button>`
      : `<span class="cb-tag-pv"><b>${esc(cur.name)}</b><i>${esc(m.tag)} · model</i></span><button class="cb-parts-btn" type="button" aria-pressed="${showParts}">Parts</button>`;
  }
  function setParts(on) {
    showParts = on;
    dio.classList.toggle('parts-on', on);
    tagEl.querySelector('.cb-parts-btn')?.setAttribute('aria-pressed', String(on));
  }

  // ---------- the folder ----------
  function renderFile(p) {
    el.setAttribute('aria-label', `${p.name}: project page`);
    const link = p.url ? `<a class="cb-link" href="${p.url}" target="_blank" rel="noopener">Open ${esc(p.name)} <small>${esc(p.url.replace('https://', ''))} ↗</small></a>` : '';
    const where = p.url ? `<a href="${p.url}" target="_blank" rel="noopener">${esc(p.url.replace('https://', ''))}</a>` : p.private ? esc(p.private) : '<span class="copy-slot">Where it lives</span>';
    const panels = {
      story: `
        <div class="cb-head"><span class="cb-stamp">${esc(p.name)}</span><span class="cb-typed">Projects · file no. ${String(PROJECTS.findIndex((q) => q.slug === p.slug) + 1).padStart(2, '0')}</span></div>
        <div class="cb-cols">
          <div class="cb-main">
            <div class="copy-slot">A few lines: what ${esc(p.name)} is and why you built it</div>
            <div class="copy-slot">One line: who it's for</div>
            <div class="copy-slot">A paragraph: how it started</div>
            ${link}
          </div>
          <aside class="cb-card">
            <p class="cb-card-h">At a glance</p>
            <dl>
              <dt>Status</dt><dd><span class="copy-slot">One word</span></dd>
              <dt>Started</dt><dd><span class="copy-slot">Month, year</span></dd>
              <dt>Lives at</dt><dd>${where}</dd>
            </dl>
          </aside>
        </div>`,
      screenshots: `
        <div class="copy-slot">One line: what these screenshots show</div>
        <p class="cb-hint"><span class="pv-only">Tap a screenshot to enlarge it</span><span class="dv-only">// tap to open full size</span></p>
        <div class="cb-shots">${SHOTS.map((k, i) => `
          <button class="cb-shot s${i + 1} k-${k}" type="button" data-i="${i}" aria-label="Fig. ${i + 1}, ${k} screenshot: enlarge">
            ${CLIP}${frame(k)}<span class="cb-fig">Fig. ${i + 1}</span>
          </button>`).join('')}
        </div>`,
      built: `
        ${p.stack ? `<div class="cb-card cb-stackcard">
          <p class="cb-card-h">Stack</p>
          <ul class="cb-stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </div>` : '<div class="copy-slot">The stack, as a short list</div>'}
        <div class="copy-slot">A few lines: how it's built</div>
        <div class="copy-slot">A sketch or a list: how the pieces fit together</div>
        <div class="copy-slot">One line: the hardest part</div>`,
      notes: `
        <div class="cb-pinned"><div class="copy-slot">A few lines: what you learned</div></div>
        <div class="copy-slot">A few lines: what's next</div>
        <div class="cb-log">
          <p class="cb-card-h">Changelog</p>
          <div class="copy-slot">Dated notes: a short changelog</div>
        </div>`,
    };
    file.innerHTML = `
      <div class="cb-back"><span class="cb-own-tab">${esc(p.name)}</span></div>
      <div class="cb-tabs" role="tablist" aria-label="${esc(p.name)} file">
        ${TABS.map(([id, label], i) => `<button class="cb-tab t${i}" type="button" role="tab" id="cb-t-${id}" data-tab="${id}" aria-controls="cb-p-${id}">${label}</button>`).join('')}
      </div>
      <div class="cb-edge e1" aria-hidden="true"></div><div class="cb-edge e2" aria-hidden="true"></div>
      <div class="cb-paper">
        ${TABS.map(([id]) => `<div class="cb-panel" role="tabpanel" id="cb-p-${id}" aria-labelledby="cb-t-${id}" data-tab="${id}">${panels[id]}</div>`).join('')}
      </div>
      <div class="cb-cover" aria-hidden="true">
        <span class="cb-cover-label"><b>${esc(p.name)}</b><i>Projects</i></span>
        <span class="cb-cover-stamp">Open</span>
      </div>
      <button class="cb-x" type="button" aria-label="Close the file, back to the Projects island"><span>×</span> Close file</button>`;
  }

  function setTab(id, { url = true, focus = false, anim = true } = {}) {
    if (!TAB_IDS.includes(id)) id = 'story';
    const changed = id !== active;
    active = id;
    file.dataset.tab = id;
    file.querySelectorAll('.cb-tab').forEach((t) => {
      const on = t.dataset.tab === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus({ preventScroll: true });
    });
    file.querySelectorAll('.cb-panel').forEach((pn) => { pn.hidden = pn.dataset.tab !== id; });
    const paper = file.querySelector('.cb-paper');
    if (url) router.setTab(id === 'story' ? null : id);
    if (!changed) return;
    paper.scrollTop = 0;
    // phone: if we're already down in the folder, land on the new tab's first line
    if (phone()) { const top = file.offsetTop + 4; if (scroller.scrollTop > top) scroller.scrollTop = top; }
    if (anim && !reduced()) paper.animate([{ transform: 'translateY(9px) rotate(0.35deg)', opacity: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
  }

  // ---------- the phone fly-off (scroll-driven, eased) ----------
  let flyK = 0, flyTarget = 0, flyRaf = 0, flyLast = 0;
  function flyRange() { return Math.max(120, dio.offsetHeight * 0.82); }
  function onScroll() {
    if (!phone() || reduced()) return;
    flyTarget = clamp(scroller.scrollTop / flyRange());
    if (!flyRaf) { flyLast = performance.now(); flyRaf = requestAnimationFrame(stepFly); }
  }
  function stepFly(now) {
    const dt = Math.min(64, now - flyLast); flyLast = now;
    flyK += (flyTarget - flyK) * (1 - Math.exp(-dt / 85)); // a little lag: it has weight
    if (Math.abs(flyTarget - flyK) < 0.0008) flyK = flyTarget;
    applyFly(flyK);
    flyRaf = flyK === flyTarget ? 0 : requestAnimationFrame(stepFly);
  }
  function applyFly(k) {
    if (!phone() || reduced()) { flyEl.style.transform = ''; flyEl.style.opacity = ''; floor.style.opacity = ''; floor.style.transform = ''; dio.style.visibility = ''; return; }
    const h = dio.offsetHeight;
    const lift = smooth(0, 0.22, k);                       // it rises off the page first...
    const f = Math.pow(clamp((k - 0.1) / 0.9), 1.7);        // ...then accelerates up and away
    const ty = -k * h * 0.18 - f * (h * 1.05 + 90);
    const s = 1 + 0.05 * lift - 0.2 * f;
    flyEl.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${(f * 38).toFixed(2)}deg) rotateZ(${(-f * 7).toFixed(2)}deg) scale(${s.toFixed(3)})`;
    flyEl.style.opacity = String(1 - smooth(0.82, 1, k));
    // its shadow on the folder spreads and fades as it lifts away
    floor.style.opacity = String(clamp(0.55 + 0.35 * lift - 1.1 * f));
    floor.style.transform = `scale(${(1 + 0.18 * lift + 0.3 * f).toFixed(3)})`;
    dio.style.visibility = k >= 0.999 ? 'hidden' : '';
  }
  scroller.addEventListener('scroll', onScroll, { passive: true });

  // ---------- desktop: the model tilts a little toward the pointer ----------
  dio.addEventListener('pointermove', (e) => {
    if (phone() || reduced() || e.pointerType !== 'mouse') return;
    const r = dio.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    flyEl.style.transform = `rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg)`;
  });
  dio.addEventListener('pointerleave', () => { if (!phone()) flyEl.style.transform = ''; });

  // ---------- the lightbox ----------
  const lb = { open: false, i: 0, pushed: false };
  function lbRender(i) {
    lb.i = (i + SHOTS.length) % SHOTS.length;
    const k = SHOTS[lb.i];
    lbHolder.innerHTML = frame(k, true);
    lbHolder.className = `cb-lb-holder k-${k}`;
    lbCap.innerHTML = `<span class="cb-lb-n">${esc(cur?.name || '')} · Fig. ${lb.i + 1} of ${SHOTS.length}</span><div class="copy-slot">One line: what Fig. ${lb.i + 1} shows</div>`;
  }
  function thumbOf(i) { return file.querySelector(`.cb-shot[data-i="${i}"] .cb-frame`); }
  /** FLIP: the frame grows out of its thumbnail (or shrinks back into it). */
  function morph(from, to, reverse) {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!a.width || !b.width) return Promise.resolve();
    const sx = a.width / b.width, sy = a.height / b.height;
    const tf = `translate(${(a.left + a.width / 2 - (b.left + b.width / 2)).toFixed(1)}px, ${(a.top + a.height / 2 - (b.top + b.height / 2)).toFixed(1)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    const an = to.animate([{ transform: tf }, { transform: 'none' }], { duration: reverse ? 300 : 420, easing: reverse ? 'cubic-bezier(0.5, 0, 0.75, 0.4)' : 'cubic-bezier(0.22, 0.61, 0.25, 1)', direction: reverse ? 'reverse' : 'normal', fill: 'both' });
    return an.finished.catch(() => {});
  }
  async function openLb(i) {
    if (lb.open) return;
    lb.open = true;
    lbRender(i);
    lbEl.hidden = false;
    el.classList.add('lb-on');
    // one history entry, so Back closes the screenshot first (same URL: the router ignores it)
    const st = history.state || { d: 0 };
    history.pushState({ d: (st.d || 0) + 1, from: router.current(), lb: 1 }, '', location.hash);
    lb.pushed = true;
    const t = thumbOf(lb.i), big = lbHolder.querySelector('.cb-frame');
    if (reduced()) fade(lbEl, true, 160);
    else { fade(lbEl.querySelector('.cb-lb-scrim'), true, 300); fade(lbCap, true, 380); if (t) await morph(t, big, false); }
    big.getAnimations().forEach((a) => a.cancel());
    lbEl.querySelector('.cb-lb-x').focus({ preventScroll: true });
  }
  /** Close: through history when we pushed an entry (so Back and × agree), else directly. */
  function requestCloseLb() {
    if (!lb.open) return;
    if (lb.pushed && history.state?.lb) history.back();
    else closeLb();
  }
  async function closeLb(instant = false) {
    if (!lb.open) return;
    lb.open = false; lb.pushed = false;
    const t = thumbOf(lb.i), big = lbHolder.querySelector('.cb-frame');
    if (!instant) {
      if (reduced() || !t || !big) await fade(lbEl, false, 160);
      else { fade(lbEl.querySelector('.cb-lb-scrim'), false, 280); fade(lbCap, false, 160); await morph(t, big, true); }
    }
    lbEl.hidden = true;
    el.classList.remove('lb-on');
    lbEl.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    if (!instant && t) t.closest('.cb-shot')?.focus({ preventScroll: true });
  }
  function stepLb(d) {
    lbRender(lb.i + d);
    if (!reduced()) lbHolder.querySelector('.cb-frame').animate([{ transform: `translateX(${d * 40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
  }
  addEventListener('popstate', () => { if (lb.open && !history.state?.lb) closeLb(); });
  // swipe between screenshots on a touch screen
  let sw = null;
  lbFig.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
  lbFig.addEventListener('pointerup', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) stepLb(dx < 0 ? 1 : -1);
  });
  lbFig.addEventListener('pointercancel', () => { sw = null; });

  // keys: the lightbox (and the tabs) get first say, before main.js's Escape → leave the page
  addEventListener('keydown', (e) => {
    if (el.hidden || !cur) return;
    if (lb.open) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); requestCloseLb(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); stepLb(e.key === 'ArrowRight' ? 1 : -1); }
      return;
    }
    if (e.target.closest?.('.cb-tab') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const i = TAB_IDS.indexOf(active), n = (i + (e.key === 'ArrowRight' ? 1 : TAB_IDS.length - 1)) % TAB_IDS.length;
      setTab(TAB_IDS[n], { focus: true });
    }
  }, true);

  // ---------- clicks ----------
  el.addEventListener('click', (e) => {
    const t = e.target;
    if (lb.open) {
      if (t.closest('.cb-lb-x') || t.classList.contains('cb-lb-scrim')) requestCloseLb();
      else if (t.closest('.cb-lb-nav')) stepLb(t.closest('.next') ? 1 : -1);
      return;
    }
    const tab = t.closest('.cb-tab');
    if (tab) { setTab(tab.dataset.tab); return; }
    const sh = t.closest('.cb-shot');
    if (sh) { openLb(+sh.dataset.i); return; }
    if (t.closest('.cb-parts-btn')) { setParts(!showParts); return; }
    if (t.closest('.cb-x, .cb-x2')) { world.up(); return; }
    // desktop: a click on the bare desk around the two leaves the page (as r2-06's folder did)
    if (!phone() && (t === scroller || t.classList.contains('cb-layout'))) world.up();
  });

  // ---------- open / close ----------
  async function open(p, { origin, instant, keyboard, tab }) {
    await busy;
    cur = p;
    lastOrigin = origin || lastOrigin;
    active = null;
    renderFile(p);
    setTab(tab, { url: false, anim: false });
    setParts(false);
    el.hidden = false;
    el.classList.remove('opened');
    scroller.scrollTop = 0;
    flyK = flyTarget = 0; applyFly(0);
    drawModel();
    if (instant || reduced()) {
      el.classList.add('opened', 'snap');
      if (!instant) await fade(el, true, 260);
      el.classList.remove('snap');
    } else {
      fade(el, true, 300);
      const a = fly(flyEl, origin || lastOrigin, { dur: 780, rot: -5 });
      await wait(170);
      const b = file.animate([{ transform: 'translateY(70px) rotate(2.2deg)', opacity: 0 }, { transform: 'translateY(70px) rotate(2.2deg)', opacity: 1, offset: 0.15 }, { transform: 'none', opacity: 1 }],
        { duration: 600, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)', fill: 'both' }).finished.catch(() => {});
      await Promise.all([a, b]);
      file.getAnimations().forEach((x) => x.cancel());
      el.classList.add('opened'); // the cover swings open
      await wait(650);
    }
    // the world may not have drawn its first frame yet on a deep link: draw the model again once
    // the ambience has settled, so it carries the same light
    requestAnimationFrame(() => requestAnimationFrame(() => { if (cur === p) drawModel(); }));
    const focusEl = keyboard ? file.querySelector('.cb-tab[aria-selected="true"]') : file;
    focusEl?.focus({ preventScroll: true });
  }

  async function close({ instant }) {
    await closeLb(true);
    if (lb.pushed === false && history.state?.lb) { /* a stale lightbox entry: the router replaces it */ }
    const gone = phone() && flyK > 0.4;
    if (instant || reduced()) {
      if (!instant) await fade(el, false, 200);
    } else {
      el.classList.remove('opened');
      fade(el, false, 560);
      file.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) rotate(1.8deg)', opacity: 0 }], { duration: 360, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'both' });
      if (!gone) await fly(flyEl, lastOrigin, { reverse: true, dur: 540, rot: -5 });
      else await wait(400);
    }
    el.hidden = true;
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    cancelAnimationFrame(flyRaf); flyRaf = 0;
    flyEl.style.transform = '';
    cur = null;
  }

  addEventListener('resize', () => { if (cur && !el.hidden) { drawModel(); flyTarget = flyK = phone() && !reduced() ? clamp(scroller.scrollTop / flyRange()) : 0; applyFly(flyK); } });

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
    setDev(on) { if (cur && !el.hidden) { view?.render(on); placeParts(); reflectTag(); } },
    /** for tests: the live state */
    state: () => ({ slug: cur?.slug, tab: active, lightbox: lb.open ? lb.i : null, flyK, info }),
  };
}
