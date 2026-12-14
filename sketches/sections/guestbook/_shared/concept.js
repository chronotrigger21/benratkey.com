// What every phase 2 concept page shares: the demo fill, the refitted island, the visitor's pending
// entry (kept in this browser only), the odometer by the inn's door, the prototype's control panel,
// and the boot of the real world (as site/entries/world.js does). A concept passes setup(ctx), which
// runs once the world's hook exists (before its first route), and takes the Guestbook over with
// ctx.W.own('guestbook', { enter, leave }).
//
// URL switches: ?fill=0|8|40|150 · ?seed=N · ?inn=<id>|today · and the world's ?amb= and ?mode=dev.
import '../../../../site/styles/tokens.css';
import '../../../../site/styles/base.css';
import '../../../../site/styles/plain.css';
import '../../../../site/world/styles/style.css';
import '../../../../site/world/styles/pages.css';
import '../../../../site/world/styles/console.css';
import '../../../../site/world/styles/handoff.css';
import './gb.css';
import { entries as demoEntries, fillOf, FILLS, model } from './demo.js';
import { refit, INNS } from './island.js';
import { overlay, drawPiece } from './overlay.js';
import { esc } from './ui.js';

const PENDING = 'gb-pending';
export const CONCEPTS = [
  ['01-book-on-the-sea', 'The book on the sea'],
  ['02-at-the-lectern', 'At the lectern'],
  ['03-side-by-side', 'Linked, side by side'],
  ['04-front-desk', 'The front desk'],
  ['05-popup-book', 'The pop-up visitors’ book'],
  ['06-dollhouse', 'The dollhouse inn'],
];

