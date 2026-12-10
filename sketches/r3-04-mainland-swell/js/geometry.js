// Archipelago geometry as plain data. No DOM, no colours beyond material names.
//
//   ISLANDS (declarative) + the project list  ->  buildWorld()  ->  world = { islands: [...] }
//
// r2-06: the Projects island is no longer hand-placed. grow.js grows it from the project list
// (explicit tier polygons, plateaus that sit on the meadow via `base`), and every other island is
// pushed outward by however much the Projects island outgrew its old radius (`BASE_R`).
//
// Each built island has:
//   tiers: [{ poly:[[x,y]...], z0, h, side, top }]   stacked card layers (extruded polygons)
//   props: [{ tier, base:[x,y,z], meshes:[Mesh], label?, short?, water?, wires?, lamps? }]
// A Mesh is { faces:[{ p:[[x,y,z]...], mat, cls? }], thin? }. Every prop is built from a few
// primitives below (prism, box, cyl, frustum, cone, gable, thin faces), so another renderer
// (the r1-03 wireframe "dev mode") can draw the exact same faces as glowing outlines.

import { fromScreen } from './iso.js';
import { growMainland } from './grow.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- primitives ----------
const ngon = (cx, cy, r, n, rot = 0) =>
  Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const rrect = (cx, cy, w, d, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
};

export function prism(poly, z, h, mat, top = mat) {
  const faces = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    return { p: [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + h], [a[0], a[1], z + h]], mat };
  });
  faces.push({ p: poly.map(([x, y]) => [x, y, z + h]), mat: top });
  return { faces };
}
export const box = (cx, cy, z, w, d, h, mat, top, rot = 0) => prism(rrect(cx, cy, w, d, rot), z, h, mat, top);
export const cyl = (cx, cy, z, r, h, mat, n = 8, top, rot = 0) => prism(ngon(cx, cy, r, n, rot), z, h, mat, top);
export function frustum(cx, cy, z, r0, r1, h, mat, n = 8, top = mat, rot = 0) {
  const a = ngon(cx, cy, r0, n, rot), b = ngon(cx, cy, r1, n, rot);
  const faces = a.map((_, i) => { const j = (i + 1) % n; return { p: [[...a[i], z], [...a[j], z], [...b[j], z + h], [...b[i], z + h]], mat }; });
  faces.push({ p: b.map((q) => [...q, z + h]), mat: top });
  return { faces };
}
export function cone(cx, cy, z, r, h, mat, n = 7, rot = 0) {
  const a = ngon(cx, cy, r, n, rot);
  return { faces: a.map((q, i) => ({ p: [[...q, z], [...a[(i + 1) % n], z], [cx, cy, z + h]], mat })) };
}
/** Gable roof (or tent). Ridge runs along x when alongX, else along y. */
export function gable(cx, cy, z, w, d, h, mat, alongX = true, endMat = mat) {
  const zt = z + h;
  if (alongX) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2;
    return { faces: [
      { p: [[x0, y1, z], [x1, y1, z], [x1, cy, zt], [x0, cy, zt]], mat },
      { p: [[x0, y0, z], [x1, y0, z], [x1, cy, zt], [x0, cy, zt]], mat },
      { p: [[x0, y0, z], [x0, y1, z], [x0, cy, zt]], mat: endMat },
      { p: [[x1, y0, z], [x1, y1, z], [x1, cy, zt]], mat: endMat },
    ] };
  }
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2;
  return { faces: [
    { p: [[x1, y0, z], [x1, y1, z], [cx, y1, zt], [cx, y0, zt]], mat },
    { p: [[x0, y0, z], [x0, y1, z], [cx, y1, zt], [cx, y0, zt]], mat },
    { p: [[x0, y0, z], [x1, y0, z], [cx, y0, zt]], mat: endMat },
    { p: [[x0, y1, z], [x1, y1, z], [cx, y1, zt]], mat: endMat },
  ] };
}
/** Single-sided paper cut-outs (sails, flags, planes): drawn from whichever side faces you. */
export const thin = (...faces) => ({ faces, thin: true });

