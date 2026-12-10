// ?debug panel: grow and shrink the Projects island, and read the tier.
// Styled like the shared bench harness's dark monospace chrome (bx-), loaded only under ?debug.
//
//   Add          appends a project with the generic landmark (a workshop) and rebuilds the world;
//                it lands on the island's coast, as the newest ring
//   Remove last  takes away the newest project (your additions first, then the real ones)
//   Reset        back to the real list
// Changes last for this tab (sessionStorage), so a reload keeps them. Rebuilding on change is
// fine: normal frames never touch the list.
//   Fill to N    (r2-15) jumps straight to N projects (generic "New 1", "New 2"...), no animation
import { projectList, addProject, removeLast, resetProjects, setCount } from './projects.js';
import { CAPACITY } from './grow.js';

export function mountDebug({ onChange, tier, go }) {
  const el = document.createElement('section');
  el.className = 'dbg';
  el.setAttribute('aria-label', 'Debug: project list');
  el.innerHTML = `
    <button class="dbg-head" aria-expanded="true"><b>debug</b> <span class="dbg-count"></span><i aria-hidden="true">▾</i></button>
    <div class="dbg-body">
      <form class="dbg-row">
        <input class="dbg-in" name="name" maxlength="40" placeholder="New project name" autocomplete="off" aria-label="New project name">
        <button class="dbg-btn" type="submit">Add</button>
      </form>
      <div class="dbg-row">
        <button class="dbg-btn ghost" data-a="remove">Remove last</button>
        <button class="dbg-btn ghost" data-a="reset">Reset</button>
      </div>
      <div class="dbg-row dbg-fill">
        <span>Fill to</span>
        <button class="dbg-btn ghost" data-a="fill" data-n="12">12</button>
        <button class="dbg-btn ghost" data-a="fill" data-n="18">18</button>
        <button class="dbg-btn ghost" data-a="fill" data-n="24">24</button>
        <button class="dbg-btn ghost" data-a="fill" data-n="30">30</button>
      </div>
      <p class="dbg-tier" aria-live="polite"></p>
      <p class="dbg-msg" aria-live="polite"></p>
    </div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const say = (m) => { $('.dbg-msg').textContent = m; };

  function refresh() {
    const list = projectList();
    $('.dbg-count').textContent = `${list.length} / ${CAPACITY} projects`;
    const t = tier();
    $('.dbg-tier').textContent = `tier ${t.live} (auto: ${t.tier}, ${t.reason}) · msaa ${t.msaa ? 'on' : 'off'} · dpr ${(+t.dpr).toFixed(2)}`;
  }

  $('.dbg-head').addEventListener('click', () => {
    const open = el.classList.toggle('shut');
    $('.dbg-head').setAttribute('aria-expanded', String(!open));
  });
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (projectList().length >= CAPACITY) { say(`The hill is full at ${CAPACITY} (see notes)`); return; }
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
    if (a === 'remove') { const p = removeLast(); say(p ? `Removed “${p.name}”` : 'One project has to stay'); }
    else if (a === 'fill') { const n = +e.target.closest('[data-n]').dataset.n; setCount(n); say(`${n} projects`); }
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