export function startConcept({ id, name, max = Infinity, grow = true, growth = null, setup, panelNote = '', panelRows = '', defs = null, select = null, inn = null, innFacing, innDefault = null, fills = FILLS, fillDefault = 40, round = null }) {
  const q = new URLSearchParams(location.search);
  const fill = fillOf(q, fills, fillDefault);
  const seed = Math.abs(Math.round(+q.get('seed'))) || 1;
  const innId = q.get('inn') || innDefault;
  const innHome = innDefault || INNS[0].id; // the inn a link without ?inn= shows
  const entries = demoEntries(fill, seed);
  defs?.({ entries, fill, seed });
  const isl = refit({ entries: select ? select(entries) : entries, innId, inn, innFacing, max, grow, growth, seed }); // select: which of them stand on the main island
  const where = new Map(isl.placed.map((p) => [p.entry.no, p.kind]));
  const ctx = {
    q, fill, seed, entries, isl, name,
    whereOf: (no) => where.get(no) || (pending && no === pending.no ? pending.kind : null) || (model(entries[no - 1]?.piece)?.where || ['land'])[0],
    onIsland: (no) => where.has(no),
    /** A concept placed an entry's piece somewhere else (an annex): remember where it stands. */
    placeAt: (no, kind) => where.set(no, kind),
    pending: null,
  };

  // ---------- the visitor's own entry: pencil until Ben inks it in; this browser only ----------
  let pending = null;
  try { pending = JSON.parse(localStorage.getItem(PENDING) || 'null'); } catch { pending = null; }
  if (pending) {
    pending.no = entries.length + 1; // after whatever this fill holds
    const spot = isl.next(model(pending.piece).where || ['land']);
    if (spot) Object.assign(pending, { kind: spot.kind, at: spot.at, z: spot.z }); else pending = null;
  }
  ctx.pending = pending;
  ctx.setPending = (e) => {
    pending = e;
    ctx.pending = e;
    if (e) localStorage.setItem(PENDING, JSON.stringify({ piece: e.piece, choices: e.choices, facing: e.facing, name: e.name, site: e.site, place: e.place, message: e.message, date: e.date }));
    else localStorage.removeItem(PENDING);
    odo.set(entries.length + (e ? 1 : 0));
  };
  /** Where a new piece would stand: relative spot -> world point. */
  ctx.spotFor = (pieceId) => {
    const s = isl.next(model(pieceId).where || ['land']);
    return s && { kind: s.kind, at: ctx.world([s.at[0], s.at[1], s.z]) };
  };

  // ---------- the control panel ----------
  const link = (over) => {
    const p = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(over)) (v == null ? p.delete(k) : p.set(k, v));
    const s = p.toString();
    return `${location.pathname}${s ? '?' + s : ''}`;
  };
  const dev = q.get('mode') === 'dev', amb = q.get('amb');
  const base = document.documentElement.dataset.base || '/';
  const conceptsRoot = base.replace(/[^/]+\/$/, '');
  const panel = document.createElement('aside');
  panel.className = `kb-panel gb-panel${dev ? ' kb-dark' : ''}`;
  panel.innerHTML = `
    <p class="kb-title">${esc(name)} <small>Guestbook concept ${id.slice(0, 2)}</small></p>
    <p class="kb-row"><span>Fill</span>${fills.map((f) => `<a href="${link({ fill: f === fillDefault ? null : f })}"${f === fill ? ' aria-current="true"' : ''}>${f === 0 ? 'empty' : f}</a>`).join('')}</p>
    <p class="kb-row"><span>Inn</span>${[...INNS.map((m) => [m.id, m.name.replace(/^The /, '')]), ['today', 'today’s house']].map(([v, l]) => `<a href="${link({ inn: v === innHome ? null : v })}"${(isl.innModel ? isl.innModel.id : 'today') === v ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</p>
    <p class="kb-row"><span>Light</span>${[['noon', 'Day'], ['golden', 'Golden'], ['night', 'Night'], [null, 'Clock']].map(([a, l]) => `<a href="${link({ amb: a })}"${a === amb ? ' aria-current="true"' : ''}>${l}</a>`).join('')}
      <a href="${link({ mode: dev ? 'paper' : 'dev' })}"${dev ? ' aria-current="true"' : ''}>Dev mode</a></p>
    ${panelRows}
    <p class="kb-row"><span>Next</span>${(round || CONCEPTS).map(([cid, cn]) => `<a href="${conceptsRoot}${cid}/guestbook/${location.search}" title="${esc(cn)}"${cid === id ? ' aria-current="true"' : ''}>${cid.slice(0, 2)}</a>`).join('')}
      <button type="button" class="kb-hide gb-clear"${pending ? '' : ' hidden'}>Forget my entry</button></p>
    <p class="kb-note">${fill ? `${fill} invented visitors (demo only)` : 'No one has signed'}${isl.placed.length < fill ? `; the newest ${isl.placed.length} stand on the island` : ''}. Island radius ${isl.r}.${panelNote ? ' ' + panelNote : ''}</p>
    <p class="kb-row"><a href="${conceptsRoot}">All concepts</a><button type="button" class="kb-hide">Hide</button></p>`;
  const hide = panel.querySelector('.kb-hide:not(.gb-clear)');
  const fold = (min) => { panel.classList.toggle('kb-min', min); hide.textContent = min ? 'Prototype ▴' : 'Hide'; };
  hide.addEventListener('click', () => fold(!panel.classList.contains('kb-min')));
  panel.querySelector('.gb-clear').addEventListener('click', () => { ctx.setPending(null); location.reload(); });
  fold(true);
  document.body.append(panel);

  // ---------- the odometer by the inn's door ----------
  const odo = odometer(entries.length + (pending ? 1 : 0));

  // ---------- boot ----------
  addEventListener('world:hook', () => {
    const W = window.__world;
    ctx.W = W;
    const center = () => W.island('guestbook').isl.center;
    ctx.world = ([x, y, z]) => [center()[0] + x, center()[1] + y, z];
    ctx.piece = (no) => W.island('guestbook')?.isl.props.find((p) => p.entry === no);
    ctx.overlay = overlay(W);
    ctx.odometer = odo;
    // the pending ghost, wherever the concept doesn't draw it itself
    ctx.ghost = { show: true };
    ctx.overlay.add((c) => {
      if (!ctx.pending || !ctx.ghost.show || W.selected() !== 'guestbook') return;
      drawPiece(c, ctx.pending, ctx.world([ctx.pending.at[0], ctx.pending.at[1], ctx.pending.z]));
    });
    ctx.overlay.add(() => { odo.place(W, ctx.world(isl.innAnchor('odometer')), W.selected() === 'guestbook'); });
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

/** The paper odometer by the inn's door: a tag pinned to it, its digits rolling as people sign. */
function odometer(n) {
  const el = document.createElement('div');
  el.className = 'gb-odo';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="gb-odo-l">visitors</span><span class="gb-odo-d"></span>`;
  const d = el.querySelector('.gb-odo-d');
  let shown = -1;
  const set = (v, roll = true) => {
    const s = String(v).padStart(5, '0');
    el.setAttribute('aria-label', `${v} visitors`);
    if (shown < 0 || !roll || matchMedia('(prefers-reduced-motion: reduce)').matches) d.innerHTML = [...s].map((c) => `<i><b>${c}</b></i>`).join('');
    else {
      const old = String(shown).padStart(5, '0');
      d.innerHTML = [...s].map((c, i) => (c === old[i] ? `<i><b>${c}</b></i>` : `<i class="roll"><b>${old[i]}</b><b>${c}</b></i>`)).join('');
    }
    shown = v;
  };
  set(n, false);
  document.body.append(el);
  return {
    el, set,
    place(W, at, on) {
      const z = W.zoom();
      const show = on && z > 0.9;
      el.classList.toggle('on', show);
      if (!show) return;
      const [x, y] = W.toScreen(at, 'guestbook', { paper: !W.isDev() });
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    },
  };
}
