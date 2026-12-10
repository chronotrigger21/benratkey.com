// Isometric math shared by every renderer (paper now, wireframe in r1-03).
// World space: x and y on the sea plane, z up. One unit ~ one CSS px at zoom 1.
// True isometric: the viewer looks along -(1,1,1).

export const C = Math.cos(Math.PI / 6); // 0.866
export const S = 0.5;
export const VIEW = [1, 1, 1];

/** World (x, y, z) -> projected 2D (X, Y). */
export const proj = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];

/** Projected (X, Y) on the sea plane -> world (x, y). Used to lay islands out by eye. */
export const fromScreen = (X, Y) => {
  const u = X / C, v = Y / S;
  return [(u + v) / 2, (v - u) / 2];
};

// Sun from the upper left, a little behind. Shadows fall to the lower right.
const L0 = [-0.7, -0.05, 0.71];
const Ln = Math.hypot(...L0);
export const LIGHT = L0.map((v) => v / Ln);
/** Ground offset of a shadow per unit of height (shortened a bit so it stays readable).
 *  r2-07: the ambience moves it with the sun (setShadow), in hourly buckets; the shadows are
 *  then rebaked. LIGHT itself stays fixed: face colours are baked from it, and the shaders
 *  relight the side faces from it toward the live light direction. */
export const SHADOW = [(-LIGHT[0] / LIGHT[2]) * 0.75, (-LIGHT[1] / LIGHT[2]) * 0.75];
export const setShadow = (v) => { SHADOW[0] = v[0]; SHADOW[1] = v[1]; };

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Newell normal of a 3D polygon (normalized). */
export function newell(pts) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

export const centroid = (pts) => {
  const c = [0, 0, 0];
  for (const p of pts) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2] || 0; }
  return c.map((v) => v / pts.length);
};

/** 2D convex hull (monotone chain). */
export function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop();
  return lo.concat(up);
}

/** Where a vertex's shadow lands on the plane z = baseZ. */
export const shadowOf = (v, baseZ) => {
  const h = Math.max(0, v[2] - baseZ);
  return [v[0] + h * SHADOW[0], v[1] + h * SHADOW[1]];
};

/** SVG path for 3D points. */
export const path3 = (pts) => 'M' + pts.map((p) => { const [X, Y] = proj(p[0], p[1], p[2]); return X.toFixed(1) + ' ' + Y.toFixed(1); }).join('L') + 'Z';
/** SVG path for 2D ground points at height z. */
export const path2 = (pts, z = 0) => path3(pts.map((p) => [p[0], p[1], z]));
