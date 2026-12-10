// Monoco: the diorama. The page itself lives in the WebGL scene: main.js glides the camera down
// and grows the flag house into a larger papercraft model (js/diorama.js + gl.buildDiorama), with
// the screenshots standing around it as paper cards. This module is only the HTML story card that
// sits beside it: on the right on desktop, a bottom sheet on a phone.
//
// covers: false, so the world keeps rendering (the model is the page).
import { fly, fade, esc } from './index.js';

export function create({ host, world }) {
  const el = document.createElement('aside');
  el.className = 'mc';
  el.setAttribute('role', 'dialog');
  el.hidden = true;
  host.appendChild(el);
  let busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2];
  el.addEventListener('click', (e) => { if (e.target.closest('.mc-x')) world.up(); });

  function render(p) {
    el.setAttribute('aria-label', `${p.name}: project page`);
    el.innerHTML = `
      <div class="mc-card">
        <button class="mc-x" aria-label="Close, back to the Projects island">×</button>
        <p class="mc-kicker"><span class="pv-only">Projects · diorama</span><span class="dv-only">~/projects/${esc(p.slug)}</span></p>
        <h2 class="mc-name">${esc(p.name)}</h2>
        ${p.private ? `<p class="mc-private"><span aria-hidden="true">🔒</span> ${esc(p.private)}</p>` : ''}
        <div class="copy-slot">A few lines: what this is and why you built it</div>
        <div class="copy-slot">One line: what a day with it looks like</div>
        ${p.stack ? `<ul class="mc-stack" aria-label="Built with">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
        <p class="mc-note"><span class="pv-only">The screenshots stand around the model.</span><span class="dv-only">// screenshots: 3 cards in the scene</span></p>
      </div>`;
  }

  async function open(p, { origin, instant, keyboard }) {
    await busy;
    lastOrigin = origin || lastOrigin;
    render(p);
    el.hidden = false;
    const grow = world.openDiorama(p, { instant });
    const card = el.querySelector('.mc-card');
    if (instant || world.reduced()) await fade(el, true, instant ? 0 : 240);
    else {
      // the card follows the model up a beat later
      await new Promise((r) => setTimeout(r, 520));
      await fly(card, origin, { dur: 620, rot: 3 });
    }
    await grow;
    if (keyboard) el.querySelector('.mc-x').focus({ preventScroll: true });
  }

  async function close({ instant }) {
    const shrink = world.closeDiorama({ instant });
    if (!instant && !world.reduced()) await fly(el.querySelector('.mc-card'), lastOrigin, { reverse: true, dur: 420, rot: 3 });
    else if (!instant) await fade(el, false, 180);
    el.hidden = true;
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    await shrink;
  }

  return {
    covers: false,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
  };
}
