// The developer console (r2-08's, from r1-28, via r3-01) living inside dev mode.
// The build adds `grow` (an egg: preview future islands) and reads the motd and whoami copy from
// content/world.yaml (w.copy).
//
// r3-01 changes: `ambience` drives r2-07's real model (ambctl.js: presets, or live from the clock and
// today's weather) and `flip` is a new egg that picks the paper/dev transition (r2-10's peel, scan,
// wavefront) for the rest of the tab.
//
// Its home is the digital world under the paper: it only exists in dev mode. Under, a ">_ console"
// tab hangs below the switch plate, the inspector's last line becomes a live prompt, and ~ or /
// opens it from the keyboard. Surfacing to paper rolls it away.
//
// Commands drive the world through `w` (main.js): routes (so the back button works), the mode switch,
// the ambience model, the transition style, the renderer's real numbers, the tier, and the eggs. Every line of output is
// system text (labels, listings, errors); anything that would be Ben talking is a copy slot.
//
// Also here: the Konami code (keys anywhere, or the compass rose on a phone), which works in both modes.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coarse = matchMedia('(pointer: coarse)').matches;
const HIST_KEY = 'brc:history';

// ---------- fuzzy matching (r1-28) ----------
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const subseq = (q, s) => { let i = 0; for (const c of s) if (c === q[i]) i++; return i === q.length; };
function scoreOne(q, key) {
  if (!q || !key) return 0;
  if (key === q) return 100;
  if (key.startsWith(q)) return 85 - Math.min(10, key.length - q.length) * 0.5;
  if (key.includes(q)) return 65;
  const d = Math.min(lev(q, key.slice(0, q.length)), lev(q, key.slice(0, q.length + 1)), lev(q, key));
  if (q.length >= 4 && d <= (q.length >= 6 ? 2 : 1)) return 55 - d * 8;
  if (q.length >= 3 && subseq(q, key)) return 40 - (key.length - q.length) * 0.4;
  return 0;
}
function fuzzy(query, items, keysOf) {
  const q = norm(query);
  return items.map((it) => ({ it, s: Math.max(...keysOf(it).map((k) => scoreOne(q, norm(k)))) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
}
const commonPrefix = (arr) => { if (!arr.length) return ''; let p = arr[0]; for (const s of arr) while (!s.startsWith(p)) p = p.slice(0, -1); return p; };

// ---------- the command table ----------
const COMMANDS = {
  help: { args: '[command]', desc: 'this list' },
  ls: { args: '[-a] [island]', desc: 'list islands, or what is on one' },
  cd: { args: '<island | .. | />', desc: 'glide there and land' },
  pwd: { args: '', desc: 'where the camera is' },
  open: { args: '<island | project>', desc: 'glide there and open its page' },
  mode: { args: '<paper | dev>', desc: 'surface, or stay under' },
  ambience: { args: '[preset | live]', desc: 'time of day and weather' },
  stats: { args: '', desc: 'what the renderer is doing' },
  tier: { args: '[lite | full]', desc: 'the quality tier' },
  whoami: { args: '', desc: 'who runs this place' },
  history: { args: '', desc: 'past commands · ↑ ↓ walk them, !n reruns' },
  clear: { args: '', desc: 'wipe the screen · ctrl-l' },
  exit: { args: '', desc: 'close · esc or ~' },
};
// hidden ones (found through `ls -a`, or by guessing)
const HIDDEN = ['grow', 'flip', 'pet', 'find', 'cat', 'konami', 'hits', 'badges', 'sudo', 'rm', 'xyzzy', 'ping', 'motd', 'echo', 'date', 'sound', 'man', 'hello', 'whereis'];
const DOTFILES = [
  { name: '.pepper', run: 'pet pepper' },
  { name: '.cats', run: 'pet cats' },
  { name: '.garter-snake', run: 'cat .garter-snake' },
  { name: '.konami', run: 'cat .konami' },
  { name: '.flip', run: 'flip' },
  { name: '.grow', run: 'grow' },
  { name: '.hits', run: 'hits' },
  { name: '.badges', run: 'badges' },
];

export function createConsole(w) {
  // ---------- DOM ----------
  const con = document.getElementById('con');
  const log = con.querySelector('.cx-log');
  const input = con.querySelector('#cx-in');
  const mirror = con.querySelector('.cx-mirror');
  const chips = con.querySelector('.cx-chips');
  const promptCwd = con.querySelector('.cx-cwd');
  const tab = document.getElementById('con-tab');
  const reduced = () => w.reduced();

  let isOpen = false, anim = null, greeted = false, reopenAfterPage = false;
  let history = []; try { history = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch (e) { history = []; }
  let hIdx = history.length, draft = '';

  // ---------- open / close: a drawer with a little weight (r1-28) ----------
  function open({ focus = !coarse } = {}) {
    if (!w.isDev()) return;
    if (isOpen) { if (focus) input.focus({ preventScroll: true }); return; }
    isOpen = true; reopenAfterPage = false;
    con.hidden = false;
    document.body.classList.add('con-open');
    tab.setAttribute('aria-expanded', 'true');
    fit();
    anim?.cancel();
    if (reduced()) con.classList.add('open');
    else {
      anim = con.animate([
        { transform: 'translateY(calc(-100% - 30px))', easing: 'cubic-bezier(0.3, 0.05, 0.25, 1)' },
        { transform: 'translateY(9px)', offset: 0.72, easing: 'ease-in-out' },
        { transform: 'translateY(-3px)', offset: 0.88, easing: 'ease-in-out' },
        { transform: 'translateY(0)' },
      ], { duration: 950 });
      anim.onfinish = () => con.classList.add('open');
    }
    if (!greeted) { greeted = true; motd(); }
    refresh();
    if (focus) input.focus({ preventScroll: true });
    paintMirror();
    w.onLayout();
  }
  function close({ keepForPage = false } = {}) {
    if (!isOpen) return;
    isOpen = false; reopenAfterPage = keepForPage;
    input.blur();
    document.body.classList.remove('con-open');
    tab.setAttribute('aria-expanded', 'false');
    anim?.cancel();
    const done = () => { con.hidden = true; con.classList.remove('open'); con.style.transform = ''; };
    w.onLayout();
    if (reduced()) return done();
    con.classList.remove('open');
    anim = con.animate([
      { transform: 'translateY(0)' },
      { transform: 'translateY(8px)', offset: 0.18 },
      { transform: 'translateY(calc(-100% - 30px))' },
    ], { duration: 520, easing: 'cubic-bezier(0.55, 0, 0.75, 0.3)', fill: 'forwards' });
    anim.onfinish = () => { anim.cancel(); done(); };
  }
  const toggle = () => (isOpen ? close() : open());

  tab.addEventListener('click', () => toggle());
  con.querySelector('.cx-x').addEventListener('click', () => close());
  // drag the lip up to put it away (or tap it)
  {
    const lip = con.querySelector('.cx-lip');
    let y0 = null;
    lip.addEventListener('pointerdown', (e) => { y0 = e.clientY; lip.setPointerCapture(e.pointerId); });
    lip.addEventListener('pointermove', (e) => { if (y0 != null) con.style.transform = `translateY(${Math.min(0, e.clientY - y0)}px)`; });
    lip.addEventListener('pointerup', (e) => { if (y0 == null) return; const dy = e.clientY - y0; y0 = null; if (dy < -40 || Math.abs(dy) < 6) close(); else con.style.transform = ''; });
    lip.addEventListener('pointercancel', () => { y0 = null; con.style.transform = ''; });
  }

  // keep the prompt above the on-screen keyboard: the drawer hangs from the top of the visual
  // viewport and shrinks with it, leaving a strip of the world visible below
  function fit() {
    const vv = window.visualViewport;
    if (!vv) return;
    const kb = vv.height < innerHeight * 0.8;
    if (kb) { con.style.top = `${vv.offsetTop}px`; con.style.height = `${Math.round(vv.height * 0.64)}px`; }
    else { con.style.top = ''; con.style.height = ''; }
    log.scrollTop = log.scrollHeight;
  }
  window.visualViewport?.addEventListener('resize', () => { if (isOpen) { fit(); w.onLayout(); } });
  window.visualViewport?.addEventListener('scroll', () => isOpen && fit());

  // ---------- output helpers ----------
  function entry(html, cls = '') {
    const d = document.createElement('div');
    d.className = `cx-entry ${cls} ${reduced() ? '' : 'fresh'}`;
    d.innerHTML = html;
    // CSP: no inline style attributes, so swatch colours are set here
    d.querySelectorAll('[data-bg]').forEach((i) => { i.style.background = i.dataset.bg; });
    log.append(d);
    while (log.children.length > 160) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    return d;
  }
  const out = (html, cls = '') => entry(`<div class="cx-out ${cls}">${html}</div>`);
  const cwdLabel = () => { const r = w.route().replace(/\/$/, ''); return r === '' ? '~' : '~' + r; };
  const echo = (cmd) => entry(`<div class="cx-echo"><span class="cx-p">${esc(cwdLabel())}</span> <b>$</b> <span class="cx-cmdtext">${esc(cmd)}</span></div>`);
  const run = (cmd, label = cmd) => `<button type="button" class="cx-lnk" data-run="${esc(cmd)}">${esc(label)}</button>`;
  const muted = (t) => `<span class="cx-mute">${t}</span>`;
  // a copy slot from content/: Ben's words, the prompt as a dashed box, or nothing (production)
  const slot = (s) => (!s ? '' : s.v != null ? `<div class="cx-slot-text">${esc(s.v)}</div>` : `<div class="copy-slot cx-slot">${esc(s.p)}</div>`);
  log.addEventListener('click', (e) => {
    const b = e.target.closest('[data-run]');
    if (b) { exec(b.dataset.run); return; }
    const f = e.target.closest('[data-fill]');
    if (f) { input.value = f.dataset.fill; setCaretEnd(); if (!coarse) input.focus(); renderChips(); }
  });

  function motd() {
    out(`<span class="cx-motd"><b>benratkey.com</b> ${muted('· dev console · the world under the paper')}</span>` +
      slot(w.copy.motd) +
      `${muted('type')} ${run('help')}${muted(', or tap a chip below. tab completes, ↑ ↓ walk the history.')}`);
  }

  // ---------- the world's vocabulary ----------
  const islands = () => w.islands();           // [{ id, title, path, node, items }]
  const projects = () => w.projects();         // projectList()
  const targets = () => [
    ...projects().map((p) => ({ kind: 'project', id: p.slug, name: p.name, path: `/projects/${p.slug}/`, keys: [p.slug, p.name, p.label || ''] })),
    ...islands().map((i) => ({ kind: 'island', id: i.id, name: i.title, path: i.path, keys: [i.id, i.title, i.sub || ''] })),
  ];
  function resolve(arg, kinds = ['project', 'island']) {
    const pool = targets().filter((t) => kinds.includes(t.kind));
    const a = arg.trim().replace(/^~?\/?(projects\/)?/, '').replace(/\/$/, '');
    if (!a) return { none: true };
    const exact = pool.find((t) => t.id === a.toLowerCase());
    if (exact) return { t: exact };
    const hits = fuzzy(a, pool, (t) => t.keys);
    if (!hits.length) return { none: true };
    const [best, second] = hits;
    if (best.s < 100 && second && best.s - second.s < 6) return { many: hits.slice(0, 5).map((h) => h.it) };
    return { t: best.it };
  }

  // ---------- commands ----------
  function exec(raw, { record = true } = {}) {
    const line = raw.trim();
    echo(line);
    if (line && record) {
      if (history[history.length - 1] !== line) history.push(line);
      history = history.slice(-80);
      try { localStorage.setItem(HIST_KEY, JSON.stringify(history)); } catch (e) { /* ignore */ }
    }
    hIdx = history.length; draft = '';
    input.value = ''; paintMirror(); renderChips();
    if (!line) return;
    const bang = line.match(/^!(\d+)$/);
    if (bang) {
      const h = history[Number(bang[1]) - 1];
      if (h) { history.pop(); return exec(h); }
      return out(muted(`no entry ${esc(bang[1])} in history`));
    }
    const [c0, ...rest] = line.split(/\s+/);
    const cmd = c0.toLowerCase(), arg = rest.join(' ');
    switch (cmd) {
      case 'help': case '?': case 'man': return cmdHelp(arg);
      case 'ls': case 'dir': case 'll': return cmdLs(arg, cmd === 'll');
      case 'cd': return cmdCd(arg);
      case 'pwd': return out(`<span class="cx-path">${esc(w.route())}</span> ${muted(`· ${esc(location.origin + w.route())}`)}`);
      case 'open': case 'go': case 'goto': return cmdOpen(arg);
      case 'mode': return cmdMode(arg);
      case 'surface': return cmdMode('paper');
      case 'ambience': case 'amb': case 'weather': return cmdAmbience(arg);
      case 'flip': return cmdFlip(arg);
      case 'stats': case 'top': return cmdStats();
      case 'tier': return cmdTier(arg);
      case 'whoami': return cmdWhoami();
      case 'history': return cmdHistory();
      case 'clear': case 'cls': log.innerHTML = ''; return;
      case 'exit': case 'quit': case 'q': case 'close': out(muted('closing')); setTimeout(() => close(), reduced() ? 0 : 200); return;
      // hidden
      case 'pet': return cmdPet(arg);
      case 'find': case 'whereis': return cmdFind(arg);
      case 'cat': case 'less': case 'more': return cmdCat(arg);
      case 'konami': return cmdCat('.konami');
      case 'hits': case 'counter': return cmdHits();
      case 'badges': return cmdBadges();
      case 'sudo': return out(`<span class="cx-warm">permission denied</span> ${muted('· this incident will be reported to Pepper')}`);
      case 'rm': w.eggs.flinch(); return out(`<span class="cx-warm">read-only filesystem</span> ${muted('· the islands flinched anyway')}`);
      case 'xyzzy': return out(muted('nothing happens'));
      case 'ping': return out(`<span class="cx-sage">pong</span> ${muted(`· ${Math.round(performance.now() / 1000)} s since this page loaded`)}`);
      case 'motd': return motd();
      case 'grow': return cmdGrow(arg);
      case 'echo': return out(esc(arg));
      case 'date': return out(esc(new Date().toString().replace(/ \(.*\)$/, '')));
      case 'sound': return cmdSound(arg);
      case 'hello': case 'hi': case 'hey': return out(`<span class="cx-sage">hello</span>`);
      default: return unknown(c0, line);
    }
  }

  function cmdHelp(arg) {
    const a = arg.trim().toLowerCase();
    if (a && COMMANDS[a]) return out(`<span class="cx-c">${esc(a)}</span> <i class="cx-args">${esc(COMMANDS[a].args)}</i> ${muted('· ' + esc(COMMANDS[a].desc))}`);
    if (a && HIDDEN.includes(a)) return out(muted('no manual entry · some things are better found than read'));
    const rows = Object.entries(COMMANDS).map(([k, v]) => `<span class="cx-c">${run(k, k)}${v.args ? ` <i class="cx-args">${esc(v.args)}</i>` : ''}</span><span class="cx-d">${esc(v.desc)}</span>`).join('');
    out(`<div class="cx-grid">${rows}</div><div class="cx-mute cx-gap">a few more commands aren't listed. ${run('ls -a')} is a start.</div>`);
  }

  function lsIsland(id) {
    const i = islands().find((x) => x.id === id);
    if (id === 'projects') {
      const rows = projects().slice().sort((a, b) => a.slug.localeCompare(b.slug)).map((p) => // r3-03: a–z, no chronology
        `<span class="cx-it">${run(`open ${p.slug}`, p.slug)}<span class="cx-tag">${esc(w.pageTag(p.page))}</span></span>`).join('');
      return out(`${muted(`~/projects · ${projects().length} · a–z`)}<div class="cx-ls">${rows}</div>`);
    }
    const rows = i.items.map((it) => `<span class="cx-dt">${esc(it.meta || '')}</span><span>${esc(it.name)} ${muted(esc(it.path || ''))}</span>`).join('');
    out(`${muted(`~${esc(i.path)} · node ${esc(i.node)}${i.sub ? ' · ' + esc(i.sub) : ''}`)}<div class="cx-grid cx-items">${rows}</div>`);
  }
  function cmdLs(arg, long) {
    const flags = arg.split(/\s+/).filter((s) => s.startsWith('-')).join('');
    const all = flags.includes('a');
    let a = arg.split(/\s+/).filter((s) => s && !s.startsWith('-')).join(' ').replace(/^~?\/?/, '').replace(/\/$/, '');
    if (!a) { const r = w.route().split('/').filter(Boolean); a = r[0] || ''; if (r[0] === 'projects' && r[1]) a = 'projects'; }
    if (!a || a === '.' && w.route() === '/') {
      const dirs = islands().map((i) => run(`cd ${i.id}`, i.id + '/')).join('   ');
      const dots = all ? `${muted('.')}   ${muted('..')}   ${DOTFILES.map((d) => run(d.run, d.name)).join('   ')}   ` : '';
      return out(dots + dirs + (long ? `<div class="cx-mute cx-gap">${islands().length} islands · ${projects().length} projects</div>` : ''));
    }
    const hit = resolve(a, ['island']);
    if (hit.t) { lsIsland(hit.t.id); if (all) out(`${muted('.')}   ${muted('..')}   ${DOTFILES.map((d) => run(d.run, d.name)).join('   ')}`); return; }
    const p = resolve(a, ['project']);
    if (p.t) return out(`${run(`open ${p.t.id}`, p.t.id)} ${muted('· a project page · ')}${run(`open ${p.t.id}`, 'open it')}`);
    out(`${muted(`no island called “${esc(a)}” · try`)} ${run('ls')}`);
  }

  function cmdCd(arg) {
    const a = arg.trim();
    if (!a || a === '~' || a === '/') { w.go('/'); return out(muted('back to the whole chart')); }
    if (a === '..') { if (w.route() === '/') return out(muted('already at the top')); w.up(); return out(muted('up one')); }
    if (a === '.') return out(muted('staying put'));
    const hit = resolve(a, ['island']);
    if (hit.many) return out(`${muted(`a few islands match “${esc(a)}”:`)} ${hit.many.map((t) => run(`cd ${t.id}`, t.id)).join('  ')}`);
    if (hit.t) { w.go(hit.t.path); return out(`${muted('gliding to')} <span class="cx-path">${esc(hit.t.path)}</span>`); }
    const p = resolve(a, ['project']);
    if (p.t) return out(`${muted(`${esc(p.t.id)} is a project, not an island · try`)} ${run(`open ${p.t.id}`)}`);
    out(`${muted(`no island called “${esc(a)}” · islands:`)} ${islands().map((i) => run(`cd ${i.id}`, i.id)).join(' ')}`);
  }

  function cmdOpen(arg) {
    if (!arg.trim()) return out(`${muted('open what? e.g.')} ${run('open hard-17')} ${muted('·')} ${run('open mosswick')} ${muted('·')} ${run('ls projects')}`);
    const hit = resolve(arg);
    if (hit.none) return out(`${muted(`couldn't find “${esc(arg)}” · try`)} ${run('ls projects')}`);
    if (hit.many) return out(`${muted(`a few things match “${esc(arg)}”:`)} ${hit.many.map((t) => run(`open ${t.id}`, t.id)).join('  ')}`);
    const t = hit.t;
    if (t.kind === 'island') {
      w.go(t.path);
      return out(`${muted('landing on')} <span class="cx-path">${esc(t.path)}</span> ${muted('· the inspector has what there is')}`);
    }
    const ent = out(`opening <span class="cx-warm">${esc(t.id)}</span><span class="cx-dots"><span>.</span><span>.</span><span>.</span></span>`);
    setTimeout(() => {
      ent.insertAdjacentHTML('beforeend', `<div class="cx-out">${muted(esc(t.path))} ${muted('· back button, × or esc to return')}</div>`);
      close({ keepForPage: true });
      w.go(t.path);
    }, reduced() ? 120 : 650);
  }

  function cmdMode(arg) {
    const a = arg.trim().toLowerCase();
    if (a === 'dev' || a === 'under') return out(muted('already under · this is dev mode'));
    if (a === 'paper' || a === 'surface') {
      out(`${muted('surfacing · flip the switch or press')} <kbd>\`</kbd> ${muted('to come back under')}`);
      setTimeout(() => { close(); w.setMode(false); }, reduced() ? 0 : 280);
      return;
    }
    out(`${muted('mode is')} <span class="cx-warm">dev</span> ${muted('·')} ${run('mode paper')}`);
  }

  // ---- ambience: r2-07's model. A preset pins the hour, weather (and season for snow); live follows the
  // clock and today's weather. Swatches are system colour chips, one per preset.
  const SWATCH = { dawn: '#e7b98f', noon: '#ece3c4', golden: '#e8a04a', rain: '#7f8c8a', night: '#1d2b33', fog: '#c8ccc2', snow: '#f1f2ee' };
  const ambIds = () => w.ambPresets.map((p) => p.id);
  let ambPicked = null; // the last preset the console chose, while it still holds
  function ambSetting() {
    const m = w.amb.manual();
    if (m.cycling) return 'cycle';
    if (m.hour === null && m.weather === null && m.season === null) return 'live';
    return ambPicked || 'custom';
  }
  w.amb.onChange(() => { const m = w.amb.manual(); if (m.hour === null && m.weather === null) ambPicked = null; });
  function swatches() {
    const cur = ambSetting();
    const list = [...ambIds(), 'live'];
    return `<div class="cx-sw">${list.map((p) => {
      const bg = p === 'live' ? `linear-gradient(90deg, ${ambIds().map((n) => SWATCH[n]).join(',')})` : SWATCH[p];
      return `<span class="cx-swi ${p === cur ? 'cur' : ''}"><i data-bg="${esc(bg)}"></i>${run(`ambience ${p}`, p)}</span>`;
    }).join('')}</div>`;
  }
  const ambNow = () => `${esc(w.amb.readout(false))} ${muted('· ' + esc(w.amb.readout(true)))}`;
  function cmdAmbience(arg) {
    let a = arg.trim().toLowerCase();
    if (!a) return out(`${muted('ambience is')} <span class="cx-warm">${esc(ambSetting())}</span> ${muted('·')} ${ambNow()}${swatches()}`);
    if (a === 'auto' || a === 'clock' || a === 'now') a = 'live';
    const all = [...ambIds(), 'live'];
    if (!all.includes(a)) {
      const byName = w.ambPresets.find((p) => norm(p.name).includes(norm(a)));
      const hit = byName ? { it: byName.id, s: 100 } : fuzzy(a, all, (x) => [x])[0];
      if (!hit || hit.s < 50) return out(`${muted(`no preset “${esc(arg)}” · pick one:`)}${swatches()}`);
      a = hit.it;
    }
    if (a === 'live') { ambPicked = null; w.amb.live(); }
    else { w.amb.preset(a); ambPicked = a; }
    // the look eases in over about a second: read it back once it has a target
    const ent = out(`<span class="cx-swi"><i data-bg="${esc(a === 'live' ? SWATCH.noon : SWATCH[a])}"></i></span>${muted('ambience')} <span class="cx-warm">${a}</span> ${muted(a === 'live' ? '· the local clock and today’s weather' : '· pinned for now · the void and the glyph rain take it now; the paper wears it when you surface')}`);
    ent.insertAdjacentHTML('beforeend', `<div class="cx-out">${ambNow()}</div>`);
  }

  // ---- flip (an egg): the paper/dev transition for the rest of the tab
  const FLIP_DESC = { peel: 'the paper peels off like a sticker (the default)', scan: 'a scanline wipes the paper away', wavefront: 'a ring of light spreads from where you flipped' };
  function cmdFlip(arg) {
    const a = arg.trim().toLowerCase();
    const cur = w.flip.get();
    const list = () => `<div class="cx-grid">${w.flip.names.map((n) => `<span class="cx-c">${run(`flip ${n === 'wavefront' ? 'wave' : n}`, n)}${n === cur ? ' <i class="cx-args">·now</i>' : ''}</span><span class="cx-d">${esc(FLIP_DESC[n] || '')}</span>`).join('')}</div><div class="cx-mute cx-gap">kept for this tab · flip the switch or press \` to see it</div>`;
    if (!a || a === 'help' || a === 'ls' || a === '-l') return out(`${muted('the paper/dev transition is')} <span class="cx-warm">${esc(cur)}</span>${list()}`);
    const want = { wave: 'wavefront', ring: 'wavefront' }[a] || a;
    const hit = w.flip.names.includes(want) ? want : fuzzy(want, w.flip.names, (x) => [x])[0]?.it;
    if (!hit) return out(`${muted(`no transition called “${esc(arg)}” ·`)} ${run('flip')}`);
    if (hit === cur) return out(muted(`already ${hit}`));
    w.flip.set(hit);
    out(`${muted('transition')} <span class="cx-warm">${esc(hit)}</span> ${muted('· for the rest of this tab ·')} ${run('mode paper', 'try it')}${hit !== 'peel' ? ` ${muted('·')} ${run('flip peel', 'back to peel')}` : ''}`);
  }

  // ---- grow (an egg): preview the mainland with more projects (this page only)
  async function cmdGrow(arg) {
    const ent = out(`${muted('growing')}<span class="cx-dots"><span>.</span><span>.</span><span>.</span></span>`);
    let r;
    try { r = await w.grow(arg); } catch (e) { ent.insertAdjacentHTML('beforeend', `<div class="cx-out">${muted('the sea said no · ' + esc(e.message))}</div>`); return; }
    if (r.usage) return ent.insertAdjacentHTML('beforeend', `<div class="cx-out">${muted('grow what? ·')} ${run('grow')} ${muted('one more ·')} ${run('grow 18')} ${run('grow 30')} ${muted('·')} ${run('grow reset')}</div>`);
    const ml = r.ml;
    const tail = ml ? `<dl class="cx-kv"><dt>projects</dt><dd>${r.count}${r.real != null ? ` ${muted(`· ${r.real} real, the rest imagined`)}` : ''}</dd><dt>land</dt><dd>${ml.lands} ${ml.lands === 1 ? 'piece' : 'pieces'} ${muted(`· ${ml.capacity} plots · seed ${ml.seed}`)}</dd>${ml.kinds?.length ? `<dt>lobes</dt><dd>${esc(ml.kinds.join(', '))}</dd>` : ''}</dl>` : '';
    const note = r.done ? muted(esc(r.done)) : `${muted('a preview · nothing is saved ·')} ${run('grow')} ${muted('again, or')} ${run('grow reset')}`;
    ent.insertAdjacentHTML('beforeend', `<div class="cx-out">${note}${tail}</div>`);
  }

  async function cmdStats() {
    const ent = out(`${muted('sampling 1 s of frames')}<span class="cx-dots"><span>.</span><span>.</span><span>.</span></span>`);
    const s = await w.stats();
    const kv = (k, v) => `<dt>${esc(k)}</dt><dd>${v}</dd>`;
    ent.insertAdjacentHTML('beforeend', `<dl class="cx-kv">
      ${kv('fps', `<b>${s.fps}</b> ${muted(`· p95 ${s.p95} ms over ${s.frames} frames (forced redraws)`)}`)}
      ${kv('draw calls', `${s.calls} ${muted(`· ${s.mode} mode`)}`)}
      ${kv('triangles', s.triangles.toLocaleString('en-US'))}
      ${kv('wire edges', `${s.lineInstances.toLocaleString('en-US')} ${muted('· instanced capsules')}`)}
      ${kv('tier', `<span class="cx-warm">${s.tier}</span> ${muted(`· ${esc(s.reason)}`)}`)}
      ${kv('pixels', `dpr ${s.dpr} · ${s.msaa ? 'msaa on' : 'msaa off'} · ${s.res}`)}
      ${kv('textures', `${s.textureMB} MB`)}
      ${kv('islands', `${s.islands} meshes · ${s.eggs || 'no eggs out'}`)}
      ${kv('renders', `${s.renders.toLocaleString('en-US')} since load ${muted('· it only draws when something moves')}`)}
    </dl>`);
    log.scrollTop = log.scrollHeight;
  }

  function cmdTier(arg) {
    const a = arg.trim().toLowerCase();
    const t = w.tier();
    if (a !== 'lite' && a !== 'full') return out(`${muted('tier is')} <span class="cx-warm">${t.live}</span> ${muted(`· ${esc(t.reason)} ·`)} ${run(t.live === 'lite' ? 'tier full' : 'tier lite')}`);
    if (a === t.live) return out(muted(`already ${a}`));
    w.setTier(a);
    out(`${muted('tier')} <span class="cx-warm">${a}</span> ${muted(a === 'lite' ? '· no msaa, dpr ≤ 1.25, ambient motion frozen, no glow · kept for this tab' : '· msaa, dpr ≤ 2, ambient motion, glow · kept for this tab')}`);
  }

  function cmdWhoami() {
    out(`<div class="cx-who"><div class="cx-whoname">ben ratkey</div>${slot(w.copy.whoami)}<div class="cx-mute cx-gap">${run('cd about', 'about')} · ${run('cd contact', 'contact')} · ${run('cd friends', 'friends')}</div></div>`);
  }

  function cmdHistory() {
    if (!history.length) return out(muted('empty'));
    const rows = history.slice(-20).map((h, i, arr) => `<span class="cx-dt">${history.length - arr.length + i + 1}</span><span>${run(h)}</span>`).join('');
    out(`<div class="cx-grid">${rows}</div><div class="cx-mute cx-gap">↑ ↓ walk them · !n reruns entry n</div>`);
  }

  // --- the eggs
  function cmdPet(arg) {
    const a = norm(arg);
    if (!a || a.startsWith('pep') || a.includes('dog') || a.includes('dachs')) {
      const r = w.eggs.pepper();
      w.go('/about');
      if (r === 'arrived') return out(`<span class="cx-sage">pepper</span> ${muted('· dachshund · out on the About island’s beach for a lap')}`);
      if (r === 'hop') return out(`<span class="cx-sage">pepper</span> ${muted('· hop')}`);
      return out(`<span class="cx-sage">pepper</span> ${muted('· another lap')}`);
    }
    if (a.includes('cat')) {
      const r = w.eggs.cats();
      w.go('/about');
      return out(r === 'arrived' ? `<span class="cx-sage">cats ×2</span> ${muted('· asleep by the cottage door')}` : `<span class="cx-sage">cats ×2</span> ${muted('· status: unimpressed')}`);
    }
    if (a.includes('snake')) return out(muted('it would rather not be petted · try finding it'));
    return out(`${muted('pet who? ·')} ${run('pet pepper', 'pepper')} ${run('pet cats', 'cats')}`);
  }
  function snakeEgg() {
    const r = w.eggs.snake();
    w.go('/writing');
    if (r === 'arrived') return out(`<span class="cx-sage">garter snake</span> ${muted('· found, in the long grass on Writing · it’s coming out to bask')}`);
    if (r === 'leaving') return out(`<span class="cx-sage">garter snake</span> ${muted('· had enough sun · back into the grass')}`);
    return out(muted('the snake is busy'));
  }
  function cmdFind(arg) {
    const a = norm(arg);
    if (a.includes('snake') || a.includes('garter')) return snakeEgg();
    if (a.includes('pep') || a.includes('dog')) return cmdPet('pepper');
    if (a.includes('cat')) return cmdPet('cats');
    if (!a) return out(muted('find what?'));
    const hit = resolve(arg);
    if (hit.t) return out(`<span class="cx-path">${esc(hit.t.path)}</span> ${muted('·')} ${run(`open ${hit.t.id}`)}`);
    out(muted(`nothing called “${esc(arg)}” turned up`));
  }
  function cmdCat(arg) {
    const a = arg.trim().toLowerCase();
    if (a === '.garter-snake' || a === 'garter-snake') return snakeEgg();
    if (a === '.pepper') return cmdPet('pepper');
    if (a === '.cats') return cmdPet('cats');
    if (a === '.hits') return cmdHits();
    if (a === '.badges') return cmdBadges();
    if (a === '.flip') return cmdFlip('');
    if (a === '.konami') return out(`<span class="cx-konami">↑ ↑ ↓ ↓ ← → ← → B A</span> ${muted('· anywhere, in either mode · on a phone: tap the compass rose N N S S W E W E, then its middle twice')}`);
    if (a === 'motd') return motd();
    if (!a) return out(muted('cat what?'));
    return cmdOpen(a);
  }
  function cmdHits() {
    const n = w.hits();
    const digits = String(n).padStart(6, '0').split('').map((d) => `<i>${d}</i>`).join('');
    out(`<div class="cx-hits"><span class="cx-odo">${digits}</span>${muted('visits to this page from this browser · a real count, kept in localStorage')}</div>`);
  }
  function cmdBadges() {
    const b = (top, bot, cls = '') => `<span class="cx-badge ${cls}"><b>${esc(top)}</b><span>${esc(bot)}</span></span>`;
    out(`<div class="cx-badges">${b('best viewed in', 'any browser')}${b('powered by', 'WebGL 2', 'b-gl')}${b('drawn with', 'three.js r187', 'b-three')}${b('hand-built', 'no CMS', 'b-cms')}${b('made with', 'Claude Code', 'b-cc')}</div>`);
  }
  function cmdSound(arg) {
    const a = arg.trim().toLowerCase();
    if (a === 'on' || a === 'off') { w.sound.setMuted(a === 'off'); return out(muted(`switch sounds ${a}`)); }
    out(`${muted('switch sounds are')} <span class="cx-warm">${w.sound.isMuted() ? 'off' : 'on'}</span> ${muted('·')} ${run(w.sound.isMuted() ? 'sound on' : 'sound off')}`);
  }

  function unknown(c0, line) {
    const sug = fuzzy(c0, Object.keys(COMMANDS), (k) => [k]).slice(0, 2).map((h) => h.it);
    const asTarget = fuzzy(line, targets(), (t) => t.keys)[0];
    let html = `${muted("don't know")} <span class="cx-warm">${esc(c0)}</span>${muted('.')}`;
    if (asTarget && asTarget.s >= 45) html += ` ${muted('did you mean')} ${run(`open ${asTarget.it.id}`)}${muted('?')}`;
    else if (sug.length) html += ` ${muted('did you mean')} ${sug.map((s) => run(s)).join(` ${muted('or')} `)}${muted('?')}`;
    html += ` ${muted('·')} ${run('help')}`;
    out(html);
  }

  // ---------- completion ----------
  function candidatesFor(value) {
    const parts = value.replace(/^\s+/, '').split(/\s+/);
    if (parts.length <= 1) {
      const q = parts[0].toLowerCase();
      const pool = Object.keys(COMMANDS);
      // hidden commands complete only once you've typed most of them
      const hidden = q.length >= 3 ? HIDDEN.filter((h) => h.startsWith(q)) : [];
      return { prefix: '', list: [...pool.filter((c) => c.startsWith(q)), ...hidden], word: q };
    }
    const cmd = parts[0].toLowerCase();
    const word = parts.slice(1).join(' ').toLowerCase();
    const prefix = `${parts[0]} `;
    const isl = islands().map((i) => i.id), proj = projects().map((p) => p.slug);
    const pool = {
      cd: [...isl, '..', '/'], open: [...proj, ...isl], go: [...proj, ...isl], ls: ['-a', ...isl], mode: ['paper', 'dev'],
      ambience: [...ambIds(), 'live'], flip: ['peel', 'scan', 'wave'], tier: ['lite', 'full'], help: Object.keys(COMMANDS), pet: ['pepper', 'cats'],
      cat: DOTFILES.map((d) => d.name), find: ['snake'], sound: ['on', 'off'],
    }[cmd] || [];
    let list = pool.filter((p) => p.startsWith(word));
    if (!list.length && word && (cmd === 'open' || cmd === 'cd')) list = fuzzy(word, targets().filter((t) => cmd === 'open' || t.kind === 'island'), (t) => t.keys).slice(0, 6).map((h) => h.it.id);
    return { prefix, list, word };
  }
  function complete() {
    const { prefix, list, word } = candidatesFor(input.value);
    if (!list.length) return;
    if (list.length === 1) input.value = prefix + list[0] + (prefix ? '' : ' ');
    else {
      const cp = commonPrefix(list);
      if (cp.length > word.length) input.value = prefix + cp;
      else { echo(input.value); out(list.map((c) => `<button type="button" class="cx-lnk" data-fill="${esc(prefix + c)}">${esc(c)}</button>`).join('   ')); }
    }
    setCaretEnd(); renderChips();
  }
  function ghostFor(value) {
    if (!value || (/\s$/.test(value) && value.trim().split(/\s+/).length < 2)) return '';
    const { prefix, list, word } = candidatesFor(value);
    if (list.length !== 1 || !list[0].startsWith(word)) return '';
    const full = prefix + list[0];
    return full.toLowerCase().startsWith(value.toLowerCase()) ? full.slice(value.length) : '';
  }

  // ---------- input + caret mirror (r1-28) ----------
  function setCaretEnd() { const n = input.value.length; input.setSelectionRange(n, n); paintMirror(); }
  function paintMirror() {
    const v = input.value;
    const pos = input.selectionStart ?? v.length;
    const focused = document.activeElement === input;
    const at = v.slice(pos, pos + 1) || ' ';
    const ghost = pos === v.length && focused ? ghostFor(v) : '';
    const hint = !v && !focused ? `<span class="cx-ghost">${coarse ? 'tap to type, or a chip' : 'type a command'}</span>` : '';
    mirror.innerHTML = `${esc(v.slice(0, pos))}<span class="cx-caret ${focused ? '' : 'idle'}">${esc(at === ' ' && ghost ? ghost[0] : at)}</span>` +
      (ghost ? `<span class="cx-ghost">${esc(ghost.slice(1))}</span>` : esc(v.slice(pos + 1))) + hint;
    mirror.scrollLeft = input.scrollLeft;
  }
  ['input', 'focus', 'blur', 'click', 'keyup', 'select'].forEach((ev) => input.addEventListener(ev, () => { paintMirror(); if (ev === 'input') renderChips(); }));
  document.addEventListener('selectionchange', () => { if (document.activeElement === input) paintMirror(); });
  input.addEventListener('scroll', () => (mirror.scrollLeft = input.scrollLeft));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); complete(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === '~' || (e.key === '`' && !input.value)) { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowRight' && input.selectionStart === input.value.length) {
      const g = ghostFor(input.value);
      if (g) { e.preventDefault(); input.value += g; setCaretEnd(); renderChips(); return; }
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (hIdx === history.length) draft = input.value;
      if (hIdx > 0) { hIdx--; input.value = history[hIdx]; setCaretEnd(); }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (hIdx < history.length) { hIdx++; input.value = hIdx === history.length ? draft : history[hIdx]; setCaretEnd(); }
      return;
    }
    if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); log.innerHTML = ''; }
    requestAnimationFrame(paintMirror);
  });
  con.querySelector('.cx-line').addEventListener('submit', (e) => { e.preventDefault(); exec(input.value); });
  con.querySelector('.cx-prompt').addEventListener('click', () => input.focus());

  // ---------- chips (context-aware, so a phone can drive it without the keyboard) ----------
  function renderChips() {
    const v = input.value.trimStart();
    const parts = v.split(/\s+/);
    const c = parts[0]?.toLowerCase();
    let list;
    if (parts.length >= 2 && (c === 'open' || c === 'go')) {
      const wd = parts.slice(1).join(' ');
      const pool = wd ? fuzzy(wd, targets(), (t) => t.keys).map((h) => h.it) : targets();
      list = pool.slice(0, 10).map((t) => ({ label: t.id, cmd: `open ${t.id}`, arg: true }));
    } else if (parts.length >= 2 && c === 'cd') {
      list = [...islands().map((i) => i.id), '..'].map((p) => ({ label: p, cmd: `cd ${p}`, arg: true }));
    } else if (parts.length >= 2 && (c === 'ambience' || c === 'amb')) {
      list = [...ambIds(), 'live'].map((p) => ({ label: p, cmd: `ambience ${p}`, arg: true }));
    } else if (parts.length >= 2 && c === 'flip') {
      list = ['peel', 'scan', 'wave'].map((p) => ({ label: p, cmd: `flip ${p}`, arg: true }));
    } else if (parts.length >= 2 && c === 'tier') {
      list = ['lite', 'full'].map((p) => ({ label: p, cmd: `tier ${p}`, arg: true }));
    } else if (parts.length >= 2 && c === 'ls') {
      list = ['-a', ...islands().map((i) => i.id)].map((p) => ({ label: p, cmd: `ls ${p}`, arg: true }));
    } else {
      const here = w.route();
      list = [
        { label: 'help', cmd: 'help' },
        { label: 'ls', cmd: 'ls' },
        { label: 'cd', fill: 'cd ', more: true },
        { label: 'open', fill: 'open ', more: true },
        { label: 'ambience', fill: 'ambience ', more: true },
        { label: 'stats', cmd: 'stats' },
        ...(here !== '/' ? [{ label: 'cd ..', cmd: 'cd ..' }] : []),
        { label: 'whoami', cmd: 'whoami' },
        { label: 'history', cmd: 'history' },
        { label: 'mode paper', cmd: 'mode paper' },
        { label: 'clear', cmd: 'clear' },
      ];
    }
    chips.innerHTML = list.map((ch) => `<button type="button" class="cx-chip ${ch.arg ? 'arg' : ''} ${ch.more ? 'more' : ''}" ${ch.cmd ? `data-cmd="${esc(ch.cmd)}"` : `data-chipfill="${esc(ch.fill)}"`}>${esc(ch.label)}</button>`).join('');
    chips.scrollLeft = 0;
  }
  chips.addEventListener('pointerdown', (e) => { if (e.target.closest('.cx-chip')) e.preventDefault(); }); // keeps the keyboard up
  chips.addEventListener('click', (e) => {
    const c = e.target.closest('.cx-chip');
    if (!c) return;
    if (c.dataset.cmd) exec(c.dataset.cmd);
    else { input.value = c.dataset.chipfill; setCaretEnd(); renderChips(); if (!coarse || document.activeElement === input) input.focus(); }
  });

  function refresh() {
    const r = w.route();
    promptCwd.textContent = r === '/' ? '' : r;
    if (isOpen) renderChips();
  }

  // ---------- keys: ~ or / opens it in dev mode; esc closes it first ----------
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (isOpen && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (!w.isDev() || w.pageOpen()) return;
    if (e.key === '~' || (e.key === '/' && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); e.stopImmediatePropagation(); toggle(); }
  }, true);

  renderChips(); paintMirror();

  return {
    open, close, toggle,
    get isOpen() { return isOpen; },
    /** The route changed (or a page closed): update the prompt; bring the console back after a page it opened. */
    routed(pageOpen) {
      refresh();
      if (!pageOpen && reopenAfterPage && w.isDev()) setTimeout(() => { if (!w.pageOpen()) open({ focus: false }); }, reduced() ? 0 : 500);
    },
    /** Paper mode: the console rolls away with the paper. */
    modeChanged(dev) { if (!dev) { reopenAfterPage = false; close(); } },
    exec,
  };
}

