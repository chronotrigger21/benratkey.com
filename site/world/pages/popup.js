// The pop-up folder (r3-06, Ben's ★): the kraft folder with a papercraft model folded into its inside
// cover. Opening the folder makes the model pop up out of the cover; closing it folds it back down.
// A project gets this page when its content file names a model (`popup: <id>`, see
// ../popup/models.js); every other project opens the plain kraft folder (folder.js).
//
//   desktop  the folder opens left to right. The cover swings over to the left and the pop-up rises
//            on it; the tabs and their sheets are on the facing (right-hand) page.
//   phone    the folder opens top to bottom. The pop-up stands at the top, and as you scroll down
//            into the sheets it folds flat (scroll-driven, reversible; under reduced motion it just
//            stands).
//
// The cover and the pop-up are WebGL (../popup/stage.js), drawn on a canvas laid over the page in a
// planometric view that keeps the page plane true, so they line up with the HTML exactly. The rest
// (the folder's back, tabs, sheets, screenshots, lightbox) is HTML.
//
// Paths: a tab is a path, as in folder.js (/projects/<slug>/, .../screenshots/, ...); switching tabs
// replaces the entry. An enlarged screenshot pushes a history entry on the same path (state.fig), so
// Back closes it; it has no path of its own (it isn't a prerendered page).
//
// Content: every sentence is Ben's, from content/projects/<slug>.yaml (copy slots, as in folder.js).
// The rest is labels and facts. Screenshots are neutral placeholder drawings, never real app data.
import { fly, fade, esc, slot, connected } from './util.js';
import { DATA } from '../projects.js';
import { createStage } from '../popup/stage.js';
import { DESIGN_W, DESIGN_H_PHONE } from '../popup/parts.js';
import { loadModel } from '../popup/models.js';
import { drawFront, drawInside, fontsReady } from '../popup/art.js';
import { K } from '../popup/kit.js';
import { initialTier } from '../tier.js';

const TABS = DATA.tabs; // [{ id, path, label }]
const tabOf = (path) => (TABS.find((t) => t.path === (path || '')) || TABS[0]).id;
const FIGS = [{ n: 1, kind: 'desk' }, { n: 2, kind: 'phone' }, { n: 3, kind: 'phone' }, { n: 4, kind: 'desk' }];
const CLIP = `<svg class="pf-clip" viewBox="0 0 22 60" aria-hidden="true"><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#8d8a92" stroke-width="2.6" stroke-linecap="round"/><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#e9e7ec" stroke-width="1" stroke-linecap="round" transform="translate(-.6 -.6)"/></svg>`;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** A neutral placeholder "screenshot": a labelled frame with simple shapes. Never real app data. */
function placeholder(kind, n, big = false) {
  let s = n * 7919 + (big ? 3 : 0);
  const R = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const lines = (x, y, w, k, gap) => Array.from({ length: k }, (_, i) => `<rect class="ph-l" x="${x}" y="${y + i * gap}" width="${(w * (0.45 + R() * 0.5)).toFixed(0)}" height="4" rx="2"/>`).join('');
  let body;
  if (kind === 'desk') {
    const W = 320, H = 200;
    body = `<svg viewBox="0 0 ${W} ${H}" class="ph" role="img" aria-label="Placeholder screenshot ${n}">
      <rect class="ph-bg" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="6"/>
      <rect class="ph-bar" x="1" y="1" width="${W - 2}" height="16" rx="6"/>
      <circle class="ph-dot" cx="12" cy="9" r="3"/><circle class="ph-dot" cx="22" cy="9" r="3"/><circle class="ph-dot" cx="32" cy="9" r="3"/>
      <rect class="ph-side" x="8" y="24" width="66" height="${H - 32}" rx="3"/>
      ${lines(16, 34, 50, 7, 13)}
      ${[0, 1, 2].map((i) => `<rect class="ph-card" x="${84 + i * 76}" y="26" width="68" height="${50 + R() * 20 | 0}" rx="4"/>${lines(90 + i * 76, 36, 52, 3, 10)}`).join('')}
      <rect class="ph-card" x="84" y="104" width="220" height="86" rx="4"/>${lines(94, 116, 190, 6, 12)}
    </svg>`;
  } else {
    const W = 150, H = 300;
    body = `<svg viewBox="0 0 ${W} ${H}" class="ph phone" role="img" aria-label="Placeholder screenshot ${n}">
      <rect class="ph-bg" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16"/>
      <rect class="ph-bar" x="10" y="14" width="${W - 20}" height="22" rx="5"/>
      ${Array.from({ length: 6 }, (_, i) => `<circle class="ph-dot" cx="22" cy="${58 + i * 34}" r="9"/>${lines(38, 52 + i * 34, 96, 2, 9)}`).join('')}
      <rect class="ph-bar" x="10" y="${H - 34}" width="${W - 20}" height="22" rx="8"/>
    </svg>`;
  }
  return `<div class="ph-wrap ${kind}">${body}<span class="ph-tag">screenshot · placeholder</span></div>`;
}

