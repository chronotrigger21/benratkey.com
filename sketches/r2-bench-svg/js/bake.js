// Build-time baking: every blur in r1-03 becomes a bitmap drawn once here (no live filter, ever).
// ctx.filter blur where supported (keeps colours); otherwise the shadowBlur trick (draw the shape
// far off-canvas, let its shadow land back on it), which every browser supports.
const probe = document.createElement('canvas').getContext('2d');
export const canFilter = !!probe && 'filter' in probe && (probe.filter = 'blur(1px)', probe.filter === 'blur(1px)');

const toBlobURL = (cv) => new Promise((res) => cv.toBlob((b) => res(b ? URL.createObjectURL(b) : cv.toDataURL()), 'image/png'));

/** Fills polygon `pts` (projected coords) blurred by sigma (world units), at `res` px per unit. */
function blurFill(ctx, pts, color, sigma, res, ox, oy) {
  const [r, g, b, a] = color;
  const path = () => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, (x - ox) * res, (y - oy) * res));
    ctx.closePath();
  };
  ctx.save();
  if (canFilter) {
    ctx.filter = `blur(${(sigma * res).toFixed(2)}px)`;
    ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
    path(); ctx.fill();
  } else {
    const off = 100000;
    ctx.shadowColor = `rgba(${r},${g},${b},${a})`;
    ctx.shadowBlur = sigma * res * 2;
    ctx.shadowOffsetX = off;
    ctx.translate(-off, 0);
    ctx.fillStyle = '#000';
    path(); ctx.fill();
  }
  ctx.restore();
}

/** Bake one shadow job into a bitmap. Returns { url, x, y, w, h } in projected coordinates. */
export async function bakeJob(job, res) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of job.shapes) {
    const m = s.sigma * 3;
    for (const [x, y] of s.pts) { x0 = Math.min(x0, x - m); y0 = Math.min(y0, y - m); x1 = Math.max(x1, x + m); y1 = Math.max(y1, y + m); }
  }
  // a tier slot's bitmap must cover the whole tier top, or the pattern would repeat inside it
  for (const [x, y] of job.cover || []) { x0 = Math.min(x0, x - 1); y0 = Math.min(y0, y - 1); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  const w = x1 - x0, h = y1 - y0;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * res)); cv.height = Math.max(1, Math.ceil(h * res));
  const ctx = cv.getContext('2d');
  for (const s of job.shapes) blurFill(ctx, s.pts, s.color, s.sigma, res, x0, y0);
  return { url: await toBlobURL(cv), x: x0, y: y0, w: cv.width / res, h: cv.height / res };
}

/** Bake a dev-mode glow: the island's wire markup drawn into a canvas, blurred, alpha boosted
 *  (r1-03's feGaussianBlur 2.2 + alpha x1.6, merged under the lines). */
export async function bakeGlow(svgMarkup, bb, res, sigma = 2.2) {
  const pad = sigma * 3 + 4;
  const x0 = bb[0] - pad, y0 = bb[1] - pad, w = bb[2] - bb[0] + 2 * pad, h = bb[3] - bb[1] + 2 * pad;
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w * res)}" height="${Math.ceil(h * res)}" viewBox="${x0} ${y0} ${w} ${h}">${svgMarkup}</svg>`;
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([doc], { type: 'image/svg+xml' }));
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
  const ctx = cv.getContext('2d');
  if (canFilter) {
    ctx.filter = `blur(${(sigma * res).toFixed(2)}px)`;
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    ctx.globalAlpha = 0.6; // second pass: alpha ~x1.6, like r1-03's feColorMatrix
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
  } else {
    const off = 100000;
    ctx.shadowColor = 'rgba(164,180,142,0.9)';
    ctx.shadowBlur = sigma * res * 2;
    ctx.shadowOffsetX = off;
    ctx.drawImage(img, -off, 0, cv.width, cv.height);
  }
  URL.revokeObjectURL(img.src);
  return { url: await toBlobURL(cv), x: x0, y: y0, w, h };
}

/** Small synchronous bake into an existing canvas element (the boat's shadow, per heading). */
export function bakeInto(cv, shapes, bb, res) {
  const w = bb[2] - bb[0], h = bb[3] - bb[1];
  cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (const s of shapes) blurFill(ctx, s.pts, s.color, s.sigma, res, bb[0], bb[1]);
}
