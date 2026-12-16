// Guestbook concept 10: the lobby and the book (docs/sections/guestbook.md), the mix Ben asked for
// after round 2: 08's paper lobby (lobby.js, the room drawn with the world's kit), 09's thick book
// (dark cloth, brass corners, month tabs, entries running on, each with its printed map) and 08's
// paper tag on the bell. Go in and the book lies closed on the desk; tap it and it lifts off the
// desk to the middle of the room, still closed, then opens. The island grows lobes up to 160 guests,
// then shows only the newest 160 (the cap); the book holds everyone.
import { startConcept } from '../_shared/concept.js';
import { frontDesk, ledgerFor } from '../_shared/frontdesk.js';
import { h } from '../_shared/ui.js';
import { KIT, FRONT } from '../../../../site/world/knicks/kit.js';
import { meshFaces } from '../../../../site/world/build.js';
import { proj } from '../../../../site/world/iso.js';
import { faceFill, MATS, mix } from '../../../../site/world/palette.js';
import { MOSS } from '../../../../site/world/devpal.js';
import { build } from './lobby.js';
import './concept.css';

const FACING = 0.32; // a little from the right: the back wall, the fire wall, the stair
const LAMP = '#f0a24a', FLICKER = '#f7c46d';

export const CAP = 160; // lobes until the island holds this many; past it, only the newest stand outside

startConcept({
  id: '10-lobby-and-book', name: 'The lobby and the book', growth: 'lobes', max: CAP, innDefault: '03-timber',
  fills: [0, 8, 40, 120, 160, 250], fillDefault: 40,
  round: [['08-paper-lobby', 'The paper lobby'], ['09-up-close', 'The book up close'], ['10-lobby-and-book', 'The lobby and the book']],
  panelNote: `The island grows lobes as it fills, up to ${CAP} guests; past that, the newest ${CAP} stand outside and the rest are in the book.`,
  setup,
});

/** The lobby in world space (turned to FACING), with its anchors turned the same way. */
function lobby(book) {
  const out = build(KIT, { book });
  const c = Math.cos(FACING + FRONT), s = Math.sin(FACING + FRONT);
  const turn = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
  const depth = (m) => { let d = 0, n = 0; for (const f of m.faces) for (const p of f.p) { d += p[0] + p[1] + p[2]; n++; } return d / n + (m.bias || 0); };
  const meshes = out.meshes.flat(Infinity).filter(Boolean).map((m) => ({ ...m, faces: m.faces.map((f) => ({ ...f, p: f.p.map(turn) })) }));
  meshes.sort((a, b) => depth(a) - depth(b));
  const anchors = {};
  for (const [k, v] of Object.entries(out.anchors)) anchors[k] = Array.isArray(v[0]) ? v.map(turn) : turn(v);
  return { meshes, lamps: out.lamps.map(turn), anchors };
}

