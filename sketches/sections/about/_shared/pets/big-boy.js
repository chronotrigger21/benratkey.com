// Big Boy, the orange tabby (docs/sections/about.md). Round 2 of the pets bench: round 1
// with the gaps closed (the neck runs on into the head; each leg starts inside the body).
// Model space: x forward, y to his left, z up, paws on z = 0. About 9.5 long nose to rump, 5.6
// tall at the ears standing. Ginger with marmalade stripes on his back, head and tail, a paler
// belly, white feet, a little white under his face and on his upper chest.
// The rig is Pepper's (body + neck loft, merged head with decal eyes, tail, legs with paws), with
// a cat's head, pointed ears and a hock in each hind leg. Every pose has the same parts with the
// same number of rings, so two poses blend number by number (the pounce and the gallop do this).
// Bramble's file is the same rig with her own coat, size and poses.
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const blend = (A, B, f) => (typeof A === 'number' ? lerp(A, B, f) : Array.isArray(A) ? A.map((v, i) => blend(v, B[i], f)) : A && typeof A === 'object' ? Object.fromEntries(Object.keys(A).map((k) => [k, blend(A[k], B[k], f)])) : A);
const smooth = (x) => x * x * (3 - 2 * x);
const mirror = (L) => L.map(([x, y, z]) => [x, -y, z]);
/** Insert a ring between each pair (finer stripes, smoother curves). */
const densify = (R) => R.flatMap((r, i) => (i ? [r.map((v, k) => (v + R[i - 1][k]) / 2), r] : [r]));