// ---------- props (physical details) ----------
export const PROPS = {
  tree(x, y, z, o, R) {
    const s = o.s || 1, m = o.mat || ['forest', 'moss', 'olive', 'forest'][Math.floor(R() * 4)], r = R() * 6;
    if (o.round) {
      return { top: z + 17 * s, meshes: [
        cyl(x, y, z, 1.3 * s, 6 * s, 'kraftDark', 5),
        frustum(x, y, z + 5 * s, 4.5 * s, 7.5 * s, 4 * s, m, 7, m, r),
        frustum(x, y, z + 9 * s, 7.5 * s, 4.5 * s, 4.5 * s, m, 7, m, r),
        cone(x, y, z + 13.5 * s, 4.5 * s, 3 * s, m, 7, r),
      ] };
    }
    return { top: z + 21 * s, meshes: [
      cyl(x, y, z, 1.4 * s, 5 * s, 'kraftDark', 5),
      cone(x, y, z + 4 * s, 8 * s, 12 * s, m, 7, r),
      cone(x, y, z + 10 * s, 6 * s, 11 * s, m, 7, r + 0.4),
    ] };
  },
  rock(x, y, z, o) {
    const s = o.s || 1;
    return { meshes: [frustum(x, y, z, 6 * s, 3.5 * s, 4 * s, 'slate', 6), frustum(x + 3 * s, y + 2 * s, z, 3 * s, 1.6 * s, 2.5 * s, 'slate', 5)] };
  },
  house(x, y, z, o) {
    const { w = 24, d = 18, h = 12, wall = 'cream', roof = 'oxblood', alongX = true } = o;
    const rh = o.rh || 9;
    const m = [box(x, y, z, w, d, h, wall)];
    m.push(box(x - w * 0.2, y + d / 2 + 0.3, z, 3.6, 0.6, 7, 'kraftDark'));
    m.push(box(x + w / 2 + 0.3, y - d * 0.15, z + h * 0.42, 0.6, 3.6, 3.6, 'lamp'));
    m.push(box(x + w * 0.22, y + d / 2 + 0.3, z + h * 0.42, 3.6, 0.6, 3.6, 'lamp'));
    m.push(gable(x, y, z + h, w + 3, d + 3, rh, roof, alongX, wall));
    if (o.chimney) m.push(box(x + w * 0.25, y - d * 0.18, z + h + rh * 0.45, 3, 3, rh * 0.75, 'kraftDark'));
    return { meshes: m, top: z + h + rh };
  },
  lighthouse(x, y, z) {
    const m = [cyl(x, y, z, 9, 4, 'slate', 9)];
    const segs = 4, H = 32, r0 = 7, r1 = 4.6;
    for (let i = 0; i < segs; i++) {
      const a = r0 + (r1 - r0) * (i / segs), b = r0 + (r1 - r0) * ((i + 1) / segs);
      m.push(frustum(x, y, z + 4 + (H / segs) * i, a, b, H / segs, i % 2 ? 'oxblood' : 'cream', 9));
    }
    const zt = z + 4 + H;
    m.push(cyl(x, y, zt, 6.4, 1.3, 'charcoal', 9));
    m.push(cyl(x, y, zt + 1.3, 3.6, 5, 'lamp', 8));
    m.push(cone(x, y, zt + 6.3, 5, 5.5, 'oxblood', 9));
    return { meshes: m, top: zt + 12, lamps: [[x, y, zt + 3.8]], beam: [x, y, zt + 3.8] };
  },
  pole(x, y, z, o) {
    const h = o.h || 30, rot = o.rot || 0;
    const c = Math.cos(rot + Math.PI / 2), s = Math.sin(rot + Math.PI / 2);
    return {
      meshes: [cyl(x, y, z, 0.9, h, 'kraftDark', 5), box(x, y, z + h - 3, 1.3, 12, 1.2, 'kraftDark', undefined, rot)],
      anchors: [[x + c * 5, y + s * 5, z + h - 1.8], [x - c * 5, y - s * 5, z + h - 1.8]],
      top: z + h,
    };
  },
  signpost(x, y, z) {
    const arm = (len, rot, zz, mat) => { const c = Math.cos(rot), s = Math.sin(rot); return box(x + c * len / 2.4, y + s * len / 2.4, zz, len, 1, 3.4, mat, undefined, rot); };
    return { meshes: [arm(13, 2.6, z + 8, 'kraft'), cyl(x, y, z, 0.9, 19, 'kraftDark', 5), arm(14, -0.35, z + 13.5, 'cream'), arm(11, 1.3, z + 4, 'parchment')], top: z + 19 };
  },
  dock(x, y, z, o) {
    const a = o.rot || 0, len = o.len || 34, c = Math.cos(a), s = Math.sin(a);
    const m = [];
    for (let i = 6; i <= len; i += 9) for (const k of [-1, 1]) {
      m.push(cyl(x + c * i - s * 4.2 * k, y + s * i + c * 4.2 * k, -3, 0.9, 8.5, 'kraftDark', 5));
    }
    m.sort((p, q) => { const A = p.faces[0].p[0], B = q.faces[0].p[0]; return A[0] + A[1] - B[0] - B[1]; });
    m.push(box(x + (c * len) / 2, y + (s * len) / 2, 4.5, len, 9, 1.4, 'kraft', 'sand', a));
    return { meshes: m };
  },
  boatTied(x, y) {
    return { meshes: paperBoat(x, y, 0, 0.5, 0.8) };
  },
  mailbox(x, y, z) {
    return { meshes: [
      cyl(x, y, z, 0.8, 9, 'kraftDark', 5),
      box(x, y, z + 9, 6, 3.6, 3.4, 'oxblood'),
      gable(x, y, z + 12.4, 6, 3.6, 1.6, 'oxblood', true),
      box(x + 3.4, y - 0.8, z + 10, 0.5, 0.7, 5, 'cream'),
    ], top: z + 14 };
  },
  paperStack(x, y, z, o, R) {
    const m = [];
    for (let i = 0; i < (o.n || 7); i++) m.push(box(x + (R() - 0.5) * 1.6, y + (R() - 0.5) * 1.6, z + i * 1.15, 16, 12, 1.05, i % 2 ? 'cream' : 'parchment', undefined, (R() - 0.5) * 0.25));
    return { meshes: m, top: z + (o.n || 7) * 1.15 };
  },
  pencil(x, y, z, o) {
    const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a), L = 22, r = 1.4;
    const end = [x + c * (L / 2), y + s * (L / 2)], tip = [x + c * (L / 2 + 6), y + s * (L / 2 + 6)];
    const px = -s * r, py = c * r;
    const sq = [[end[0] + px, end[1] + py, z], [end[0] - px, end[1] - py, z], [end[0] - px, end[1] - py, z + 2 * r], [end[0] + px, end[1] + py, z + 2 * r]];
    const t = [tip[0], tip[1], z + r];
    const tipMesh = { faces: sq.map((q, i) => ({ p: [q, sq[(i + 1) % 4], t], mat: i === 2 ? 'charcoal' : 'sand' })) };
    return { meshes: [
      box(x - c * (L / 2 + 1.5), y - s * (L / 2 + 1.5), z, 3, 2 * r, 2 * r, 'oxblood', undefined, a),
      box(x, y, z, L, 2 * r, 2 * r, 'kraft', 'sand', a),
      tipMesh,
    ] };
  },
  books(x, y, z, o, R) {
    const spec = [[20, 14, 4, 'oxblood'], [18, 13, 3.4, 'forest'], [19, 12, 4.4, 'kraft'], [16, 12, 3, 'cream'], [17, 11, 4, 'olive'], [15, 10, 3.4, 'oxblood'], [13, 9, 3, 'parchment']];
    let zz = z; const m = [];
    for (const [w, d, h, mat] of spec) { m.push(box(x + (R() - 0.5) * 2, y + (R() - 0.5) * 2, zz, w, d, h, mat, mat === 'cream' || mat === 'parchment' ? 'parchment' : undefined, (R() - 0.5) * 0.5)); zz += h; }
    return { meshes: m, top: zz };
  },
  cards(x, y, z) {
    const card = (cx, cy, rot) => {
      const c = Math.cos(rot), s = Math.sin(rot), n = [c, s], t = [-s, c], zc = z + 4 + 6.3, k = 0.45;
      const off = [cx + n[0] * k, cy + n[1] * k];
      const pip = thin({ p: [[off[0] + t[0] * 2.2, off[1] + t[1] * 2.2, zc], [off[0], off[1], zc + 3], [off[0] - t[0] * 2.2, off[1] - t[1] * 2.2, zc], [off[0], off[1], zc - 3]], mat: 'oxblood' });
      return [box(cx, cy, z + 4, 0.8, 9, 12.6, 'cream', undefined, rot), pip];
    };
    return { meshes: [cyl(x, y, z, 10, 4, 'forest', 10, 'moss'), ...card(x - 3, y - 2, 0.25), ...card(x + 3.5, y + 2.5, 0.05)], top: z + 17 };
  },
  mushroom(x, y, z) {
    return { meshes: [
      cyl(x + 9, y + 6, z, 1.5, 4, 'cream', 6), cone(x + 9, y + 6, z + 3.6, 4, 3.4, 'oxblood', 7),
      cyl(x, y, z, 5, 11, 'cream', 9),
      box(x - 1, y + 5, z, 3, 0.6, 5.5, 'kraftDark'),
      box(x + 5, y, z + 6, 0.6, 2.6, 2.6, 'lamp'),
      frustum(x, y, z + 10, 13, 9.5, 4, 'oxblood', 10),
      cone(x, y, z + 14, 9.5, 6.5, 'oxblood', 10),
    ], top: z + 21 };
  },
  monoco(x, y, z) {
    const h = PROPS.house(x, y, z, { w: 20, d: 16, h: 11, wall: 'parchment', roof: 'olive', alongX: false });
    h.meshes.push(cyl(x - 12, y - 4, z, 0.5, 27, 'charcoal', 5));
    h.meshes.push(thin({ p: [[x - 12, y - 4, z + 26.5], [x - 12, y - 4, z + 20.5], [x - 12 + 6.5, y - 4 - 6.5, z + 23.5]], mat: 'oxblood' }));
    return { ...h, top: z + 27 };
  },
  lamppost(x, y, z) {
    return { meshes: [
      cyl(x, y, z, 2, 1.5, 'charcoal', 6), cyl(x, y, z, 0.9, 20, 'charcoal', 6),
      box(x, y, z + 20, 3.6, 3.6, 4.4, 'lamp'), cone(x, y, z + 24.4, 3.2, 3, 'charcoal', 4, Math.PI / 4),
    ], lamps: [[x, y, z + 22]], top: z + 27 };
  },
  airstrip(x, y, z) {
    const m = [box(x, y, z, 42, 10, 0.8, 'charcoal', 'slate')];
    for (let i = -16; i <= 16; i += 8) m.push(box(x + i, y, z + 0.8, 4, 1, 0.2, 'cream'));
    // a folded paper plane, coming in to land
    const px = x + 4, py = y - 2, pz = z + 15, a = -0.45, c = Math.cos(a), s = Math.sin(a);
    const P = (u, v, w) => [px + u * c - v * s, py + u * s + v * c, pz + w];
    const nose = P(11, 0, -1.5), tl = P(-6, -7, 1.5), tr = P(-6, 7, 1.5), mid = P(-6, 0, 1), keel = P(-6, 0, -2.5);
    m.push(thin({ p: [nose, mid, keel], mat: 'parchment' }, { p: [nose, tl, mid], mat: 'cream' }, { p: [nose, mid, tr], mat: 'cream' }));
    return { meshes: m, top: z + 19 };
  },
  serverHut(x, y, z) {
    const m = [box(x, y, z, 16, 14, 11, 'charcoal', 'slate')];
    for (let i = 0; i < 3; i++) m.push(box(x - 4 + i * 4, y + 7.3, z + 6, 2.4, 0.6, 1.4, 'lamp'));
    m.push(cyl(x + 3, y - 3, z + 11, 0.5, 12, 'charcoal', 5));
    const tip = box(x + 3, y - 3, z + 23, 1.8, 1.8, 1.8, 'lamp');
    tip.faces.forEach((f) => (f.cls = 'blink'));
    m.push(tip);
    return { meshes: m, top: z + 25 };
  },
  clockTower(x, y, z) {
    const zc = z + 21, face = (dx, dy) => {
      const pts = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const u = Math.cos(a) * 2.6; return dx ? [x + dx, y - u, zc + Math.sin(a) * 2.6] : [x + u, y + dy, zc + Math.sin(a) * 2.6]; });
      return thin({ p: pts, mat: 'parchment' });
    };
    const hand = dxy => thin({ p: [[x + dxy[0], y + dxy[1], zc], [x + dxy[0] - (dxy[0] ? 0 : 0.3), y + dxy[1] - (dxy[1] ? 0 : 0.3), zc + 2], [x + dxy[0] + (dxy[0] ? 0 : 0.4), y + dxy[1] + (dxy[1] ? 0 : 0.4), zc + 1.6]], mat: 'charcoal' });
    return { meshes: [
      box(x, y, z, 9, 9, 4, 'kraftDark'), box(x, y, z + 4, 8, 8, 22, 'cream'),
      face(4.1, 0), face(0, 4.1), hand([4.2, 0]), hand([0, 4.2]),
      cone(x, y, z + 26, 7.2, 10, 'oxblood', 4, Math.PI / 4),
    ], top: z + 36 };
  },
  castle(x, y, z) {
    const m = [cyl(x, y, z, 8.5, 17, 'sand', 10, 'kraft')];
    for (let i = 0; i < 10; i += 2) { const a = (i / 10) * Math.PI * 2 + 0.3; m.push(box(x + Math.cos(a) * 7, y + Math.sin(a) * 7, z + 17, 2.8, 2.8, 2.8, 'sand', undefined, a)); }
    m.sort((p, q) => { const A = p.faces[0].p[0], B = q.faces[0].p[0]; return A[0] + A[1] - B[0] - B[1]; });
    m.splice(1, 0, box(x + 4, y + 7.2, z, 3.6, 2, 6, 'kraftDark', undefined, 0.6));
    m.push(cyl(x - 1, y - 1, z + 17, 0.5, 13, 'charcoal', 5));
    m.push(thin({ p: [[x - 1, y - 1, z + 29.5], [x - 1, y - 1, z + 25], [x + 6, y - 3, z + 27.6], [x + 6, y - 3, z + 29.2]], mat: 'forest' }));
    return { meshes: m, top: z + 30 };
  },
  tent(x, y, z, o) {
    return { meshes: [gable(x, y, z, o.w || 12, o.d || 10, o.h || 9, o.mat || 'oxblood', o.alongX ?? true, 'kraftDark')], top: z + (o.h || 9) };
  },
  campfire(x, y, z) {
    const m = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.push(box(x + Math.cos(a) * 4, y + Math.sin(a) * 4, z, 2, 2, 1.4, 'slate', undefined, a)); }
    m.sort((p, q) => { const A = p.faces[0].p[0], B = q.faces[0].p[0]; return A[0] + A[1] - B[0] - B[1]; });
    const f1 = cone(x, y, z, 2.6, 6, 'lamp', 5), f2 = cone(x + 0.8, y + 0.6, z, 1.6, 4, 'oxblood', 5);
    f1.faces.forEach((f) => (f.cls = 'flicker'));
    m.splice(3, 0, f1, f2);
    return { meshes: m, lamps: [[x, y, z + 3]] };
  },
  bench(x, y, z) {
    return { meshes: [box(x - 4, y, z, 1.2, 3, 3, 'kraftDark'), box(x + 4, y, z, 1.2, 3, 3, 'kraftDark'), box(x, y - 1.5, z + 3, 11, 1, 4, 'kraft'), box(x, y, z + 3, 11, 3.2, 0.9, 'kraft')] };
  },
  lectern(x, y, z) {
    return { meshes: [box(x, y, z, 4, 4, 8, 'kraftDark'), box(x - 2.3, y, z + 8, 4.6, 7, 1.1, 'cream', 'parchment', 0.15), box(x + 2.3, y, z + 8, 4.6, 7, 1.1, 'cream', 'parchment', -0.15)], top: z + 10 };
  },
  tuft(x, y, z, o, R) {
    // paper grass tuft (two little cones); dev mode draws it as a dot
    const sz = o.s || 1, m = R() < 0.5 ? 'moss' : 'olive';
    return { meshes: [cone(x, y, z, 1.6 * sz, 3 * sz, m, 4, R()), cone(x + 1.8 * sz, y + 0.6, z, 1.2 * sz, 2.2 * sz, m, 4, R())] };
  },
  workshop(x, y, z, o) {
    // r2-06: the generic landmark for a project added in the debug panel. A little cut-card
    // workshop with a pennant; roof colour, ridge direction and pennant come from the name's seed.
    const R = rng(o.seed || 1);
    const roof = ['oxblood', 'olive', 'forest', 'kraftDark', 'charcoal'][Math.floor(R() * 5)];
    const alongX = R() < 0.5;
    const h = PROPS.house(x, y, z, { w: 17, d: 14, h: 9, rh: 7, wall: R() < 0.5 ? 'cream' : 'parchment', roof, alongX });
    const px = x - 10, py = y + 6, pole = 22;
    h.meshes.push(cyl(px, py, z, 0.5, pole, 'charcoal', 5));
    h.meshes.push(thin({ p: [[px, py, z + pole - 0.5], [px, py, z + pole - 5.5], [px + 5.5, py + 5.5 * (R() < 0.5 ? 1 : -1), z + pole - 3]], mat: R() < 0.5 ? 'lamp' : 'oxblood' }));
    h.meshes.push(box(x + 4, y + 9, z, 5, 3, 3.5, 'kraft', 'sand', 0.3));
    return { ...h, top: z + pole };
  },
  // ---------- r3-04: surveying and building (r2-12's props) ----------
  stake(x, y, z, o) {
    // a surveyor's stake with a little flag
    const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a);
    return { meshes: [
      cyl(x, y, z, 0.45, 6.5, 'kraft', 4),
      thin({ p: [[x, y, z + 6.4], [x, y, z + 4.4], [x + c * 2.8, y + s * 2.8, z + 5.5]], mat: 'oxblood' }),
    ], top: z + 6.5 };
  },
  peg(x, y, z) {
    // a short painted survey peg (an open lot's corner)
    return { meshes: [box(x, y, z, 1, 1, 2.2, 'cream', 'oxblood')] };
  },
  string(x, y, z, o) {
    // a string line from this stake to the next
    const [x2, y2] = o.to, dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy);
    return { meshes: [box((x + x2) / 2, (y + y2) / 2, z + 4.7, l, 0.3, 0.3, 'cream', 'cream', Math.atan2(dy, dx))] };
  },
  reserved(x, y, z, o) {
    // a small board on two legs; its stripe says "taken" in any language
    const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a);
    return { meshes: [
      cyl(x - c * 2.6, y - s * 2.6, z, 0.4, 5.5, 'kraftDark', 4), cyl(x + c * 2.6, y + s * 2.6, z, 0.4, 5.5, 'kraftDark', 4),
      box(x, y, z + 5, 8, 0.7, 4.2, 'cream', 'parchment', a),
      box(x, y, z + 6.6, 8.1, 0.8, 1, 'oxblood', 'oxblood', a),
    ], top: z + 9.2 };
  },
  crane(x, y, z, o) {
    // a tower crane over the next lot to be built, with a paper crane perched on the end of its jib
    const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a), H = 44;
    const A = (u, v = 0) => [x + c * u - s * v, y + s * u + c * v];
    const m = [box(x, y, z, 8, 8, 1.4, 'slate')];
    m.push(box(x, y, z + 1.4, 3.2, 3.2, H, 'cream', 'cream'));
    for (let k = 1; k <= 4; k++) m.push(box(x, y, z + 1.4 + k * 8.6, 3.6, 3.6, 0.9, 'oxblood', 'oxblood'));
    const zt = z + 1.4 + H;
    m.push(box(...A(1.5), zt, 5, 4, 3.4, 'cream', 'parchment', a));          // the cab
    m.push(box(...A(1.5, 2.05), zt + 1.2, 2.6, 0.2, 1.4, 'lamp', 'lamp', a)); // its window
    m.push(box(...A(15), zt + 3.4, 34, 1.6, 1.6, 'oxblood', 'oxblood', a));   // the jib
    m.push(box(...A(-7), zt + 3.4, 12, 1.8, 1.4, 'oxblood', 'oxblood', a));   // the counter-jib
    m.push(box(...A(-11), zt + 0.4, 3.4, 3.2, 3, 'charcoal'));               // the counterweight
    m.push(cone(x, y, zt + 5, 2.2, 6.5, 'oxblood', 4, a + Math.PI / 4));       // the apex
    // the hook, holding a card beam over the lot
    m.push(box(...A(24), zt - 21, 0.3, 0.3, 24.4, 'charcoal'));
    m.push(box(...A(24), zt - 23.4, 10, 2.4, 1.4, 'kraft', 'sand', a + 0.5));
    // the paper crane (origami), facing out along the jib
    const B = (u, v, w) => { const [px, py] = A(30 + u * 0.75, v * 0.75); return [px, py, zt + 5 + w * 0.75]; };
    m.push(thin(
      { p: [B(-2, 0, 0.6), B(2, 0, 0.6), B(0.5, -6.5, 4)], mat: 'cream' },
      { p: [B(-2, 0, 0.6), B(2, 0, 0.6), B(0.5, 6.5, 3.6)], mat: 'parchment' },
      { p: [B(0.6, 0, 0), B(2, 0, 1.2), B(6.2, 0, 5.4)], mat: 'cream' },
      { p: [B(6.2, 0, 5.4), B(5.2, 0, 5.6), B(7.6, 0, 4.4)], mat: 'cream' },
      { p: [B(-0.6, 0, 0), B(-2, 0, 1.2), B(-6.5, 0, 4.2)], mat: 'parchment' },
    ));
    // skeletal shadows (the mast, the jib), not one hull around the whole crane
    const vs = (k) => m[k].faces.flatMap((f) => f.p);
    return { meshes: m, top: zt + 11.5, shadowParts: [[...vs(0), ...vs(1)], vs(8), vs(13)] };
  },
  bunting(x, y, z, o) {
    // two poles and a line of paper pennants: flown over the newest plot
    const [x2, y2] = o.to, dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy), H = 13;
    const m = [cyl(x, y, z, 0.5, H, 'charcoal', 5), cyl(x2, y2, z, 0.5, H, 'charcoal', 5)];
    const n = Math.max(4, Math.floor(l / 4.2)), mats = ['oxblood', 'lamp', 'cream', 'forest'];
    const sag = (t) => H - 0.6 - Math.sin(Math.PI * t) * 2.4;
    m.push(box((x + x2) / 2, (y + y2) / 2, z + sag(0.5) - 0.15, l, 0.2, 0.2, 'charcoal', 'charcoal', Math.atan2(dy, dx)));
    for (let i = 1; i < n; i++) {
      const t0 = (i - 0.42) / n, t1 = (i + 0.42) / n, tm = i / n;
      m.push(thin({ p: [[x + dx * t0, y + dy * t0, z + sag(t0)], [x + dx * t1, y + dy * t1, z + sag(t1)], [x + dx * tm, y + dy * tm, z + sag(tm) - 3.4]], mat: mats[i % 4] }));
    }
    return { meshes: m, top: z + H };
  },
  sapling(x, y, z, o, R) {
    // a young tree tied to a stake
    const t = PROPS.tree(x, y, z, { s: o.s || 0.42, round: true, mat: 'moss' }, R);
    t.meshes.unshift(cyl(x + 2.2, y - 1, z, 0.35, 7.5 * (o.s || 0.42) / 0.42, 'kraft', 4));
    return t;
  },
  haybale(x, y, z) {
    return { meshes: [cyl(x, y, z, 3.2, 3.8, 'sand', 9, 'kraft')], top: z + 3.8 };
  },
  shed(x, y, z, o) {
    const a = o.rot || 0;
    const alongX = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a));
    return { meshes: [box(x, y, z, 8, 7, 5.5, 'kraftDark'), gable(x, y, z + 5.5, 9.2, 8.2, 3.6, o.roof || 'oxblood', alongX, 'kraftDark')], top: z + 9 };
  },
  flowers(x, y, z, o, R) {
    // a clump of paper wildflowers
    const m = [], mats = ['cream', 'oxblood', 'lamp', 'parchment'];
    for (let i = 0; i < 6; i++) {
      const a = R() * 6.3, d = 1 + R() * 3.2, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      m.push(cyl(px, py, z, 0.2, 2 + R(), 'moss', 3), cone(px, py, z + 2 + R() * 0.6, 0.9, 1.1, mats[Math.floor(R() * 4)], 5, R()));
    }
    return { meshes: m };
  },
  beehive(x, y, z, o) {
    const a = o.rot || 0;
    return { meshes: [box(x, y, z, 3.2, 3.2, 1.2, 'kraftDark', undefined, a), box(x, y, z + 1.2, 4.2, 4.2, 2.4, 'cream', 'parchment', a), box(x, y, z + 3.6, 4.2, 4.2, 2.4, 'cream', 'parchment', a), box(x, y, z + 6, 5, 5, 0.9, 'oxblood', 'oxblood', a)], top: z + 7 };
  },
  furrow(x, y, z, o) {
    // r3-04: one row of an allotment bed (a thin dark strip of card)
    return { meshes: [box(x, y, z, o.len || 20, 1.3, 0.5, 'forest', 'forest', o.rot || 0)] };
  },
  trig(x, y, z) {
    // r3-04: a surveyors' trig point on the summit, the mark every plot is measured from
    return { meshes: [
      frustum(x, y, z, 3.4, 2.4, 9, 'cream', 4, 'parchment', Math.PI / 4),
      cyl(x, y, z + 9, 1, 0.8, 'kraftDark', 6),
      box(x + 1.75, y + 0.9, z + 5.4, 0.3, 1.4, 1.4, 'slate'),
    ], top: z + 10 };
  },
  dachshund(x, y, z) {
    // Pepper, very small
    const m = [];
    for (const [dx, dy] of [[-2.4, -0.7], [-2.4, 0.7], [2.4, -0.7], [2.4, 0.7]]) m.push(box(x + dx, y + dy, z, 0.8, 0.8, 1.6, 'kraftDark'));
    m.push(box(x - 4.2, y, z + 2.6, 2.4, 0.5, 0.5, 'kraftDark'));
    m.push(box(x, y, z + 1.4, 7, 2.4, 2.2, 'kraftDark', 'kraft'));
    m.push(box(x + 4.1, y, z + 2.6, 2.6, 2, 2.2, 'kraftDark', 'kraft'));
    m.push(box(x + 6, y, z + 2.7, 1.6, 1.3, 1.2, 'kraftDark'));
    m.push(box(x + 3.9, y + 1.1, z + 2.4, 1.4, 0.4, 2, 'charcoal'));
    return { meshes: m };
  },
};

