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

/** r1-03's meshFaces: front faces only, normals pointing out, sorted back to front. */
export function meshFaces(mesh) {
  const mc = centroid(mesh.faces.flatMap((f) => f.p));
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
  return out.sort((a, b) => a.depth - b.depth);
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
    if (!cut) break;
  }
  if (idx.length === 3) tris.push(idx.slice());
  return tris;
}

// ---------- vertex writer ----------
class Writer {
  constructor() { this.pos = []; this.col = []; this.uv = []; this.mask = []; this.cen = []; this.ext = []; }
  get count() { return this.pos.length / 3; }
}

/** r2-09: a road's two edges in world space (a flat strip of width w along a polyline). */
export function roadEdges(pts, w, closed = false) {
  const n = pts.length, L = [], Rr = [];
  const last = closed ? n - 1 : n; // a closed loop repeats its first point at the end
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + last) % last : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % last : Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    L.push([pts[i][0] - dy * w / 2, pts[i][1] + dx * w / 2]);
    Rr.push([pts[i][0] + dy * w / 2, pts[i][1] - dx * w / 2]);
  }
  return [L, Rr];
}
const ROAD_Z = 0.25; // roads float this far above their sheet, so the depth test never fights it

/** Projected-space vertex. */
const P3 = (p) => { const [X, Y] = proj(p[0], p[1], p[2] || 0); return [X, Y, Dof(p)]; };

