// Guestbook concept 03: linked, side by side (docs/sections/guestbook.md, phase 2).
// Not a book but a register: every signature is a row, and the island sits beside it. The two are
// linked both ways. Point at a row and a pencil line runs from it to its piece; open a row and the
// camera goes to the piece; tap a piece and its row opens. Chips filter by knick-knack ("every
// windmill"), ringing all of them at once. Desktop: the register on the left, the island on the right.
// Phone: the island on top, the register a sheet that pulls up from the bottom.
// Filling up: annexes. The main island holds the first 50; every 50 after that start a new islet
// chained off it, so the Guestbook becomes a little archipelago that shows its own history.
import { ISLANDS, buildIsland } from '../../../../site/world/geometry.js';
import { startConcept } from '../_shared/concept.js';
import { createSigner } from '../_shared/signer.js';
import { draw } from '../../../../tools/knickbench/turntable.js';
import { local } from '../../../../site/world/knicks/kit.js';
import { ring, drawPiece } from '../_shared/overlay.js';
import { pieceAtTap, spotBox } from '../_shared/pick.js';
import { inPoly, edgeDist, pieceBuild } from '../_shared/island.js';
import { model, TRAY } from '../_shared/demo.js';
import { esc, h, slot } from '../_shared/ui.js';
import './concept.css';

const CHUNK = 50;
// the annexes' places, in the chart's projected units from the Guestbook (and on a phone, portrait)
const ANNEX_AT = [[262, 40], [130, 205], [395, 200], [265, 360]];
const ANNEX_ATP = [[-25, 240], [150, 330], [-10, 470], [160, 560]];
const KIND = { land: 'on the meadow', beach: 'on the beach', water: 'afloat' };
const annexes = []; // { def, free, placed: [] }

/** An annex islet holding a chunk of entries: its def, its slots, its pieces. */
function annex(k, list) {
  const gb = ISLANDS.find((d) => d.id === 'guestbook');
  const r = 74;
  const def = {
    id: `guestbook-${k + 2}`, group: 'guestbook', r, n: 13, seed: 41 + k * 7,
    at: [gb.at[0] + ANNEX_AT[k][0], gb.at[1] + ANNEX_AT[k][1]], atP: [gb.atP[0] + ANNEX_ATP[k][0], gb.atP[1] + ANNEX_ATP[k][1]],
    tiers: [{ s: 1, h: 7, side: 'kraft', top: 'sand' }, { s: 0.8, h: 8, side: 'moss', top: 'meadow' }],
    props: [{ type: 'signpost', tier: 1, at: [r * 0.38, r * 0.3] }],
  };
  const isl = buildIsland(def, 0, 0), sand = isl.tiers[0].poly, meadow = isl.tiers[1].poly;
  const free = { land: [], beach: [], water: [] }, SP = 12;
  const sign = def.props[0].at;
  for (let row = -12; row <= 12; row++) for (let col = -12; col <= 12; col++) {
    const pt = [col * SP + (row % 2 ? SP / 2 : 0), row * SP * 0.87];
    if (Math.hypot(pt[0] - sign[0], pt[1] - sign[1]) < 9) continue;
    if (inPoly(pt, meadow)) { if (edgeDist(pt, meadow) > 5) free.land.push(pt); }
    else if (inPoly(pt, sand) && edgeDist(pt, sand) > 5 && edgeDist(pt, meadow) > 5) free.beach.push(pt);
  }
  for (let i = 0, n = 22; i < n; i++) {
    const a = (i / n) * Math.PI * 2, dir = [Math.cos(a), Math.sin(a)];
    if (dir[0] + dir[1] < -0.35) continue;
    free.water.push([dir[0] * (r + 10), dir[1] * (r + 10)]);
  }
  const z = { land: isl.tiers[1].z0 + isl.tiers[1].h, beach: isl.tiers[0].h, water: 0 };
  const a = { def, free, z, placed: [], k };
  for (const e of list) put(a, e);
  return a;
}
function put(a, e) {
  const where = (model(e.piece).where || ['land']).slice().sort((x, y) => a.free[y].length - a.free[x].length);
  const kind = where.find((w) => a.free[w].length);
  if (!kind) return null;
  const at = a.free[kind].shift();
  a.placed.push({ entry: e, kind, at });
  a.def.props.push({ type: 'knick', tier: kind === 'land' ? 1 : 0, at, water: kind === 'water', build: pieceBuild(e) });
  return { kind, at, z: a.z[kind] };
}

