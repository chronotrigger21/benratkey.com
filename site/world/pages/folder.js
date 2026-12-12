// The kraft file folder (r2-06's Memex page, every project's page in r3-01). It flies up from the
// project's landmark, its front cover swings open on the left fold, and four tabbed dividers sit
// inside: Story, Screenshots, How it's built and Notes. Each tab has its own path
// (/projects/<slug>/, /projects/<slug>/screenshots/, ...): tapping a tab (or ← →) pulls that divider
// to the front and replaces the URL. Reverse to close. Step 3 of docs/build-plan.md turns this into
// the pop-up folder (r3-06); until then it's r3-01's folder on real paths.
//
// Content: every sentence is Ben's, from content/projects/<slug>.yaml (copy slots; empty ones show
// their prompt as a dashed box, except in production). The rest is labels and facts: the name, the
// live URL or `private` line, and the `stack` labels. Screenshots are neutral placeholder cards
// (index.js shot()), never captures of real data.
import { fly, fade, esc, shot, slot, connected } from './util.js';
import { DATA } from '../projects.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TABS = DATA.tabs.map((t) => [t.id, t.label, t.path]);
const tabOf = (path) => (TABS.find(([, , pth]) => pth === (path || '')) || TABS[0])[0];
const CLIP = `<svg class="mx-clip" viewBox="0 0 22 60" aria-hidden="true"><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#8d8a92" stroke-width="2.6" stroke-linecap="round"/><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#e9e7ec" stroke-width="1" stroke-linecap="round" transform="translate(-.6 -.6)"/></svg>`;

export function create({ host, world }) {
  const el = document.createElement('section');
  el.className = 'mx';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.hidden = true;
  host.appendChild(el);
  let busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2], active = 'story', proj = null;

  function setTab(id, focus = false) {
    active = id;
    el.querySelectorAll('.mx-sheet').forEach((s, i) => {
      const on = s.dataset.tab === id;
      s.classList.toggle('on', on);
      s.style.zIndex = on ? 10 : TABS.length - i;
      const tab = s.querySelector('.mx-tab');
      tab.setAttribute('aria-current', String(on));
      if (on && focus) tab.focus({ preventScroll: true });
    });
  }
  el.addEventListener('click', (e) => {
    const t = e.target.closest('.mx-tab');
    if (t) { pick(t.dataset.tab); return; }
    if (e.target.closest('.mx-x')) world.up();
    else if (e.target.classList.contains('mx-desk')) world.up(); // a tap on the scrim
  });
  el.addEventListener('keydown', (e) => {
    if (!e.target.closest('.mx-tab') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = TABS.findIndex(([id]) => id === active), n = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    pick(TABS[n][0], true);
  });
  // a tab is a path: the router comes back through setTab()
  function pick(id, focus = false) {
    setTab(id, focus);
    const path = TABS.find(([tid]) => tid === id)[2];
    if (proj) world.go(`/projects/${proj.slug}/${path ? path + '/' : ''}`, { replace: true });
  }

  function render(p) {
    el.setAttribute('aria-label', `${p.name}: project file`);
    const c = p.copy || {};
    const link = p.url ? `<a class="mx-link" href="${esc(p.url)}" target="_blank" rel="noopener">Open ${esc(p.name)} <small>${esc(p.url.replace('https://', ''))} ↗</small></a>`
      : p.private ? `<p class="mx-private">${esc(p.private)}</p>` : '';
    const sheets = {
      story: `
        <div class="mx-head"><span class="mx-stamp">${esc(p.name)}</span><span class="mx-typed">Projects · file${p.preview ? ' · a preview' : ''}</span></div>
        ${slot(c.story)}
        ${slot(c.audience)}
        ${link}`,
      shots: `
        ${slot(c.shots)}
        <div class="mx-shots">${[1, 2, 3, 4].map((i) => shot(`mx-shot s${i}`, 'screenshot', `${CLIP}<figcaption>Fig. ${i}</figcaption>`)).join('')}</div>`,
      built: `
        ${p.stack ? `<div class="mx-card">
          <p class="mx-card-h">Stack</p>
          <ul class="mx-stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </div>` : ''}
        ${slot(c.built)}`,
      notes: `
        ${slot(c.notes)}
        ${connected(p.connected, 'mx')}`,
    };
    el.innerHTML = `
      <div class="mx-desk">
        <div class="mx-folder" tabindex="-1">
          <div class="mx-back"><span class="mx-own-tab">${esc(p.name)}</span></div>
          ${TABS.map(([id, label], i) => `
            <div class="mx-sheet" data-tab="${id}" data-i="${i}">
              <button class="mx-tab" data-tab="${id}" aria-controls="mx-${id}">${label}</button>
              <div class="mx-paper" id="mx-${id}" role="region" aria-label="${label}">${sheets[id]}</div>
            </div>`).join('')}
          <div class="mx-cover" aria-hidden="true">
            <div class="mx-cover-front">
              <span class="mx-cover-label"><b>${esc(p.name)}</b><i>Projects</i></span>
              <span class="mx-cover-stamp">Open</span>
            </div>
            <div class="mx-cover-inside"><span class="mx-index"><b>Contents</b>${TABS.map(([, l]) => `<i>${l}</i>`).join('')}</span></div>
          </div>
          <button class="mx-x" aria-label="Close the file, back to the Projects island"><span>×</span> Close file</button>
        </div>
      </div>`;
    // CSP: no inline style attributes, so the stagger index is set here
    el.querySelectorAll('.mx-sheet').forEach((sh) => sh.style.setProperty('--i', sh.dataset.i));
    setTab('story');
  }

  async function open(p, { origin, instant, keyboard, tab }) {
    await busy;
    lastOrigin = origin || lastOrigin;
    proj = p;
    render(p);
    setTab(tabOf(tab));
    el.hidden = false;
    el.classList.remove('opened');
    if (instant || world.reduced()) {
      el.classList.add('opened', 'snap');
      if (!instant) await fade(el, true, 260);
      el.classList.remove('snap');
    } else {
      fade(el, true, 300);
      await fly(el.querySelector('.mx-folder'), origin, { dur: 640, rot: 5 });
      el.classList.add('opened');
      await wait(780);
    }
    (keyboard ? el.querySelector('.mx-x') : el.querySelector('.mx-folder')).focus({ preventScroll: true });
  }

  async function close({ instant }) {
    if (instant || world.reduced()) {
      if (!instant) await fade(el, false, 200);
    } else {
      el.classList.remove('opened');
      await wait(620);
      fade(el, false, 520);
      await fly(el.querySelector('.mx-folder'), lastOrigin, { reverse: true, dur: 480, rot: 5 });
    }
    el.hidden = true;
    proj = null;
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  }

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
    /** The router moved to another tab of the open folder (back/forward, or a tab tapped). */
    setTab: (path) => { if (proj) setTab(tabOf(path)); },
  };
}