/** Paint the lobby: the world's face colours, lamplit; dev mode draws it in night moss. */
function drawRoom(cv, scene, dev, focus) {
  const w = cv.offsetWidth, hh = cv.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // fit: the whole room in view, as big as it goes
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const m of scene.meshes) for (const f of m.faces) for (const p of f.p) { const [X, Y] = proj(...p); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  const phone = w < 640;
  // a phone crops the room's sides and centres on the desk
  const s = Math.min(w / (x1 - x0), (hh * (phone ? 0.62 : 0.94)) / (y1 - y0)) * (phone ? 1.7 : 1);
  const fx = phone && focus ? proj(...focus)[0] : (x0 + x1) / 2;
  const ox = w / 2 - fx * s, oy = (phone ? hh * 0.44 : hh / 2) - ((y0 + y1) / 2) * s;
  const P = (p) => { const [X, Y] = proj(...p); return [ox + X * s, oy + Y * s]; };
  g.fillStyle = dev ? '#0a110c' : '#2a241d';
  g.fillRect(0, 0, w, hh);
  for (const m of scene.meshes) {
    for (const { f, n } of meshFaces(m)) {
      const pts = f.p.map(P);
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      if (dev) {
        g.fillStyle = n[2] > 0.92 ? MOSS.voidTop : MOSS.voidSide; g.fill();
        g.lineWidth = 1; g.strokeStyle = f.mat === 'lamp' ? MOSS.lines[4] : MOSS.lines[0]; g.stroke();
        continue;
      }
      const c = f.cls === 'flicker' ? mix(LAMP, FLICKER, 0.5) : f.mat === 'lamp' ? LAMP : MATS[f.mat]?.emit || faceFill(f.mat, n, 0);
      g.fillStyle = c; g.fill();
      g.lineWidth = 0.6; g.strokeStyle = c; g.stroke();
    }
  }
  // lamplight: soft warm pools
  g.globalCompositeOperation = dev ? 'source-over' : 'screen';
  for (const l of scene.lamps) {
    const [x, y] = P(l), R = (dev ? 6 : 26) * Math.max(0.6, s / 4);
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, dev ? 'rgba(255,199,122,0.9)' : 'rgba(255,214,150,0.55)');
    gr.addColorStop(1, 'rgba(238,150,54,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return P;
}

function setup(ctx) {
  const { W } = ctx;
  const room = h(`<section class="c10-room" aria-label="The lobby" hidden>
    <canvas class="c10-scene" aria-hidden="true"></canvas>
    <button type="button" class="c10-bookhit" aria-label="Open the guestbook"><span class="c10-tag">The guestbook <small>Tap to open</small></span></button>
    <button type="button" class="fd-bell c10-bell" aria-label="Ring the bell to sign the guestbook"><span class="fd-ring c10-ring"></span><span class="c10-belltag"><b>Ring to sign</b><small>the guestbook</small></span></button>
    <div class="c10-reader" hidden></div>
    <div class="fd-act"><button type="button" class="fd-out">‹ Step outside</button><button type="button" class="fd-shut" hidden>Put it back</button></div>
  </section>`);
  document.body.append(room);
  const cv = room.querySelector('.c10-scene'), hit = room.querySelector('.c10-bookhit'), bellBtn = room.querySelector('.c10-bell'), reader = room.querySelector('.c10-reader');
  let lifted = false, P = null, scene = null;

  function paint() {
    if (room.hidden) return;
    scene = lobby(!lifted);
    P = drawRoom(cv, scene, W.isDev(), scene.anchors.desk);
    const full = lobby(true);
    // the book's hit box and the bell, pinned to where they're drawn
    const pts = full.anchors.book.map(P);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    hit.style.setProperty('left', `${x - 6}px`); hit.style.setProperty('top', `${y - 6}px`);
    hit.style.setProperty('width', `${Math.max(...xs) - x + 12}px`); hit.style.setProperty('height', `${Math.max(...ys) - y + 12}px`);
    hit.hidden = lifted;
    const [bx, by] = P(full.anchors.bell);
    bellBtn.style.setProperty('left', `${bx}px`); bellBtn.style.setProperty('top', `${by}px`);
  }
  new ResizeObserver(() => paint()).observe(room);

  let fd = null;
  const ledger = ledgerFor(ctx, {
    layout: 'flow', tabs: true, title: 'Visitors', cls: 'c10-book',
    onSign: () => fd.sign(), onSee: (no) => fd.see(no), onOpen: (o) => fd?.opened(o),
  });
  reader.append(ledger.el);

  // the book lifts off the desk to the middle of the room, then opens; back down when closed
  const flyFrom = () => {
    const r = hit.getBoundingClientRect(), t = reader.getBoundingClientRect();
    return `translate(${r.left + r.width / 2 - (t.left + t.width / 2)}px, ${r.top + r.height / 2 - (t.top + t.height / 2)}px) scale(${Math.max(0.12, r.width / t.width)})`;
  };
  async function lift(o = {}) {
    if (ledger.isOpen()) { if (o.no != null) ledger.showEntry(o.no); return; }
    reader.hidden = false;
    const from = flyFrom();
    lifted = true; paint();
    if (!W.reduced()) await reader.animate([{ transform: from, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }).finished.catch(() => {});
    ownOpen(o);
  }
  async function putDown() {
    if (!ledger.isOpen()) return;
    await ownClose();
    if (!W.reduced()) { lifted = false; const to = flyFrom(); lifted = true; await reader.animate([{ transform: 'none', opacity: 1 }, { transform: to, opacity: 0.3 }], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' }).finished.catch(() => {}); }
    reader.hidden = true;
    lifted = false; paint();
  }
  const ownOpen = ledger.open, ownClose = ledger.close;
  const book = Object.assign(ledger, { open: lift, close: putDown });
  hit.addEventListener('click', () => lift());
  fd = frontDesk(ctx, {
    room, book,
    onState: (s) => { if (s === 'in') requestAnimationFrame(paint); if (s === 'out' && !ledger.isOpen()) { lifted = false; reader.hidden = true; } },
  });
  // frontDesk paints when going in; the room must be visible first
  new MutationObserver(() => { if (!room.hidden) paint(); }).observe(room, { attributes: true, attributeFilter: ['hidden'] });
}
