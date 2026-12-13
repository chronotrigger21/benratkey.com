// Guestbook concept 06: the dollhouse inn (docs/sections/guestbook.md, phase 2).
// The inn is a dollhouse. Land on the island and the camera comes to the inn; its roof lifts off and
// floats above (drawn in the overlay while the world rebuilds the inn open-fronted), and you look
// into six guest rooms: the six newest guests are staying, their knick-knacks in their rooms, a tag
// on each door. Tap a room to read its guest; the register (a book) holds everyone. Sign and you
// check in: you take the room of the guest who's stayed longest, and they check out. Their piece
// walks out of the door to its spot on the island, and the camera follows. Filling up: the rooms are
// a queue, the island grows behind it (the bench's rule).
import { ISLANDS } from '../../../../site/world/geometry.js';
import { instance, FRONT, defaults } from '../../../../site/world/knicks/kit.js';
import { startConcept } from '../_shared/concept.js';
import { createBook } from '../_shared/book.js';
import { createSigner } from '../_shared/signer.js';
import { ring, drawPiece, drawMeshes } from '../_shared/overlay.js';
import { pieceAtTap, spotBox } from '../_shared/pick.js';
import { pieceBuild } from '../_shared/island.js';

const INN_FACING = 0.05; // the open front faces you (the other inns stand three-quarter on)
import { model } from '../_shared/demo.js';
import DOLL, { parts, ROOMS, DESK, H, RISE } from './dollhouse.js';
import { esc, h, slot } from '../_shared/ui.js';
import './concept.css';

const N_ROOMS = ROOMS.length;
let pendingStored = null;
try { pendingStored = JSON.parse(localStorage.getItem('gb-pending') || 'null'); } catch { pendingStored = null; }
const roomsFrom = (entries) => entries.slice(Math.max(0, entries.length - (pendingStored ? N_ROOMS - 1 : N_ROOMS)));

const ctx0 = startConcept({
  id: '06-dollhouse', name: 'The dollhouse inn', grow: true,
  select: (entries) => entries.slice(0, Math.max(0, entries.length - (pendingStored ? N_ROOMS - 1 : N_ROOMS))),
  panelNote: `The ${N_ROOMS} newest guests are staying in the inn; everyone before them stands on the island.`,
  inn: DOLL, innFacing: INN_FACING,
  setup,
});

// the inn becomes the dollhouse (its build reads `doll.open` each time the world builds)
const doll = { open: false, rooms: roomsFrom(ctx0.entries) };
{
  const def = ISLANDS.find((d) => d.id === 'guestbook');
  const inn = def.props.find((p) => p.type === 'inn' || p.type === 'house');
  const o = { ...defaults(DOLL) };
  Object.assign(inn, { type: 'inn', build: (X, Y, Z) => {
    const b = instance(DOLL, { ...o, open: doll.open ? 'yes' : 'no' }, X, Y, Z, INN_FACING);
    if (!doll.open) return b;
    const guests = doll.rooms.map((e, i) => e && instance(model(e.piece), e.choices, ...toWorldAt([X, Y, Z], ROOMS[i]), e.facing)).filter(Boolean);
    return { ...b, meshes: [...b.meshes, ...guests.flatMap((g) => g.meshes)], lamps: [...b.lamps, ...guests.flatMap((g) => g.lamps)] };
  } });
}
/** A point in the dollhouse's own space -> the world, for an inn standing at base. */
function toWorldAt(base, p) {
  const a = INN_FACING + FRONT, c = Math.cos(a), s = Math.sin(a);
  return [base[0] + p[0] * c - p[1] * s, base[1] + p[0] * s + p[1] * c, base[2] + p[2]];
}

