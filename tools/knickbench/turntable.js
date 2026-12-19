// A knick-knack on a turntable: the piece drawn with the world's own face colours (palette.js
// faceFill), projection (iso.js) and face order (build.js meshFaces), on a plain 2D canvas, so it can
// be re-projected every frame as it turns. No paper grain or baked shadows: the island view shows
// the real renderer. Dev mode draws Night moss outlines; night dims the paper and lights the lamps.
import { proj, SHADOW } from '../../site/world/iso.js';
import { meshFaces } from '../../site/world/build.js';
import { faceFill, MATS, mix } from '../../site/world/palette.js';
import { MOSS } from '../../site/world/devpal.js';
import { place, KIT } from '../../site/world/knicks/kit.js';

const UNLIT_GLASS = '#6e6b5e'; // shaders.js: lamp glass by day
const LAMP = '#f0a24a', FLICKER = '#f7c46d';
const NIGHT = [0.42, 0.47, 0.66]; // a lamplit-night grade for paper faces

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const grade = (h, g) => toHex(hex(h).map((v, i) => v * g[i]));

/** The ground disc each piece stands on: meadow, sand, a patch of sea, or (the About pets) a floor. */
function groundMeshes(where, r) {
  const R = Math.max(7, r + 3.5);
  if (where === 'water') return [KIT.flat(KIT.ngon(0, 0, R, 28), 0, 'sky')];
  if (where === 'floor') return [KIT.cyl(0, 0, -2, R, 2, 'kraftDark', 28, 'kraft')];
  return [KIT.cyl(0, 0, -2, R, 2, where === 'beach' ? 'sand' : 'meadow', 28, where === 'beach' ? 'sand' : 'meadow')];
}

/**
 * Draw a built piece (kit.js local()) into ctx at canvas size w × h (CSS px, ctx already scaled for
 * the device pixel ratio). opts: { facing, t, dev, night, scale, where, ground = true, fit }.
 */
export function draw(ctx, piece, w, h, { facing = 0, t = 0, dev = false, night = false, scale = null, where = 'land', ground = true } = {}) {
  const r = Math.max(piece.r, 5), top = Math.max(piece.top, 4);
  const s = scale ?? Math.min((w * 0.78) / (2.6 * (r + 3.5)), (h * 0.8) / (top + 1.5 * (r + 3.5)));
  const ox = w / 2, oy = h * 0.5 + (top * s) / 2 - (0.35 * (r + 3.5) * s) / 2;
  const P = (p) => { const [X, Y] = proj(p[0], p[1], p[2]); return [ox + X * s, oy + Y * s]; };

  ctx.clearRect(0, 0, w, h);
  const placed = place(piece, 0, 0, 0, facing, t);
  const meshes = [...(ground ? groundMeshes(where, piece.r) : []), ...placed.meshes];

  // a soft shadow on the ground, cast toward the lower right like the world's
  if (ground && !dev && where !== 'water') {
    const [sx, sy] = [SHADOW[0] * top * 0.5, SHADOW[1] * top * 0.5];
    const [cx, cy] = P([sx, sy, 0]);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * s * 1.1);
    g.addColorStop(0, night ? 'rgba(0,0,0,0.28)' : 'rgba(40,30,15,0.22)');
    g.addColorStop(1, 'rgba(40,30,15,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.55); ctx.translate(-cx, -cy);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * s * 1.1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  const flick = (Math.sin(t * Math.PI / 1.3) + 1) / 2;
  meshes.forEach((m, mi) => {
    const isGround = ground && mi < (where === 'water' ? 1 : 1);
    for (const { f, n } of meshFaces(m)) {
      const pts = f.p.map(P);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      const glass = f.mat === 'lamp' && !m.thin && !f.cls;
      if (dev) {
        const top = n[2] > 0.92;
        ctx.fillStyle = isGround ? MOSS.voidTop : top ? MOSS.voidTop : MOSS.voidSide;
        ctx.fill();
        ctx.lineWidth = isGround ? 0.8 : 1.1;
        ctx.strokeStyle = f.mat === 'lamp' ? MOSS.lines[4] : isGround ? MOSS.lines[5] : MOSS.lines[0];
        ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = isGround ? 0 : 4;
        ctx.stroke();
        ctx.shadowBlur = 0;
        continue;
      }
      let c;
      if (glass) c = night ? LAMP : UNLIT_GLASS;
      else if (f.cls === 'flicker') c = mix(LAMP, FLICKER, flick);
      else {
        c = MATS[f.mat]?.emit || faceFill(f.mat, n, 0);
        if (isGround && where === 'water') c = '#9cb1ad';
        if (night) c = grade(c, NIGHT);
      }
      ctx.fillStyle = c; ctx.fill();
      ctx.lineWidth = 0.6; ctx.strokeStyle = c; ctx.stroke(); // hides hairline seams between faces
    }
  });

  // lamps: a halo at night (and in dev mode, the lamp dot)
  if (night || dev) {
    for (const l of placed.lamps) {
      const [x, y] = P(l), R = (dev ? 6 : 14) * Math.max(0.6, s / 6);
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, dev ? 'rgba(255,199,122,0.9)' : 'rgba(255,199,122,0.75)');
      g.addColorStop(0.35, dev ? 'rgba(238,150,54,0.35)' : 'rgba(238,150,54,0.3)');
      g.addColorStop(1, 'rgba(238,150,54,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    }
  }
  return s;
}