/** The folded paper boat that drifts around the sea (also used tied up at the dock). */
export function paperBoat(x, y, z, heading, s = 1) {
  const c = Math.cos(heading), sn = Math.sin(heading);
  const P = (u, v, w) => [x + (u * c - v * sn) * s, y + (u * sn + v * c) * s, z + w * s];
  const hull = { faces: [
    { p: [P(-9, -3.4, 3.4), P(9, -3.4, 3.4), P(6, -1.5, 0), P(-6, -1.5, 0)], mat: 'parchment' },
    { p: [P(-9, 3.4, 3.4), P(9, 3.4, 3.4), P(6, 1.5, 0), P(-6, 1.5, 0)], mat: 'parchment' },
    { p: [P(9, -3.4, 3.4), P(9, 3.4, 3.4), P(6, 1.5, 0), P(6, -1.5, 0)], mat: 'parchment' },
    { p: [P(-9, -3.4, 3.4), P(-9, 3.4, 3.4), P(-6, 1.5, 0), P(-6, -1.5, 0)], mat: 'parchment' },
    { p: [P(-9, -3.4, 3.4), P(9, -3.4, 3.4), P(9, 3.4, 3.4), P(-9, 3.4, 3.4)], mat: 'cream' },
  ] };
  const sail = thin({ p: [P(-6.5, 0, 3.4), P(6.5, 0, 3.4), P(0, 0, 14)], mat: 'cream' });
  return [hull, sail];
}

