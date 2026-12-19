// Bramble sits on the bio (★): after you've been reading a while, she walks over from the study and
// sits on the words, staring at you, until you pet her (tap). Then she gets up and walks off, back to
// her armchair. Drawn with the room's painter on a small canvas laid over the card.
//
//   perch({ room, card, W, after = 8, again = 50 })  card: the element she sits on
import { createPainter } from './paint.js';
import { petMeshes, petHit } from './pets.js';
import { sfx } from './sounds.js';
import { h, reducedMotion } from './ui.js';

export function perch({ room, card, W, after = 8, again = 50, bottom = 18 }) {
  const cv = h(`<canvas class="ab-perch" aria-label="Bramble, sitting on the words"></canvas>`);
  card.append(cv);
  const P = createPainter(cv);
  P.set({ meshes: [], lamps: [], hits: [] });
  const fit = { fixed: true, s: 9, ox: 0, oy: 0 };
  let mode = 'away', t0 = 0, x = 0, seen = 0, raf = 0, last = 0;
  const reduced = () => reducedMotion() || W?.reduced?.();
  const size = () => { const w = card.clientWidth; fit.s = Math.max(7, Math.min(10, w / 38)); fit.ox = 0; fit.oy = card.clientHeight - bottom; };
  // model y -> screen x: x = ox - 1.2247 * y * s (the room's isometric turn)
  const yAt = (px) => -(px - fit.ox) / (1.2247 * fit.s);
  const goal = () => card.clientWidth * 0.62;
  function frame(now) {
    raf = 0;
    if (now - last < 32) { raf = requestAnimationFrame(frame); return; }
    last = now;
    const t = now / 1000;
    size();
    let pose = 'stare', heading = 0;
    if (mode === 'in') { x = Math.min(goal(), x + 3.2); pose = 'walk'; heading = -Math.PI / 2; if (x >= goal()) mode = 'sit'; }
    else if (mode === 'out') { x += 3.6; pose = 'walk'; heading = -Math.PI / 2; if (x > card.clientWidth + 60) { mode = 'away'; room.state.bramble.mode = 'armchair'; seen = t; } }
    const meshes = mode === 'away' ? [] : petMeshes('bramble', { pose }, reduced() ? 0 : t, [0, yAt(x), 0], heading);
    cv.width = cv.width; // clear
    P.draw({ fit, dyn: meshes, look: room.state.look, t, dev: !!W?.isDev?.() });
    cv._hit = meshes.length ? petHit('bramble', meshes) : null;
    if (mode !== 'away') raf = requestAnimationFrame(frame);
  }
  function come() {
    if (mode !== 'away' || room.state.bramble.mode !== 'armchair') return;
    room.state.bramble.mode = 'away';
    size();
    x = reduced() ? goal() : -50; mode = reduced() ? 'sit' : 'in';
    if (!raf) raf = requestAnimationFrame(frame);
  }
  // the canvas covers the whole card and never takes the pointer (the words, links and controls under it
  // keep working): a tap on the card lands on her only inside her own box
  const onHer = (e) => { const r = card.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; return px > x - 34 && px < x + 34 && py > r.height - bottom - 78 && py < r.height - bottom + 6; };
  card.addEventListener('pointermove', (e) => { const on = mode === 'sit' && onHer(e); if (on !== (card.style.cursor === 'pointer')) card.style.cursor = on ? 'pointer' : ''; });
  card.addEventListener('click', (e) => {
    if (mode !== 'sit' || !onHer(e)) return;
    e.preventDefault(); e.stopPropagation(); card.style.cursor = '';
    sfx.purr(1.8);
    room.tag(boxIn(cv), { name: 'Bramble', slotText: 'One line: Bramble' });
    setTimeout(() => { mode = 'out'; room.closeTag(); if (!raf) raf = requestAnimationFrame(frame); }, reduced() ? 1200 : 1800);
  }, true);
  /** The card's on-screen box, in the room canvas's coordinates (for the tag). */
  function boxIn(el) {
    const r = el.getBoundingClientRect(), rc = room.canvas.getBoundingClientRect();
    const bx = r.left - rc.left + Math.max(0, x - 30), by = r.top - rc.top + r.height - bottom - 80;
    return { x: bx, y: by, w: 60, h: 70, cx: bx + 30, cy: by + 35 };
  }
  // the clock: on the card long enough, and she's on her armchair
  let shown = 0;
  setInterval(() => {
    const vis = card.offsetParent && !card.closest('[hidden]') && card.getBoundingClientRect().height > 80;
    shown = vis ? shown + 1 : 0;
    const now = performance.now() / 1000;
    if (shown >= after && mode === 'away' && (!seen || now - seen > again)) come();
  }, 1000);
  return { come, get mode() { return mode; } };
}
