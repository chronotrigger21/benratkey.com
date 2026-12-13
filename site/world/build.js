// r2-bench-webgl: turns geometry.js data into GPU-ready arrays, once, at build time.
//
// The scene is drawn in "projected space": every world point (x, y, z) becomes
//   (X, -Y, D)  with  [X, Y] = proj(x, y, z)  (iso.js)  and  D = x + y + z.
// That is the same isometric view as an OrthographicCamera looking along -(1,1,1) (z up), written
// as an affine change of basis, so r1-03's camera maths (cam.x, cam.y, cam.z in projected units)
// carries over unchanged and D is a correct depth (bigger = nearer the viewer). Points on a
// horizontal plane at height z have D = 2Y + 3z, which lets decals sit exactly on a face.
//
// Per island this produces:
//   paper : one merged triangle list (painter's order, like r1-03's SVG) with per-vertex paper
//           colour, a dev-mode fill class, shadow-texture uv + channel mask, the face centre (for
//           the flip's per-face timing) and lamination-line data for the side walls
//   lines : one instance per de-duplicated wire edge (+ the vertex "node" dots) for dev mode
//   shadow: baked shadow textures in projected space: one channel per tier top (RGBA x 2 = 8 tiers)
//   water : foam rings (geometry) and the blurred drop shadows (baked into one world texture)
import { proj, VIEW, dot, newell, centroid, hull, shadowOf } from './iso.js';
import { faceFill, mix, WATER } from './palette.js';

// Per-face tint nudge in [-0.045, 0.045]. r2-06: hashed from the face's position instead of
// r1-03's running sequence, so rebuilding the world (a project added) doesn't re-tint every face.
const jit = (pts) => {
  let x = 0, y = 0, z = 0;
  for (const p of pts) { x += p[0]; y += p[1]; z += p[2] || 0; }
  const n = pts.length;
  let h = (Math.imul(Math.round((x / n) * 4), 73856093) ^ Math.imul(Math.round((y / n) * 4), 19349663) ^ Math.imul(Math.round((z / n) * 4), 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5) * 0.09;
};
export const resetJitter = () => {};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const Dof = (p) => p[0] + p[1] + (p[2] || 0);

/** r1-03's meshFaces: front faces only, normals pointing out, sorted back to front.
 *  A face marked `decal: n` (a label, a spot, a check on a cloth) lies on one of its mesh's faces: it
 *  faces out like them, hides when they turn away, and is drawn after them (layer n after n - 1). */
export function meshFaces(mesh) {
  const body = mesh.faces.filter((f) => !f.decal);
  const mc = centroid((body.length ? body : mesh.faces).flatMap((f) => f.p));
  const out = [];
  for (const f of mesh.faces) {
    let n = newell(f.p);
    const c = centroid(f.p);
    if (mesh.thin) { if (dot(n, VIEW) < 0) n = n.map((v) => -v); }
    else {
      if (dot(n, [c[0] - mc[0], c[1] - mc[1], c[2] - mc[2]]) < 0) n = n.map((v) => -v);
      if (dot(n, VIEW) <= 0.01) continue;
    }
    out.push({ f, n, depth: c[0] + c[1] + c[2] });
  }
  return out.sort((a, b) => (a.f.decal || 0) - (b.f.decal || 0) || a.depth - b.depth);
}
const propVerts = (p) => p.meshes.flatMap((m) => m.faces.flatMap((f) => f.p));

// ---------- triangulation ----------
function earcut2(pts) { // simple ear clipping for the (possibly concave) tier outlines
  const n = pts.length, idx = [...Array(n).keys()], tris = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const ccw = area > 0;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const inTri = (p, a, b, c) => { const d1 = cross(a, b, p), d2 = cross(b, c, p), d3 = cross(c, a, p); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length];
      const c = cross(pts[i0], pts[i1], pts[i2]);
      if (ccw ? c <= 1e-9 : c >= -1e-9) continue;
      let ok = true;
      for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; if (inTri(pts[j], pts[i0], pts[i1], pts[i2])) { ok = false; break; } }
      if (!ok) continue;
      tris.push([i0, i1, i2]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) {
      // r3-03: no clean ear (a nearly straight run): cut the most convex vertex anyway, never leave a hole
      let best = -1, bc = -Infinity;
      for (let i = 0; i < idx.length; i++) {
        const c = cross(pts[idx[(i + idx.length - 1) % idx.length]], pts[idx[i]], pts[idx[(i + 1) % idx.length]]) * (ccw ? 1 : -1);
        if (c > bc) { bc = c; best = i; }
      }
      if (best < 0 || bc < -1e-6) break;
      tris.push([idx[(best + idx.length - 1) % idx.length], idx[best], idx[(best + 1) % idx.length]]); idx.splice(best, 1);
    }
  }
  if (idx.length === 3) tris.push(idx.slice());
  return tris;
}