function setup(ctx) {
  const { W } = ctx;
  ctx.ghost.show = false; // the visitor's pencil ghost lives in a room here, not on the meadow
  const inn = () => W.island('guestbook').isl.props.find((p) => p.type === 'inn');
  const roomAt = (i) => toWorldAt(inn().base, ROOMS[i]);
  const roofMeshes = () => instance({ build: (k, o) => ({ meshes: parts(k, o).roof }) }, defaults(DOLL), ...inn().base, INN_FACING).meshes;
  if (ctx.pending) doll.rooms.push(ctx.pending);
  let roof = null; // { t0, from, to } the overlay's roof: 0 = on, 1 = lifted
  let signer = null, draftSpot = null, walker = null, card = null;

  // ---------- the roof ----------
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const roofK = () => { if (!roof) return null; const k = Math.min(1, (performance.now() - roof.t0) / roof.dur); return roof.from + (roof.to - roof.from) * ease(k); };
  ctx.overlay.add((c, t) => {
    if (!roof) return false;
    const k = W.reduced() ? roof.to : roofK();
    if (k <= 0.001 && roof.to === 0) return false;
    const back = toWorldAt([0, 0, 0], [-1, 0, 0]); // drift toward the inn's back
    const float = W.still() ? 0 : Math.sin(t * 1.3) * 0.8 * k;
    drawMeshes(c, roofMeshes(), { offset: [back[0] * 10 * k, back[1] * 10 * k, (RISE + 16) * k + float], alpha: 1 - 0.55 * k });
    return !W.reduced() && performance.now() - roof.t0 < roof.dur + 50 || !W.still();
  });
  async function lift() {
    if (doll.open) return;
    roof = { t0: performance.now(), dur: 1, from: 0, to: 0 }; // drawn in place while the world loses its roof
    doll.open = true;
    W.rebuild();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    roof = { t0: performance.now(), dur: 1300, from: 0, to: 1 };
    W.wake();
    await new Promise((r) => setTimeout(r, W.reduced() ? 0 : 1300));
    tags.hidden = false; bar.hidden = false;
  }
  async function shut() {
    if (!doll.open) return;
    tags.hidden = true; bar.hidden = true; closeCard();
    roof = { t0: performance.now(), dur: 900, from: roofK() ?? 1, to: 0 };
    W.wake();
    await new Promise((r) => setTimeout(r, W.reduced() ? 0 : 900));
    doll.open = false; W.rebuild(); roof = null;
  }

  // ---------- the door tags and a guest's card ----------
  const tags = h(`<div class="c6-tags" hidden></div>`);
  const bar = h(`<div class="c6-bar" hidden><button type="button" class="c6-reg">The register</button><button type="button" class="gb-sign c6-check">Check in (sign)</button><button type="button" class="c6-x" aria-label="Back to the sea">×</button></div>`);
  document.body.append(tags, bar);
  function renderTags() {
    tags.innerHTML = doll.rooms.map((e, i) => e ? `<button type="button" class="c6-tag${e === ctx.pending ? ' gb-pencil' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(e.name.split(' ')[0])}</button>` : '').join('');
  }
  renderTags();
  ctx.overlay.add(() => {
    if (tags.hidden) return;
    tags.querySelectorAll('.c6-tag').forEach((b) => {
      const p = roomAt(+b.dataset.i), [x, y] = W.toScreen([p[0] - 6, p[1], p[2] + 12.5], 'guestbook', { paper: !W.isDev() }); // up by the room's back wall
      b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    if (card) { const p = roomAt(card.i), [x, y] = W.toScreen([p[0], p[1], p[2] + 4], 'guestbook', { paper: !W.isDev() }); card.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
  });
  function openCard(i) {
    closeCard();
    const e = doll.rooms[i];
    const el = h(`<article class="c6-card${e === ctx.pending ? ' gb-pencil' : ''}" role="dialog" aria-label="Room ${i + 1}">
      <header><span>Room ${i + 1} · No. ${e.no}</span><button type="button" class="c6-cx" aria-label="Close">×</button></header>
      <h3 class="gb-name">${e.site ? `<a href="https://${esc(e.site)}" rel="nofollow ugc noopener" target="_blank">${esc(e.name)}</a>` : esc(e.name)}</h3>
      <p class="gb-meta">${[e.place && `from ${esc(e.place)}`, esc(e.date)].filter(Boolean).join(' · ')}</p>
      ${e.slot ? slot(e.slot, 'gb-msg') : `<p class="gb-msg">${esc(e.message)}</p>`}
      <footer>${e === ctx.pending ? 'Waiting for Ben to ink it in' : i === oldest() ? 'Checks out when the next guest arrives' : 'Staying'}</footer>
    </article>`);
    document.body.append(el);
    el.querySelector('.c6-cx').addEventListener('click', closeCard);
    card = { el, i };
    W.wake();
  }
  function closeCard() { card?.el.remove(); card = null; }
  tags.addEventListener('click', (e) => { const b = e.target.closest('.c6-tag'); if (b) openCard(+b.dataset.i); });

  // ---------- the register: everyone, in a book ----------
  const sheet = h(`<div class="c6-sheet" hidden><button type="button" class="c6-sx">Close the register</button></div>`);
  document.body.append(sheet);
  const book = createBook({ entries: ctx.entries, whereOf: (no) => (doll.rooms.some((e) => e?.no === no) ? null : ctx.whereOf(no)), onSign: () => { sheet.hidden = true; startSigning(); } });
  sheet.prepend(book.el);
  if (ctx.pending) book.setPending(ctx.pending);
  bar.querySelector('.c6-reg').addEventListener('click', () => { sheet.hidden = false; book.refresh(); });
  sheet.querySelector('.c6-sx').addEventListener('click', () => { sheet.hidden = true; });
  bar.querySelector('.c6-check').addEventListener('click', () => startSigning());
  bar.querySelector('.c6-x').addEventListener('click', () => W.up());
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (card) { e.stopPropagation(); closeCard(); } else if (!sheet.hidden) { e.stopPropagation(); sheet.hidden = true; } } }, true);

  W.onTap((sx, sy) => {
    if (W.selected() !== 'guestbook' || signer || walker) return false;
    const p = pieceAtTap(ctx, sx, sy);
    if (!p) return false;
    sheet.hidden = false; book.showEntry(p.entry, { instant: true });
    return true;
  });
  ctx.overlay.add((c) => { // the visitor's own piece, in pencil, in their room
    if (!ctx.pending || !doll.open || W.selected() !== 'guestbook') return;
    const i = doll.rooms.indexOf(ctx.pending);
    if (i >= 0) drawPiece(c, ctx.pending, roomAt(i));
  });
  ctx.overlay.add((c) => {
    if (!draftSpot || W.selected() !== 'guestbook') return;
    drawPiece(c, draftSpot.e, draftSpot.at);
  });

  const frameInn = (dur) => {
    const b = inn().base, [vw, vh] = W.size();
    return W.frame(spotBox([b[0], b[1], b[2] + 12], 50), { area: W.phone() ? { w: vw, h: vh * 0.55, cx: vw / 2, cy: vh * 0.42 } : { w: vw * 0.8, h: vh * 0.72, cx: vw / 2, cy: vh * 0.47 }, fill: 0.95, zmax: 3, dur });
  };
  W.own('guestbook', {
    async enter({ dur }) {
      await frameInn(dur);
      if (W.selected() === 'guestbook') lift();
    },
    leave() {
      sheet.hidden = true; closeCard();
      if (signer) { signer.el.remove(); signer = null; draftSpot = null; }
      shut();
    },
  });

  // ---------- checking in ----------
  function startSigning() {
    if (signer) return;
    closeCard(); bar.hidden = true;
    signer = createSigner({
      no: ctx.entries.length + 1,
      prompts: { place: 'One line: what checking in means (Ben reads it, then it’s inked in)' },
      onDraft: (d) => { if (draftSpot) draftSpot.e = { ...d }; W.wake(); },
      onStep: (step, d) => {
        signer?.el.classList.toggle('c6-placing', step === 'place'); // (the first step renders before createSigner returns)
        if (step === 'place') {
          const oi = oldest();
          draftSpot = { e: { ...d }, at: roomAt(oi) };
          const p = signer.el.querySelector('.gb-place p');
          const out = doll.rooms[oi];
          if (p) p.textContent = out ? `You take Room ${oi + 1}. ${out.name} has stayed longest and checks out: their ${model(out.piece).name.replace(/^The /, '').toLowerCase()} moves out to the island.` : `You take Room ${oi + 1}.`;
          const [vw, vh] = W.size(), r = roomAt(oi);
          W.frame(spotBox([r[0], r[1], r[2] + 4], 30), { area: { w: vw, h: vh * 0.5, cx: vw / 2, cy: vh * 0.3 }, fill: 0.8, zmax: 3.2, dur: 900 });
        } else draftSpot = null;
      },
      onCancel: () => endSigning(),
      onDone: (e) => checkIn(e),
    });
    signer.el.classList.add('c6-signer');
    document.body.append(signer.el);
  }
  function endSigning() {
    signer?.el.remove(); signer = null; draftSpot = null;
    bar.hidden = !doll.open;
    frameInn(900);
  }
  /** The room whose guest has stayed longest (or an empty one). The visitor's own never counts. */
  function oldest() {
    let best = -1;
    for (let i = 0; i < N_ROOMS; i++) { const e = doll.rooms[i]; if (!e) return i; if (e !== ctx.pending && (best < 0 || e.no < doll.rooms[best].no)) best = i; }
    return Math.max(0, best);
  }
  async function checkIn(e) {
    const oi = oldest(), out = doll.rooms[oi], spot = out && out !== ctx.pending && ctx.spotFor(out.piece);
    const no = ctx.entries.length + 1;
    ctx.setPending({ ...e, no, kind: 'land', at: [0, 0], z: 0 });
    book.setPending(ctx.pending);
    signer.el.remove(); signer = null; draftSpot = null;
    doll.rooms[oi] = ctx.pending; // you take their room
    renderTags();
    if (out && spot) {
      // they leave the inn (rebuilt without them), walk out of the door to their spot, and stay there
      W.rebuild();
      const from = roomAt(oi), door = toWorldAt(inn().base, DOLL.anchors.door);
      const path = [from, [door[0], door[1], door[2] - 4], spot.at];
      const dur = W.reduced() ? 0 : 2600, t0 = performance.now();
      walker = { e: out, path, t0, dur };
      const rm = ctx.overlay.add((c) => {
        const k = dur ? Math.min(1, (performance.now() - t0) / dur) : 1;
        const seg = k < 0.35 ? [path[0], path[1], k / 0.35] : [path[1], path[2], (k - 0.35) / 0.65];
        const q = seg[0].map((v, j) => v + (seg[1][j] - v) * ease(seg[2]));
        const hop = Math.abs(Math.sin(k * Math.PI * 7)) * 1.2 * (1 - k);
        drawMeshes(c, instance(model(out.piece), out.choices, q[0], q[1], q[2] + hop, out.facing).meshes);
        return k < 1;
      });
      W.frame(spotBox(spot.at, 50), { area: 'full', fill: 0.7, zmax: 2.4, dur: dur || 0 });
      await new Promise((r) => setTimeout(r, dur));
      // they stand on the island now
      const def = ISLANDS.find((d) => d.id === 'guestbook'), c = W.island('guestbook').isl.center;
      def.props.push({ type: 'knick', tier: spot.kind === 'land' ? 1 : 0, at: [spot.at[0] - c[0], spot.at[1] - c[1]], water: spot.kind === 'water', build: pieceBuild(out) });
      ctx.placeAt(out.no, spot.kind);
      W.rebuild();
      rm(); walker = null;
      W.toast(`${out.name} checked out; their piece stands on the island now`);
      await new Promise((r) => setTimeout(r, W.reduced() ? 0 : 900));
    } else W.rebuild();
    await frameInn(1000);
    bar.hidden = false;
    W.toast('Checked in, in pencil for now (a prototype: nothing is saved)');
  }
}