// ======================================================================
//  the Konami code: ↑ ↑ ↓ ↓ ← → ← → B A, anywhere, either mode.
//  On a phone: tap the compass rose's points in the same order (N N S S W E W E), then its middle twice.
// ======================================================================
export function createKonami({ compass, onDone }) {
  const SEQ = ['U', 'U', 'D', 'D', 'L', 'R', 'L', 'R', 'B', 'A'];
  const meter = document.createElement('div');
  meter.className = 'kmeter'; meter.setAttribute('aria-hidden', 'true');
  meter.innerHTML = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'].map((g) => `<span>${g}</span>`).join('');
  document.body.appendChild(meter);
  let buf = [], timer = 0;
  const progress = () => {
    for (let k = Math.min(buf.length, SEQ.length); k > 0; k--) {
      const tail = buf.slice(-k);
      if (tail.every((t, i) => t === SEQ[i] || (t === 'T' && (SEQ[i] === 'B' || SEQ[i] === 'A')))) return k;
    }
    return 0;
  };
  function show(n) {
    meter.querySelectorAll('span').forEach((g, i) => g.classList.toggle('lit', i < n));
    meter.classList.toggle('show', n >= 3);
    clearTimeout(timer);
    if (n) timer = setTimeout(() => { buf = []; show(0); }, 4000);
  }
  function feed(tok) {
    buf.push(tok); if (buf.length > 12) buf.shift();
    const n = progress();
    show(n);
    if (n === SEQ.length) { buf = []; setTimeout(() => show(0), 700); onDone(); }
  }
  const KEYMAP = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', b: 'B', B: 'B', a: 'A', A: 'A' };
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, iframe')) return;
    const t = KEYMAP[e.key];
    if (t) feed(t); else if (e.key.length === 1) { buf = []; show(0); }
  });
  // the compass rose as a d-pad: which point (or the middle) was tapped
  compass.addEventListener('pointerdown', (e) => {
    const b = compass.getBoundingClientRect();
    const dx = (e.clientX - (b.left + b.width / 2)) / (b.width / 2), dy = (e.clientY - (b.top + b.height / 2)) / (b.height / 2);
    if (Math.hypot(dx, dy) < 0.34) { if (progress() >= 8) feed('T'); else { buf = []; show(0); } return; }
    feed(Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'U' : 'D') : dx < 0 ? 'L' : 'R');
  });
  return { feed };
}
