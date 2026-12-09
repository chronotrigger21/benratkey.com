// Compiles geometry.js data into flat display lists, once per layout (no DOM, no canvas).
// It walks the faces in exactly the order r1-03's render-paper.js / render-wire.js do, and it
// consumes the same per-face tint jitter sequence, so every card face gets r1-03's exact colour.
//
// Coordinates are projected 2D "camera space" (world units at zoom 1), as Float32Arrays.
// The rasteriser (raster.js) turns these lists into cached bitmaps at a given scale.
//
// Paper ops:  { k:'poly', pts, fill, stroke?, lw?, a? }  { k:'shadow', pts, color, a, blur, clip? }
//             { k:'lines', d, stroke, lw, a }            { k:'quad', d:[ax,ay,cx,cy,bx,by], stroke, lw, a }
// Wire ops:   { k:'face', pts, cls }   { k:'cable', d }   (dots and lamp glows are separate arrays)
import { proj, VIEW, dot, newell, centroid, hull, shadowOf } from './iso.js';
import { faceFill, mix, WATER } from './palette.js';

let js = 7;
const jit = () => { js = (js * 16807) % 2147483647; return (js / 2147483647 - 0.5) * 0.09; };

const P3 = (pts) => {
  const a = new Float32Array(pts.length * 2);
  pts.forEach((p, i) => { const [X, Y] = proj(p[0], p[1], p[2] || 0); a[2 * i] = X; a[2 * i + 1] = Y; });
  return a;
};
const P2 = (pts, z = 0) => P3(pts.map((p) => [p[0], p[1], z]));

/** r1-01's culling and painter's order for one mesh (copied from render-paper.js). */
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

/** Paper faces of one mesh as ops (jitter on, as meshSVG). Faces with a CSS loop class (blink,
 *  flicker) are also returned in `anim` so the page can redraw just those few each frame. */
function meshOps(mesh, ops, anim, jitter = true) {
  for (const { f, n } of meshFaces(mesh)) {
    const fill = faceFill(f.mat, n, jitter ? jit() : 0);
    const op = { k: 'poly', pts: P3(f.p), fill, stroke: fill, lw: 0.5 };
    ops.push(op);
    if (f.cls && anim) anim.push({ cls: f.cls, pts: op.pts, fill });
  }
}

/** The paper look: `water` (on the sea, never bobs) and `body` (the island, bobs and lifts). */
function compilePaper(isl) {
  const water = [], body = [], anim = [], lamps = [], beams = [];
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (x, y, z) => { const [X, Y] = proj(x, y, z); bb[0] = Math.min(bb[0], X); bb[1] = Math.min(bb[1], Y); bb[2] = Math.max(bb[2], X); bb[3] = Math.max(bb[3], Y); };

  const t0 = isl.tiers[0], c0 = t0.center;
  const ring = (k) => t0.poly.map(([x, y]) => [c0[0] + (x - c0[0]) * k, c0[1] + (y - c0[1]) * k]);
  water.push({ k: 'poly', pts: P2(ring(1 + 16 / isl.r)), fill: WATER.light, a: 0.5 });
  water.push({ k: 'poly', pts: P2(ring(1 + 6 / isl.r)), fill: WATER.foam, a: 0.75 });
  const sp = [];
  isl.tiers.forEach((t) => t.poly.forEach((p) => { sp.push(p); sp.push(shadowOf([p[0], p[1], t.z0 + t.h], 0)); }));
  water.push({ k: 'shadow', pts: P2(hull(sp)), color: WATER.shadow, a: 0.42, blur: 7 });
  for (const p of isl.props.filter((p) => p.water)) {
    water.push({ k: 'shadow', pts: P2(hull(propVerts(p).map((v) => shadowOf(v, 0)))), color: WATER.shadow, a: 0.28, blur: 1.3 });
  }

  const deferred = [];
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    t.poly.forEach(([x, y]) => { grow(x, y, ztop); grow(x, y, t.z0); });
    if (k > 0) {
      const s = [];
      t.poly.forEach((p) => { s.push(p); s.push(shadowOf([p[0], p[1], ztop], t.z0)); });
      const below = isl.tiers[k - 1];
      body.push({ k: 'shadow', pts: P2(hull(s), t.z0), color: '#2a1f10', a: 0.38, blur: 2.6, clip: P2(below.poly, below.z0 + below.h) });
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
    const lam = [];
    for (const { a, b, n } of sides) {
      const fill = faceFill(t.side, n, jit());
      body.push({ k: 'poly', pts: P3([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop - band], [a[0], a[1], ztop - band]]), fill, stroke: fill, lw: 0.5 });
      const bf = faceFill(t.top, n, 0);
      body.push({ k: 'poly', pts: P3([[a[0], a[1], ztop - band], [b[0], b[1], ztop - band], [b[0], b[1], ztop], [a[0], a[1], ztop]]), fill: bf, stroke: bf, lw: 0.5 });
      for (let zz = t.z0 + 2.4; zz < ztop - band - 0.8; zz += 2.4) {
        const [X1, Y1] = proj(a[0], a[1], zz), [X2, Y2] = proj(b[0], b[1], zz);
        lam.push(X1, Y1, X2, Y2);
      }
    }
    if (lam.length) body.push({ k: 'lines', d: new Float32Array(lam), stroke: '#2a1f10', lw: 0.45, a: 0.17 });
    const top = faceFill(t.top, [0, 0, 1], jit());
    body.push({ k: 'poly', pts: P2(t.poly, ztop), fill: top, stroke: mix(top, '#fffaf0', 0.5), lw: 0.9 });

    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    for (const p of mine) {
      const v = propVerts(p);
      v.forEach((q) => grow(...q));
      body.push({ k: 'shadow', pts: P2(hull(v.map((q) => shadowOf(q, p.base[2]))), p.base[2]), color: '#2a1f10', a: 0.34, blur: 1.3, clip: P2(t.poly, ztop) });
    }
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p);
      else p.meshes.forEach((m) => meshOps(m, body, anim));
    }
  });
  deferred.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
  for (const p of deferred) p.meshes.forEach((m) => meshOps(m, body, anim));
  for (const p of isl.props.filter((p) => p.water)) { p.meshes.forEach((m) => meshOps(m, body, anim)); propVerts(p).forEach((q) => grow(...q)); }

  for (const [a, b] of isl.wires) {
    const A = proj(...a), B = proj(...b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    body.push({ k: 'quad', d: [A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag, B[0], B[1]], stroke: '#3a342c', lw: 0.5, a: 0.85 });
  }
  for (const p of isl.props) {
    for (const l of p.lamps || []) { const [X, Y] = proj(...l); lamps.push({ X, Y, r: p.beam ? 16 : 9, wr: p.beam ? 12 : 7 }); }
    if (p.beam) beams.push(p.beam);
  }

  const [lx] = proj(...c0);
  const labelY = Math.max(...t0.poly.map(([x, y]) => proj(x, y, 0)[1])) + 16;
  const landmarks = isl.props.filter((p) => p.label).map((p) => {
    const v = propVerts(p);
    const ztop = Math.max(...v.map((q) => q[2]));
    return { label: p.label, at: proj(p.base[0], p.base[1], ztop + 2) };
  });
  return { water, body, anim, lamps, beams, bbox: bb, labelAt: [lx, labelY], landmarks };
}