/** r3-03: split triangles at their longest edge until every edge is shorter than `max` (world units). */
function subdivide(tris, max) {
  const out = [], stack = tris.slice();
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
  let guard = 0;
  while (stack.length && guard++ < 200000) {
    const [a, b, c] = stack.pop();
    const ab = d(a, b), bc = d(b, c), ca = d(c, a), m = Math.max(ab, bc, ca);
    if (m <= max) { out.push([a, b, c]); continue; }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ((p[2] || 0) + (q[2] || 0)) / 2];
    if (m === ab) { const M = mid(a, b); stack.push([a, M, c], [M, b, c]); }
    else if (m === bc) { const M = mid(b, c); stack.push([a, b, M], [a, M, c]); }
    else { const M = mid(c, a); stack.push([a, b, M], [M, b, c]); }
  }
  return out;
}

// ---------- vertex writer ----------
class Writer {
  constructor() { this.pos = []; this.col = []; this.uv = []; this.mask = []; this.cen = []; this.ext = []; this.nrm = []; this.mot = []; this.piv = []; this.moving = false; }
  get count() { return this.pos.length / 3; }
}

/** A mesh's motion tag (site/world/knicks/kit.js place(): world axis and pivot) as the shaders'
 *  aMot / aPiv (see COMMON's moveProj). null when it doesn't move. */
export function motionAttrs(mo) {
  if (!mo || !mo.kind) return null;
  const ph = (((mo.phase || 0) % 1) + 1) % 1;
  if (mo.kind === 'spin') { const sg = mo.rps < 0 ? -1 : 1; return [[mo.axis[0] * sg, mo.axis[1] * sg, mo.axis[2] * sg, 100 + Math.min(99, Math.abs(mo.rps))], [...mo.at, ph]]; }
  if (mo.kind === 'flutter') return [[0, 0, mo.amp, 200 + Math.min(99, mo.hz)], [...mo.at, ph]];
  if (mo.kind === 'bob') return [[0, 0, mo.amp, 300 + Math.min(99, mo.hz)], [0, 0, 0, ph]];
  return null;
}
const NO_MOTION = [[0, 0, 0, 0], [0, 0, 0, 0]];

/** r2-09: a road's two edges in world space (a flat strip of width w along a polyline). */
export function roadEdges(pts, w, closed = false) {
  const n = pts.length, L = [], Rr = [];
  const last = closed ? n - 1 : n;
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + last) % last : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % last : Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    L.push([pts[i][0] - dy * w / 2, pts[i][1] + dx * w / 2]);
    Rr.push([pts[i][0] + dy * w / 2, pts[i][1] - dx * w / 2]);
  }
  return [L, Rr];
}
const ROAD_Z = 0.25; // decals float this far above their sheet, so the depth test never fights it

/** r3-03: a tier may share a shadow channel (`ch`): every built plot's pad uses one, so 30+ pads fit
 *  the 8 channels (r2-12's trick). */
const chOf = (isl, k) => (k < 0 ? -1 : isl.tiers[k].ch ?? k);
/** r3-03: back from projected space to world space (z = (D - 2Y) / 3, since D = x + y + z). */
export function worldOf(P) {
  const z = (P[2] - 2 * P[1]) / 3, s = P[2] - z, d = P[0] / 0.8660254037844386;
  return [(s + d) / 2, (s - d) / 2, z];
}