// ---------- poses: body [x, z, w, h] rump → neck end; head; tail [x, y, z, w]; legs; eyes; ears ----------
const P = {
  stand: () => ({
    body: [[-2.9, 3.05, 0.6, 0.66], [-2.6, 3.0, 0.95, 1.0], [-1.6, 2.92, 1.06, 1.05], [-0.3, 2.86, 1.02, 1.02], [0.9, 2.95, 1.02, 1.08], [1.75, 3.15, 0.92, 1.05], [2.2, 3.6, 0.72, 0.8], [2.45, 4.15, 0.58, 0.62]],
    head: { at: [2.35, 0, 4.5], pitch: 0.05, yaw: 0, roll: 0 },
    tail: [[-2.75, 0, 3.35, 0.32], [-3.3, 0, 3.85, 0.3], [-3.62, 0, 4.55, 0.28], [-3.72, 0, 5.3, 0.26], [-3.6, 0, 5.95, 0.24], [-3.35, 0, 6.4, 0.2], [-3.05, 0, 6.6, 0.14]],
    fl: [[1.55, 0.55, 2.7], [1.68, 0.6, 1.5], [1.75, 0.62, 0.55], [1.8, 0.62, 0.2]],
    hl: [[-2.2, 0.62, 2.85], [-1.75, 0.7, 1.75], [-2.45, 0.66, 0.9], [-2.2, 0.62, 0.2]],
  }),
  sit: () => ({
    body: [[-1.3, 0.95, 0.6, 0.62], [-1.15, 1.15, 0.95, 1.0], [-0.7, 1.9, 1.06, 1.05], [-0.15, 2.75, 1.02, 1.0], [0.3, 3.5, 0.96, 1.0], [0.55, 4.05, 0.86, 0.92], [0.7, 4.55, 0.66, 0.72], [0.75, 5.0, 0.55, 0.58]],
    head: { at: [0.6, 0, 5.32], pitch: -0.04, yaw: 0, roll: 0 },
    tail: [[-1.35, 0, 0.55, 0.3], [-1.75, 0.75, 0.3, 0.28], [-1.3, 1.55, 0.24, 0.26], [-0.3, 1.75, 0.22, 0.24], [0.7, 1.45, 0.2, 0.22], [1.3, 0.85, 0.2, 0.18], [1.5, 0.3, 0.2, 0.13]],
    fl: [[0.62, 0.45, 3.4], [0.76, 0.5, 2.0], [0.86, 0.52, 0.7], [0.9, 0.52, 0.2]],
    hl: [[-0.75, 0.75, 1.5], [0.15, 0.85, 0.8], [-0.55, 0.78, 0.38], [0.2, 0.66, 0.2]],
    haunch: 1,
  }),
  crouch: () => ({
    // the hunter's crouch: belly low, shoulders bunched, head low and level, tail straight back
    body: [[-2.8, 2.05, 0.6, 0.66], [-2.5, 1.98, 0.95, 0.98], [-1.5, 1.62, 1.06, 1.0], [-0.3, 1.35, 1.02, 0.98], [0.8, 1.32, 1.02, 1.02], [1.6, 1.45, 0.92, 1.0], [2.15, 1.78, 0.72, 0.78], [2.55, 2.08, 0.58, 0.62]],
    head: { at: [2.62, 0, 2.38], pitch: -0.12, yaw: 0, roll: 0 },
    tail: [[-2.7, 0, 2.1, 0.32], [-3.45, 0, 1.78, 0.3], [-4.2, 0, 1.52, 0.28], [-4.9, 0, 1.36, 0.26], [-5.5, 0, 1.3, 0.24], [-6.0, 0, 1.34, 0.2], [-6.4, 0, 1.45, 0.14]],
    fl: [[1.5, 0.6, 1.5], [1.12, 0.78, 1.25], [1.95, 0.7, 0.32], [2.3, 0.66, 0.2]],
    hl: [[-2.1, 0.66, 1.95], [-1.15, 0.86, 1.05], [-2.3, 0.76, 0.35], [-1.7, 0.68, 0.2]],
    eyes: 'wide',
  }),
  leap: () => ({
    // mid-pounce: stretched out, front paws reaching, hind legs pushed back
    body: [[-3.2, 3.55, 0.55, 0.6], [-2.85, 3.58, 0.9, 0.95], [-1.65, 3.65, 1.0, 1.0], [-0.25, 3.75, 0.96, 0.96], [1.1, 3.9, 0.96, 1.0], [2.0, 4.1, 0.86, 0.95], [2.5, 4.42, 0.66, 0.72], [2.82, 4.72, 0.55, 0.58]],
    head: { at: [2.98, 0, 4.98], pitch: 0.2, yaw: 0, roll: 0 },
    tail: [[-3.1, 0, 3.75, 0.32], [-3.9, 0, 3.85, 0.3], [-4.7, 0, 3.92, 0.28], [-5.45, 0, 4.0, 0.26], [-6.1, 0, 4.12, 0.24], [-6.65, 0, 4.3, 0.2], [-7.05, 0, 4.55, 0.14]],
    fl: [[1.7, 0.55, 3.6], [2.6, 0.6, 3.05], [3.45, 0.62, 2.55], [3.75, 0.6, 2.35]],
    hl: [[-2.5, 0.62, 3.55], [-3.15, 0.66, 2.95], [-4.0, 0.62, 2.6], [-4.4, 0.6, 2.42]],
    eyes: 'wide', ears: 1,
  }),
};
// the gallop's gathered beat: back arched, all four feet under him
P.gather = () => ({
  ...P.stand(),
  body: [[-2.3, 2.75, 0.6, 0.66], [-2.05, 2.85, 0.95, 1.0], [-1.25, 3.2, 1.06, 1.05], [-0.25, 3.35, 1.02, 1.02], [0.75, 3.2, 1.02, 1.08], [1.5, 3.05, 0.92, 1.05], [1.95, 3.35, 0.72, 0.8], [2.25, 3.8, 0.58, 0.62]],
  head: { at: [2.2, 0, 4.15], pitch: 0.15, yaw: 0, roll: 0 },
  tail: [[-2.2, 0, 3.0, 0.32], [-2.95, 0, 3.15, 0.3], [-3.7, 0, 3.35, 0.28], [-4.4, 0, 3.6, 0.26], [-5.0, 0, 3.9, 0.24], [-5.5, 0, 4.25, 0.2], [-5.85, 0, 4.6, 0.14]],
  fl: [[1.35, 0.55, 2.6], [1.0, 0.6, 1.5], [0.6, 0.62, 0.65], [0.45, 0.62, 0.4]],
  hl: [[-1.65, 0.62, 2.7], [-0.75, 0.7, 1.75], [-0.6, 0.66, 0.8], [-0.2, 0.62, 0.3]],
  ears: 1,
});
P.extend = () => { const L = P.leap(); return { ...L, body: L.body.map(([x, z, w, h]) => [x, z - 1.15, w, h]), head: { ...L.head, at: [L.head.at[0], 0, L.head.at[2] - 1.15] }, tail: L.tail.map(([x, y, z, w]) => [x, y, z - 1.15, w]), fl: L.fl.map(([x, y, z]) => [x, y, Math.max(0.2, z - 1.6)]), hl: L.hl.map(([x, y, z]) => [x, y, Math.max(0.2, z - 1.6)]), eyes: 'open' }; };