/** The dev look, hidden-line only (r1-03's default): same walk as renderIslandWire(isl, false). */
function compileWire(isl) {
  const ops = [], dots = [], anim = [];
  let faces = 0;
  const meshW = (mesh, cls) => {
    for (const { f } of meshFaces(mesh)) {
      const c = cls + (f.mat === 'lamp' ? ' lamp' : '');
      const op = { k: 'face', pts: P3(f.p), cls: c };
      ops.push(op); faces++;
      if (f.cls === 'blink') anim.push(op);
    }
  };
  const propWire = (p) => p.meshes.forEach((m) => meshW(m, p.label ? 'k' : 'p'));
  const deferred = [];
  isl.tiers.forEach((t, k) => {
    const ztop = t.z0 + t.h;
    const sides = [];
    t.poly.forEach((a, i) => {
      const b = t.poly[(i + 1) % t.poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (dy / l - dx / l > 0.02) sides.push({ a, b, d: a[0] + a[1] + b[0] + b[1] });
    });
    sides.sort((p, q) => p.d - q.d);
    for (const { a, b } of sides) { ops.push({ k: 'face', pts: P3([[a[0], a[1], t.z0], [b[0], b[1], t.z0], [b[0], b[1], ztop], [a[0], a[1], ztop]]), cls: 't' }); faces++; }
    ops.push({ k: 'face', pts: P2(t.poly, ztop), cls: 't top' }); faces++;
    for (const [x, y] of t.poly) dots.push(...proj(x, y, ztop));
    const mine = isl.props.filter((p) => p.tier === k && !p.water);
    const next = isl.tiers[k + 1];
    const nextMaxY = next ? Math.max(...next.poly.map(([x, y]) => proj(x, y, next.z0)[1])) : Infinity;
    mine.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
    for (const p of mine) {
      if (p.type === 'tuft') { dots.push(...proj(...p.base)); continue; }
      if (proj(...p.base)[1] > nextMaxY) deferred.push(p);
      else propWire(p);
    }
  });
  deferred.sort((p, q) => p.base[0] + p.base[1] - q.base[0] - q.base[1]);
  for (const p of deferred) propWire(p);
  for (const p of isl.props.filter((p) => p.water)) propWire(p);
  for (const [a, b] of isl.wires) {
    const A = proj(...a), B = proj(...b);
    const sag = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.12 + 2;
    ops.push({ k: 'cable', d: [A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag, B[0], B[1]] }); // not counted, as in r1-03
  }
  return { ops, dots: new Float32Array(dots), anim, faces };
}

/** Everything the page needs per island. Call once per layout (portrait or landscape). */
export function compileWorld(world) {
  js = 7; // r1-03's first build starts the jitter sequence here
  const R = world.islands.map((isl) => {
    const paper = compilePaper(isl);
    const wire = compileWire(isl);
    // hit-test hull and the padded bounds of each look (projected, world units)
    const pts = [];
    isl.tiers.forEach((t) => t.poly.forEach(([x, y]) => { pts.push(proj(x, y, t.z0)); pts.push(proj(x, y, t.z0 + t.h)); }));
    isl.props.forEach((p) => propVerts(p).forEach((v) => pts.push(proj(...v))));
    return { isl, ...paper, paper, wire, hull: hull(pts) };
  });
  R.sort((a, b) => a.isl.center[0] + a.isl.center[1] - (b.isl.center[0] + b.isl.center[1]));
  return R;
}

/** Bounds of an op list (projected), padded by `pad` world units. */
export function opsBounds(ops, pad = 0, extra = []) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (a, n = a.length) => { for (let i = 0; i < n; i += 2) { if (a[i] < b[0]) b[0] = a[i]; if (a[i] > b[2]) b[2] = a[i]; if (a[i + 1] < b[1]) b[1] = a[i + 1]; if (a[i + 1] > b[3]) b[3] = a[i + 1]; } };
  for (const op of ops) add(op.pts || op.d);
  for (const a of extra) add(a);
  return [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad];
}