/** Projected-space vertex. */
const P3 = (p) => { const [X, Y] = proj(p[0], p[1], p[2] || 0); return [X, Y, Dof(p)]; };

function bboxCentre(ps) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [X, Y] of ps) { x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
  return [(x0 + x1) / 2, (y0 + y1) / 2];
}

/**
 * r2-07: every shadow an island casts, for the current iso.js SHADOW vector: on each tier top
 * (the tier above, the props standing there) and on the water. Split out of buildIsland so the
 * ambience can rebake shadows when the sun moves, without rebuilding any geometry.
 */
export function islandShadows(isl) {
  const nCh = Math.max(...isl.tiers.map((t, k) => chOf(isl, k))) + 1;
  const shadowsOnTier = Array.from({ length: nCh }, () => []);
  const waterShadows = [];
  // r3-03: a concave island (the lobed mainland) can't use a convex hull: the hull would darken its
  // coves. Its shadow is the outline itself, slid along the shadow vector (the part under the land is hidden).
  const slid = (poly, z, baseZ) => poly.map((p) => proj(...shadowOf([p[0], p[1], z], baseZ), baseZ));
  if (isl.concave) waterShadows.push({ pts: slid(isl.tiers[0].poly, isl.tiers[0].z0 + isl.tiers[0].h, 0), blur: 7, alpha: 0.42 });
  else {
    const sp = [];
    isl.tiers.forEach((t) => t.poly.forEach((p) => { sp.push(p); sp.push(shadowOf([p[0], p[1], t.z0 + t.h], 0)); }));
    waterShadows.push({ pts: hull(sp).map(([x, y]) => proj(x, y, 0)), blur: 7, alpha: 0.42 });
  }
  for (const p of isl.props.filter((p) => p.water)) {
    waterShadows.push({ pts: hull(propVerts(p).map((v) => shadowOf(v, 0))).map(([x, y]) => proj(x, y, 0)), blur: 1.3, alpha: 0.28 });
  }
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    const under = t.base ?? k - 1; // r2-06: the tier this one sits on (not always k - 1)
    if (under >= 0) {
      const pts = isl.concave ? slid(t.poly, ztop, t.z0) : (() => { const s = []; t.poly.forEach((p) => { s.push(p); s.push(shadowOf([p[0], p[1], ztop], t.z0)); }); return hull(s).map(([x, y]) => proj(x, y, t.z0)); })();
      shadowsOnTier[chOf(isl, under)].push({ pts, blur: t.ch != null ? 1.6 : 2.6, alpha: t.ch != null ? 0.3 : 0.38 });
    }
    for (const p of isl.props.filter((p) => p.tier === k && !p.water)) {
      for (const part of p.shadowParts || [propVerts(p)]) {
        shadowsOnTier[chOf(isl, k)].push({ pts: hull(part.map((q) => shadowOf(q, p.base[2]))).map(([x, y]) => proj(x, y, p.base[2])), blur: 1.3, alpha: 0.34 });
        // r3-03: a prop on a shared-channel pad also shades the meadow around the pad (its shadow
        // no longer stops at the pad's edge)
        if (t.ch != null && under >= 0) {
          const zb = t.z0;
          shadowsOnTier[chOf(isl, under)].push({ pts: hull(part.map((q) => shadowOf(q, zb))).map(([x, y]) => proj(x, y, zb)), blur: 1.3, alpha: 0.34 });
        }
      }
    }
  });
  return { shadowsOnTier, waterShadows };
}

/**
 * Builds one island. `ctx.rect` is the island's shadow-texture rectangle in projected space.
 * Returns the arrays; the GL side wraps them in buffers.
 */
