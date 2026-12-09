// Mosswick: an unfolding paper sheet. A letter-folded sheet (three equal panels) flies up from the
// mushroom house, then unfolds downward on two hinges: the outer flap swings down, then the inner
// one. Card thickness, crease shading that relaxes as it opens, a soft (static) shadow. "Play now"
// sits at the top; the story and the screenshots follow. Reverse to close.
//
// Structure (CSS 3D: each hinge is nested in the panel above it, so the folds compose):
//   .ms-sheet
//     .ms-face.f1                   top panel: Play now, title
//     .ms-fold.k2   (hinge 1-2)
//       .ms-face.f2 (+ .ms-back: the outside of the folded letter, the "cover")
//       .ms-fold.k3 (hinge 2-3)
//         .ms-face.f3 (+ .ms-back)  screenshots
import { fly, fade, esc, shot } from './index.js';

const T_FLY = 620, T_K2 = 720, T_K3 = 660;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MUSHROOM = `<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M6 30C6 14 18 4 32 4s26 10 26 26c0 3-2 4-5 4H11c-3 0-5-1-5-4z" fill="#9a463b"/><path d="M6 30c0 3 2 4 5 4h42c3 0 5-1 5-4" fill="none" stroke="#55201b" stroke-width="2"/><circle cx="21" cy="17" r="4" fill="#f5eedd"/><circle cx="37" cy="12" r="3" fill="#f5eedd"/><circle cx="45" cy="23" r="3.5" fill="#f5eedd"/><path d="M24 34h16v14c0 3-2 5-5 5h-6c-3 0-5-2-5-5z" fill="#f5eedd" stroke="#c4b690" stroke-width="1.5"/><rect x="29" y="41" width="6" height="12" rx="3" fill="#6a4f31"/></svg>`;

export function create({ host, world }) {
  const el = document.createElement('section');
  el.className = 'ms';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.hidden = true;
  host.appendChild(el);
  el.addEventListener('click', (e) => {
    if (e.target.closest('.ms-x, .ms-backbtn')) world.up();
    else if (e.target === el || e.target.classList.contains('ms-scroll')) world.up(); // a tap on the scrim
  });
  let busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2];

  function render(p) {
    el.setAttribute('aria-label', `${p.name}: project page`);
    const play = p.url ? `<a class="ms-play" href="${p.url}" target="_blank" rel="noopener"><span>Play now</span><small>${esc(p.url.replace('https://', ''))} ↗</small></a>` : '';
    el.innerHTML = `
      <div class="ms-scrim"></div>
      <div class="ms-scroll">
        <article class="ms-sheet" tabindex="-1">
          <div class="ms-face f1">
            <button class="ms-x" aria-label="Back to the Projects island">×</button>
            ${play}
            <p class="ms-kicker">Projects · the mushroom house</p>
            <h2 class="ms-title">${esc(p.name)}</h2>
            <p class="ms-tags"><span>Browser game</span><span>Installs as an app</span></p>
            <div class="copy-slot">One line: what ${esc(p.name)} is</div>
          </div>
          <div class="ms-fold k2">
            <div class="ms-face f2">
              <h3 class="ms-h">The story</h3>
              <div class="copy-slot">A few lines: what this is and why you built it</div>
              <div class="copy-slot">One line: who it's for</div>
              <p class="ms-stack">${(p.stack || []).map((s) => `<span>${esc(s)}</span>`).join('')}</p>
              <div class="ms-back ms-cover">
                ${MUSHROOM}
                <p class="ms-cover-name">${esc(p.name)}</p>
                <p class="ms-cover-hint">unfolding…</p>
              </div>
            </div>
            <div class="ms-fold k3">
              <div class="ms-face f3">
                <h3 class="ms-h">Screenshots</h3>
                <div class="ms-shots">${[1, 2, 3].map((i) => shot('ms-shot', 'screenshot', `<figcaption>${i}</figcaption>`)).join('')}</div>
                <div class="ms-foot">
                  <button class="ms-backbtn">← Back to the island</button>
                  ${p.url ? `<a class="ms-play small" href="${p.url}" target="_blank" rel="noopener">Play now ↗</a>` : ''}
                </div>
                <div class="ms-back"></div>
              </div>
            </div>
          </div>
        </article>
      </div>`;
  }

  async function open(p, { origin, instant, keyboard }) {
    await busy;
    lastOrigin = origin || lastOrigin;
    render(p);
    el.hidden = false;
    el.classList.remove('unfold-1', 'unfold-2', 'open');
    el.querySelector('.ms-scroll').scrollTop = 0;
    const sheet = el.querySelector('.ms-sheet'), f1 = el.querySelector('.f1');
    if (instant || world.reduced()) {
      el.classList.add('unfold-1', 'unfold-2', 'open', 'snap');
      if (!instant) await fade(el, true, 260);
      el.classList.remove('snap');
    } else {
      el.classList.add('snap'); void el.offsetWidth; el.classList.remove('snap');
      fade(el.querySelector('.ms-scrim'), true, 400);
      await fly(sheet, origin, { dur: T_FLY, rot: -8, box: f1.getBoundingClientRect() });
      el.classList.add('unfold-1');
      await wait(T_K2 * 0.72);
      el.classList.add('unfold-2');
      await wait(T_K3);
      el.classList.add('open');
    }
    if (keyboard) el.querySelector('.ms-x').focus({ preventScroll: true });
    else el.querySelector('.ms-sheet').focus({ preventScroll: true }); // screen readers land on the page, no ring
  }

  async function close({ instant }) {
    if (instant || world.reduced()) {
      if (!instant) await fade(el, false, 200);
      el.hidden = true; el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      return;
    }
    const sc = el.querySelector('.ms-scroll');
    if (sc.scrollTop > 0) { sc.scrollTo({ top: 0, behavior: 'smooth' }); await wait(260); }
    el.classList.remove('open', 'unfold-2');
    await wait(T_K3 * 0.7);
    el.classList.remove('unfold-1');
    await wait(T_K2 * 0.85);
    const sheet = el.querySelector('.ms-sheet');
    fade(el.querySelector('.ms-scrim'), false, 380);
    await fly(sheet, lastOrigin, { reverse: true, dur: 480, rot: -8, box: el.querySelector('.f1').getBoundingClientRect() });
    el.hidden = true;
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  }

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
  };
}