// ---------- the archipelago ----------
// `at` is the island's projected centre on screen (at zoom 1), which is easier to lay out by eye.
// Tier `s` scales the island outline; `off` shifts a tier (hills); `side`/`top` are card stocks.
const T = (s, h, side, top, off) => ({ s, h, side, top, off });
// A thin sheet of card between two layers: visible thickness, not counted in prop `tier` indices.
const Sh = (s, h, mat) => ({ s, h, side: mat, top: mat, sheet: true });

export const ISLANDS = [
  // Grown from the project list by grow.js (tiers and props are filled in by buildWorld).
  { id: 'projects', name: 'Projects', at: [0, 20], atP: [0, 40], seed: 11, generated: true },
  {
    id: 'writing', name: 'Writing', sub: 'What Hath God Wrought', at: [-430, -150], atP: [-150, -420], r: 105, n: 16, seed: 23,
    tiers: [T(1, 8, 'kraft', 'sand'), Sh(0.93, 2.5, 'kraftDark'), T(0.88, 11, 'kraftDark', 'meadow'), T(0.42, 10, 'moss', 'moss', [-26, -22])],
    props: [
      { type: 'house', tier: 1, at: [34, 12], w: 30, d: 22, h: 14, rh: 10, wall: 'cream', roof: 'oxblood', chimney: true },
      { type: 'paperStack', tier: 1, at: [62, -30] },
      { type: 'pole', tier: 1, at: [-52, 44], rot: 0.15, wire: 'w' }, { type: 'pole', tier: 1, at: [-8, 62], rot: 0.15, wire: 'w' },
      { type: 'pole', tier: 1, at: [40, 58], rot: -0.1, wire: 'w' },
      { type: 'tree', tier: 2, at: [-30, -28], s: 1 }, { type: 'tree', tier: 2, at: [-14, -38], s: 0.8 },
      { type: 'tree', tier: 1, at: [-62, -2], s: 0.8, round: true }, { type: 'tree', tier: 2, at: [-40, -12], s: 0.7 },
      { type: 'tree', tier: 1, at: [10, -62], s: 0.8 }, { type: 'tree', tier: 1, at: [-52, -60], s: 0.9 },
      { type: 'bench', tier: 1, at: [70, 18] },
    ],
  },
  {
    id: 'about', name: 'About', at: [420, -170], atP: [170, -330], r: 100, n: 16, seed: 37,
    tiers: [T(1, 8, 'kraft', 'sand'), Sh(0.9, 2.5, 'moss'), T(0.85, 10, 'kraftDark', 'meadow'), T(0.42, 14, 'kraft', 'moss', [18, -24])],
    props: [
      { type: 'lighthouse', tier: 2, at: [18, -24] },
      { type: 'house', tier: 1, at: [-28, 34], w: 24, d: 18, h: 11, rh: 9, wall: 'parchment', roof: 'forest', chimney: true },
      { type: 'dachshund', tier: 1, at: [8, 52] },
      { type: 'tree', tier: 1, at: [45, 40], s: 0.9, round: true }, { type: 'tree', tier: 1, at: [-52, -12], s: 1 },
      { type: 'tree', tier: 1, at: [-30, -48], s: 0.8 },
    ],
  },
  {
    id: 'guestbook', name: 'Guestbook', at: [380, 235], atP: [165, 410], r: 95, n: 16, seed: 41,
    tiers: [T(1, 8, 'kraft', 'sand'), Sh(0.91, 2.5, 'kraftDark'), T(0.86, 10, 'moss', 'meadow')],
    props: [
      { type: 'house', tier: 1, at: [-16, -22], w: 32, d: 22, h: 14, rh: 10, wall: 'cream', roof: 'kraftDark', chimney: true },
      { type: 'signpost', tier: 1, at: [34, 30] },
      { type: 'lectern', tier: 1, at: [32, -8] },
      { type: 'bench', tier: 1, at: [-18, 34] },
      { type: 'lamppost', tier: 1, at: [8, 48] },
      { type: 'tree', tier: 1, at: [-52, 10], s: 0.9 }, { type: 'tree', tier: 1, at: [44, -44], s: 0.8, round: true },
      { type: 'tree', tier: 1, at: [-56, -30], s: 0.75 }, { type: 'tree', tier: 1, at: [4, -62], s: 0.85 }, { type: 'tree', tier: 1, at: [58, 4], s: 0.6, round: true },
    ],
  },
  {
    id: 'contact', name: 'Contact', at: [-405, 235], atP: [-195, 330], r: 56, n: 12, seed: 53,
    tiers: [T(1, 7, 'kraft', 'sand'), T(0.72, 9, 'kraftDark', 'meadow')],
    props: [
      { type: 'mailbox', tier: 1, at: [6, 6] },
      { type: 'tree', tier: 1, at: [-16, -14], s: 0.8 },
      { type: 'dock', edge: { tier: 0, deg: 115 }, rot: (115 * Math.PI) / 180, len: 26, water: true },
      { type: 'boatTied', edge: { tier: 0, deg: 115, out: 20, side: 14 }, water: true },
      { type: 'tree', tier: 1, at: [-6, 20], s: 0.6, round: true }, { type: 'bench', tier: 1, at: [18, -12] },
    ],
  },
  {
    id: 'friends', name: 'Friends', at: [-70, 335], atP: [-90, 620], r: 48, n: 12, seed: 61,
    tiers: [T(1, 7, 'kraft', 'sand'), T(0.7, 8, 'moss', 'meadow')],
    props: [
      { type: 'tent', tier: 1, at: [-8, -10], mat: 'oxblood' },
      { type: 'tent', tier: 1, at: [12, -12], mat: 'olive', alongX: false },
      { type: 'campfire', tier: 1, at: [4, 10] },
    ],
  },
  {
    id: 'friends-b', group: 'friends', at: [30, 395], atP: [5, 672], r: 30, n: 10, seed: 67,
    tiers: [T(1, 6, 'kraft', 'sand'), T(0.62, 7, 'kraftDark', 'moss')],
    props: [{ type: 'tree', tier: 1, at: [0, 0], s: 0.8 }, { type: 'tent', tier: 1, at: [9, -6], mat: 'kraft', w: 7, d: 6, h: 5.5 }],
  },
  {
    id: 'colophon', name: 'Colophon', at: [70, -335], atP: [95, -600], r: 52, n: 12, seed: 71,
    tiers: [T(1, 7, 'kraft', 'sand'), T(0.7, 9, 'kraftDark', 'kraft')],
    props: [
      { type: 'paperStack', tier: 1, at: [-6, -4], n: 9 },
      { type: 'pencil', tier: 1, at: [8, 14], rot: -0.5 },
    ],
  },
  { id: 'rock-a', deco: true, at: [-215, -265], atP: [-130, -650], r: 18, n: 8, seed: 81, tiers: [T(1, 5, 'slate', 'slate'), T(0.55, 6, 'slate', 'slate', [-2, -2])], props: [] },
  { id: 'rock-b', deco: true, at: [215, 25], atP: [235, 150], r: 13, n: 7, seed: 83, tiers: [T(1, 5, 'slate', 'slate')], props: [{ type: 'tree', tier: 0, at: [0, 0], s: 0.5 }] },
  { id: 'rock-c', deco: true, at: [-215, 95], atP: [-250, 120], r: 15, n: 8, seed: 89, tiers: [T(1, 4, 'slate', 'slate'), T(0.5, 4, 'slate', 'slate')], props: [] },
];

