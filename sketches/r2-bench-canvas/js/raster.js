// Rasterises the display lists from scene.js into cached bitmaps. Nothing here runs per frame:
// the page only calls these when a cache at a new scale is needed, in small time slices.
//
// Feature detection (older Safari matters: an iPhone SE 2nd gen is a test device):
//   - OffscreenCanvas with a 2D context (Safari 16.0-16.3 has OffscreenCanvas but no 2D context),
//     else a detached <canvas>.
//   - shadowBlur, tested the way it is used (a shape drawn off-canvas whose shadow lands on it).
//     Without it, shadows are drawn hard at a lower alpha.
//   - ctx.filter is never used (missing or slow in older Safari): the dev-mode glow is a
//     downsample/upsample blur made of plain drawImage calls.

export const OFFSCREEN = (() => {
  try { return typeof OffscreenCanvas === 'function' && !!new OffscreenCanvas(1, 1).getContext('2d'); } catch (e) { return false; }
})();

export function makeCanvas(w, h) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  if (OFFSCREEN) return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
/** Release a cache's pixels now rather than at the next GC. */
export function freeCanvas(c) { if (c) { c.width = 0; c.height = 0; } }

const FAR = 30000; // device px: shapes are drawn this far off to the right; only their shadow lands

export const SHADOW_OK = (() => {
  try {
    const c = makeCanvas(48, 16), g = c.getContext('2d', { willReadFrequently: true });
    g.shadowColor = '#000'; g.shadowBlur = 8; g.shadowOffsetX = -FAR;
    g.fillRect(FAR + 16, 4, 16, 8);
    const px = (x) => g.getImageData(x, 8, 1, 1).data[3];
    const mid = px(24), edge = px(10);
    return mid > 60 && edge > 0 && edge < mid; // dense in the middle, soft outside the edge
  } catch (e) { return false; }
})();

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

function bounds(a) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < a.length; i += 2) { b[0] = Math.min(b[0], a[i]); b[2] = Math.max(b[2], a[i]); b[1] = Math.min(b[1], a[i + 1]); b[3] = Math.max(b[3], a[i + 1]); }
  return b;
}
/** Canvas 2D records draw calls and rasterises them lazily (at the first drawImage of the
 *  canvas). Reading one pixel back forces the raster now, inside the cache job's time slot,
 *  instead of in whatever frame first draws the cache. Once per finished cache. */
export function flush(c) { try { c.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) { /* ignore */ } }

