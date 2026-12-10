// "Page coming": the five projects without a page format yet (and any project added in the debug
// panel) open a small card in r1-01's card style, where the island panel sits. Not full screen,
// so the world keeps drawing behind it. In dev mode it becomes an inspector readout.
import { esc } from './index.js';

export function create({ host, world }) {
  const el = document.createElement('aside');
  el.className = 'pc';
  el.setAttribute('role', 'dialog');
  el.hidden = true;
  host.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target.closest('.pc-x')) world.up(); });
  let timer = 0;

  return {
    covers: false,
    open(p, { instant, keyboard }) {
      clearTimeout(timer);
      el.setAttribute('aria-label', `${p.name}: page coming`);
      el.innerHTML = `
        <div class="pc-card">
          <p class="pc-kicker"><span class="pv-only">Projects · ${esc(p.label)}</span><span class="dv-only">$ open /projects/${esc(p.slug)}</span></p>
          <h2>${esc(p.name)}</h2>
          <p class="pc-stamp"><span class="pv-only">Page coming</span><span class="dv-only">404 · page not built yet</span></p>
          <div class="copy-slot">One line: what ${esc(p.name)} is</div>
          ${p.added ? '<p class="pc-note">Added in the debug panel: a generic landmark</p>' : ''}
          <p class="pc-route">#/projects/${esc(p.slug)}</p>
          <button class="pc-x" aria-label="Back to the Projects island">×</button>
        </div>`;
      el.hidden = false;
      el.classList.remove('open');
      void el.offsetWidth;
      el.classList.add('open');
      if (instant) el.classList.add('instant');
      if (keyboard) el.querySelector('.pc-x').focus({ preventScroll: true });
      return new Promise((r) => { timer = setTimeout(() => { el.classList.remove('instant'); r(); }, instant ? 0 : 650); });
    },
    close({ instant }) {
      clearTimeout(timer);
      el.classList.remove('open');
      return new Promise((r) => { timer = setTimeout(() => { el.hidden = true; r(); }, instant ? 0 : 260); });
    },
  };
}