export function buildIsland(isl) {
  const w = new Writer();
  const tail = new Writer(); // ribbons (cut edges, telegraph wires): drawn after the faces
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (x, y, z) => { const [X, Y] = proj(x, y, z); bb[0] = Math.min(bb[0], X); bb[1] = Math.min(bb[1], Y); bb[2] = Math.max(bb[2], X); bb[3] = Math.max(bb[3], Y); };
  const { shadowsOnTier, waterShadows } = islandShadows(isl); // [{ pts: projected 2D, blur, alpha }]
  const water = { rings: [], shadows: waterShadows };
  const lamps = [];
  let beam = null;

  // --- on the water ---
  const t0 = isl.tiers[0], c0 = t0.center;
  const ring = (k) => t0.poly.map(([x, y]) => [c0[0] + (x - c0[0]) * k, c0[1] + (y - c0[1]) * k]);
  if (isl.foam && isl.foam.length === 2) {
    // r3-03: the mainland's foam lines are offsets of its coast (grow.js), triangulated (not a fan:
    // a fan from the centre would spill foam across the coves)
    isl.foam.forEach((poly, k) => {
      const pts = poly.map(([x, y]) => proj(x, y, 0));
      const tris = earcut2(poly).flat().map((i) => pts[i]);
      water.rings.push({ pts, tris, color: k ? WATER.foam : WATER.light, alpha: k ? 0.75 : 0.5 });
    });
  } else {
    water.rings.push({ pts: ring(1 + 16 / isl.r).map(([x, y]) => proj(x, y, 0)), color: WATER.light, alpha: 0.5 });
    water.rings.push({ pts: ring(1 + 6 / isl.r).map(([x, y]) => proj(x, y, 0)), color: WATER.foam, alpha: 0.75 });
  }

  // faces: pts are 3D world points (convex unless concave = true)
  // r2-07: nrm = the face's world normal (the shaders relight side faces toward the live light);
  // [0, 0, 0] = never relit (tops, ribbons)
  // r3-03: aMask.y = rise weight (land that just arrived, rising out of the sea), aMask.z = build
  // weight (a plot that was just built, popping up out of the meadow). `wt` fixes both for a whole
  // face (props: by their base); otherwise tier faces take the rise weight per vertex.
  const riseAt = isl.rise;
  const wOf = (p, wt, tierAnim) => wt || [riseAt ? riseAt(p[0], p[1]) : 0, tierAnim ? 1 : 0];
  const face = (W, pts, fill, { alpha = 1, mask = -1, dev = 0, anim = 0, lam = null, concave = false, centre = null, nrm = null, wt = null, tierAnim = false, sub = 0, mo = null } = {}) => {
    const [mA, mP] = mo || NO_MOTION;
    if (mo) W.moving = true;
    const pp = pts.map(P3);
    const cen = centre || bboxCentre(pp);
    let tris;
    if (concave) tris = earcut2(pts.map((p) => [p[0], p[1]]));
    else { tris = []; for (let i = 1; i < pts.length - 1; i++) tris.push([0, i, i + 1]); }
    let tp = tris.map((t) => t.map((i) => pts[i]));
    if (sub > 0) tp = subdivide(tp, sub); // r3-03: small triangles, so a rising lobe bends the top locally
    const c = hex(fill);
    for (const tri of tp) for (const p of tri) {
      const [X, Y, D] = P3(p);
      const wv = wOf(p, wt, tierAnim);
      W.pos.push(X, -Y, D);
      W.col.push(c[0], c[1], c[2], alpha);
      W.uv.push(X, Y); // remapped to the texture rect later
      W.mask.push(mask, wv[0], wv[1], wv[2] || 0);
      W.cen.push(cen[0], cen[1]);
      W.ext.push(lam ? (p[2] || 0) - lam[0] : 0, lam ? lam[1] : 0, dev, anim);
      if (nrm) W.nrm.push(nrm[0], nrm[1], nrm[2], 1); else W.nrm.push(0, 0, 0, 0);
      W.mot.push(...mA); W.piv.push(...mP);
    }
  };
  /** A flat ribbon along a projected 2D polyline: [X, Y, D] points; width in projected units. */
  const ribbon = (W, pts, width, fill, { alpha = 1, mask = -1, bias = 0.4, plane = null, cap = true, centre = null, wt = null, tierAnim = false } = {}) => {
    const c = hex(fill);
    const wv = wOf(worldOf(pts[0]), wt, tierAnim);
    const m = [mask, wv[0], wv[1], wv[2] || 0];
    const cen = centre || bboxCentre(pts);
    const hw = width / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1];
      let dx = B[0] - A[0], dy = B[1] - A[1];
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const nx = -dy * hw, ny = dx * hw, ex = cap ? dx * hw : 0, ey = cap ? dy * hw : 0;
      const corner = (P, sx, sy, e) => {
        const X = P[0] + sx + e * ex, Y = P[1] + sy + e * ey;
        const D = plane !== null ? 2 * Y + 3 * plane : P[2];
        return [X, Y, D + bias];
      };
      const q = [corner(A, nx, ny, -1), corner(B, nx, ny, 1), corner(B, -nx, -ny, 1), corner(A, -nx, -ny, -1)];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [X, Y, D] = q[k];
        W.pos.push(X, -Y, D); W.col.push(c[0], c[1], c[2], alpha); W.uv.push(X, Y); W.mask.push(...m);
        W.cen.push(cen[0], cen[1]); W.ext.push(0, 0, 3, 0); W.nrm.push(0, 0, 0, 0); W.mot.push(0, 0, 0, 0); W.piv.push(0, 0, 0, 0);
      }
    }
  };
  const propFaces = (p) => {
    const wt = [riseAt ? riseAt(p.base[0], p.base[1]) : 0, p.anim === 'build' ? 1 : 0, 1];
    for (const m of p.meshes) for (const { f, n, mo = motionAttrs(m.motion) } of meshFaces(m)) {
      // grass tufts are only dots in dev mode, so they don't get a void fill.
      // r2-07: anim 3 = a light (windows, lamp glass) that's off by day and lit at dusk; lamp-coloured
      // pennants (thin meshes) stay plain paper. Tops (n.z > 0.92) take the top colour: never relit,
      // but flagged (w = 2) so snow can settle on them.
      const light = f.mat === 'lamp' && !m.thin && !f.cls;
      const top = n[2] > 0.92;
      face(w, f.p, faceFill(f.mat, n, jit(f.p)), { dev: p.type === 'tuft' ? 3 : f.mat === 'lamp' ? 2 : 0, anim: f.cls === 'blink' ? 1 : f.cls === 'flicker' ? 2 : light ? 3 : 0, nrm: top ? [0, 0, 2] : n, wt, mo });
    }
  };

  // --- the card layers (same order and jitter sequence as r1-03's render-paper.js) ---
  const deferred = [];
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    t.poly.forEach(([x, y]) => { grow(x, y, ztop); grow(x, y, t.z0); });
    const sides = [];
    t.poly.forEach((a, i) => {
      const b = t.poly[(i + 1) % t.poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const n = [dy / l, -dx / l, 0];
      if (n[0] + n[1] > 0.02) sides.push({ a, b, n, d: a[0] + a[1] + b[0] + b[1] });
    });
    sides.sort((p, q) => p.d - q.d);
    const band = Math.min(1.5, t.h * 0.2);
    for (const s of sides) {
      const { a, b, n } = s;
      const fill = faceFill(t.side, n, jit([[a[0], a[1], t.z0], [b[0], b[1], ztop]]));
      const ta = t.anim === 'build';
      face(w, [[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop - band], [a[0], a[1], ztop - band]], fill, { lam: [t.z0, ztop - band - 0.8 - t.z0], nrm: n, tierAnim: ta });
      const bf = faceFill(t.top, n, 0);
      face(w, [[a[0], a[1], ztop - band], [b[0], b[1], ztop - band], [b[0], b[1], ztop], [a[0], a[1], ztop]], bf, { nrm: n, tierAnim: ta });
    }
    const top = faceFill(t.top, [0, 0, 1], jit(t.poly.map(([x, y]) => [x, y, ztop])));
    const big = riseAt && t.ch == null; // r3-03: only the big sheets need subdividing for the rise
    face(w, t.poly.map(([x, y]) => [x, y, ztop]), top, { mask: chOf(isl, k), dev: 1, concave: true, nrm: [0, 0, 2], tierAnim: t.anim === 'build', sub: big ? 22 : 0, centre: big ? bboxCentre(t.poly.map(([x, y]) => P3([x, y, ztop]))) : null });
    // the light cut edge around the top sheet (r1-03: a 0.9-wide stroke on the top face)
    const ring3 = t.poly.map(([x, y]) => P3([x, y, ztop]));
    const cutCol = mix(top, '#fffaf0', 0.5);
    for (let i = 0; i < ring3.length; i++) ribbon(tail, [ring3[i], ring3[(i + 1) % ring3.length]], 0.9, cutCol, { mask: chOf(isl, k), plane: ztop, bias: 0.35, centre: bboxCentre(ring3), tierAnim: t.anim === 'build' });

    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    for (const p of mine) propVerts(p).forEach((q) => grow(...q));
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p);
      else propFaces(p);
    }
  });
  deferred.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
  for (const p of deferred) propFaces(p);
  for (const p of isl.props.filter((p) => p.water)) { propFaces(p); propVerts(p).forEach((q) => grow(...q)); }

  // r2-09/r2-12: decals (footpaths, cleared ground, allotments, furrows), flat card laid on a sheet,
  // drawn with the ribbons after the faces
  for (const rd of isl.roads || []) {
    const z = rd.z + ROAD_Z, mask = chOf(isl, rd.tier ?? -1);
    if (rd.poly) {
      const fill = faceFill(rd.mat || 'sand', [0, 0, 1], 0.03);
      face(tail, rd.poly.map(([x, y]) => [x, y, z]), fill, { mask, concave: true });
      continue;
    }
    const [L, Rr] = roadEdges(rd.pts, rd.w || 4.6, rd.closed);
    for (let i = 0; i < rd.pts.length - 1; i++) {
      const q = [[...L[i], z], [...L[i + 1], z], [...Rr[i + 1], z], [...Rr[i], z]];
      face(tail, q, faceFill(rd.mat || 'sand', [0, 0, 1], (rd.mat ? 0 : 0.025) + jit(q) * 0.2), { mask });
    }
  }

  // telegraph wires: r1-03 draws a quadratic sag in projected space
  const curve = (a, b, n = 10) => {
    const A = P3(a), B = P3(b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag];
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * A[0] + 2 * u * t * M[0] + t * t * B[0], u * u * A[1] + 2 * u * t * M[1] + t * t * B[1], A[2] + (B[2] - A[2]) * t]);
    }
    return out;
  };
  for (const [a, b] of isl.wires) ribbon(tail, curve(a, b), 0.5, '#3a342c', { alpha: 0.85, bias: 1, cap: false });

  for (const p of isl.props) {
    for (const l of p.lamps || []) lamps.push({ p: P3(l), r: p.beam ? 16 : 9, rw: p.beam ? 12 : 7 });
    if (p.beam) beam = p.beam;
  }

  // labels
  let [lx] = proj(...c0);
  const labelY = Math.max(...t0.poly.map(([x, y]) => proj(x, y, 0)[1])) + 16;
  // r3-03: the lobed mainland's name sits under its southernmost shore, wherever that has grown to
  if (isl.concave) { const lo = t0.poly.map(([x, y]) => proj(x, y, 0)).reduce((a, b) => (b[1] > a[1] ? b : a)); lx = lo[0]; }
  const landmarks = isl.props.filter((p) => p.label).map((p) => {
    const v = propVerts(p);
    const ztop = Math.max(...v.map((q) => q[2]));
    // r2-06: the slug links a landmark to its project page; the hull makes the landmark tappable
    return { label: p.label, slug: p.slug, at: proj(p.base[0], p.base[1], ztop + 2), base: proj(...p.base), hull: hull(v.map((q) => proj(...q))) };
  });

  // hit-test hull (projected 2D, island at rest)
  const hp = [];
  isl.tiers.forEach((t) => t.poly.forEach(([x, y]) => { hp.push(proj(x, y, t.z0)); hp.push(proj(x, y, t.z0 + t.h)); }));
  isl.props.forEach((p) => propVerts(p).forEach((q) => hp.push(proj(...q))));

  // r3-03: the lobed mainland is tapped by its own outline (its convex hull would catch taps in the coves)
  let hitPolys = null;
  if (isl.concave) {
    const t0 = isl.tiers[0], tm = isl.tiers[2];
    hitPolys = [t0.poly.map(([x, y]) => proj(x, y, 0)), t0.poly.map(([x, y]) => proj(x, y, t0.z0 + t0.h)), tm.poly.map(([x, y]) => proj(x, y, tm.z0 + tm.h))];
  }
  const lines = buildWire(isl);
  const propFaceCount = isl.props.filter((p) => p.type !== 'tuft').reduce((a, p) => a + p.meshes.reduce((b, m) => b + meshFaces(m).length, 0), 0) + isl.wires.length;
  return { propFaceCount, w, tail, bbox: bb, labelAt: [lx, labelY], landmarks, shadowsOnTier, water, lamps, beam, lines, hitHull: hull(hp), hitPolys };
}

