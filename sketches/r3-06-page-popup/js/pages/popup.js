// r3-06: the pop-up folder. r2-06's kraft folder (Memex's page: tabs, paper clips, lined paper, the
// notecard) with r2-06's diorama (Monoco's model) folded into its inside cover, r1-05-style: opening
// the folder makes the model pop up out of the cover, and closing it folds the model back down.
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
// Routes: #/projects/<slug>[/<tab>][/<n>]. A tab replaces the history entry; an enlarged screenshot
// pushes one, so back closes it. Copy: every sheet is copy slots (Ben writes it); the only filled-in
// text is labels and the facts in projects.js. Screenshots are neutral placeholder drawings.
import { fly, fade, esc } from './index.js';
import { PAGE_TABS } from '../router.js';
import { createStage } from '../popup/stage.js';
import { MODELS, DESIGN_W, DESIGN_H_PHONE } from '../popup/models.js';
import { drawFront, drawInside, fontsReady } from '../popup/art.js';
import { K } from '../popup/kit.js';
import { initialTier } from '../tier.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LABEL = { story: 'Story', screenshots: 'Screenshots', built: 'How it’s built', notes: 'Notes' };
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

export function create({ host, world }) {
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
  let tl = 1, hold = null, raf = 0, scrollU = 1;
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
    drawInside(insideCv, proj, lay.pw, lay.ph, dpr, dev, { gutter: lay.wide ? 'right' : 'bottom', tabs: PAGE_TABS.map((t) => LABEL[t]), pieces });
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
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  }, { passive: true });
  addEventListener('resize', () => { if (el.hidden || !proj) return; applyLayout(); setTab(active); placeX(); draw(); });
  function placeX() {
    if (!lay?.wide) { xBtn.style.left = xBtn.style.top = ''; return; }
    const r = spread.getBoundingClientRect();
    xBtn.style.left = (r.right - 150) + 'px';
    xBtn.style.top = (r.top - 44) + 'px';
  }

  // ---------- tabs ----------
  function setTab(id, focus = false) {
    active = PAGE_TABS.includes(id) ? id : 'story';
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
  const pathFor = (tab) => `/projects/${proj.slug}${tab && tab !== 'story' ? '/' + tab : ''}`;
  function goTab(id, focus = false) {
    setTab(id, focus);
    world.go(pathFor(id), { replace: true });
    // phone: bring the sheet's top into view if it has scrolled away
    if (!lay.wide) {
      const top = el.querySelector('.pf-right').offsetTop - 4;
      if (scroller.scrollTop > top) scroller.scrollTo({ top, behavior: world.reduced() ? 'auto' : 'smooth' });
    }
  }

  // ---------- the lightbox ----------
  function openLB(n) {
    const f = FIGS.find((x) => x.n === n) || FIGS[0];
    lbFig = f.n;
    lb.setAttribute('aria-label', `${proj.name}: Fig. ${f.n}, enlarged`);
    lb.innerHTML = `
      <div class="pf-lb-back"></div>
      <figure class="pf-lb-card ${f.kind}">
        ${placeholder(f.kind, f.n, true)}
        <figcaption>
          <span class="pf-lb-fig">Fig. ${f.n} of ${FIGS.length} · ${esc(proj.name)}</span>
          <span class="copy-slot">Caption: what Fig. ${f.n} shows</span>
        </figcaption>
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
  function closeLB() {
    // back to whichever sheet it was opened from: history.back when that's the previous entry
    const st = history.state;
    if (st && st.d > 0 && st.from && st.from.startsWith(`/projects/${proj.slug}`)) history.back();
    else world.go(pathFor('screenshots'), { replace: true });
  }
  const stepLB = (d) => world.go(`/projects/${proj.slug}/screenshots/${((lbFig - 1 + d + FIGS.length) % FIGS.length) + 1}`, { replace: true });

  // ---------- events ----------
  el.addEventListener('click', (e) => {
    const t = e.target.closest('.pf-tab');
    if (t) { goTab(t.dataset.tab); return; }
    const f = e.target.closest('.pf-shot button');
    if (f) { world.go(`/projects/${proj.slug}/screenshots/${f.closest('.pf-shot').dataset.fig}`); return; }
    if (e.target.closest('.pf-lb-x') || e.target.classList.contains('pf-lb-back')) { closeLB(); return; }
    const nav = e.target.closest('.pf-lb-nav');
    if (nav) { stepLB(nav.classList.contains('next') ? 1 : -1); return; }
    if (e.target.closest('.pf-x')) { world.up(); return; }
    if (e.target === desk || (e.target === scroller && lay?.wide)) world.up(); // a tap on the desk
  });
  el.addEventListener('keydown', (e) => {
    if (!e.target.closest('.pf-tab') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = PAGE_TABS.indexOf(active), n = (i + (e.key === 'ArrowRight' ? 1 : PAGE_TABS.length - 1)) % PAGE_TABS.length;
    goTab(PAGE_TABS[n], true);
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
    const link = p.url ? `<a class="pf-link" href="${p.url}" target="_blank" rel="noopener">Open ${esc(p.name)} <small>${esc(p.url.replace('https://', ''))} ↗</small></a>`
      : p.private ? `<p class="pf-private">${esc(p.private)}</p>` : '';
    const fig = (f, cls = '') => `<figure class="pf-shot ${f.kind} ${cls}" data-fig="${f.n}">${CLIP}
        <button type="button" aria-label="Enlarge Fig. ${f.n}">${placeholder(f.kind, f.n)}<span class="pf-zoom" aria-hidden="true">⤢</span></button>
        <figcaption>Fig. ${f.n}</figcaption></figure>`;
    const sheets = {
      story: `
        <div class="pf-head"><span class="pf-stamp">${esc(p.name)}</span><span class="pf-typed">Projects · file</span></div>
        <div class="pf-cols">
          <div>
            <div class="copy-slot">A few lines: what this is and why you built it</div>
            <div class="copy-slot">One line: who it's for</div>
            <div class="copy-slot">A few lines: where it stands now</div>
            ${link}
          </div>
          ${fig(FIGS[0], 'hero')}
        </div>`,
      screenshots: `
        <div class="copy-slot">One line: what these screenshots show</div>
        <div class="pf-shots">${FIGS.map((f) => fig(f)).join('')}</div>
        <p class="pf-hint"><span class="pv-only">Tap a screenshot to see it large.</span><span class="dv-only">// tap a frame: open it at full size</span></p>`,
      built: `
        <div class="pf-cols">
          <div>
            <div class="copy-slot">A few lines: how it's built</div>
            <div class="copy-slot">One line: the trickiest part</div>
            <div class="copy-slot">A few lines: what you'd do differently</div>
          </div>
          ${p.stack ? `<div class="pf-card"><p class="pf-card-h">Stack</p><ul class="pf-stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>`
            : '<div class="copy-slot">The stack, as a short list</div>'}
        </div>`,
      notes: `
        <div class="pf-log">
          ${[1, 2, 3].map(() => `<div class="pf-entry"><span class="pf-date" aria-label="Date">____-__-__</span><div class="copy-slot">A dated note: what changed</div></div>`).join('')}
        </div>
        <div class="copy-slot">A few lines: what you learned building it</div>`,
    };
    spread.innerHTML = `
      <div class="pf-left" aria-hidden="true"><p class="pf-nogl">The pop-up needs WebGL</p></div>
      <div class="pf-right">
        <span class="pf-own-tab">${esc(p.name)}</span>
        <div class="pf-tabs" role="tablist" aria-label="${esc(p.name)}: sections">
          ${PAGE_TABS.map((id, i) => `<button class="pf-tab" role="tab" id="pft-${id}" data-tab="${id}" style="--i:${i}" aria-controls="pfs-${id}">${LABEL[id]}</button>`).join('')}
        </div>
        ${PAGE_TABS.map((id, i) => `
          <section class="pf-sheet" data-tab="${id}" id="pfs-${id}" role="tabpanel" aria-labelledby="pft-${id}" style="--i:${i}">
            <div class="pf-paper">${sheets[id]}</div>
          </section>`).join('')}
      </div>
      <div class="pf-cover" aria-hidden="true"></div>`;
    spread.querySelector('.pf-cover').appendChild(frontCv);
  }

  function ensureStage() {
    if (stageTried) return stage;
    stageTried = true;
    const lite = initialTier() === 'lite';
    stage = createStage(glCanvas, { lite });
    if (!stage) el.classList.add('nogl');
    else window.__popup = { info: () => stage.info(), state: () => ({ ...stage.state, tl, scrollU }) };
    return stage;
  }

  async function open(p, { origin, instant, keyboard, tab, fig }) {
    await busy;
    await fontsReady();
    lastOrigin = origin || lastOrigin;
    proj = p;
    const model = MODELS[p.slug];
    render(p);
    el.hidden = false;
    lb.hidden = true;
    scrollU = 1;
    ensureStage();
    applyLayout();
    if (stage && model) { pieces = stage.load(model()); stage.setDev(isDev()); drawArt(); stage.setArt(frontCv, insideCv); }
    setTab(tab || (fig ? 'screenshots' : 'story'));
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
    if (fig) openLB(fig);
    else (keyboard ? xBtn : el.querySelector('.pf-tab[aria-selected="true"]'))?.focus({ preventScroll: true });
  }

  async function close({ instant }) {
    hideLB();
    cancelAnimationFrame(raf); hold = null;
    if (instant || world.reduced() || !stage) {
      if (!instant) await fade(el, false, 200);
    } else {
      if (!lay.wide && scroller.scrollTop > 0) { scroller.scrollTo({ top: 0, behavior: 'smooth' }); await wait(260); }
      await animate(tl, 0, 1100);
      el.classList.remove('opened');
      el.classList.add('flying');
      fade(desk, false, 480);
      fade(xBtn, false, 200);
      await fly(spread, lastOrigin, { reverse: true, dur: 480, rot: 5 });
    }
    el.hidden = true;
    el.classList.remove('opened', 'flying');
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    stage?.clear();
  }

  // test hooks: hold the opening at a point of its timeline (0 closed .. 1 open)
  window.__popHold = (t) => { hold = clamp01(t); draw(); };
  window.__popRelease = () => { hold = null; draw(); };

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
    route(r) {
      if (el.hidden || !proj) return;
      if (r.fig) openLB(r.fig);
      else { hideLB(); if ((r.tab || 'story') !== active) setTab(r.tab || 'story'); }
    },
    setDev(on) {
      if (el.hidden || !proj) return;
      drawArt();
      if (stage) { stage.setDev(on); stage.setArt(frontCv, insideCv); draw(); }
    },
  };
}