function blob(r, n, seed, wob = 0.13) {
  const R = rng(seed);
  const a1 = 0.5 + R() * 0.5, a2 = R() * 0.6, a3 = R() * 0.4, p1 = R() * 6.3, p2 = R() * 6.3, p3 = R() * 6.3, ph = R() * 6.3;
  return (s, jitterSeed) => {
    const J = rng(jitterSeed);
    return Array.from({ length: n }, (_, i) => {
      const t = ph + (i / n) * Math.PI * 2;
      const k = 1 + wob * (a1 * Math.sin(2 * t + p1) + a2 * Math.sin(3 * t + p2) + a3 * Math.sin(5 * t + p3)) + (J() - 0.5) * 0.05;
      return [Math.cos(t) * r * s * k, Math.sin(t) * r * s * k];
    });
  };
}

/** Distance from c to the polygon edge along angle a. */
function rayToEdge(c, a, poly) {
  const d = [Math.cos(a), Math.sin(a)];
  let best = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const e = [q[0] - p[0], q[1] - p[1]], w = [p[0] - c[0], p[1] - c[1]];
    const den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-9) continue;
    const t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den;
    if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t);
  }
  return best;
}

const inPoly = (pt, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/** The Projects island's radius in r1-01/r1-03. Other islands are pushed out by whatever the
 *  grown island exceeds this by, so the archipelago keeps its spacing as projects are added. */
export const BASE_R = 165;

/**
 * Build the world.
 *   portrait  use the taller `atP` layout (phones)
 *   projects  the project list (projects.js) the mainland grows from
 *   seed      the mainland's seed (projects.js islandSeed)
 *   swell     r3-04: if the last project set off a swell, also build the land as it was before it
 *             (a "ghost" the new land rises around; main.js animates it and then hides the ghost)
 *
 * r3-04: the other islands keep clear of the mainland DIRECTION BY DIRECTION. Each keeps the
 * clearance it had from r1-01's round island (BASE_R), measured from the coast in its own
 * direction (grow.js reach), so an island off a long point moves out while one off a bay can
 * stay put. Then neighbours that ended up too close are nudged apart, outward.
 */
export function buildWorld(portrait = false, projects = [], { seed = 1, swell = false } = {}) {
  const grown = growMainland(projects, { seed, portrait });
  const pDef = ISLANDS.find((d) => d.generated);
  const pc = fromScreen(...(portrait && pDef.atP ? pDef.atP : pDef.at));
  const pos = new Map();
  for (const def of ISLANDS) if (!def.generated) pos.set(def, fromScreen(...(portrait && def.atP ? def.atP : def.at)));
  // one push per group (Friends' two islets move together), led by the group's first island
  const leaders = new Map();
  for (const def of ISLANDS) if (!def.generated && !leaders.has(def.group || def.id)) leaders.set(def.group || def.id, def);
  const push = new Map();
  for (const [g, def] of leaders) {
    const [x, y] = pos.get(def), dx = x - pc[0], dy = y - pc[1], l0 = Math.hypot(dx, dy) || 1, t = Math.atan2(dy, dx);
    const w = Math.asin(Math.min(1, (def.r * 1.3) / l0));
    let reach = 0;
    for (let k = -4; k <= 4; k++) reach = Math.max(reach, grown.reach(t + (k / 4) * w));
    const l = Math.max(l0, reach + Math.max(l0 - BASE_R, def.r * 1.3 + 46));
    push.set(g, [(dx / l0) * (l - l0), (dy / l0) * (l - l0)]);
  }
  const at = (def) => { const [x, y] = pos.get(def), [px, py] = push.get(def.group || def.id); return [x + px, y + py]; };
  // neighbours: nudge the outer one of any pair that ended up overlapping
  const L = [...leaders.values()];
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = at(L[i]), b = at(L[j]), need = L[i].r + L[j].r + 34, d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d >= need) continue;
      const da = Math.hypot(a[0] - pc[0], a[1] - pc[1]), db = Math.hypot(b[0] - pc[0], b[1] - pc[1]);
      const outer = da > db ? L[i] : L[j], o = da > db ? a : b, l = Math.max(da, db) || 1;
      const pv = push.get(outer.group || outer.id), k = need - d;
      push.set(outer.group || outer.id, [pv[0] + ((o[0] - pc[0]) / l) * k, pv[1] + ((o[1] - pc[1]) / l) * k]);
    }
  }
  const islands = [];
  let ghost = null;
  for (const def0 of ISLANDS) {
    if (def0.generated) {
      const isl = buildIsland({ ...def0, ...grown }, pc[0], pc[1]);
      islands.push(isl);
      if (swell && grown.lastSwell) {
        const before = growMainland(projects, { seed, portrait, before: true });
        ghost = buildIsland({ ...def0, ...before, id: 'projects-ghost', name: undefined, ghost: true }, pc[0], pc[1]);
        // what both have (same prop, same place) stays put; the rest rises (new) or sinks (gone)
        const key = (p) => `${p.type}|${p.base.map((v) => v.toFixed(1)).join(',')}|${p.label || ''}`;
        const kg = new Set(ghost.props.map(key)), kn = new Set(isl.props.map(key));
        for (const p of isl.props) p.keep = kg.has(key(p));
        for (const p of ghost.props) p.keep = kn.has(key(p));
        islands.push(ghost);
      }
      continue;
    }
    const [cx, cy] = at(def0);
    islands.push(buildIsland(def0, cx, cy));
  }
  return { islands, projectsRadius: grown.r, reach: grown.reach, mainland: grown, swelling: !!ghost };
}

