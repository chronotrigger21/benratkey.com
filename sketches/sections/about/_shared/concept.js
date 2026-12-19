// What every About concept page shares: the boot of the real world (as site/entries/world.js does),
// the folded Prototype panel (light, season, weather, dev mode, sound, the other concepts), and the
// About island's landmarks in world space (the cottage's door, the lighthouse). A concept passes
// setup(ctx), which runs once the world's hook exists, and takes About over with
// ctx.W.own('about', { enter, leave }).
//
// URL switches: the world's own ?amb=noon|golden|night, ?season=, ?weather=, ?hour=, ?mode=dev.
import '../../../../site/styles/tokens.css';
import '../../../../site/styles/base.css';
import '../../../../site/styles/plain.css';
import '../../../../site/world/styles/style.css';
import '../../../../site/world/styles/pages.css';
import '../../../../site/world/styles/console.css';
import '../../../../site/world/styles/handoff.css';
import '../../../../tools/knickbench/island.css';
import './about.css';
import { esc, h } from './ui.js';
import { isMuted, setMuted } from '../../../../site/world/sound.js';

export const CONCEPTS = [
  ['01-cutaway', 'The cutaway study'],
  ['02-popup-study', 'The pop-up study'],
  ['03-walk-in', 'Walk in'],
  ['04-tunnel-book', 'The tunnel book'],
  ['05-keepers-room', 'The keeper’s room'],
];

export function startAbout({ id, name, setup, panelRows = '', panelNote = '' }) {
  const q = new URLSearchParams(location.search);
  const link = (over) => {
    const p = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(over)) (v == null ? p.delete(k) : p.set(k, v));
    const s = p.toString();
    return `${location.pathname}${s ? '?' + s : ''}`;
  };
  const dev = q.get('mode') === 'dev', amb = q.get('amb'), season = q.get('season'), weather = q.get('weather');
  const base = document.documentElement.dataset.base || '/';
  const conceptsRoot = base.replace(/[^/]+\/$/, '');
  const ctx = { q, name, id };

  // ---------- the Prototype panel ----------
  const panel = document.createElement('aside');
  panel.className = `kb-panel ab-panel${dev ? ' kb-dark' : ''}`;
  const row = (label, key, opts, cur) => `<p class="kb-row"><span>${label}</span>${opts.map(([v, l]) => `<a href="${link({ [key]: v })}"${v === cur ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</p>`;
  panel.innerHTML = `
    <p class="kb-title">${esc(name)} <small>About concept ${id.slice(0, 2)}</small></p>
    ${row('Light', 'amb', [['noon', 'Day'], ['golden', 'Golden'], ['night', 'Night'], [null, 'Clock']], amb)}
    ${row('Season', 'season', [['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter'], [null, 'Today']], season)}
    ${row('Weather', 'weather', [['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow'], [null, 'Today’s']], weather)}
    <p class="kb-row"><span>View</span><a href="${link({ mode: dev ? null : 'dev' })}"${dev ? ' aria-current="true"' : ''}>Dev mode</a><button type="button" class="kb-hide ab-sound">${isMuted() ? 'Sound off' : 'Sound on'}</button></p>
    ${panelRows}
    <p class="kb-row"><span>Next</span>${CONCEPTS.map(([cid, cn]) => `<a href="${conceptsRoot}${cid}/about/${location.search}" title="${esc(cn)}"${cid === id ? ' aria-current="true"' : ''}>${cid.slice(0, 2)}</a>`).join('')}</p>
    ${panelNote ? `<p class="kb-note">${panelNote}</p>` : ''}
    <p class="kb-row"><a href="${conceptsRoot}">All concepts</a><button type="button" class="kb-hide">Hide</button></p>`;
  const hide = panel.querySelector('.kb-hide:not(.ab-sound)');
  const fold = (min) => { panel.classList.toggle('kb-min', min); hide.textContent = min ? 'Prototype ▴' : 'Hide'; };
  hide.addEventListener('click', () => fold(!panel.classList.contains('kb-min')));
  const snd = panel.querySelector('.ab-sound');
  snd.addEventListener('click', () => { setMuted(!isMuted()); snd.textContent = isMuted() ? 'Sound off' : 'Sound on'; });
  fold(true);
  document.body.append(panel);
  ctx.panel = panel;

  // ---------- boot ----------
  addEventListener('world:hook', () => {
    const W = window.__world;
    ctx.W = W;
    const isl = () => W.island('about').isl;
    const prop = (type) => isl().props.find((p) => p.type === type);
    /** The cottage's door (geometry.js house(): the door is on the +y face, a fifth of the way along). */
    ctx.door = () => { const p = prop('house'); return p ? [p.base[0] - 24 * 0.2, p.base[1] + 18 / 2 + 0.6, p.base[2] + 3.5] : isl().center; };
    ctx.cottage = () => { const p = prop('house'); return p ? [p.base[0], p.base[1], p.base[2] + 10] : isl().center; };
    ctx.lighthouse = () => { const p = prop('lighthouse'); return p ? p.base : isl().center; };
    ctx.box = () => W.groupBox('about');
    /** A projected-space box round a world point (for W.frame). */
    ctx.spot = (p, r = 30) => { const [X, Y] = [(p[0] - p[1]) * 0.866, (p[0] + p[1]) * 0.5 - p[2]]; return [X - r, Y - r, X + r, Y + r]; };
    ctx.screen = (p) => W.toScreen(p, 'about', { paper: !W.isDev() });
    setup(ctx);
  }, { once: true });
  const root = document.documentElement;
  if (root.classList.contains('world')) {
    import('../../../../site/world/projects.js')
      .then((m) => m.prepare())
      .then(() => import('../../../../site/world/main.js'))
      .catch((e) => { console.error(e); root.classList.remove('world', 'boot-dev'); });
  }
  return ctx;
}

/** A tag in the world, pinned to a world point each frame (like the Guestbook's door tag): "Go in". */
export function worldTag(ctx, { at, html, cls = '', when = () => true, onClick }) {
  const { W } = ctx;
  const el = h(`<button type="button" class="ab-door ${cls}">${html}</button>`);
  document.body.append(el);
  el.addEventListener('click', onClick);
  W.onFrame(() => {
    const on = W.selected() === 'about' && when() && W.zoom() > 0.75;
    el.classList.toggle('on', on);
    if (on) { const [x, y] = ctx.screen(at()); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
    return false;
  });
  return el;
}
