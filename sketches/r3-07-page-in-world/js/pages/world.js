// r3-07: the project page in the world. The diorama itself is in the WebGL scene (main.js
// "DIORAMAS" unfolds it from the landmark); this module is the kraft folder that comes in beside it:
//
//   desktop  the folder slides in over the sea on the right, its front cover swings open and
//            away, and the camera frames the diorama in the space left of it
//   phone    the folder is a bottom sheet over the world. It rests at a peek height (the diorama
//            fully visible above it) and drags up to full height for reading; tapping the peeked
//            sheet expands it, tapping the grip (or dragging down) brings it back
//
// Tabs (Story, Screenshots, How it's built, Notes) are routed: #/projects/<slug>/<tab> (replace),
// and an enlarged screenshot is #/projects/<slug>/shots/<n> (push), so back closes it first.
// Content rules: every tab is copy slots; the only filled-in text is labels and the facts in
// projects.js (url / private line / stack). Screenshots are placeholder frames, never real data.
//
// covers: false, so the world keeps rendering (and flipping) under the folder.
import { fade, esc } from './index.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TABS = [['story', 'Story'], ['shots', 'Screenshots'], ['built', 'How it’s built'], ['notes', 'Notes']];
const CLIP = `<svg class="iw-clip" viewBox="0 0 22 60" aria-hidden="true"><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#8d8a92" stroke-width="2.6" stroke-linecap="round"/><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#e9e7ec" stroke-width="1" stroke-linecap="round" transform="translate(-.6 -.6)"/></svg>`;
// four placeholder screenshots per project: two desktop-shaped, two phone-shaped
const SHOTS = [{ kind: 'desk' }, { kind: 'phone' }, { kind: 'desk', alt: true }, { kind: 'phone', alt: true }];

/** A placeholder screenshot: a labelled frame with neutral shapes (never a capture of real data). */
function frame({ kind, alt }, big = false) {
  const rows = kind === 'phone'
    ? `<div class="ph-top"></div><div class="ph-rows">${[0, 1, 2, 3, 4, 5].map((i) => `<i style="--w:${[78, 62, 84, 55, 70, 66][(i + (alt ? 2 : 0)) % 6]}%"></i>`).join('')}</div><div class="ph-nav"><i></i><i></i><i></i></div>`
    : `<div class="ph-bar"><i></i><i></i><i></i><b></b></div><div class="ph-body">${alt ? '' : '<div class="ph-side"><i></i><i></i><i></i><i></i></div>'}<div class="ph-main"><b></b>${alt ? '<div class="ph-cards"><i></i><i></i><i></i></div>' : ''}${[0, 1, 2, 3].map((i) => `<i style="--w:${[86, 64, 74, 52][i]}%"></i>`).join('')}</div></div>`;
  return `<div class="ph ph-${kind}${big ? ' big' : ''}">${rows}<span class="ph-label">Placeholder · screenshot</span></div>`;
}