function pose(name, t) {
  const tw = Math.sin(t * 11) * 0.22 * (Math.sin(t * 0.7) > 0 ? 1 : 0.2); // the tail tip twitching
  if (name === 'pounce') {
    // a cycle every 4 s: crouch and wiggle, spring, sail, land, settle
    const c = (t / 4) % 1;
    const crouch = P.crouch(), leap = P.leap(), stand = P.stand();
    let p, dx = 0;
    if (c < 0.55) { p = crouch; const w = Math.sin(t * 16) * 0.12 * smooth(Math.min(1, c / 0.2)); p.body = p.body.map((r, i) => (i < 3 ? [...r.slice(0, 4), w * (1 - i / 3)] : r)); p.tail = p.tail.map(([x, y, z, wd], i) => [x, y + (i > 3 ? tw * (i - 3) : 0), z, wd]); }
    else if (c < 0.62) { p = blend(crouch, leap, smooth((c - 0.55) / 0.07)); dx = 0; }
    else if (c < 0.8) { const f = (c - 0.62) / 0.18; p = leap; dx = f * 4.5; const arc = Math.sin(f * Math.PI) * 1.2 - 0.6 * f; p = shift(p, 0, arc); }
    else { const f = smooth((c - 0.8) / 0.2); p = blend(shift(leap, 0, -0.6), crouch, Math.min(1, f * 1.4)); dx = 4.5 * (1 - f); }
    return shift(p, dx, 0);
  }
  if (name === 'run') {
    // zoomies: a gallop, gathered and stretched in turn, bounding
    const ph = (Math.sin(t * 9) + 1) / 2;
    return shift(blend(P.gather(), P.extend(), ph), 0, Math.sin(t * 9 + 1.2) * 0.35 + 0.3);
  }
  const p = (P[name] || P.stand)();
  if (name === 'crouch') p.tail = p.tail.map(([x, y, z, w], i) => [x, y + (i > 3 ? tw * (i - 3) : 0), z, w]);
  if (name === 'sit') p.tail = p.tail.map(([x, y, z, w], i) => [x, y, z + (i > 4 ? Math.max(0, tw) * (i - 4) * 1.5 : 0), w]);
  if (name === 'stand') p.tail = p.tail.map(([x, y, z, w], i) => [x + (i > 3 ? Math.sin(t * 1.3) * 0.12 * (i - 3) : 0), y, z, w]);
  return p;
}
/** Move a pose forward by dx and up by dz (only the floor stays put: feet on z = 0.2 don't sink). */
function shift(p, dx, dz) {
  const m = ([x, y, z]) => [x + dx, y, z + dz];
  return { ...p, body: p.body.map(([x, z, w, h, y]) => [x + dx, z + dz, w, h, y || 0]), head: { ...p.head, at: m(p.head.at) }, tail: p.tail.map(([x, y, z, w]) => [x + dx, y, z + dz, w]), fl: p.fl.map(m), hl: p.hl.map(m) };
}

// ---------- the coat ----------
const COAT = {
  fur: 'ginger', stripe: 'marmalade', belly: 'peach', white: 'ivory', nose: 'earPink', inner: 'earPink',
  // which facets are which: u is how far a facet faces up (1) or down (-1)
  body(i, u, bands) { if (u < -0.45 && i >= bands - 3) return this.white; if (u < -0.4) return this.belly; return u > -0.25 && i % 2 === 1 && i < bands - 2 ? this.stripe : this.fur; },
  head(i, u) { if (i >= 6) return this.nose; if (i === 5) return u < 0 ? this.white : this.fur; if (i >= 3 && u < -0.3) return this.white; return (i === 1 || i === 2) && u > 0.55 ? this.stripe : this.fur; },
  leg(i, bands) { return i === bands - 1 ? this.white : this.fur; },
  paw() { return this.white; },
  tail(i, bands) { return i === bands - 1 || i % 2 === 1 ? this.stripe : this.fur; },
};
const SCALE = 1; // Big Boy is the big one


