// A 2D canvas over the world, redrawn whenever the world draws a frame (__world.onFrame): pencil
// ghosts of pieces not yet inked in, rings around a piece, a dotted line to a page. Everything here
// is in world space (x, y, z) and goes to the screen through __world.toScreen, so it rides the
// camera and the island's bob.
import { meshFaces } from '../../../../site/world/build.js';
import { place, local } from '../../../../site/world/knicks/kit.js';
import { MOSS } from '../../../../site/world/devpal.js';
import { faceFill } from '../../../../site/world/palette.js';
import { model } from './demo.js';

let cv = null, ctx = null, W = null, dpr = 1;
const layers = new Set();

/** Start the overlay (after the world exists). draw(ctx, api) layers are called every frame. */
export function overlay(world) {
  if (cv) return api;
  W = world;
  cv = document.createElement('canvas');
  cv.className = 'gb-overlay';
  cv.setAttribute('aria-hidden', 'true');
  document.getElementById('gl').after(cv);
  ctx = cv.getContext('2d');
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  size();
  addEventListener('resize', () => { size(); W.wake(); });
  W.onFrame(({ t }) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    let more = false;
    for (const l of layers) if (l(ctx, t)) more = true;
    return more;
  });
  return api;
}
export const api = {
  add(l) { layers.add(l); W?.wake(); return () => { layers.delete(l); W?.wake(); }; },
  wake: () => W?.wake(),
};

const S = (p, group, paper) => W.toScreen(p, group, { paper });

/** A deterministic wobble for pencil lines. */
const jit = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;

/**
 * Draw a piece at a world point in pencil (a ghost: not yet inked in), paper, or the dev wire.
 * e: { piece, choices, facing }. at: [x, y, z] world. opts: { style, alpha, group, t, scale }.
 */
export function drawPiece(c, e, at, { style = 'pencil', alpha = 1, group = 'guestbook', t = 0, dev = W.isDev() } = {}) {
  const pc = local(model(e.piece), e.choices);
  const placed = place(pc, at[0], at[1], at[2], e.facing, t);
  c.save();
  c.globalAlpha = alpha;
  c.lineJoin = 'round';
  let i = 0;
  for (const m of placed.meshes) {
    for (const { f } of meshFaces(m)) {
      const pts = f.p.map((p) => S(p, group, !dev));
      c.beginPath();
      pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      if (dev) {
        c.fillStyle = 'rgba(12,20,16,0.55)'; c.fill();
        c.setLineDash([3, 3]); c.strokeStyle = MOSS.lines[0]; c.lineWidth = 1; c.stroke(); c.setLineDash([]);
        continue;
      }
      c.fillStyle = 'rgba(250,246,236,0.62)'; c.fill();
      c.strokeStyle = 'rgba(70,66,60,0.85)'; c.lineWidth = 1;
      c.stroke();
      // a second, lighter pass a hair off: the line looks drawn, not printed
      c.beginPath();
      pts.forEach(([x, y], k) => { const dx = jit(i, k) * 0.9, dy = jit(k, i) * 0.9; k ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy); });
      c.closePath();
      c.strokeStyle = 'rgba(70,66,60,0.35)'; c.lineWidth = 0.7; c.stroke();
      i++;
    }
  }
  c.restore();
  return placed;
}

/** A ring on the ground around a world point (radius r in world units). */
export function ring(c, at, r, { color = '#a3391f', width = 2, dash = null, group = 'guestbook', alpha = 1 } = {}) {
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  for (let k = 0; k <= 40; k++) {
    const a = (k / 40) * Math.PI * 2, [x, y] = S([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, at[2]], group, !W.isDev());
    k ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  if (dash) c.setLineDash(dash);
  c.strokeStyle = W.isDev() ? MOSS.lines[4] : color; c.lineWidth = width; c.stroke();
  c.restore();
}

/** A world point on screen (riding the bob; the paper layer unless dev). */
export const screenOf = (at, group = 'guestbook') => S(at, group, !W.isDev());

/** Draw world-space meshes as paper (the world's face colours, flat): a roof lifting off, a piece on
 *  the move. offset [dx, dy, dz] in world units; tilt rotates about x through `pivot`. */
export function drawMeshes(c, meshes, { offset = [0, 0, 0], alpha = 1, group = 'guestbook', dev = W.isDev() } = {}) {
  c.save();
  c.globalAlpha = alpha;
  c.lineJoin = 'round';
  const all = meshes.flatMap((m) => meshFaces(m).map((x) => ({ ...x, m })));
  all.sort((a, b) => a.depth - b.depth);
  for (const { f, n } of all) {
    const pts = f.p.map((p) => S([p[0] + offset[0], p[1] + offset[1], p[2] + offset[2]], group, !dev));
    c.beginPath();
    pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (dev) { c.fillStyle = MOSS.voidSide; c.fill(); c.strokeStyle = MOSS.lines[0]; c.lineWidth = 1; c.stroke(); continue; }
    const col = faceFill(f.mat, n, 0);
    c.fillStyle = col; c.fill(); c.strokeStyle = col; c.lineWidth = 0.6; c.stroke();
  }
  c.restore();
}