export function create({ host, world }) {
  const el = document.createElement('section');
  el.className = 'iw';
  el.setAttribute('role', 'dialog');
  el.hidden = true;
  host.appendChild(el);
  // the lightbox (an enlarged screenshot): its own layer over everything, including the sheet
  const lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.hidden = true;
  host.appendChild(lb);

  let busy = Promise.resolve(), proj = null, active = 'story', shotOpen = null, sheet = 'peek';
  const isPhone = () => innerWidth < 760;

  // ---------- tabs ----------
  function setTab(id, { focus = false } = {}) {
    active = id;
    el.querySelectorAll('.iw-sheet').forEach((s, i) => {
      const on = s.dataset.tab === id;
      s.classList.toggle('on', on);
      s.style.zIndex = on ? 10 : 4 - i;
      const tab = el.querySelector(`.iw-tab[data-tab="${s.dataset.tab}"]`);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus({ preventScroll: true });
    });
    const paper = el.querySelector(`.iw-sheet[data-tab="${id}"] .iw-paper`);
    if (paper) paper.scrollTop = 0;
  }
  const tabPath = (id) => `/projects/${proj.slug}${id === 'story' ? '' : '/' + id}`;
  function pickTab(id, focus = false) {
    if (!proj) return;
    setTab(id, { focus });
    world.go(tabPath(id), { replace: true });
  }

  // ---------- clicks and keys ----------
  el.addEventListener('click', (e) => {
    if (sheetDrag?.moved) return;
    const t = e.target.closest('.iw-tab');
    if (t) { pickTab(t.dataset.tab); if (isPhone() && sheet === 'peek') setSheet('full'); return; }
    if (e.target.closest('.iw-x')) { world.up(); return; }
    const s = e.target.closest('.iw-shot');
    if (s) { world.go(`/projects/${proj.slug}/shots/${s.dataset.n}`); return; }
    if (e.target.closest('.iw-grip')) { setSheet(sheet === 'full' ? 'peek' : 'full'); return; }
    if (isPhone() && sheet === 'peek' && !e.target.closest('a, button')) setSheet('full');
  });
  el.addEventListener('keydown', (e) => {
    if (!e.target.closest('.iw-tab') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = TABS.findIndex(([id]) => id === active);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    pickTab(TABS[n][0], true);
  });

  // ---------- the phone sheet: peek <-> full, by drag or tap ----------
  let sheetDrag = null;
  const peekH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--iw-peek')) || 380;
  const fullH = () => el.querySelector('.iw-folder').offsetHeight;
  function setSheet(state, { instant = false } = {}) {
    sheet = state;
    el.classList.toggle('full', state === 'full');
    el.classList.toggle('peek', state === 'peek');
    document.body.classList.toggle('iw-full', state === 'full' && isPhone());
    const f = el.querySelector('.iw-folder');
    if (!f || !isPhone()) return;
    f.style.transition = instant ? 'none' : '';
    f.style.transform = '';
    el.querySelector('.iw-grip')?.setAttribute('aria-label', state === 'full' ? 'Lower the folder' : 'Raise the folder');
    el.querySelector('.iw-grip')?.setAttribute('aria-expanded', String(state === 'full'));
  }
  el.addEventListener('pointerdown', (e) => {
    if (!isPhone() || e.button > 0) return;
    const onHandle = e.target.closest('.iw-grip, .iw-back, .iw-tabs');
    if (sheet === 'full' && !onHandle) return; // at full height the paper scrolls; drag by the top
    const f = el.querySelector('.iw-folder');
    sheetDrag = { id: e.pointerId, y: e.clientY, t: performance.now(), base: sheet === 'full' ? 0 : fullH() - peekH(), moved: false, f, v: 0, last: e.clientY, lt: performance.now() };
  });
  el.addEventListener('pointermove', (e) => {
    const d = sheetDrag;
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) > 7) { d.moved = true; d.f.style.transition = 'none'; try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
    if (!d.moved) return;
    const now = performance.now();
    d.v = (e.clientY - d.last) / Math.max(1, now - d.lt); d.last = e.clientY; d.lt = now;
    const y = Math.max(-12, Math.min(fullH() - 90, d.base + dy));
    d.f.style.transform = `translateY(${y}px)`;
  });
  const endDrag = (e) => {
    const d = sheetDrag;
    if (!d || e.pointerId !== d.id) return;
    if (d.moved) {
      const y = d.base + (e.clientY - d.y), mid = (fullH() - peekH()) / 2;
      const to = d.v < -0.35 ? 'full' : d.v > 0.35 ? (sheet === 'full' && y > fullH() - peekH() + 60 ? 'down' : 'peek') : y < mid ? 'full' : 'peek';
      d.f.style.transition = '';
      if (to === 'down' || y > fullH() - peekH() + 110) { d.f.style.transform = ''; setTimeout(() => (sheetDrag = null), 0); world.up(); return; }
      setSheet(to);
    }
    setTimeout(() => (sheetDrag = null), 0); // the click after a drag is swallowed
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  // ---------- render ----------
  function render(p) {
    el.setAttribute('aria-label', `${p.name}: project file`);
    const link = p.url ? `<a class="iw-link" href="${p.url}" target="_blank" rel="noopener">Open ${esc(p.name)} <small>${esc(p.url.replace('https://', ''))} ↗</small></a>`
      : p.private ? `<p class="iw-private"><span aria-hidden="true">🔒</span> ${esc(p.private)}</p>` : '';
    const sheets = {
      story: `
        <div class="iw-head"><span class="iw-stamp">${esc(p.name)}</span><span class="iw-typed">Projects · file</span></div>
        <div class="copy-slot">One or two lines: what ${esc(p.name)} is</div>
        <div class="iw-glance">
          <p class="iw-card-h">At a glance</p>
          <dl><dt>Started</dt><dd><span class="copy-slot mini">When</span></dd><dt>Status</dt><dd><span class="copy-slot mini">Where it stands</span></dd><dt>For</dt><dd><span class="copy-slot mini">Who uses it</span></dd></dl>
        </div>
        <div class="copy-slot para">The story: why you built it, and how it grew (a few paragraphs)</div>
        <div class="copy-slot">One line: what a day with it looks like</div>
        ${link}`,
      shots: `
        <div class="copy-slot">One line: what these screenshots show</div>
        <div class="iw-shots">${SHOTS.map((s, i) => `
          <button class="iw-shot ${s.kind} s${i + 1}" data-n="${i + 1}" aria-label="Enlarge Fig. ${i + 1}">${CLIP}${frame(s)}<span class="iw-cap">Fig. ${i + 1}</span><span class="iw-zoom" aria-hidden="true">⤢</span></button>`).join('')}
        </div>
        <p class="iw-hint"><span class="pv-only">Tap a screenshot to enlarge it.</span><span class="dv-only">// tap a frame to enlarge</span></p>`,
      built: `
        ${p.stack ? `<div class="iw-card">
          <p class="iw-card-h">Stack</p>
          <ul class="iw-stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </div>` : '<div class="copy-slot">The stack, as a short list</div>'}
        <div class="copy-slot para">How it's built: the parts and how they fit (a few paragraphs)</div>
        <div class="iw-fig"><div class="copy-slot">A diagram, if you want one</div></div>
        <div class="copy-slot">One line: the hardest part</div>`,
      notes: `
        <p class="iw-card-h iw-dated">Notes</p>
        <div class="copy-slot para short">What you learned (a paragraph)</div>
        <div class="copy-slot">What's next: a short list</div>
        <div class="copy-slot">Links: repo, writing about it, credits</div>`,
    };
    el.innerHTML = `
      <div class="iw-folder" tabindex="-1">
        <button class="iw-grip" type="button" aria-label="Raise the folder" aria-expanded="false"><i></i></button>
        <div class="iw-back"><span class="iw-own-tab">${esc(p.name)}</span></div>
        <div class="iw-tabs" role="tablist" aria-label="${esc(p.name)} file">
          ${TABS.map(([id, label], i) => `<button class="iw-tab" role="tab" id="iw-t-${id}" data-tab="${id}" aria-controls="iw-${id}" style="--i:${i}">${label}</button>`).join('')}
        </div>
        ${TABS.map(([id, label], i) => `
          <div class="iw-sheet" data-tab="${id}" style="--i:${i}">
            <div class="iw-paper" id="iw-${id}" role="tabpanel" aria-labelledby="iw-t-${id}" tabindex="0">${sheets[id]}</div>
          </div>`).join('')}
        <div class="iw-cover" aria-hidden="true">
          <div class="iw-cover-front">
            <span class="iw-cover-label"><b>${esc(p.name)}</b><i>Projects</i></span>
            <span class="iw-cover-stamp">File</span>
          </div>
        </div>
        <button class="iw-x" aria-label="Close the file, back to the Projects island"><span>×</span> Close file</button>
      </div>`;
    setTab('story');
  }

  // ---------- the lightbox ----------
  function renderLb(n) {
    const s = SHOTS[n - 1];
    lb.setAttribute('aria-label', `${proj.name}, Fig. ${n}, enlarged`);
    lb.innerHTML = `
      <div class="lb-scrim"></div>
      <figure class="lb-fig ${s.kind}">
        <div class="lb-photo">${CLIP}${frame(s, true)}</div>
        <figcaption><b>Fig. ${n} · ${esc(proj.name)}</b><span class="copy-slot">One line: what this screen shows</span></figcaption>
      </figure>
      <button class="lb-btn lb-prev" aria-label="Previous screenshot"${n <= 1 ? ' disabled' : ''}>←</button>
      <button class="lb-btn lb-next" aria-label="Next screenshot"${n >= SHOTS.length ? ' disabled' : ''}>→</button>
      <button class="lb-x" aria-label="Close the enlarged screenshot">×</button>
      <p class="lb-count">${n} / ${SHOTS.length}</p>`;
  }
  lb.addEventListener('click', (e) => {
    if (e.target.closest('.lb-x') || e.target.classList.contains('lb-scrim')) { world.up(); return; }
    const step = e.target.closest('.lb-prev') ? -1 : e.target.closest('.lb-next') ? 1 : 0;
    if (step && shotOpen) world.go(`/projects/${proj.slug}/shots/${shotOpen + step}`, { replace: true });
  });
  addEventListener('keydown', (e) => {
    if (!shotOpen || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const n = shotOpen + (e.key === 'ArrowRight' ? 1 : -1);
    if (n >= 1 && n <= SHOTS.length) world.go(`/projects/${proj.slug}/shots/${n}`, { replace: true });
  });
  // a swipe left/right steps through the screenshots
  let sw = null;
  lb.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
  lb.addEventListener('pointerup', (e) => {
    if (!sw || !shotOpen) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      const n = shotOpen + (dx < 0 ? 1 : -1);
      if (n >= 1 && n <= SHOTS.length) world.go(`/projects/${proj.slug}/shots/${n}`, { replace: true });
    }
  });

  async function openShot(n, { instant = false } = {}) {
    const step = !!shotOpen;
    shotOpen = n;
    renderLb(n);
    lb.hidden = false;
    document.body.classList.add('lb-open');
    const photo = lb.querySelector('.lb-photo');
    const thumb = el.querySelector(`.iw-shot[data-n="${n}"] .ph`);
    lb.querySelector('.lb-x').focus({ preventScroll: true });
    if (instant || step) { if (step && !instant && !world.reduced()) photo.animate([{ opacity: 0.4, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); return; }
    const scrim = lb.querySelector('.lb-scrim');
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease' });
    lb.querySelector('figcaption').animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 420 });
    if (world.reduced() || !thumb || !thumb.offsetWidth) { await fade(photo, true, 200); return; }
    // FLIP: from the paper-clipped thumbnail to the big frame
    const a = thumb.getBoundingClientRect(), b = photo.querySelector('.ph').getBoundingClientRect();
    const sx = a.width / b.width, sy = a.height / b.height;
    const tx = a.left + a.width / 2 - (b.left + b.width / 2), ty = a.top + a.height / 2 - (b.top + b.height / 2);
    await photo.animate([{ transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy}) rotate(-2deg)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' }).finished.catch(() => {});
  }
  async function closeShot({ instant = false } = {}) {
    if (!shotOpen) return;
    const n = shotOpen;
    shotOpen = null;
    document.body.classList.remove('lb-open');
    if (!instant) {
      const photo = lb.querySelector('.lb-photo'), thumb = el.querySelector(`.iw-shot[data-n="${n}"] .ph`);
      const out = [fade(lb.querySelector('.lb-scrim'), false, 220), fade(lb.querySelector('figcaption'), false, 120)];
      if (!world.reduced() && thumb && thumb.offsetWidth && !el.hidden) {
        const a = thumb.getBoundingClientRect(), b = photo.querySelector('.ph').getBoundingClientRect();
        const tx = a.left + a.width / 2 - (b.left + b.width / 2), ty = a.top + a.height / 2 - (b.top + b.height / 2);
        out.push(photo.animate([{ transform: 'none' }, { transform: `translate(${tx}px, ${ty}px) scale(${a.width / b.width}, ${a.height / b.height}) rotate(-2deg)` }], { duration: 300, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' }).finished.catch(() => {}));
      } else out.push(fade(photo, false, 160));
      await Promise.all(out);
    }
    if (!shotOpen) { lb.hidden = true; lb.innerHTML = ''; }
    el.querySelector(`.iw-shot[data-n="${n}"]`)?.focus({ preventScroll: true });
  }

  /** Apply a route's tab and screenshot (the page is already open for this project). */
  function route(r) {
    const tab = r.tab || 'story';
    if (tab !== active) setTab(tab);
    if (r.shot && r.shot <= SHOTS.length) { if (isPhone() && sheet !== 'full') setSheet('full'); if (r.shot !== shotOpen) openShot(r.shot); }
    else if (shotOpen) closeShot();
    return !(r.shot && r.shot > SHOTS.length);
  }

  // ---------- open / close ----------
  async function open(p, { instant, keyboard, route: r }) {
    await busy;
    proj = p;
    render(p);
    el.hidden = false;
    el.classList.remove('opened', 'gone', 'snap');
    const f = el.querySelector('.iw-folder');
    f.style.transform = ''; f.style.transition = '';
    setSheet(r && (r.tab || r.shot) ? 'full' : 'peek', { instant: true });
    if (r) route({ ...r, shot: null });
    if (instant || world.reduced()) {
      el.classList.add('opened', 'snap');
      if (!instant) await fade(el, true, 240);
      el.classList.remove('snap');
    } else if (isPhone()) {
      await f.animate([{ transform: 'translateY(105%)' }, { transform: getComputedStyle(f).transform === 'none' ? 'none' : getComputedStyle(f).transform }], { duration: 560, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' }).finished.catch(() => {});
      el.classList.add('opened');
    } else {
      // over the sea from the right, then the cover swings open and away
      await f.animate([{ transform: 'translateX(calc(100% + 60px)) rotate(4deg)' }, { transform: 'translateX(-10px) rotate(-0.6deg)', offset: 0.8 }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' }).finished.catch(() => {});
      el.classList.add('opened');
      await wait(560);
    }
    if (r?.shot) openShot(r.shot, { instant });
    (keyboard ? el.querySelector('.iw-x') : f).focus({ preventScroll: true });
  }

  async function close({ instant, swap }) {
    if (shotOpen) closeShot({ instant: true });
    const f = el.querySelector('.iw-folder');
    if (!instant && f) {
      if (world.reduced()) await fade(el, false, 180);
      else if (isPhone()) {
        const from = getComputedStyle(f).transform;
        await f.animate([{ transform: from === 'none' ? 'none' : from }, { transform: 'translateY(105%)' }], { duration: swap ? 300 : 360, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' }).finished.catch(() => {});
      } else {
        await f.animate([{ transform: 'none' }, { transform: 'translateX(calc(100% + 60px)) rotate(3deg)' }], { duration: swap ? 320 : 380, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' }).finished.catch(() => {});
      }
    }
    el.hidden = true;
    el.classList.remove('opened');
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    lb.hidden = true; lb.innerHTML = ''; document.body.classList.remove('lb-open', 'iw-full');
    proj = null;
  }

  return {
    covers: false,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
    route,
    get sheet() { return sheet; },
  };
}