/** Per-prop randomness for grown islands: seeded by position, so adding a project never
 *  reshuffles the trees and tufts that were already there. */
const posRng = (x, y) => rng(((Math.round(x * 10) * 73856093) ^ (Math.round(y * 10) * 19349663)) >>> 0);

/**
 * One island definition -> world-space tiers and props, centred at (cx, cy).
 * Tiers come either from the seeded blob (`s` scale, `off` offset; r1-01's islands) or from an
 * explicit `poly` relative to the centre (grown islands, the Monoco diorama). A tier normally sits
 * on the one before it; `base` (an index into def.tiers) puts it on an earlier one instead.
 */
export function buildIsland(def, cx, cy) {
  const shape = def.tiers.some((t) => !t.poly) ? blob(def.r, def.n, def.seed) : null;
  const tiers = [];
  def.tiers.forEach((t, k) => {
    const base = t.base ?? k - 1;
    const z0 = base >= 0 ? tiers[base].z0 + tiers[base].h : 0;
    let poly, center;
    if (t.poly) { poly = t.poly.map(([x, y]) => [cx + x, cy + y]); center = t.center ? [cx + t.center[0], cy + t.center[1]] : [cx, cy]; }
    else {
      const off = t.off || [0, 0];
      poly = shape(t.s, def.seed * 7 + k).map(([x, y]) => [cx + off[0] + x, cy + off[1] + y]);
      center = [cx + off[0], cy + off[1]];
    }
    tiers.push({ poly, z0, h: t.h, side: t.side, top: t.top, center, base, ch: t.ch });
  });
  const height = Math.max(...tiers.map((t) => t.z0 + t.h));
  // prop `tier` counts only real layers, not thin sheets
  const real = def.tiers.map((t, k) => (t.sheet ? -1 : k)).filter((k) => k >= 0);
  const R = rng(def.seed * 13);
  const wires = {};
  const props = def.props.map((p) => {
    let x, y, tierIdx = real[p.tier ?? 0];
    if (p.edge) {
      const tr = tiers[real[p.edge.tier]], a = (p.edge.deg * Math.PI) / 180;
      const dist = rayToEdge(tr.center, a, tr.poly) + (p.edge.out || 0);
      const side = p.edge.side || 0;
      x = tr.center[0] + Math.cos(a) * dist - Math.sin(a) * side;
      y = tr.center[1] + Math.sin(a) * dist + Math.cos(a) * side;
      tierIdx = real[p.edge.tier];
    } else { x = cx + p.at[0]; y = cy + p.at[1]; }
    const zBase = p.water ? 0 : tiers[tierIdx].z0 + tiers[tierIdx].h;
    const built = (p.build || PROPS[p.type])(x, y, zBase, p, def.generated ? posRng(x, y) : R);
    if (p.wire) (wires[p.wire] ||= []).push(built.anchors);
    return { type: p.type, tier: tierIdx, base: [x, y, zBase], water: !!p.water, label: p.label, slug: p.slug, ...built };
  });
  // paper grass tufts scattered on open ground (grown islands seed their own)
  if (!def.deco && !def.generated && !def.noTufts) {
    tiers.forEach((t, k) => {
      if (t.h < 4 || k === 0) return;
      const next = tiers[k + 1];
      const count = Math.round((def.r * def.tiers[k].s) / 9);
      for (let i = 0, tries = 0; i < count && tries < 200; tries++) {
        const a = R() * Math.PI * 2, d = Math.sqrt(R()) * def.r * def.tiers[k].s * 0.85;
        const pt = [t.center[0] + Math.cos(a) * d, t.center[1] + Math.sin(a) * d];
        if (!inPoly(pt, t.poly) || (next && inPoly(pt, next.poly))) continue;
        if (props.some((p) => Math.hypot(p.base[0] - pt[0], p.base[1] - pt[1]) < 14)) continue;
        const zt = t.z0 + t.h, m = R() < 0.5 ? 'moss' : 'olive', sz = 0.8 + R() * 0.6;
        props.push({ type: 'tuft', tier: k, base: [pt[0], pt[1], zt], water: false, meshes: [cone(pt[0], pt[1], zt, 1.6 * sz, 3 * sz, m, 4, R()), cone(pt[0] + 1.8 * sz, pt[1] + 0.6, zt, 1.2 * sz, 2.2 * sz, m, 4, R())] });
        i++;
      }
    });
  }
  const wireSpans = [];
  for (const list of Object.values(wires)) {
    for (let i = 0; i < list.length - 1; i++) for (let k = 0; k < 2; k++) wireSpans.push([list[i][k], list[i + 1][k]]);
  }
  return { id: def.id, group: def.group || def.id, name: def.name, sub: def.sub, deco: !!def.deco, ghost: !!def.ghost, center: [cx, cy], r: def.r, height, tiers, props, wires: wireSpans, plots: def.plots };
}
