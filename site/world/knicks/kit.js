// Guestbook knick-knacks (step 6, docs/sections/guestbook.md): the kit a knick-knack model is built
// with, and instance(), which turns a model plus a visitor's choices into world-ready meshes at a
// spot on the island, facing whichever way the visitor left it.
//
// A model is a module with no imports (so the same file works in the site, on the bench and in a
// frozen concept folder):
//
//   export default {
//     id: 'lantern', name: 'Lantern',
//     where: ['land'],               // any of 'land', 'beach', 'water' (water pieces float at sea level)
//     options: [                     // the visitor's presets; the first value is the default
//       { id: 'frame', label: 'Frame', type: 'colour', values: ['charcoal', 'oxblood', ...] },
//       { id: 'size', label: 'Size', type: 'choice', values: [['s', 'Small'], ['l', 'Large']] },
//     ],
//     season: 'Dec–Feb',             // optional: only on the tray in season
//     secret: 'how it unlocks',      // optional
//     build(k, o) { return { meshes: [...], lamps: [[x, y, z]] }; },
//   };
//
// build() works in the piece's own space: x and y on the ground, z up, base at z = 0, centred on
// the origin, its front toward +x. place() turns it a further 45°, so at facing 0 the front looks
// straight at the viewer (who looks along -(1, 1, 1)). A piece is about as tall as a
// bench or a lectern (4 to 9 units) and no wider than about 12. Card stocks are palette.js MATS.
// `lamp` faces are glass: dull by day, lit at dusk (thin `lamp` meshes stay plain paper).
// Face classes: `flicker` (a flame), `blink`. Mesh motion tags (k.spin, k.flutter, k.bob) animate on
// the bench's turntables; in the world they stand still until the shader learns them.
import { prism, box, cyl, frustum, cone, gable, thin } from '../geometry.js';
import { MATS } from '../palette.js';

const TAU = Math.PI * 2;
const ngon = (cx, cy, r, n, rot = 0) => Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

// ---------- transforms (return new meshes; tags ride along) ----------
const mapMesh = (m, fn) => ({ ...m, faces: m.faces.map((f) => ({ ...f, p: f.p.map(fn) })) });
function rotAxis(m, axis, a, at = [0, 0, 0]) {
  const c = Math.cos(a), s = Math.sin(a), [ox, oy, oz] = at;
  const r = {
    x: ([x, y, z]) => [x, oy + (y - oy) * c - (z - oz) * s, oz + (y - oy) * s + (z - oz) * c],
    y: ([x, y, z]) => [ox + (x - ox) * c + (z - oz) * s, y, oz - (x - ox) * s + (z - oz) * c],
    z: ([x, y, z]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c, z],
  }[axis];
  return mapMesh(m, r);
}
const move = (m, dx = 0, dy = 0, dz = 0) => mapMesh(m, ([x, y, z]) => [x + dx, y + dy, z + dz]);
const scale = (m, sx, sy = sx, sz = sx, at = [0, 0, 0]) => mapMesh(m, ([x, y, z]) => [at[0] + (x - at[0]) * sx, at[1] + (y - at[1]) * sy, at[2] + (z - at[2]) * sz]);

/** Rotate a point about an axis through `at` (used for motion and facing). */
export function rotPoint(p, axis, a, at) {
  return rotAxis({ faces: [{ p: [p] }] }, axis, a, at).faces[0].p[0];
}

