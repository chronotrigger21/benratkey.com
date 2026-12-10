// ?debug panel: grow and shrink the Projects island, read the tier, scrub the ambience (r2-07) and
// pick the paper/dev transition (r2-10; in r3-01 the console's `flip` egg is the normal way in).
// Styled like the shared bench harness's dark monospace chrome (bx-), loaded only under ?debug.
//
//   Add          appends a project with the generic landmark (a workshop) and rebuilds the world;
//                it lands on the island's coast, as the newest ring
//   Remove last  takes away the newest project (your additions first, then the real ones)
//   Reset        back to the real list
// Changes last for this tab (sessionStorage), so a reload keeps them. Rebuilding on change is
// fine: normal frames never touch the list.
//
// r2-07 adds the ambience scrubber: the clock hour (0-24), the weather and the season (each "live"
// by default), the r1-13 presets plus snow, "24 h" (a 40 s sweep through the day) and "Live"
// (back to the real clock and today's weather). Scrubbing is not saved: a reload is live again,
// unless the URL says otherwise (?amb=golden, ?hour=17.5&weather=rain&season=autumn).
import { projectList, addProject, removeLast, resetProjects, fillTo, islandSeed, setSeed } from './projects.js';
import { PRESETS, WEATHER_IDS, SEASONS, hh } from './ambience.js';

export function mountDebug({ onChange, tier, go, amb, isDev, flip, mainland }) {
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
      <div class="dbg-row dbg-fill" role="group" aria-label="Fill to">
        <span class="dbg-k">fill to</span>
        ${[12, 18, 24, 30].map((n) => `<button class="dbg-btn ghost" data-fill="${n}">${n}</button>`).join('')}
      </div>
      <div class="dbg-row">
        <button class="dbg-btn ghost" data-a="seed">New seed</button>
        <span class="dbg-seed"></span>
      </div>
      <p class="dbg-land"></p>
      <div class="dbg-amb" aria-label="Ambience">
        <p class="dbg-sub"><b>ambience</b> <span class="dbg-now"></span></p>
        <div class="dbg-row"><input class="dbg-hour" type="range" min="0" max="24" step="0.05" aria-label="Time of day"><output class="dbg-hh">--:--</output></div>
        <div class="dbg-row">
          <select class="dbg-sel" data-part="weather" aria-label="Weather"><option value="">weather: live</option>${WEATHER_IDS.map((w) => `<option value="${w}">${w}</option>`).join('')}</select>
          <select class="dbg-sel" data-part="season" aria-label="Season"><option value="">season: live</option>${SEASONS.map((w) => `<option value="${w}">${w}</option>`).join('')}</select>
        </div>
        <div class="dbg-row dbg-presets">${PRESETS.map((p) => `<button class="dbg-btn ghost" data-preset="${p.id}">${p.name.replace('Overcast ', '').replace('Lamplit ', '')}</button>`).join('')}</div>
        <div class="dbg-row"><button class="dbg-btn ghost" data-amb="cycle">24 h</button><button class="dbg-btn ghost" data-amb="live">Live</button></div>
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
    const m = mainland()?.stats;
    $('.dbg-seed').textContent = `seed ${islandSeed()} · ?seed=${islandSeed()}`;
    if (m) $('.dbg-land').textContent = `${m.plots} plots · ${m.free} free · ${m.swells} swell${m.swells === 1 ? '' : 's'}${m.history.length ? ' (' + m.history.map((h) => '+' + h.batch).join(' ') + ')' : ''}`;
    const t = tier();
    $('.dbg-tier').textContent = `tier ${t.live} (auto: ${t.tier}, ${t.reason}) · msaa ${t.msaa ? 'on' : 'off'} · dpr ${(+t.dpr).toFixed(2)}`;
    paintFlip(); // the console's `flip` can change it too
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
    const p = addProject($('.dbg-in').value || `Project ${projectList().length + 1}`);
    if (!p) { say('Type a name first'); return; }
    $('.dbg-in').value = '';
    go('/projects');
    onChange({ animate: true });
    const sw = mainland()?.lastSwell;
    say(`Added “${p.name}” (#/projects/${p.slug})${sw ? ': the land swells' : ''}`);
    refresh();
  });
  el.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fill]')?.dataset.fill;
    if (f) { fillTo(+f); onChange(); say(`Filled to ${f}`); refresh(); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'flip') { flip.flip(); return; }
    if (a === 'seed') {
      let n = islandSeed();
      while (n === islandSeed()) n = 1 + Math.floor(Math.random() * 9999);
      setSeed(n); onChange(); say(`New seed: ${n}`); refresh(); return;
    }
    if (a === 'remove') { const p = removeLast(); say(p ? `Removed “${p.name}”` : 'One project has to stay'); }
    else { resetProjects(); say('Back to the real list'); }
    onChange();
    refresh();
  });
  // ---- r2-07: the ambience scrubber ----
  const hour = $('.dbg-hour'), hhOut = $('.dbg-hh');
  function reflectAmb() {
    const m = amb.manual(), st = amb.state();
    if (!st) return;
    if (document.activeElement !== hour) hour.value = st.hour.toFixed(2);
    hhOut.textContent = hh(st.hour);
    el.querySelectorAll('.dbg-sel').forEach((sel) => { if (document.activeElement !== sel) sel.value = m[sel.dataset.part] || ''; });
    el.querySelector('.dbg-sel[data-part="weather"] option[value=""]').textContent = `weather: live (${amb.dayWeather()})`;
    $('.dbg-now').textContent = amb.readout(isDev());
    $('[data-amb="live"]').classList.toggle('on', m.hour === null && m.weather === null && m.season === null && !m.cycling);
    $('[data-amb="cycle"]').classList.toggle('on', m.cycling);
  }
  hour.addEventListener('input', () => { amb.set('hour', +hour.value); hhOut.textContent = hh(+hour.value); });
  el.querySelectorAll('.dbg-sel').forEach((sel) => sel.addEventListener('change', () => amb.set(sel.dataset.part, sel.value || null)));
  el.addEventListener('click', (e) => {
    const p = e.target.closest('[data-preset]')?.dataset.preset;
    if (p) { amb.preset(p); el.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('on', b.dataset.preset === p)); return; }
    const a = e.target.closest('[data-amb]')?.dataset.amb;
    if (a === 'live') amb.live();
    if (a === 'cycle') amb.cycle();
    if (a) el.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('on'));
  });
  amb.onChange(reflectAmb);
  reflectAmb();

  // keep world keys (Escape, arrows) out of the text field
  el.addEventListener('keydown', (e) => e.stopPropagation());
  // the tier can change on its own (the auto tier): keep the readout fresh
  setInterval(refresh, 1000);
  refresh();
  return { refresh };
}
