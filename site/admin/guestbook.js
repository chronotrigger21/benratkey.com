// The admin app's Guestbook tab (docs/sections/guestbook.md, phase 3). Loaded when the tab opens.
//
//   The queue     the entries waiting, newest first: the knick-knack on its turntable, the words, and
//                 a small printed map of the spot it would take (worked out here, with the world's own
//                 layout code, site/world/guestbook/layout.js). Approve sends that spot, any lobe the
//                 island grows, and any other entry the approval moves (a beach piece now on grass, a
//                 boat moored again, the oldest guest stepping off at the cap). Delete drops it.
//   On the island the approved entries, newest first; Remove takes one off the island and out of
//                 the book (its spot is free again; the lobes stay).
//
// Ben's call (2026-12-16): approve, delete, remove only; no editing visitors' words. Every element is
// built with the DOM, so nothing a visitor typed is ever parsed as HTML.

import { createLayout } from '../world/guestbook/layout.js';
import { model } from '../world/guestbook/pieces/index.js';
import { draw } from '../world/guestbook/turntable.js';
import { drawMap, paint } from '../world/guestbook/map.js';
import { local } from '../world/knicks/kit.js';

const layout = createLayout();
const dateOf = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * guestbookTab(panel, { h, api, showError, onLogin, setCount, focus })
 *   focus     an entry id to scroll to and mark (the ntfy push links to #guestbook/<id>)
 *   setCount  shows the number waiting on the tab
 */
export async function guestbookTab(panel, { h, api, showError, onLogin, setCount, focus = null }) {
  panel.replaceChildren(h('p.adm-note', { text: 'Loading the guestbook…' }));
  let data;
  try {
    data = await api('guestbook');
  } catch (err) {
    if (err.login) return onLogin();
    panel.replaceChildren(h('p.adm-error', { text: err.message }));
    return;
  }
  const reload = () => guestbookTab(panel, { h, api, showError, onLogin, setCount, focus: null });
  let { pending, approved } = data;
  let version = data.island.version;
  let state = { lobes: data.island.lobes, spots: Object.fromEntries(approved.filter((e) => e.spot).map((e) => [e.id, e.spot])) };
  let shownApproved = 20;

  const queue = h('div.adm-gqueue');
  const island = h('div.adm-glist');
  const queueHead = h('p.adm-summary');
  const islandHead = h('p.adm-summary');

  const canvas = (cls, paintFn) => {
    const c = h(`canvas.${cls}`, { 'aria-hidden': 'true' });
    requestAnimationFrame(() => paint(c, paintFn));
    return c;
  };
  const thumb = (e, kind) => canvas('adm-gthumb', (g, w, hh) => draw(g, local(model(e.piece), e.choices), w, hh, { facing: e.facing, where: kind || 'land' }));
  const mapOf = (st, spot, pencil) => {
    const info = layout.info(st);
    const dots = Object.values(st.spots).filter((s) => s !== spot).map((s) => s.at);
    const c = h('canvas.adm-gmap', { 'aria-hidden': 'true' });
    requestAnimationFrame(() => drawMap(c, { polys: info.polys, innFoot: info.innFoot, dots, spot: spot?.at, kind: spot?.kind, pencil }));
    return c;
  };
  const words = (e) => [
    h('p.adm-gwho', {}, h('strong', { text: e.name || 'Someone' }), e.place ? ` · ${e.place}` : '',
      e.site ? [' · ', h('a', { href: e.site, rel: 'nofollow noopener', target: '_blank', text: e.site.replace(/^https?:\/\//, '') })] : ''),
    e.message ? h('p.adm-gmsg', { text: e.message }) : null,
    h('p.adm-id', { text: `${model(e.piece)?.name || e.piece} · ${dateOf(e.created)} · #${e.id}` }),
  ];

  function render() {
    setCount(pending.length);
    queueHead.textContent = pending.length ? `${pending.length} waiting` : 'Nothing waiting.';
    queue.replaceChildren(...pending.map(queued));
    islandHead.textContent = `${approved.length} in the book · ${Object.keys(state.spots).length} on the island · ${state.lobes.length} lobe${state.lobes.length === 1 ? '' : 's'}`;
    const newest = approved.map((e, i) => ({ e, no: i + 1 })).reverse();
    island.replaceChildren(...newest.slice(0, shownApproved).map(({ e, no }) => onIsland(e, no)));
    if (newest.length > shownApproved) {
      island.append(h('button.adm-link.adm-more', { type: 'button', text: `Show older (${newest.length - shownApproved} more)`, onclick: () => { shownApproved += 20; render(); } }));
    }
  }

  function queued(e) {
    const status = h('p.adm-status', { role: 'status' });
    const plan = layout.place(state, e);
    const notes = [];
    if (e.want && plan.spot && Math.hypot(plan.spot.at[0] - e.want.at[0], plan.spot.at[1] - e.want.at[1]) > 0.5) notes.push('The spot they were shown while signing is taken now, so it goes to another free spot.');
    if (plan.state.lobes.length > state.lobes.length) notes.push('The island grows a lobe of land.');
    const off = plan.changes.filter((c) => c.id !== e.id && !c.spot).length;
    const moved = plan.changes.filter((c) => c.id !== e.id && c.spot).length;
    if (off) notes.push(`${off === 1 ? 'The oldest guest steps' : `${off} guests step`} off the island (still in the book).`);
    if (moved) notes.push(`${moved} piece${moved === 1 ? '' : 's'} on the shore move${moved === 1 ? 's' : ''} with the new land.`);
    const approve = h('button.adm-btn', { type: 'button', text: 'Approve' });
    const del = h('button.adm-link.adm-danger', { type: 'button', text: 'Delete' });
    const card = h('article.adm-gitem', { 'data-id': String(e.id), id: `gb-${e.id}` },
      h('div.adm-gtop', {}, thumb(e, plan.spot?.kind), h('div.adm-gwords', {}, words(e))),
      h('p.adm-label', { text: plan.spot ? `Where it would stand (${plan.spot.kind === 'water' ? 'afloat' : plan.spot.kind === 'beach' ? 'on the beach' : 'on the island'})` : 'No spot left on the island' }),
      mapOf(plan.state, plan.spot, true),
      notes.length ? h('p.adm-hint', { text: notes.join(' ') }) : null,
      h('div.adm-tactions', {}, del, approve),
      status);
    approve.addEventListener('click', async () => {
      approve.disabled = del.disabled = true;
      status.className = 'adm-status';
      status.textContent = 'Approving…';
      try {
        const r = await api(`guestbook/${e.id}/approve`, { method: 'POST', body: { version, lobes: plan.state.lobes, changes: plan.changes } });
        version = r.version;
        state = plan.state;
        for (const c of plan.changes) for (const a of approved) if (a.id === c.id) a.spot = c.spot;
        pending = pending.filter((x) => x.id !== e.id);
        approved = [...approved, { ...e, spot: plan.spot }];
        render();
        queueHead.textContent += ` · approved #${e.id}`;
      } catch (err) {
        showError(status, err, reload);
        approve.disabled = del.disabled = false;
      }
    });
    del.addEventListener('click', async () => {
      if (!confirm(`Delete the entry from ${e.name || 'someone'}? It can’t be brought back.`)) return;
      approve.disabled = del.disabled = true;
      status.className = 'adm-status';
      status.textContent = 'Deleting…';
      try {
        const r = await api(`guestbook/${e.id}`, { method: 'DELETE' });
        version = r.version;
        pending = pending.filter((x) => x.id !== e.id);
        render();
        queueHead.textContent += ` · deleted #${e.id}`;
      } catch (err) {
        showError(status, err, reload);
        approve.disabled = del.disabled = false;
      }
    });
    return card;
  }

  function onIsland(e, no) {
    const status = h('p.adm-status', { role: 'status' });
    const spot = state.spots[e.id] || null;
    const rm = h('button.adm-link.adm-danger', { type: 'button', text: 'Remove' });
    rm.addEventListener('click', async () => {
      if (!confirm(`Remove No. ${no}, from ${e.name || 'someone'}, from the island and the book? Guests after it move up one number.`)) return;
      rm.disabled = true;
      status.className = 'adm-status';
      status.textContent = 'Removing…';
      try {
        const r = await api(`guestbook/${e.id}`, { method: 'DELETE' });
        version = r.version;
        state = layout.remove(state, e.id);
        approved = approved.filter((x) => x.id !== e.id);
        render();
        islandHead.textContent += ` · removed #${e.id}`;
      } catch (err) {
        showError(status, err, reload);
        rm.disabled = false;
      }
    });
    return h('article.adm-gitem.is-approved', { 'data-id': String(e.id), id: `gb-${e.id}` },
      h('div.adm-gtop', {}, thumb(e, spot?.kind), h('div.adm-gwords', {}, h('p.adm-gno', { text: `No. ${no}${spot ? '' : ' · in the book only'}` }), words(e))),
      h('div.adm-tactions', {}, rm),
      status);
  }

  panel.replaceChildren(
    h('section.adm-card', {}, h('h1', { text: 'Waiting to be inked in' }),
      h('p.adm-hint', { text: 'Approving puts the knick-knack on the island and the words in the book at once. Delete drops an entry for good.' }),
      h('div.adm-bar', {}, queueHead, h('button.adm-link', { type: 'button', text: 'Reload', onclick: reload })),
      queue),
    h('section.adm-card', {}, h('h1', { text: 'On the island' }), islandHead, island),
  );
  render();
  if (focus) {
    const el = document.getElementById(`gb-${focus}`);
    if (el) { el.classList.add('is-focus'); el.scrollIntoView({ block: 'start' }); }
    else queueHead.textContent += ` · #${focus} isn’t waiting any more`;
  }
}