// ---------- the kit ----------
export const KIT = {
  TAU,
  ngon,
  prism, box, cyl, frustum, cone, gable, thin,
  /** One single-sided card (drawn from whichever side faces you): k.card([[x,y,z]...], mat) */
  card: (p, mat, cls) => thin(cls ? { p, mat, cls } : { p, mat }),
  /** A flat polygon lying on the ground or a surface at height z (a rug, a lily pad, a label). */
  flat: (poly, z, mat) => thin({ p: poly.map(([x, y]) => [x, y, z]), mat }),
  /** A sphere-ish lump: a stack of frustums (rows) around a vertical axis. */
  ball(cx, cy, z, r, mat, n = 8, rows = 3, top = mat) {
    const out = [];
    for (let i = 0; i < rows; i++) {
      const a0 = -Math.PI / 2 + (i / rows) * Math.PI, a1 = -Math.PI / 2 + ((i + 1) / rows) * Math.PI;
      const r0 = Math.max(0.01, Math.cos(a0) * r), r1 = Math.max(0.01, Math.cos(a1) * r);
      out.push(frustum(cx, cy, z + r + Math.sin(a0) * r, r0, r1, (Math.sin(a1) - Math.sin(a0)) * r, mat, n, i === rows - 1 ? top : mat, Math.PI / n));
    }
    return out;
  },
  /** A square bar from a to b, w thick (legs, struts, arms, a tonearm). */
  rod(a, b, w, mat) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, u0 = d.map((v) => v / L);
    const ref = Math.abs(u0[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const nz = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => (x / l) * (w / 2)); };
    const u = nz(cr(u0, ref)), v = nz(cr(u0, u));
    const ring = (o) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [o[0] + u[0] * i + v[0] * j, o[1] + u[1] * i + v[1] * j, o[2] + u[2] * i + v[2] * j]);
    const A = ring(a), B = ring(b);
    const faces = A.map((_, i) => { const j = (i + 1) % 4; return { p: [A[i], A[j], B[j], B[i]], mat }; });
    faces.push({ p: [...A].reverse(), mat }, { p: B, mat });
    return { faces };
  },
  /**
   * A faceted tube swept through rings along a spine (a body, a neck, a leg, a tail), like a
   * low-poly papercraft animal. rings: [{ c: [x, y, z], w, h }] (w the half width, h the half
   * height; 0 for a point). The rings' frame is carried along the spine without twisting (so a
   * tail can curl). mat: a stock, or (band, facet, n) => stock to paint stripes, bellies, socks;
   * facet 0 points along the frame's side (+y for a spine along +x), facet n/4 straight up.
   * opts: n sides (6), rot (the first facet's angle), up (the reference up, [0, 0, 1]; pass
   * [1, 0, 0] for a spine that starts vertical), caps ([start, end], both true), merge (one mesh,
   * for a shape that is convex as a whole, such as a head, so decals can lie on it).
   * Returns a list of meshes: one per band (each nearly convex, so faces sort), or one if merged.
   */
  loft(rings, mat, { n = 6, rot = 0, up = [0, 0, 1], caps = [true, true], merge = false } = {}) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const dt = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const nz = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
    const L = rings.length;
    const T = rings.map((r, i) => nz(sub(rings[Math.min(L - 1, i + 1)].c, rings[Math.max(0, i - 1)].c)));
    let ref = Math.abs(dt(up, T[0])) > 0.95 ? (Math.abs(T[0][0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]) : up;
    let side = nz(cr(ref, T[0]));
    const P = rings.map((r, i) => {
      if (i) side = nz(sub(side, T[i].map((v) => v * dt(side, T[i])))); // parallel transport
      const upv = cr(T[i], side);
      return Array.from({ length: n }, (_, j) => {
        const a = rot + (j / n) * TAU, cw = Math.cos(a) * r.w, sh = Math.sin(a) * r.h;
        return [r.c[0] + side[0] * cw + upv[0] * sh, r.c[1] + side[1] * cw + upv[1] * sh, r.c[2] + side[2] * cw + upv[2] * sh];
      });
    });
    const M = typeof mat === 'function' ? mat : () => mat;
    const bands = [];
    for (let i = 0; i < L - 1; i++) {
      const A = P[i], B = P[i + 1], faces = [];
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; faces.push({ p: [A[j], A[k], B[k], B[j]], mat: M(i, j, n) }); }
      if (i === 0 && caps[0] && rings[0].w * rings[0].h > 0) faces.push({ p: [...A].reverse(), mat: M(0, -1, n) });
      if (i === L - 2 && caps[1] && rings[L - 1].w * rings[L - 1].h > 0) faces.push({ p: B, mat: M(i, -1, n) });
      bands.push({ faces });
    }
    return merge ? [{ faces: bands.flatMap((b) => b.faces) }] : bands;
  },
  rotX: (m, a, at) => rotAxis(m, 'x', a, at), rotY: (m, a, at) => rotAxis(m, 'y', a, at), rotZ: (m, a, at) => rotAxis(m, 'z', a, at),
  move, scale,
  /** Map every point of a mesh through fn([x, y, z]) -> [x, y, z] (stand a shape up, bend it). */
  map: mapMesh,
  /** Flag a face class on every face of a mesh ('flicker', 'blink'). */
  cls: (m, c) => ({ ...m, faces: m.faces.map((f) => ({ ...f, cls: c })) }),
  // motion tags: the turntables apply them on the CPU (animate); in the world, place() turns them
  // into world space and the shaders move the vertices (build.js motionAttrs, COMMON's moveProj)
  /** Turn about an axis ('x' | 'y' | 'z') through `at`, `rps` turns a second. */
  spin: (m, axis, at, rps = 0.25) => ({ ...m, motion: { kind: 'spin', axis, at, rps } }),
  /** Sway about a vertical hinge at `at` (a flag's pole), up to `amp` radians. */
  flutter: (m, at, amp = 0.25, hz = 0.6) => ({ ...m, motion: { kind: 'flutter', at, amp, hz } }),
  /** Rise and fall (a duck or a boat on the water). */
  bob: (m, amp = 0.5, hz = 0.35) => ({ ...m, motion: { kind: 'bob', amp, hz } }),
  /** Decals: each argument after `base` is a layer (a mesh or a list of them: cards, flats…) lying
   *  on base's faces. They join its mesh, drawn just after it, layer by layer, and hide when the
   *  face they're on turns away. Keep each layer a hair proud of the one below (0.02–0.05), on a
   *  face of a convex base. k.decal(k.box(…), [label, shutter], [label lines]) */
  decal: (base, ...layers) => ({ faces: [...base.faces, ...layers.flatMap((l, i) => [l].flat(Infinity).filter(Boolean).flatMap((p) => p.faces.map((f) => ({ ...f, decal: i + 1 }))))] }),
  /** Draw this mesh after (bias > 0) or before (< 0) its neighbours (prefer k.decal for surface marks). */
  bias: (m, b) => ({ ...m, bias: b }),
  stocks: Object.keys(MATS),
};