startConcept({
  id: '03-side-by-side', name: 'Linked, side by side', grow: false,
  select: (entries) => entries.slice(0, CHUNK),
  panelNote: `The main island holds the first ${CHUNK}; each ${CHUNK} after that start an annex.`,
  defs({ entries }) {
    const gbIdx = ISLANDS.findIndex((d) => d.id === 'guestbook');
    for (let k = 0; (k + 1) * CHUNK < entries.length && k < ANNEX_AT.length; k++) {
      const a = annex(k, entries.slice((k + 1) * CHUNK, (k + 2) * CHUNK));
      annexes.push(a);
      ISLANDS.splice(gbIdx + 1 + k, 0, a.def);
    }
  },
  setup,
});

function setup(ctx) {
  const { W } = ctx;
  for (const a of annexes) for (const p of a.placed) ctx.placeAt(p.entry.no, p.kind);
  const all = () => W.islands('guestbook');
  /** An entry's piece in the world: { prop, isl } (main island or an annex). */
  const find = (no) => { for (const { isl } of all()) { const p = isl.props.find((q) => q.entry === no); if (p) return { p, isl }; } return null; };
  const annexOf = (no) => (no > CHUNK ? Math.ceil(no / CHUNK) - 1 : 0); // 0 = the main island

  // ---------- the register ----------
  const reg = h(`<aside class="c3-reg" aria-label="The guestbook register" hidden>
    <div class="c3-grab" aria-hidden="true"></div>
    <header class="c3-head">
      <p class="gb-kicker">The register</p>
      ${slot('One or two lines: the invitation to sign')}
      <div class="c3-headrow"><span class="c3-total"></span><button type="button" class="gb-sign">Sign the guestbook</button><button type="button" class="c3-x" aria-label="Back to the sea">×</button></div>
      <div class="c3-chips" role="toolbar" aria-label="Show one kind of knick-knack"></div>
    </header>
    <ol class="c3-rows"></ol>
  </aside>`);
  document.body.append(reg);
  const rows = reg.querySelector('.c3-rows'), chips = reg.querySelector('.c3-chips');
  let filter = null, hot = null, open = null, signer = null, draftSpot = null;

  const counts = {};
  for (const e of ctx.entries) counts[e.piece] = (counts[e.piece] || 0) + 1;
  chips.innerHTML = `<button type="button" class="c3-chip" data-p="" aria-pressed="true">All</button>` +
    TRAY.filter((m) => counts[m.id]).map((m) => `<button type="button" class="c3-chip" data-p="${m.id}" aria-pressed="false"><canvas aria-hidden="true"></canvas>${esc(m.name.replace(/^The /, ''))} <small>${counts[m.id]}</small></button>`).join('');
  requestAnimationFrame(() => chips.querySelectorAll('.c3-chip canvas').forEach((c) => {
    const m = model(c.parentElement.dataset.p), dpr = Math.min(2, devicePixelRatio || 1), w = c.offsetWidth, hh = c.offsetHeight;
    c.width = w * dpr; c.height = hh * dpr;
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(g, local(m, {}), w, hh, { facing: 0.35, ground: false, dev: W.isDev() });
  }));

  function rowHtml(e, mine = false) {
    const where = ctx.whereOf(e.no), k = annexOf(e.no);
    return `<li class="c3-row${mine ? ' gb-pencil' : ''}" data-no="${e.no}" data-p="${e.piece}">
      <button type="button" class="c3-rowbtn" aria-expanded="false">
        <span class="c3-no">${e.no}</span>
        <span class="c3-who"><b>${esc(e.name)}</b><small>${[e.place && esc(e.place), esc(e.date)].filter(Boolean).join(' · ')}</small></span>
        <span class="c3-what">${esc(model(e.piece).name.replace(/^The /, ''))}<small>${k ? `annex ${k + 1}` : ''} ${KIND[where] || ''}</small></span>
      </button>
      <div class="c3-more" hidden>
        ${e.slot ? slot(e.slot) : `<p class="gb-msg">${esc(e.message)}</p>`}
        ${e.site ? `<p class="c3-site"><a href="https://${esc(e.site)}" rel="nofollow ugc noopener" target="_blank">${esc(e.site)}</a></p>` : ''}
        ${mine ? '<p class="c3-wait">Waiting for Ben to ink it in</p>' : ''}
      </div>
    </li>`;
  }
  function renderRows() {
    const list = ctx.entries.slice().reverse(); // newest first, like a register's last page
    rows.innerHTML = (ctx.pending ? rowHtml(ctx.pending, true) : '') + list.map((e) => rowHtml(e)).join('') +
      (ctx.entries.length ? '' : '<li class="c3-empty">No one has signed yet.</li>');
    reg.querySelector('.c3-total').textContent = `${ctx.entries.length} ${ctx.entries.length === 1 ? 'signature' : 'signatures'}${annexes.length ? ` · ${annexes.length + 1} islands` : ''}`;
    applyFilter();
  }
  function applyFilter() {
    rows.querySelectorAll('.c3-row').forEach((r) => { r.hidden = !!filter && r.dataset.p !== filter; });
    chips.querySelectorAll('.c3-chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.p === (filter || ''))));
    W.wake();
  }
  function openRow(no, { scroll = true, fly = true } = {}) {
    const r = rows.querySelector(`[data-no="${no}"]`);
    if (!r) return;
    if (open && open !== r) { open.classList.remove('open'); open.querySelector('.c3-more').hidden = true; open.querySelector('.c3-rowbtn').setAttribute('aria-expanded', 'false'); }
    const on = open !== r || !r.classList.contains('open');
    r.classList.toggle('open', on);
    r.querySelector('.c3-more').hidden = !on;
    r.querySelector('.c3-rowbtn').setAttribute('aria-expanded', String(on));
    open = on ? r : null;
    if (on && scroll) r.scrollIntoView({ block: 'nearest', behavior: W.reduced() ? 'auto' : 'smooth' });
    if (on && fly && W.phone() && snap === 2) setSnap(1); // leave room to see the piece
    if (on && fly) { const f = find(no); if (f) W.frame(spotBox(f.p.base, 55), { area: islandArea(), fill: 0.7, zmax: 2.6, dur: 900 }); }
    W.wake();
  }
  renderRows();

  rows.addEventListener('click', (e) => { const r = e.target.closest('.c3-rowbtn'); if (r) openRow(+r.parentElement.dataset.no); });
  rows.addEventListener('pointerover', (e) => { const r = e.target.closest('.c3-row'); hot = r ? +r.dataset.no : null; W.wake(); });
  rows.addEventListener('pointerleave', () => { hot = null; W.wake(); });
  rows.addEventListener('focusin', (e) => { const r = e.target.closest('.c3-row'); hot = r ? +r.dataset.no : null; W.wake(); });
  chips.addEventListener('click', (e) => {
    const c = e.target.closest('.c3-chip');
    if (!c) return;
    filter = c.dataset.p || null;
    applyFilter();
    W.frame(W.groupBox('guestbook'), { area: islandArea(), fill: 0.88, zmax: 2, dur: 900 });
  });
  reg.querySelector('.c3-x').addEventListener('click', () => W.up());
  reg.querySelector('.gb-sign').addEventListener('click', () => startSigning());

  // the phone's sheet: drag the grab bar between three heights
  const SNAPS = [0.3, 0.56, 0.86];
  let snap = 1;
  const setSnap = (i) => { snap = Math.max(0, Math.min(2, i)); reg.style.setProperty('--c3-h', `${SNAPS[snap] * 100}dvh`); if (W.selected() === 'guestbook') W.frame(W.groupBox('guestbook'), { area: islandArea(), fill: 0.9, zmax: 2, dur: 600 }); };
  {
    const grab = reg.querySelector('.c3-grab');
    let y0 = null;
    grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointerup', (e) => { if (y0 == null) return; const dy = e.clientY - y0; y0 = null; setSnap(Math.abs(dy) < 8 ? (snap + 1) % 3 : snap + (dy < 0 ? 1 : -1)); });
  }
  setSnap(1);

  const islandArea = () => {
    const [vw, vh] = W.size();
    if (W.phone()) { const top = vh * (1 - SNAPS[snap]); return { w: vw, h: top - 70, cx: vw / 2, cy: (top + 40) / 2 + 10 }; }
    const left = reg.offsetWidth + 24;
    return { w: vw - left - 30, h: vh - 120, cx: left + (vw - left) / 2, cy: vh / 2 + 10 };
  };

  // ---------- the overlay: rings, the hovered row's pencil line, the draft ----------
  ctx.overlay.add((c) => {
    if (W.selected() !== 'guestbook' || signer) return;
    const want = new Set();
    if (filter) for (const e of ctx.entries) if (e.piece === filter) want.add(e.no);
    if (open) want.add(+open.dataset.no);
    for (const no of want) { const f = find(no); if (f) ring(c, [f.p.base[0], f.p.base[1], f.p.base[2] + 0.2], 7, { width: no === +open?.dataset.no ? 2.5 : 1.6, dash: no === +open?.dataset.no ? null : [4, 3], group: f.isl }); }
    if (hot != null && !W.phone()) {
      const f = find(hot), r = rows.querySelector(`[data-no="${hot}"]`);
      if (!f || !r) return;
      const box = r.getBoundingClientRect(), [x, y] = W.toScreen([f.p.base[0], f.p.base[1], f.p.base[2] + (f.p.top - f.p.base[2]) * 0.5], f.isl, { paper: !W.isDev() });
      const x0 = box.right + 4, y0 = box.top + box.height / 2;
      if (y0 < reg.getBoundingClientRect().top || y0 > innerHeight) return;
      c.save();
      c.strokeStyle = W.isDev() ? '#f5a84e' : 'rgba(75, 71, 65, 0.75)'; c.lineWidth = 1.2; c.setLineDash([2, 3]);
      c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + 120, y0, x - 120, y, x, y); c.stroke();
      c.setLineDash([]); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x0, y0, 2.5, 0, Math.PI * 2); c.fill();
      c.restore();
      ring(c, [f.p.base[0], f.p.base[1], f.p.base[2] + 0.2], 7, { width: 2, group: f.isl, color: '#4b4741' });
    }
  });
  ctx.overlay.add((c) => {
    if (!draftSpot || W.selected() !== 'guestbook') return;
    drawPiece(c, draftSpot.e, draftSpot.at, { group: draftSpot.isl });
    ring(c, draftSpot.at, 9, { color: '#4b4741', width: 1, dash: [2, 4], group: draftSpot.isl });
  });
  // the pending ghost: on the newest annex if it has one (the shared layer draws the main island's)
  const ghostHome = () => {
    const a = annexes.at(-1);
    if (!a || !ctx.pending) return null;
    return a;
  };
  if (annexes.length && ctx.pending) {
    const a = ghostHome(), s = put(a, { ...ctx.pending, no: -1 }) && a.placed.pop();
    a.def.props.pop();
    if (s) { ctx.pending.annex = a.k; ctx.pending.at = s.at; ctx.pending.z = a.z[s.kind]; ctx.pending.kind = s.kind; }
    ctx.ghost.show = false;
    ctx.overlay.add((c) => {
      if (!ctx.pending || W.selected() !== 'guestbook') return;
      const isl = all().find((i) => i.isl.id === a.def.id)?.isl;
      if (isl) drawPiece(c, ctx.pending, [isl.center[0] + ctx.pending.at[0], isl.center[1] + ctx.pending.at[1], ctx.pending.z], { group: isl });
    });
  }

  W.onTap((sx, sy) => {
    if (W.selected() !== 'guestbook' || signer) return false;
    for (const { isl } of all()) {
      const p = pieceAtTap({ W: { ...W, island: () => ({ isl }), toScreen: (q, g, o) => W.toScreen(q, isl, o) } }, sx, sy);
      if (p) { if (filter && p.entry && ctx.entries[p.entry - 1]?.piece !== filter) { filter = null; applyFilter(); } openRow(p.entry, { fly: false }); if (W.phone() && snap === 0) setSnap(1); return true; }
    }
    return false;
  });

  W.own('guestbook', {
    enter({ dur }) {
      reg.hidden = false;
      reg.classList.add('on');
      if (!W.reduced()) reg.animate(W.phone() ? [{ transform: 'translateY(100%)' }, { transform: 'none' }] : [{ transform: 'translateX(-105%)' }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.22, 0.61, 0.25, 1)' });
      W.frame(W.groupBox('guestbook'), { area: islandArea(), fill: 0.9, zmax: 2, dur });
    },
    leave() {
      reg.classList.remove('on'); reg.hidden = true; hot = null;
      if (signer) { signer.el.remove(); signer = null; draftSpot = null; }
    },
  });

  // ---------- signing: the signer takes the register's place ----------
  function startSigning() {
    reg.classList.add('c3-signing');
    if (W.phone()) setSnap(2);
    signer = createSigner({
      no: ctx.entries.length + 1,
      onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
      onStep: (step, d) => {
        reg.classList.toggle('c3-placing', step === 'place');
        if (step === 'place') {
          if (W.phone()) setSnap(0);
          const a = annexes.at(-1);
          let spot;
          if (a) { const s = put(a, { ...d, no: -1 }); a.placed.pop(); a.def.props.pop(); if (s) a.free[s.kind].unshift(s.at); const isl = all().find((i) => i.isl.id === a.def.id).isl; spot = s && { isl, kind: s.kind, rel: s.at, at: [isl.center[0] + s.at[0], isl.center[1] + s.at[1], s.z] }; }
          else { const s = ctx.spotFor(d.piece); spot = s && { isl: W.island('guestbook').isl, kind: s.kind, at: s.at }; }
          if (!spot) return W.toast('The island is full');
          draftSpot = { ...spot, e: { ...d } };
          ctx.ghost.show = false;
          W.frame(spotBox(spot.at, 60), { area: islandArea(), fill: 0.8, zmax: 2.6, dur: 1000 });
        } else if (draftSpot) { draftSpot = null; ctx.ghost.show = !annexes.length; if (W.phone()) setSnap(2); }
      },
      onCancel: () => endSigning(),
      onDone: (e) => {
        const s = draftSpot, c = W.island('guestbook').isl.center;
        ctx.setPending({ ...e, no: ctx.entries.length + 1, kind: s.kind, at: s.rel || [s.at[0] - c[0], s.at[1] - c[1]], z: s.at[2] });
        endSigning();
        if (annexes.length) location.reload(); // the annex's ghost layer is set up at boot: simplest to start again
        renderRows();
        openRow(ctx.pending.no, { fly: false });
        W.toast('Signed, in pencil for now (a prototype: nothing is saved)');
      },
    });
    reg.append(signer.el);
  }
  function endSigning() {
    reg.classList.remove('c3-signing', 'c3-placing');
    signer?.el.remove(); signer = null; draftSpot = null; ctx.ghost.show = !annexes.length;
    if (W.phone()) setSnap(1);
    W.frame(W.groupBox('guestbook'), { area: islandArea(), fill: 0.9, zmax: 2, dur: 900 });
  }
}
