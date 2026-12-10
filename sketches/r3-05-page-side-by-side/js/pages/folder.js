// The kraft file folder (r2-06's Memex page; in r3-01 every project's page, as a placeholder until
// round 3's page variants settle the format). It flies up from the project's landmark, its front
// cover swings open on the left fold, and three tabbed dividers sit inside: Story, Screenshots and
// How it's built. Tapping a tab (or ← →) pulls that divider to the front. Reverse to close.
//
// Content rules: every divider's content is a copy slot (Ben writes it). The only filled-in text
// is labels and facts from projects.js: the name, the live URL or `private` line, and the `stack`
// labels. Screenshots are neutral placeholder cards (index.js shot()), never captures of real data.
import { fly, fade, esc, shot } from './index.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TABS = [['story', 'Story'], ['shots', 'Screenshots'], ['built', 'How it’s built']];
const CLIP = `<svg class="mx-clip" viewBox="0 0 22 60" aria-hidden="true"><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#8d8a92" stroke-width="2.6" stroke-linecap="round"/><path d="M7 52V12a5 5 0 0 1 10 0v38a8 8 0 0 1-16 0V16" fill="none" stroke="#e9e7ec" stroke-width="1" stroke-linecap="round" transform="translate(-.6 -.6)"/></svg>`;

export function create({ host, world }) {
  const el = document.createElement('section');
  el.className = 'mx';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.hidden = true;
  host.appendChild(el);
  let busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2], active = 'story';

  function setTab(id, focus = false) {
    active = id;
    el.querySelectorAll('.mx-sheet').forEach((s, i) => {
      const on = s.dataset.tab === id;
      s.classList.toggle('on', on);
      s.style.zIndex = on ? 10 : 3 - i;
      const tab = s.querySelector('.mx-tab');
      tab.setAttribute('aria-current', String(on));
      if (on && focus) tab.focus({ preventScroll: true });
    });
  }
  el.addEventListener('click', (e) => {
    const t = e.target.closest('.mx-tab');
    if (t) { setTab(t.dataset.tab); return; }
    if (e.target.closest('.mx-x')) world.up();
    else if (e.target.classList.contains('mx-desk')) world.up(); // a tap on the scrim
  });
  el.addEventListener('keydown', (e) => {
    if (!e.target.closest('.mx-tab') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = TABS.findIndex(([id]) => id === active), n = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[n][0], true);
  });

  function render(p) {
    el.setAttribute('aria-label', `${p.name}: project file`);
    const link = p.url ? `<a class="mx-link" href="${p.url}" target="_blank" rel="noopener">Open ${esc(p.name)} <small>${esc(p.url.replace('https://', ''))} ↗</small></a>`
      : p.private ? `<p class="mx-private">${esc(p.private)}</p>` : '';
    const sheets = {
      story: `
        <div class="mx-head"><span class="mx-stamp">${esc(p.name)}</span><span class="mx-typed">Projects · file${p.added ? ' · added in ?debug' : ''}</span></div>
        <div class="copy-slot">A few lines: what this is and why you built it</div>
        <div class="copy-slot">One line: who it's for</div>
        ${link}`,
      shots: `
        <div class="copy-slot">One line: what these screenshots show</div>
        <div class="mx-shots">${[1, 2, 3, 4].map((i) => shot(`mx-shot s${i}`, 'screenshot', `${CLIP}<figcaption>Fig. ${i}</figcaption>`)).join('')}</div>`,
      built: `
        ${p.stack ? `<div class="mx-card">
          <p class="mx-card-h">Stack</p>
          <ul class="mx-stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </div>` : '<div class="copy-slot">The stack, as a short list</div>'}
        <div class="copy-slot">A few lines: how it's built</div>`,
    };
    el.innerHTML = `
      <div class="mx-desk">
        <div class="mx-folder" tabindex="-1">
          <div class="mx-back"><span class="mx-own-tab">${esc(p.name)}</span></div>
          ${TABS.map(([id, label], i) => `
            <div class="mx-sheet" data-tab="${id}" style="--i:${i}">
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
    setTab('story');
  }

  async function open(p, { origin, instant, keyboard }) {
    await busy;
    lastOrigin = origin || lastOrigin;
    render(p);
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
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  }

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
  };
}