/** Colour chips (palette.js MATS keys) for options, named so models agree. */
export const PAINT = ['oxblood', 'scarlet', 'rose', 'pumpkin', 'mustard', 'cream', 'moss', 'forest', 'sky', 'harbor', 'cobalt', 'violet', 'charcoal', 'kraft'];

/** The default choices of a model (each option's first value). */
export function defaults(model) {
  const o = {};
  for (const opt of model.options || []) o[opt.id] = opt.type === 'choice' ? opt.values[0][0] : opt.values[0];
  return o;
}
/** Pick a seeded set of choices (the bench's random fills). R: () => [0, 1). */
export function randomChoices(model, R) {
  const o = {};
  for (const opt of model.options || []) {
    const v = opt.values[Math.floor(R() * opt.values.length)];
    o[opt.id] = opt.type === 'choice' ? v[0] : v;
  }
  return o;
}

/** A mesh's centroid depth (x + y + z), for painter's order between meshes. */
const depthOf = (m) => {
  let s = 0, n = 0;
  for (const f of m.faces) for (const p of f.p) { s += p[0] + p[1] + p[2]; n++; }
  return (n ? s / n : 0) + (m.bias || 0);
};

/** Apply each mesh's motion at time t (seconds). */
export function animate(meshes, t) {
  return meshes.map((m) => {
    const mo = m.motion;
    if (!mo || !t) return m;
    if (mo.kind === 'spin') return rotAxis(m, mo.axis, t * mo.rps * TAU, mo.at);
    if (mo.kind === 'flutter') return rotAxis(m, 'z', Math.sin(t * mo.hz * TAU) * mo.amp, mo.at);
    if (mo.kind === 'bob') return move(m, 0, 0, Math.sin(t * mo.hz * TAU) * mo.amp);
    return m;
  });
}

/**
 * Build a model in its own space (choices merged over the defaults; t, if the model uses it, is the
 * time in seconds for a model that animates by rebuilding). Returns
 * { meshes, lamps, top, r } with r the footprint radius and top the height.
 */
export function local(model, choices = {}, t = 0) {
  const o = { ...defaults(model), ...choices };
  const out = model.build(KIT, o, t) || {}; // t: seconds, for models that animate by rebuilding (the About pets)
  const meshes = (out.meshes || []).flat(Infinity).filter(Boolean);
  let top = 0, r = 0;
  for (const m of meshes) for (const f of m.faces) for (const p of f.p) { top = Math.max(top, p[2]); r = Math.max(r, Math.hypot(p[0], p[1])); }
  return { meshes, lamps: out.lamps || [], top, r };
}

/**
 * Place a built piece: turn it to `facing` (radians about z), move it to (x, y, z), and order its
 * meshes back to front. Returns what an island prop's build() returns: { meshes, lamps, top }.
 */
export const FRONT = Math.PI / 4; // model +x -> the viewer's direction
export function place(piece, x, y, z, facing = 0, t = 0) {
  const c = Math.cos(facing + FRONT), s = Math.sin(facing + FRONT);
  const turn = (p) => { return [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c, z + p[2]];
  };
  // motion tags go to world space for the world's shader (build.js motionAttrs): the pivot turned
  // and moved with the piece, the axis turned, and a phase from the spot so pieces don't move in step
  const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  const phase = (((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) + 1) % 1;
  const world = (mo) => {
    if (!mo) return mo;
    const a = AX[mo.axis] || mo.axis || [0, 0, 1];
    return { ...mo, axis: [a[0] * c - a[1] * s, a[0] * s + a[1] * c, a[2]], at: mo.at ? turn(mo.at) : [x, y, z], phase };
  };
  const meshes = animate(piece.meshes, t).map((m) => ({ ...mapMesh(m, turn), motion: world(m.motion) }));
  meshes.sort((a, b) => depthOf(a) - depthOf(b));
  return { meshes, lamps: piece.lamps.map(turn), top: z + piece.top };
}

/** local() + place() in one step. */
export const instance = (model, choices, x, y, z, facing = 0) => place(local(model, choices), x, y, z, facing);