// ---------- dev-mode wire edges ----------
export const LINE_CLS = { t: 0, p: 1, k: 2, cable: 3, lamp: 4, deco: 5, node: 6 };
const LINE_COL = { 0: '#a4b48e', 1: '#c9c3ad', 2: '#efe6cf', 3: '#8f9a80', 4: '#ee9a42', 5: '#6d7862', 6: '#efe6cf' };
export const LINE_STRIDE = 16; // a(3) b(3) w(3: r3-03 rise, build, unused; was the colour) cls width anim s0 s1 cx cy

/** Edges from the same faces render-wire.js draws (hidden-line look), de-duplicated. */
export function buildWire(isl, extra = null) {
  const out = [];
  const seen = new Set();
  const key = (p) => p.map((v) => v.toFixed(2)).join(',');
  const deco = isl && isl.deco;
  // r3-03: the colour slot (unread since r2-11's palette uniforms) carries the rise and build weights
  const riseAt = isl && isl.rise;
  let cur = null; // the prop (or tier) being wired: [rise, build], or null = by position
  // a prop's `glow` (0–1, default 1) dims and tightens its edges' glow in dev mode (the knick-knacks:
  // many small edges close together would otherwise glow into one blob). It rides in the anim slot
  // as 2 + glow; 0 and 1 there still mean plain and blinking.
  let glowK = 1;
  // knick-knack motion rides beside the lines, 8 floats per line (out.mot), when anything moves
  let curMo = null;
  const mot = [];
  const push = (A, B, cls, width, anim, s0, s1, cen) => {
    if (glowK < 1 && !anim) anim = 2 + glowK * 0.99;
    const [mA, mP] = curMo || NO_MOTION;
    mot.push(...mA, ...mP);
    if (curMo) out.moving = true;
    let wr = 0, wb = 0, wp = 0;
    if (cur) { wr = cur[0]; wb = cur[1]; wp = cur[2] || 0; }
    else if (riseAt) { const m = worldOf([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]); wr = riseAt(m[0], m[1]); }
    out.push(A[0], -A[1], A[2], B[0], -B[1], B[2], wr, wb, wp, deco && cls !== LINE_CLS.node ? LINE_CLS.deco : cls, width, anim, s0, s1, cen[0], cen[1]);
  };
  /** A closed path (one SVG <path pathLength=1>): its edges, with the path parameter of each. */
  const outline = (pts3, cls, width, anim = 0) => {
    const pp = pts3.map(P3);
    const n = pp.length;
    const lens = pp.map((p, i) => { const q = pp[(i + 1) % n]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
    const total = lens.reduce((a, b) => a + b, 0) || 1;
    const cen = bboxCentre(pp);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const s0 = acc / total; acc += lens[i];
      const k1 = key(pts3[i]), k2 = key(pts3[(i + 1) % n]);
      const k = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1;
      if (seen.has(k)) continue;
      seen.add(k);
      push(pp[i], pp[(i + 1) % n], cls, width, anim, s0, acc / total, cen);
    }
  };
  const dotAt = (p3, cen) => { const P = P3(p3); push(P, P, LINE_CLS.node, 2.4, 0, 0, 0, cen); };
  const meshWire = (mesh, cls) => {
    curMo = motionAttrs(mesh.motion);
    for (const { f } of meshFaces(mesh)) {
      const lamp = f.mat === 'lamp';
      const c = lamp ? LINE_CLS.lamp : cls;
      const width = cls === LINE_CLS.p ? 0.75 : 0.9;
      outline(f.p, c, width, f.cls === 'blink' ? 1 : 0);
    }
    curMo = null;
  };
  out.mot = mot;
  if (extra) { for (const m of extra) meshWire(m, LINE_CLS.k); return out; }

  const islCen = proj(isl.center[0], isl.center[1], 0);
  const dots = [];
  const deferred = [];
  const propWire = (p) => {
    cur = [riseAt ? riseAt(p.base[0], p.base[1]) : 0, p.anim === 'build' ? 1 : 0, 1];
    glowK = Math.max(0, Math.min(1, p.glow ?? 1));
    for (const m of p.meshes) meshWire(m, p.label ? LINE_CLS.k : LINE_CLS.p);
    cur = null; glowK = 1;
  };
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    const sides = [];
    t.poly.forEach((a, i) => {
      const b = t.poly[(i + 1) % t.poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const n = [dy / l, -dx / l, 0];
      if (n[0] + n[1] > 0.02) sides.push({ a, b, d: a[0] + a[1] + b[0] + b[1] });
    });
    sides.sort((p, q) => p.d - q.d);
    if (t.anim === 'build') cur = [0, 1];
    for (const { a, b } of sides) outline([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop], [a[0], a[1], ztop]], LINE_CLS.t, 0.9);
    outline(t.poly.map(([x, y]) => [x, y, ztop]), LINE_CLS.t, 0.9);
    cur = null;
    for (const [x, y] of t.poly) dots.push([x, y, ztop]);
    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (p.type === 'tuft') { dots.push(p.base); continue; }
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p); else propWire(p);
    }
  });
  for (const p of deferred) propWire(p);
  for (const p of isl.props.filter((p) => p.water)) propWire(p);
  // cables (the telegraph line): the same sagging curve, as a polyline path
  for (const [a, b] of isl.wires) {
    const A = P3(a), B = P3(b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag];
    const n = 10, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * A[0] + 2 * u * t * M[0] + t * t * B[0], u * u * A[1] + 2 * u * t * M[1] + t * t * B[1], A[2] + (B[2] - A[2]) * t]); }
    const cen = bboxCentre(pts);
    for (let i = 0; i < n; i++) push(pts[i], pts[i + 1], LINE_CLS.cable, 0.7, 0, i / n, (i + 1) / n, cen);
  }
  // r2-09: decals as cable-coloured edges (patches as a closed outline)
  for (const rd of isl.roads || []) {
    const z = rd.z + ROAD_Z;
    if (rd.poly) { outline(rd.poly.map(([x, y]) => [x, y, z]), LINE_CLS.cable, 0.7); continue; }
    if (rd.kind === 'furrow') continue; // furrows stay paper-only: the wireframe keeps the patch outline
    const [L, Rr] = roadEdges(rd.pts, rd.w || 4.6, rd.closed);
    for (const side of [L, Rr]) for (let i = 0; i < side.length - 1; i++) {
      const A = P3([...side[i], z]), B = P3([...side[i + 1], z]);
      push(A, B, LINE_CLS.cable, 0.6, 0, i / side.length, (i + 1) / side.length, bboxCentre([A, B]));
    }
  }
  for (const d of dots) dotAt(d, islCen);
  return out;
}

/** The paper boat's faces at a given pose (rebuilt each frame it moves: about 30 faces). */
export function boatFaces(meshes) {
  const out = [];
  for (const m of meshes) for (const { f, n } of meshFaces(m)) out.push({ pts: f.p, fill: faceFill(f.mat, n, 0) });
  return out;
}
export { P3, hex, bboxCentre, Dof };