/** A head-local point carried to where the head sits (placeHead's turns and move, on one point):
 *  the neck carries on into the head and closes there, so no gap shows behind the skull. */
function headPoint([x, y, z], { at, pitch = 0, yaw = 0, roll = 0 }) {
  let c = Math.cos(roll), s = Math.sin(roll); [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(pitch); s = Math.sin(pitch); [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(yaw); s = Math.sin(yaw); [x, y] = [x * c - y * s, x * s + y * c];
  return [x + at[0], y + at[1], z + at[2]];
}
/** A leg starts inside the body, above its shoulder or hip, closed at the top, so no gap opens
 *  when it swings out. */
/** The tail starts inside the rump, closed, so its base never shows as a notch. */
const tailRings = (T) => [{ c: T[0].slice(0, 3).map((v, i) => v + (T[0][i] - T[1][i]) * 0.6), w: T[0][3] * 0.85, h: T[0][3] * 0.85 }, ...T.map(([x, y, z, w]) => ({ c: [x, y, z], w, h: w }))];
const legTop = (p) => [p[0], p[1] * 0.55, p[2] + 0.45];

// ---------- the parts ----------
const HEAD = [[0, 0.02, 0.56, 0.56], [0.25, 0.06, 0.84, 0.8], [0.62, 0.05, 0.88, 0.78], [0.92, -0.08, 0.72, 0.6], [1.12, -0.2, 0.46, 0.38], [1.22, -0.22, 0.32, 0.25], [1.29, -0.2, 0.15, 0.11], [1.32, -0.2, 0.07, 0.05]];
const facetUp = (j, n, rot) => Math.sin(rot + ((j + 0.5) / n) * TAU);

function head(k, n, eyes, earsBack) {
  const rot = Math.PI / 2;
  const [skull] = k.loft(HEAD.map(([x, z, w, h]) => ({ c: [x, 0, z], w, h })), (i, j) => COAT.head(i, j < 0 ? 0 : facetUp(j, n, rot)), { n, rot, merge: true });
  const eye = (sg) => {
    const a = 0.5, phi = 0.48, c0 = [0.86, sg * Math.cos(a) * 0.76, -0.03 + Math.sin(a) * 0.66];
    const nrm = [Math.sin(phi), sg * Math.cos(phi) * Math.cos(a), Math.cos(phi) * Math.sin(a)];
    const c = c0.map((v, i) => v + nrm[i] * 0.05);
    const tf = [Math.cos(phi), -sg * Math.sin(phi) * Math.cos(a), -Math.sin(phi) * Math.sin(a)], tu = [0, -sg * Math.sin(a), Math.cos(a)];
    const Q = (f, u) => c.map((v, i) => v + tf[i] * f + tu[i] * u);
    if (eyes === 'closed') return k.card([Q(-0.15, 0.03), Q(0, -0.03), Q(0.14, 0.04), Q(0, 0.0)], 'onyx');
    const h = eyes === 'wide' ? 0.13 : 0.095;
    return k.card([Q(-0.15, 0.02), Q(-0.02, h), Q(0.13, 0.05), Q(0.0, -h * 0.7)], 'onyx');
  };
  const parts = [k.decal(skull, [eye(1), eye(-1)])];
  // the ears: four-sided cones on the top corners of the skull, the inner face pink
  for (const sg of [1, -1]) {
    const base = [0.42, sg * 0.5, 0.62], tip = earsBack ? [0.05, sg * 0.95, 1.0] : [0.36, sg * 0.66, 1.3];
    parts.push(...k.loft([{ c: base, w: 0.34, h: 0.17 }, { c: base.map((v, i) => lerp(v, tip[i], 0.5)), w: 0.2, h: 0.1 }, { c: tip, w: 0, h: 0 }], (i, j) => (j === 0 ? COAT.inner : COAT.fur), { n: 4, rot: Math.PI / 4, up: [1, 0, 0], merge: true }));
  }
  return parts;
}
const placeHead = (k, parts, { at, pitch = 0, yaw = 0, roll = 0 }) => parts.map((m) => k.move(k.rotZ(k.rotY(k.rotX(m, roll), pitch), yaw), ...at));

function leg(k, pts, front, n) {
  const W = front ? [0.46, 0.34, 0.27, 0.25] : [0.68, 0.42, 0.28, 0.25];
  const R = [{ c: legTop(pts[0]), w: W[0] * 0.8, h: W[0] * 0.8 }, ...pts.map((c, i) => ({ c, w: W[i], h: W[i] }))];
  return k.loft(R, (i) => COAT.leg(Math.max(0, i - 1), pts.length - 1), { n: Math.max(5, n - 2), up: [1, 0, 0] });
}
function paw(k, at, yaw, n) {
  const R = [[-0.16, 0.13, 0.2, 0.13], [0.1, 0.14, 0.25, 0.15], [0.28, 0.11, 0.18, 0.1]];
  const c = Math.cos(yaw), s = Math.sin(yaw), zb = Math.max(0, at[2] - 0.2);
  return k.loft(R.map(([x, z, w, h]) => ({ c: [at[0] + x * c, at[1] + x * s, zb + z], w, h })), () => COAT.paw(), { n: Math.max(5, n - 2), merge: true });
}

export default {
  id: 'big-boy', name: 'Big Boy',
  coat: 'Orange tabby: white feet, a little white under his face and on his upper chest',
  options: [
    { id: 'pose', label: 'Pose', type: 'choice', values: [['crouch', 'Watching (crouched)'], ['pounce', 'Pounce'], ['run', 'Zoomies'], ['sit', 'Sitting'], ['stand', 'Standing']] },
    { id: 'detail', label: 'Detail', type: 'choice', values: [['high', 'High (8 sides)'], ['low', 'Low (6 sides)']] },
  ],
  moves: { crouch: 'the tail tip twitches', pounce: 'crouch, wiggle, spring, land (every 4 s)', run: 'a gallop', sit: 'a flick of the tail tip', stand: 'a slow swish' },
  build(k, o, t = 0) {
    const n = o.detail === 'low' ? 6 : 8, rot = Math.PI / 2;
    const p = pose(o.pose, t);
    const meshes = [];
    const body = densify(p.body.map(([x, z, w, h, y = 0]) => [x, y, z, w, h]));
    body.push([...headPoint([0.42, 0, 0.04], p.head), 0.3, 0.3]); // into the skull
    body.unshift([...body[0].slice(0, 3).map((v, i) => v + (v - body[1][i]) * 0.5), body[0][3] * 0.55, body[0][4] * 0.55]); // the rump, rounded
    const bands = body.length - 2;
    meshes.push(...k.loft(body.map(([x, y, z, w, h]) => ({ c: [x, y, z], w, h })), (i, j) => COAT.body(Math.max(0, i - 1), j < 0 ? 0 : facetUp(j, n, rot), bands - 1), { n, rot }));
    meshes.push(...placeHead(k, head(k, n, p.eyes || 'open', !!p.ears), p.head));
    meshes.push(...k.loft(tailRings(p.tail), (i) => COAT.tail(Math.max(0, i - 1), p.tail.length - 1), { n: 5 }));
    for (const [L, front] of [[p.fl, true], [p.fr || mirror(p.fl), true], [p.hl, false], [p.hr || mirror(p.hl), false]]) {
      meshes.push(...leg(k, L, front, n));
      const end = L[3], prev = L[2];
      const yaw = Math.hypot(end[0] - prev[0], end[1] - prev[1]) > 0.3 && end[2] < 0.3 ? Math.atan2(end[1] - prev[1], end[0] - prev[0]) * 0.3 : 0;
      meshes.push(...paw(k, end, yaw, n));
    }
    if (p.haunch) for (const sg of [1, -1]) meshes.push(...k.loft([{ c: [-1.45, sg * 0.82, 0.75], w: 0.28, h: 0.3 }, { c: [-1.05, sg * 0.92, 1.0], w: 0.62, h: 0.82 }, { c: [-0.35, sg * 0.92, 0.9], w: 0.56, h: 0.7 }, { c: [0.1, sg * 0.86, 0.6], w: 0.24, h: 0.26 }], (i, j) => (j >= 0 && facetUp(j, 7, 0) > 0.3 && i === 1 ? COAT.stripe : COAT.fur), { n: 7, merge: true }));
    return { meshes: SCALE === 1 ? meshes : meshes.map((m) => k.scale(m, SCALE)) };
  },
};
