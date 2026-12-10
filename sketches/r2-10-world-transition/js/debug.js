// ?debug panel: r2-10's transition picker (style, speed, flip), grow and shrink the Projects
// island, and read the tier.
//
//   Transition   peel / scan / wavefront (also ?flip=<name>; kept for the tab), a speed
//                multiplier for all three (1x = the defaults), and a Flip button
// Styled like the shared bench harness's dark monospace chrome (bx-), loaded only under ?debug.
//
//   Add          appends a project with the generic landmark (a workshop) and rebuilds the world;
//                it lands on the island's coast, as the newest ring
//   Remove last  takes away the newest project (your additions first, then the real ones)
//   Reset        back to the real list
// Changes last for this tab (sessionStorage), so a reload keeps them. Rebuilding on change is
// fine: normal frames never touch the list.
import { projectList, addProject, removeLast, resetProjects } from './projects.js';

export function mountDebug({ onChange, tier, go, flip }) {
  const el = document.createElement('section');
  el.className = 'dbg';
  el.setAttribute('aria-label', 'Debug: project list');
  el.innerHTML = `
    <button class="dbg-head" aria-expanded="true"><b>debug</b> <span class="dbg-count"></span><i aria-hidden="true">▾</i></button>
    <div class="dbg-body">
      <p class="dbg-label">Transition</p>
      <div class="dbg-row dbg-styles" role="group" aria-label="Transition style">
        ${flip.names.map((n) => `<button class="dbg-btn ghost" data-style="${n}" aria-pressed="false">${n}</button>`).join('')}
      </div>
      <div class="dbg-row dbg-speed">
        <label><span>speed</span> <input type="range" min="0.25" max="2" step="0.05" aria-label="Transition speed"></label>
        <output>1.00×</output>
        <button class="dbg-btn" data-a="flip">Flip</button>
      </div>
      <p class="dbg-label">Projects</p>
      <form class="dbg-row">
        <input class="dbg-in" name="name" maxlength="40" placeholder="New project name" autocomplete="off" aria-label="New project name">
        <button class="dbg-btn" type="submit">Add</button>
      </form>
      <div class="dbg-row">
        <button class="dbg-btn ghost" data-a="remove">Remove last</button>
        <button class="dbg-btn ghost" data-a="reset">Reset</button>
      </div>
      <p class="dbg-tier" aria-live="polite"></p>
      <p class="dbg-msg" aria-live="polite"></p>
    </div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const say = (m) => { $('.dbg-msg').textContent = m; };

  function refresh() {
    const list = projectList();
    $('.dbg-count').textContent = `${list.length} projects`;
    const t = tier();
    $('.dbg-tier').textContent = `tier ${t.live} (auto: ${t.tier}, ${t.reason}) · msaa ${t.msaa ? 'on' : 'off'} · dpr ${(+t.dpr).toFixed(2)}`;
  }

  // the transition picker
  const paintFlip = () => {
    el.querySelectorAll('[data-style]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === flip.get())));
    $('.dbg-speed input').value = flip.speed();
    $('.dbg-speed output').textContent = `${(+flip.speed()).toFixed(2)}×`;
  };
  el.querySelector('.dbg-styles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-style]');
    if (!b) return;
    flip.set(b.dataset.style);
    paintFlip();
    say(`Next flip: ${b.dataset.style}`);
  });
  $('.dbg-speed input').addEventListener('input', (e) => { flip.setSpeed(e.target.value); paintFlip(); });
  paintFlip();

  $('.dbg-head').addEventListener('click', () => {
    const open = el.classList.toggle('shut');
    $('.dbg-head').setAttribute('aria-expanded', String(!open));
  });
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const p = addProject($('.dbg-in').value);
    if (!p) { say('Type a name first'); return; }
    $('.dbg-in').value = '';
    onChange();
    go('/projects');
    say(`Added “${p.name}” (#/projects/${p.slug})`);
    refresh();
  });
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'flip') { flip.flip(); return; }
    if (a === 'remove') { const p = removeLast(); say(p ? `Removed “${p.name}”` : 'One project has to stay'); }
    else { resetProjects(); say('Back to the real list'); }
    onChange();
    refresh();
  });
  // keep world keys (Escape, arrows) out of the text field
  el.addEventListener('keydown', (e) => e.stopPropagation());
  // the tier can change on its own (the auto tier): keep the readout fresh
  setInterval(refresh, 1000);
  refresh();
  return { refresh };
}