function trace(g, a) {
  g.moveTo(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
  g.closePath();
}

/** The cache-building clock: generators yield after each op, and the job runner checks time. */
export const clock = { deadline: Infinity };

/** Paper ops (scene.js) onto g, whose transform maps world -> cache pixels with scale k. */
export function* paintPaper(g, ops, k, ox, oy) {
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  for (const op of ops) {
    if (op.k === 'poly') {
      g.globalAlpha = op.a ?? 1;
      g.beginPath(); trace(g, op.pts);
      g.fillStyle = op.fill; g.fill();
      if (op.stroke) { g.strokeStyle = op.stroke; g.lineWidth = op.lw; g.stroke(); }
    } else if (op.k === 'shadow') {
      const sig = op.blur * k; // blur sigma in cache px
      const f = SHADOW_OK && sig > 3 ? Math.min(8, sig / 1.5) : 1;
      g.save();
      if (op.clip) { g.beginPath(); trace(g, op.clip); g.clip(); }
      g.beginPath();
      if (f > 1) {
        // a soft shadow has no detail: blur it at 1/f resolution in a scratch canvas, then
        // scale it up into the cache (about f^2 cheaper than blurring at full size)
        const kk = k / f, pad = 3 * op.blur, bb = bounds(op.pts);
        const x0 = Math.floor((bb[0] - pad) * kk), y0 = Math.floor((bb[1] - pad) * kk);
        const w = Math.ceil((bb[2] + pad) * kk) - x0, h = Math.ceil((bb[3] + pad) * kk) - y0;
        const t = makeCanvas(w, h), tg = t.getContext('2d');
        tg.shadowColor = rgba(op.color, op.a); tg.shadowBlur = 2 * op.blur * kk; tg.shadowOffsetX = -FAR;
        tg.setTransform(kk, 0, 0, kk, -x0 + FAR, -y0);
        tg.beginPath(); trace(tg, op.pts); tg.fillStyle = '#000'; tg.fill();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.imageSmoothingEnabled = true;
        g.drawImage(t, x0 * f - ox, y0 * f - oy, w * f, h * f);
        freeCanvas(t);
      } else if (SHADOW_OK) {
        // shadowBlur ignores the transform: sigma (world units) * k = device px; shadowBlur = 2 sigma
        g.shadowColor = rgba(op.color, op.a);
        g.shadowBlur = 2 * op.blur * k;
        g.shadowOffsetX = -FAR; g.shadowOffsetY = 0;
        g.setTransform(k, 0, 0, k, -ox + FAR, -oy);
        trace(g, op.pts);
        g.fillStyle = '#000'; g.fill();
      } else {
        g.globalAlpha = op.a * 0.75;
        trace(g, op.pts);
        g.fillStyle = op.color; g.fill();
      }
      g.restore();
    } else if (op.k === 'lines') {
      g.globalAlpha = op.a;
      g.beginPath();
      for (let i = 0; i < op.d.length; i += 4) { g.moveTo(op.d[i], op.d[i + 1]); g.lineTo(op.d[i + 2], op.d[i + 3]); }
      g.strokeStyle = op.stroke; g.lineWidth = op.lw; g.stroke();
    } else if (op.k === 'quad') {
      g.globalAlpha = op.a;
      g.beginPath(); g.moveTo(op.d[0], op.d[1]); g.quadraticCurveTo(op.d[2], op.d[3], op.d[4], op.d[5]);
      g.strokeStyle = op.stroke; g.lineWidth = op.lw; g.stroke();
    }
    g.globalAlpha = 1;
    yield;
  }
}

// ---------- dev-mode colours (r1-03 style.css, per class) ----------
export const W = { void2: '#0b100c', top: '#0d140f', sage: '#a4b48e', cream: '#efe6cf', lamp: '#ee9a42', purple: '#a897d4', deco: '#6d7862', prop: '#c9c3ad', cable: '#8f9a80' };

/** Stroke colour, width (CSS px) and fill for one wire face class. variant: n | s (selected) | h (hovered). */
export function wireStyle(cls, variant, deco) {
  const t = cls.startsWith('t'), p = cls.startsWith('p'), lamp = cls.endsWith('lamp');
  let c = t ? W.sage : p ? W.prop : W.cream;
  if (lamp) c = W.lamp;
  if (deco) c = W.deco;
  if (!deco && variant === 's') { if (t) c = W.lamp; else if (!p) c = '#ffd3a0'; }
  if (!deco && variant === 'h') { if (t) c = W.purple; else if (!p) c = '#d9cff5'; }
  return { c, w: p ? 0.75 : 0.9, fill: lamp ? W.lamp : cls === 't top' ? W.top : W.void2, fa: lamp ? 1 : 0.95 };
}

/**
 * Wire ops onto g (transform world -> cache px, scale k). px = device px per CSS px, so the
 * hairlines keep r1-03's constant screen width (vector-effect: non-scaling-stroke).
 * hot: the white-hot "ignite" look used just behind the wavefront.
 */
export function* paintWire(g, w, k, px, variant, deco, hot = false) {
  const u = px / k; // one CSS px in world units at this scale
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  for (const op of w.ops) {
    if (op.k === 'face') {
      const st = wireStyle(op.cls, variant, deco);
      g.beginPath(); trace(g, op.pts);
      g.globalAlpha = st.fa; g.fillStyle = st.fill; g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = hot ? '#fff8ea' : st.c;
      g.lineWidth = (hot ? 2.2 : st.w) * u;
      g.stroke();
    } else if (op.k === 'cable') {
      g.beginPath(); g.moveTo(op.d[0], op.d[1]); g.quadraticCurveTo(op.d[2], op.d[3], op.d[4], op.d[5]);
      g.strokeStyle = hot ? '#fff8ea' : W.cable; g.lineWidth = (hot ? 1.8 : 0.7) * u; g.stroke();
    }
    yield;
  }
  // vertex nodes: round dots of 2.4 CSS px at 0.55 opacity
  g.globalAlpha = hot ? 0.9 : 0.55;
  g.fillStyle = hot ? '#fff8ea' : variant === 's' && !deco ? W.lamp : W.cream;
  g.beginPath();
  const r = 1.2 * u;
  for (let i = 0; i < w.dots.length; i += 2) { g.moveTo(w.dots[i] + r, w.dots[i + 1]); g.arc(w.dots[i], w.dots[i + 1], r, 0, Math.PI * 2); }
  g.fill();
  g.globalAlpha = 1;
  yield;
}

/** Lamp glows of the dev look (r1-03's #wglow gradient at opacity .85). Baked into the wire cache. */
export function paintWireGlows(g, lamps) {
  for (const l of lamps) {
    const gr = g.createRadialGradient(l.X, l.Y, 0, l.X, l.Y, l.wr);
    gr.addColorStop(0, 'rgba(255,184,103,0.9)'); gr.addColorStop(0.35, 'rgba(232,150,60,0.3)'); gr.addColorStop(1, 'rgba(232,150,60,0)');
    g.globalAlpha = 0.85; g.fillStyle = gr;
    g.beginPath(); g.arc(l.X, l.Y, l.wr, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

/**
 * r1-03's #lineGlow filter (gaussian blur, alpha x1.6, merged under the source) without
 * ctx.filter: shrink the source twice with smoothing, grow it back, then draw it once normally
 * and once more at 0.6 with 'lighter' (premultiplied add = alpha x1.6), and the sharp source on top.
 * sigma is in cache px. Runs once per cache build, never per frame.
 */
export function bakeGlow(dst, src, sigma) {
  const w = src.width, h = src.height;
  const f = Math.max(1.5, Math.min(24, sigma * 2));
  const a = Math.sqrt(f);
  const w1 = Math.max(1, Math.round(w / a)), h1 = Math.max(1, Math.round(h / a));
  const w2 = Math.max(1, Math.round(w / f)), h2 = Math.max(1, Math.round(h / f));
  const s1 = makeCanvas(w1, h1), g1 = s1.getContext('2d');
  const s2 = makeCanvas(w2, h2), g2 = s2.getContext('2d');
  g1.imageSmoothingEnabled = g2.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in g1) g1.imageSmoothingQuality = g2.imageSmoothingQuality = 'high';
  g1.drawImage(src, 0, 0, w1, h1);
  g2.drawImage(s1, 0, 0, w2, h2);
  g1.clearRect(0, 0, w1, h1);
  g1.drawImage(s2, 0, 0, w1, h1);
  const g = dst.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(s1, 0, 0, w, h);
  g.globalAlpha = 0.6; g.globalCompositeOperation = 'lighter';
  g.drawImage(s1, 0, 0, w, h);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.drawImage(src, 0, 0);
  freeCanvas(s1); freeCanvas(s2);
}

/** A soft round sprite for the paper lamp glows (r1-03's #glow gradient), drawn per frame. */
export function glowSprite(size) {
  const c = makeCanvas(size, size), g = c.getContext('2d'), r = size / 2;
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, 'rgba(255,208,138,0.75)'); gr.addColorStop(0.4, 'rgba(240,162,74,0.25)'); gr.addColorStop(1, 'rgba(240,162,74,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}
