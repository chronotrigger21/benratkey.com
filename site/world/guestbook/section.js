// The Guestbook section in the world (loaded after the first frame): the context the front desk and
// the lobby share, the paper odometer by the inn's door, the pencil ghost of this browser's pending
// entry, and "yours" (an approved entry, rung once on the next visit). Ported from the concepts'
// shared layer (sketches/sections/guestbook/_shared/concept.js), without the prototype's panel.
import './gb.css';
import { overlay, drawPiece, ring } from './overlay.js';
import { lobbyRoom } from './lobby-room.js';
import { signing } from './data.js';
import { spotFor, whereOf } from './index.js';

export function createSection(W, S) {
  const { entries, layout } = S;
  const info = layout.info(S.state);
  const where = new Map(S.placed.map((p) => [p.entry.no, p.kind]));
  const sign = signing({ demo: S.demo });
  const ctx = {
    W, entries, copy: S.copy,
    isl: { placed: S.placed, polys: info.polys, innFoot: info.innFoot, innAnchor: info.innAnchor },
    whereOf: (no) => where.get(no) || (ctx.pending && no === ctx.pending.no ? ctx.pending.kind : null) || whereOf(entries[no - 1]?.piece)[0],
    pending: null,
    opened: sign.opened,
    submit: async (e) => {
      if (S.demo) { W.toast('A demo: nothing is sent'); return; }
      await sign.submit(e);
    },
  };

  // ---------- this browser's own entry: pencil until Ben approves it ----------
  const ghostOf = (m) => {
    const s = spotFor(m.piece, m.id || 1e9, m.want);
    return s ? { ...m, no: entries.length + 1, kind: s.kind, at: s.at, z: s.z, pending: true } : null;
  };
  ctx.pending = S.mine ? ghostOf(S.mine) : null;
  ctx.setPending = (e) => {
    ctx.pending = e;
    odo.set(entries.length + (e ? 1 : 0));
  };
  /** Where a new piece would stand: a world point. */
  ctx.spotFor = (piece) => {
    const s = spotFor(piece);
    return s && { kind: s.kind, at: ctx.world([s.at[0], s.at[1], s.z]) };
  };

  const center = () => W.island('guestbook').isl.center;
  ctx.world = ([x, y, z]) => [center()[0] + x, center()[1] + y, z];
  ctx.piece = (no) => W.island('guestbook')?.isl.props.find((p) => p.entry === no);
  ctx.overlay = overlay(W);
  ctx.ghost = { show: true };
  ctx.overlay.add((c) => {
    if (!ctx.pending || !ctx.ghost.show || W.selected() !== 'guestbook') return;
    drawPiece(c, ctx.pending, ctx.world([ctx.pending.at[0], ctx.pending.at[1], ctx.pending.z]));
  });
  const odo = odometer(entries.length + (ctx.pending ? 1 : 0));
  ctx.odometer = odo;
  ctx.overlay.add(() => { odo.place(W, ctx.world(info.innAnchor('odometer')), W.selected() === 'guestbook'); });

  // "yours": an entry approved since this browser signed it, rung the first time the island shows
  let yours = S.yours, shown = false;
  ctx.overlay.add((c) => {
    if (yours == null || W.selected() !== 'guestbook') return;
    const p = ctx.piece(yours);
    if (!p) return;
    if (!shown) { shown = true; W.toast('Your knick-knack is on the island'); setTimeout(() => { yours = null; W.wake(); }, 9000); }
    ring(c, [p.base[0], p.base[1], p.base[2] + 0.2], 9, { width: 2.5 });
  });

  const { book } = lobbyRoom(ctx);
  if (S.offline) book.el.classList.add('gl-offline');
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
      const show = on && W.zoom() > 0.9;
      el.classList.toggle('on', show);
      if (!show) return;
      const [x, y] = W.toScreen(at, 'guestbook', { paper: !W.isDev() });
      el.style.setProperty('transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    },
  };
}