function bboxCentre(ps) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [X, Y] of ps) { x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
  return [(x0 + x1) / 2, (y0 + y1) / 2];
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
  const shadowsOnTier = isl.tiers.map(() => []); // [{ pts: projected 2D, blur, alpha }]
  const water = { rings: [], shadows: [] };
  const lamps = [];
  let beam = null;

  // --- on the water ---
  const t0 = isl.tiers[0], c0 = t0.center;
  const ring = (k) => t0.poly.map(([x, y]) => [c0[0] + (x - c0[0]) * k, c0[1] + (y - c0[1]) * k]);
  if (isl.ringPolys) {
    // r2-13: a curved plot brings its own foam outlines (scaling a concave outline would smear it)
    water.rings.push({ pts: isl.ringPolys[0].map(([x, y]) => proj(x, y, 0)), color: WATER.light, alpha: 0.5, cen: isl.ringPolys[2] && proj(...isl.ringPolys[2], 0) });
    water.rings.push({ pts: isl.ringPolys[1].map(([x, y]) => proj(x, y, 0)), color: WATER.foam, alpha: 0.75, cen: isl.ringPolys[2] && proj(...isl.ringPolys[2], 0) });
  } else {
    water.rings.push({ pts: ring(1 + 16 / isl.r).map(([x, y]) => proj(x, y, 0)), color: WATER.light, alpha: 0.5 });
    water.rings.push({ pts: ring(1 + 6 / isl.r).map(([x, y]) => proj(x, y, 0)), color: WATER.foam, alpha: 0.75 });
  }
  if (t0.parts) {
    // r2-13: a curved plot is concave, so its drop shadow is the union of one hull per short piece
    // (drawn as one path, so the overlaps don't darken)
    const top = Math.max(...isl.tiers.map((t) => t.z0 + t.h));
    const polys = t0.parts.map((part) => hull([...part, ...part.map((p) => shadowOf([p[0], p[1], top], 0))]).map(([x, y]) => proj(x, y, 0)));
    water.shadows.push({ pts: polys, blur: 7, alpha: 0.42 });
  } else {
    const sp = [];
    isl.tiers.forEach((t) => t.poly.forEach((p) => { sp.push(p); sp.push(shadowOf([p[0], p[1], t.z0 + t.h], 0)); }));
    water.shadows.push({ pts: hull(sp).map(([x, y]) => proj(x, y, 0)), blur: 7, alpha: 0.42 });
  }
  for (const p of isl.props.filter((p) => p.water)) {
    water.shadows.push({ pts: hull(propVerts(p).map((v) => shadowOf(v, 0))).map(([x, y]) => proj(x, y, 0)), blur: 1.3, alpha: 0.28 });
  }

  // faces: pts are 3D world points (convex unless concave = true)
  const face = (W, pts, fill, { alpha = 1, mask = -1, dev = 0, anim = 0, lam = null, concave = false, centre = null } = {}) => {
    const pp = pts.map(P3);
    const cen = centre || bboxCentre(pp);
    let tris;
    if (concave) tris = earcut2(pts.map((p) => [p[0], p[1]]));
    else { tris = []; for (let i = 1; i < pts.length - 1; i++) tris.push([0, i, i + 1]); }
    const c = hex(fill);
    const m = [mask, 0, 0, 0]; // shadow channel (tier index), -1 = none
    for (const tri of tris) for (const i of tri) {
      const [X, Y, D] = pp[i];
      W.pos.push(X, -Y, D);
      W.col.push(c[0], c[1], c[2], alpha);
      W.uv.push(X, Y); // remapped to the texture rect later
      W.mask.push(...m);
      W.cen.push(cen[0], cen[1]);
      W.ext.push(lam ? pts[i][2] - lam[0] : 0, lam ? lam[1] : 0, dev, anim);
    }
  };
  /** A flat ribbon along a projected 2D polyline: [X, Y, D] points; width in projected units. */
  const ribbon = (W, pts, width, fill, { alpha = 1, mask = -1, bias = 0.4, plane = null, cap = true, centre = null } = {}) => {
    const c = hex(fill);
    const m = [mask, 0, 0, 0];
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
        W.cen.push(cen[0], cen[1]); W.ext.push(0, 0, 3, 0);
      }
    }
  };
  const propFaces = (p) => {
    for (const m of p.meshes) for (const { f, n } of meshFaces(m)) {
      // grass tufts are only dots in dev mode, so they don't get a void fill
      face(w, f.p, faceFill(f.mat, n, jit(f.p)), { dev: p.type === 'tuft' ? 3 : f.mat === 'lamp' ? 2 : 0, anim: f.cls === 'blink' ? 1 : f.cls === 'flicker' ? 2 : 0 });
    }
  };

  // --- the card layers (same order and jitter sequence as r1-03's render-paper.js) ---
  const deferred = [];
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    t.poly.forEach(([x, y]) => { grow(x, y, ztop); grow(x, y, t.z0); });
    const under = t.base ?? k - 1; // r2-06: the tier this one sits on (not always k - 1)
    if (under >= 0 && t.parts) {
      // r2-13: concave plots: one hull per piece, drawn as one path
      const polys = t.parts.map((part) => hull([...part, ...part.map((p) => shadowOf([p[0], p[1], ztop], t.z0))]).map(([x, y]) => proj(x, y, t.z0)));
      shadowsOnTier[under].push({ pts: polys, blur: 2.6, alpha: 0.38 });
    } else if (under >= 0) {
      const s = [];
      t.poly.forEach((p) => { s.push(p); s.push(shadowOf([p[0], p[1], ztop], t.z0)); });
      shadowsOnTier[under].push({ pts: hull(s).map(([x, y]) => proj(x, y, t.z0)), blur: 2.6, alpha: 0.38 });
    }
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
      face(w, [[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop - band], [a[0], a[1], ztop - band]], fill, { lam: [t.z0, ztop - band - 0.8 - t.z0] });
      const bf = faceFill(t.top, n, 0);
      face(w, [[a[0], a[1], ztop - band], [b[0], b[1], ztop - band], [b[0], b[1], ztop], [a[0], a[1], ztop]], bf);
    }
    const top = faceFill(t.top, [0, 0, 1], jit(t.poly.map(([x, y]) => [x, y, ztop])));
    face(w, t.poly.map(([x, y]) => [x, y, ztop]), top, { mask: k, dev: 1, concave: true });
    // the light cut edge around the top sheet (r1-03: a 0.9-wide stroke on the top face)
    const ring3 = t.poly.map(([x, y]) => P3([x, y, ztop]));
    const cutCol = mix(top, '#fffaf0', 0.5);
    for (let i = 0; i < ring3.length; i++) ribbon(tail, [ring3[i], ring3[(i + 1) % ring3.length]], 0.9, cutCol, { mask: k, plane: ztop, bias: 0.35, centre: bboxCentre(ring3) });

    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    for (const p of mine) {
      const v = propVerts(p);
      v.forEach((q) => grow(...q));
      shadowsOnTier[k].push({ pts: hull(v.map((q) => shadowOf(q, p.base[2]))).map(([x, y]) => proj(x, y, p.base[2])), blur: 1.3, alpha: 0.34 });
    }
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

  // r2-09: roads and squares, flat card strips laid on a sheet (drawn with the ribbons, after the faces)
  for (const rd of isl.roads || []) {
    const z = rd.z + ROAD_Z, mask = rd.tier ?? -1;
    if (rd.poly) {
      const fill = faceFill(rd.mat || 'sand', [0, 0, 1], 0.03);
      face(tail, rd.poly.map(([x, y]) => [x, y, z]), fill, { mask, concave: true });
      continue;
    }
    const [L, Rr] = roadEdges(rd.pts, rd.w || 4.6, rd.closed);
    // r2-13: zs gives a height per point (a ramp or a plank bridge); dash draws every other piece
    const zAt = (i) => (rd.zs ? rd.zs[i] + ROAD_Z : z);
    for (let i = 0; i < rd.pts.length - 1; i++) {
      if (rd.dash && i % 2) continue;
      const q = [[...L[i], zAt(i)], [...L[i + 1], zAt(i + 1)], [...Rr[i + 1], zAt(i + 1)], [...Rr[i], zAt(i)]];
      face(tail, q, faceFill(rd.mat || 'sand', [0, 0, 1], 0.025 + jit(q) * 0.2), { mask, alpha: rd.alpha ?? 1 });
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
  const [lx] = proj(...c0);
  const labelY = Math.max(...t0.poly.map(([x, y]) => proj(x, y, 0)[1])) + 16;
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

  const lines = buildWire(isl);
  const propFaceCount = isl.props.filter((p) => p.type !== 'tuft').reduce((a, p) => a + p.meshes.reduce((b, m) => b + meshFaces(m).length, 0), 0) + isl.wires.length;
  return { propFaceCount, w, tail, bbox: bb, labelAt: [lx, labelY], landmarks, shadowsOnTier, water, lamps, beam, lines, hitHull: hull(hp) };
}

// ---------- dev-mode wire edges ----------
export const LINE_CLS = { t: 0, p: 1, k: 2, cable: 3, lamp: 4, deco: 5, node: 6 };
const LINE_COL = { 0: '#a4b48e', 1: '#c9c3ad', 2: '#efe6cf', 3: '#8f9a80', 4: '#ee9a42', 5: '#6d7862', 6: '#efe6cf' };
export const LINE_STRIDE = 16; // a(3) b(3) col(3) cls width anim s0 s1 cx cy

/** Edges from the same faces render-wire.js draws (hidden-line look), de-duplicated. */
export function buildWire(isl, extra = null) {
  const out = [];
  const seen = new Set();
  const key = (p) => p.map((v) => v.toFixed(2)).join(',');
  const deco = isl && isl.deco;
  const push = (A, B, cls, width, anim, s0, s1, cen) => {
    const col = hex(LINE_COL[deco && cls !== LINE_CLS.node ? LINE_CLS.deco : cls]);
    out.push(A[0], -A[1], A[2], B[0], -B[1], B[2], col[0], col[1], col[2], deco && cls !== LINE_CLS.node ? LINE_CLS.deco : cls, width, anim, s0, s1, cen[0], cen[1]);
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
    for (const { f } of meshFaces(mesh)) {
      const lamp = f.mat === 'lamp';
      const c = lamp ? LINE_CLS.lamp : cls;
      const width = cls === LINE_CLS.p ? 0.75 : 0.9;
      outline(f.p, c, width, f.cls === 'blink' ? 1 : 0);
    }
  };
  if (extra) { for (const m of extra) meshWire(m, LINE_CLS.k); return out; }

  const islCen = proj(isl.center[0], isl.center[1], 0);
  const dots = [];
  const deferred = [];
  const propWire = (p) => { for (const m of p.meshes) meshWire(m, p.label ? LINE_CLS.k : LINE_CLS.p); };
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
    for (const { a, b } of sides) outline([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop], [a[0], a[1], ztop]], LINE_CLS.t, 0.9);
    outline(t.poly.map(([x, y]) => [x, y, ztop]), LINE_CLS.t, 0.9);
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
  // r2-09: roads as two cable-coloured edges (squares as a closed outline)
  for (const rd of isl.roads || []) {
    const z = rd.z + ROAD_Z;
    if (rd.poly) { outline(rd.poly.map(([x, y]) => [x, y, z]), LINE_CLS.cable, 0.7); continue; }
    const [L, Rr] = roadEdges(rd.pts, rd.w || 4.6, rd.closed);
    const zAt = (i) => (rd.zs ? rd.zs[i] + ROAD_Z : z);
    for (const side of [L, Rr]) for (let i = 0; i < side.length - 1; i++) {
      if (rd.dash && i % 2) continue;
      const A = P3([...side[i], zAt(i)]), B = P3([...side[i + 1], zAt(i + 1)]);
      push(A, B, LINE_CLS.cable, 0.7, 0, i / side.length, (i + 1) / side.length, bboxCentre([A, B]));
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