/**
 * opts.model: a function returning the model (the workbench passes one loaded from a concept
 * folder); otherwise the project's `popup` id is loaded from ../popup/models/.
 */
export function create({ host, world, model: modelFor = null }) {
  const el = document.createElement('section');
  el.className = 'pf';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.hidden = true;
  el.innerHTML = `
    <div class="pf-desk"></div>
    <div class="pf-scroll"><div class="pf-spread"></div></div>
    <canvas class="pf-gl" aria-hidden="true"></canvas>
    <button class="pf-x" aria-label="Close the file, back to the Projects island"><span>×</span> Close file</button>
    <div class="pf-lb" hidden role="dialog" aria-modal="true"></div>`;
  host.appendChild(el);
  const desk = el.querySelector('.pf-desk'), scroller = el.querySelector('.pf-scroll'), spread = el.querySelector('.pf-spread');
  const glCanvas = el.querySelector('.pf-gl'), xBtn = el.querySelector('.pf-x'), lb = el.querySelector('.pf-lb');
  const frontCv = document.createElement('canvas'), insideCv = document.createElement('canvas');

  let stage, stageTried = false, busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2];
  let proj = null, active = 'story', lay = null, lbFig = 0, pieces = 0;
  let tl = 1, hold = null, raf = 0, sraf = 0, scrollU = 1; // raf: the open/close timeline; sraf: a redraw for the scroll
  const isDev = () => world.isDev();

  // ---------- layout ----------
  function measure() {
    const vw = innerWidth, vh = innerHeight;
    const wide = vw >= 760 && vh >= 500;
    let sw, sh, pw, ph;
    if (wide) { sw = Math.min(1180, vw - 64); sh = Math.min(680, vh - 116); pw = Math.floor(sw / 2); ph = sh; sw = pw * 2; }
    else { sw = Math.min(560, vw - 16); pw = sw; ph = Math.round(pw * DESIGN_H_PHONE / DESIGN_W); sh = 0; }
    return { wide, sw, sh, pw, ph };
  }
  function applyLayout() {
    lay = measure();
    el.classList.toggle('wide', lay.wide);
    el.classList.toggle('tall', !lay.wide);
    el.style.setProperty('--pw', lay.pw + 'px');
    el.style.setProperty('--ph', lay.ph + 'px');
    el.style.setProperty('--sw', lay.sw + 'px');
    if (lay.wide) el.style.setProperty('--sh', lay.sh + 'px');
    // the closed HTML cover sits where the WebGL cover will lie (it is lifted ZP + CT off the page)
    el.style.setProperty('--lift', (-K * 4.55).toFixed(2) + 'px');
    drawArt();
    if (stage) {
      const r = spread.getBoundingClientRect();
      stage.setArt(frontCv, insideCv);
      stage.layout({ wide: lay.wide, pw: lay.pw, ph: lay.ph, sw: r.width, sh: r.height });
    }
  }
  function drawArt() {
    if (!proj || !lay) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const dev = isDev();
    drawFront(frontCv, proj, lay.pw, lay.ph, dpr, dev);
    drawInside(insideCv, proj, lay.pw, lay.ph, dpr, dev, { gutter: lay.wide ? 'right' : 'bottom', tabs: TABS.map((t) => t.label), pieces });
  }

  // ---------- the pop-up's pose ----------
  // timeline tl: 0 closed .. 1 open. The cover swings first; the cards start up as it passes upright.
  const poseFor = (t) => ({ theta: Math.PI * ease(clamp01(t / 0.6)), u: Math.min(clamp01((t - 0.3) / 0.7), lay?.wide ? 1 : scrollU) });
  function draw() {
    if (!stage || el.hidden) return;
    const t = hold ?? tl;
    stage.pose(poseFor(t));
    stage.render(spread.getBoundingClientRect());
  }
  function animate(from, to, dur) {
    cancelAnimationFrame(raf);
    return new Promise((done) => {
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp01((now - t0) / dur);
        tl = from + (to - from) * k;
        draw();
        if (k < 1 && !el.hidden) raf = requestAnimationFrame(step); else done();
      };
      raf = requestAnimationFrame(step);
    });
  }
  // phone: fold flat as the sheets scroll up over it
  scroller.addEventListener('scroll', () => {
    if (!lay || lay.wide) return;
    const u = world.reduced() ? 1 : 1 - clamp01(scroller.scrollTop / (lay.ph * 0.8));
    if (Math.abs(u - scrollU) < 0.001) return;
    scrollU = u;
    // its own frame handle: cancelling `raf` here would stall an open or close mid-way
    cancelAnimationFrame(sraf);
    sraf = requestAnimationFrame(draw);
  }, { passive: true });
  addEventListener('resize', () => { if (el.hidden || !proj) return; applyLayout(); setTab(active); placeX(); draw(); });
  /** Resolves when a smooth scroll has finished (or after 900 ms, whichever comes first). */
  const scrolled = () => new Promise((done) => {
    const t = setTimeout(done, 900);
    scroller.addEventListener('scrollend', () => { clearTimeout(t); done(); }, { once: true });
  });
  function placeX() {
    if (!lay?.wide) { xBtn.style.left = xBtn.style.top = ''; return; }
    const r = spread.getBoundingClientRect();
    xBtn.style.left = (r.right - 150) + 'px';
    xBtn.style.top = (r.top - 44) + 'px';
  }

  // ---------- tabs ----------
  function setTab(id, focus = false) {
    active = TABS.some((t) => t.id === id) ? id : 'story';
    el.querySelectorAll('.pf-sheet').forEach((s, i) => {
      const on = s.dataset.tab === active;
      s.classList.toggle('on', on);
      s.hidden = !on && !lay?.wide;
      s.style.zIndex = on ? 10 : 5 - i;
    });
    el.querySelectorAll('.pf-tab').forEach((t) => {
      const on = t.dataset.tab === active;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus({ preventScroll: true });
    });
  }
  const pathFor = (id) => {
    const t = TABS.find((x) => x.id === id) || TABS[0];
    return `/projects/${proj.slug}/${t.path ? t.path + '/' : ''}`;
  };
  function goTab(id, focus = false) {
    setTab(id, focus);
    world.go(pathFor(id), { replace: true });
    // phone: bring the sheet's top into view if it has scrolled away
    if (!lay.wide) {
      const top = el.querySelector('.pf-right').offsetTop - 4;
      if (scroller.scrollTop > top) scroller.scrollTo({ top, behavior: world.reduced() ? 'auto' : 'smooth' });
    }
  }

  // ---------- the lightbox: a history entry on the same path ----------
  function showLB(n) {
    const f = FIGS.find((x) => x.n === n) || FIGS[0];
    lbFig = f.n;
    lb.setAttribute('aria-label', `${proj.name}: Fig. ${f.n}, enlarged`);
    lb.innerHTML = `
      <div class="pf-lb-back"></div>
      <figure class="pf-lb-card ${f.kind}">
        ${placeholder(f.kind, f.n, true)}
        <figcaption><span class="pf-lb-fig">Fig. ${f.n} of ${FIGS.length} · ${esc(proj.name)}</span></figcaption>
      </figure>
      <button class="pf-lb-nav prev" aria-label="Previous screenshot">←</button>
      <button class="pf-lb-nav next" aria-label="Next screenshot">→</button>
      <button class="pf-lb-x" aria-label="Close the screenshot">×</button>`;
    const was = lb.hidden;
    lb.hidden = false;
    if (was && !world.reduced()) lb.querySelector('.pf-lb-card').animate([{ transform: 'scale(0.86) rotate(-2deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
    lb.querySelector('.pf-lb-x').focus({ preventScroll: true });
  }
  function hideLB() {
    if (lb.hidden) return;
    lb.hidden = true; lb.innerHTML = '';
    const back = el.querySelector(`.pf-shot[data-fig="${lbFig}"] button`);
    lbFig = 0;
    back?.focus({ preventScroll: true });
  }
  const st = () => history.state || {};
  function openLB(n) {
    if (st().fig) history.replaceState({ ...st(), fig: n }, '');
    else history.pushState({ ...st(), fig: n }, '');
    showLB(n);
  }
  function closeLB() {
    if (st().fig) history.back(); // popstate hides it
    else hideLB();
  }
  const stepLB = (d) => openLB(((lbFig - 1 + d + FIGS.length) % FIGS.length) + 1);
  addEventListener('popstate', () => {
    if (el.hidden || !proj) return;
    const n = st().fig;
    if (n && n !== lbFig) showLB(n); else if (!n) hideLB();
  });

  // ---------- events ----------
  el.addEventListener('click', (e) => {
    const t = e.target.closest('.pf-tab');
    if (t) { goTab(t.dataset.tab); return; }
    const f = e.target.closest('.pf-shot button');
    if (f) { openLB(+f.closest('.pf-shot').dataset.fig); return; }
    if (e.target.closest('.pf-lb-x') || e.target.classList.contains('pf-lb-back')) { closeLB(); return; }
    const nav = e.target.closest('.pf-lb-nav');
    if (nav) { stepLB(nav.classList.contains('next') ? 1 : -1); return; }
    if (e.target.closest('.pf-x')) { world.up(); return; }
    if (e.target === desk || (e.target === scroller && lay?.wide)) world.up(); // a tap on the desk
  });
  el.addEventListener('keydown', (e) => {
    if (!e.target.closest('.pf-tab') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = TABS.findIndex((t) => t.id === active), n = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    goTab(TABS[n].id, true);
  });
  // the lightbox owns Escape and the arrows while it's up (before main.js's Escape, which leaves the page)
  addEventListener('keydown', (e) => {
    if (el.hidden || lb.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeLB(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stepLB(e.key === 'ArrowRight' ? 1 : -1); }
  }, true);

  // ---------- render ----------
  function render(p) {
    el.setAttribute('aria-label', `${p.name}: project file`);
    const c = p.copy || {};
    const link = p.url ? `<a class="pf-link" href="${esc(p.url)}" target="_blank" rel="noopener">Open ${esc(p.name)} <small>${esc(p.url.replace('https://', ''))} ↗</small></a>`
      : p.private ? `<p class="pf-private">${esc(p.private)}</p>` : '';
    const fig = (f, cls = '') => `<figure class="pf-shot ${f.kind} ${cls}" data-fig="${f.n}">${CLIP}
        <button type="button" aria-label="Enlarge Fig. ${f.n}">${placeholder(f.kind, f.n)}<span class="pf-zoom" aria-hidden="true">⤢</span></button>
        <figcaption>Fig. ${f.n}</figcaption></figure>`;
    const sheets = {
      story: `
        <div class="pf-head"><span class="pf-stamp">${esc(p.name)}</span><span class="pf-typed">Projects · file${p.preview ? ' · a preview' : ''}</span></div>
        <div class="pf-cols">
          <div>
            ${slot(c.story)}
            ${slot(c.audience)}
            ${link}
          </div>
          ${fig(FIGS[0], 'hero')}
        </div>`,
      shots: `
        ${slot(c.shots)}
        <div class="pf-shots">${FIGS.map((f) => fig(f)).join('')}</div>
        <p class="pf-hint"><span class="pv-only">Tap a screenshot to see it large.</span><span class="dv-only">// tap a frame: open it at full size</span></p>`,
      built: `
        <div class="pf-cols">
          <div>${slot(c.built)}</div>
          ${p.stack ? `<div class="pf-card"><p class="pf-card-h">Stack</p><ul class="pf-stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
        </div>`,
      notes: `
        ${slot(c.notes)}
        ${connected(p.connected, 'pf')}`,
    };
    spread.innerHTML = `
      <div class="pf-left" aria-hidden="true"><p class="pf-nogl">The pop-up needs WebGL</p></div>
      <div class="pf-right">
        <span class="pf-own-tab">${esc(p.name)}</span>
        <div class="pf-tabs" role="tablist" aria-label="${esc(p.name)}: sections">
          ${TABS.map((t, i) => `<button class="pf-tab" role="tab" id="pft-${t.id}" data-tab="${t.id}" data-i="${i}" aria-controls="pfs-${t.id}">${esc(t.label)}</button>`).join('')}
        </div>
        ${TABS.map((t, i) => `
          <section class="pf-sheet" data-tab="${t.id}" data-i="${i}" id="pfs-${t.id}" role="tabpanel" aria-labelledby="pft-${t.id}">
            <div class="pf-paper">${sheets[t.id]}</div>
          </section>`).join('')}
      </div>
      <div class="pf-cover" aria-hidden="true"></div>`;
    // CSP: no inline style attributes, so the stagger index is set here
    spread.querySelectorAll('[data-i]').forEach((n) => n.style.setProperty('--i', n.dataset.i));
    spread.querySelector('.pf-cover').appendChild(frontCv);
  }

  function ensureStage() {
    if (stageTried) return stage;
    stageTried = true;
    const lite = initialTier() === 'lite';
    stage = createStage(glCanvas, { lite });
    if (!stage) el.classList.add('nogl');
    else window.__popup = { info: () => stage.info(), state: () => ({ ...stage.state, tl, scrollU, pieces, tab: active, fig: lbFig }) };
    return stage;
  }

  async function open(p, { origin, instant, keyboard, tab }) {
    await busy;
    let model = null;
    try { model = modelFor ? await modelFor(p) : await loadModel(p.popup); }
    catch (e) { console.error(e); world.toast?.(`The pop-up for ${p.name} didn’t load`); }
    await fontsReady();
    lastOrigin = origin || lastOrigin;
    proj = p;
    pieces = 0;
    render(p);
    el.hidden = false;
    lb.hidden = true;
    scrollU = 1;
    ensureStage();
    applyLayout();
    if (stage && model) { pieces = stage.load(model); stage.setDev(isDev()); drawArt(); stage.setArt(frontCv, insideCv); }
    setTab(tabOf(tab));
    scroller.scrollTop = 0;
    placeX();
    const reduced = world.reduced();
    if (instant || reduced || !stage) {
      tl = 1;
      el.classList.add('opened');
      draw();
      if (!instant) await fade(el, true, 260);
    } else {
      tl = 0;
      el.classList.remove('opened');
      el.classList.add('flying');
      fade(desk, true, 300);
      fade(xBtn, true, 300);
      await fly(spread, origin, { dur: 640, rot: 5 });
      el.classList.remove('flying');
      draw();                                  // the WebGL cover takes over from the HTML one
      el.classList.add('opened');
      await animate(0, 1, 1750);
    }
    // the lightbox's entry survives a reload (history.state does), but the page reopens without it
    if (st().fig) history.replaceState({ ...st(), fig: 0 }, '');
    (keyboard ? xBtn : el.querySelector('.pf-tab[aria-selected="true"]'))?.focus({ preventScroll: true });
  }

  async function close({ instant }) {
    hideLB();
    cancelAnimationFrame(raf); cancelAnimationFrame(sraf); hold = null;
    if (instant || world.reduced() || !stage) {
      if (!instant) await fade(el, false, 200);
    } else {
      if (!lay.wide && scroller.scrollTop > 0) { scroller.scrollTo({ top: 0, behavior: 'smooth' }); await scrolled(); }
      await animate(tl, 0, 1100);
      el.classList.remove('opened');
      el.classList.add('flying');
      fade(desk, false, 480);
      fade(xBtn, false, 200);
      await fly(spread, lastOrigin, { reverse: true, dur: 480, rot: 5 });
    }
    el.hidden = true;
    proj = null;
    el.classList.remove('opened', 'flying');
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    stage?.clear();
  }

  // test and workbench hooks: hold the opening at a point of its timeline (0 closed .. 1 open)
  window.__popHold = (t) => { hold = clamp01(t); draw(); };
  window.__popRelease = () => { hold = null; draw(); };

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
    /** The router moved to another tab of the open folder (back/forward, or a tab tapped). */
    setTab: (path) => { if (proj && !el.hidden) { hideLB(); setTab(tabOf(path)); } },
    setDev(on) {
      if (el.hidden || !proj) return;
      drawArt();
      if (stage) { stage.setDev(on); stage.setArt(frontCv, insideCv); draw(); }
    },
  };
}
