// Pepper, the red-brown dachshund (docs/sections/about.md). Round 2 of the pets bench: round 1
// with the gaps closed (the neck runs on into the head; each leg starts inside the body).
// Model space: x forward (nose toward +x), y to her left, z up, paws on z = 0. About 12 long nose
// to tail tip, 4.5 tall at the head standing. One colour (pup); the ear tips can be dark.
// The rig: the body and neck are one loft (rump to the back of the skull), the head another
// (merged, so the eyes can lie on it as decals), the tail a third, each leg a loft with a paw, and
// the ears thin cards. A pose is data: the spine's rings, the head's place and tilt, the tail's
// curve, the legs' joints. build(k, o, t) moves a few things with t (the tail, breathing).
const lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------- poses ----------
// body: [x, z, w, h] rings rump → neck end (y = 0 unless a pose bends it: [x, z, w, h, y])
const STAND_BODY = [[-3.95, 2.85, 0.75, 0.8], [-3.55, 2.72, 1.12, 1.12], [-2.4, 2.62, 1.28, 1.2], [-0.7, 2.58, 1.3, 1.24], [1.0, 2.52, 1.36, 1.45], [2.3, 2.6, 1.3, 1.58], [3.15, 3.0, 1.06, 1.3], [3.75, 3.8, 0.8, 0.86], [4.15, 4.45, 0.68, 0.72]];
const legs4 = (fx, hx, fz = 2.3) => ({
  // [shoulder or hip, elbow or knee, wrist or hock, paw] and widths
  fl: [[fx, 0.72, fz], [fx + 0.2, 0.8, 1.15], [fx + 0.32, 0.86, 0.45], [fx + 0.36, 0.88, 0.22]],
  hl: [[hx, 0.72, fz + 0.1], [hx - 0.35, 0.82, 1.15], [hx - 0.1, 0.84, 0.5], [hx + 0.05, 0.84, 0.22]],
});
const mirrorLeg = (L) => L.map(([x, y, z]) => [x, -y, z]);

function pose(name, t) {
  const tw = Math.sin(t * 9) * 0.35; // a quick wag
  switch (name) {
    case 'stand': default: {
      const L = legs4(2.45, -3.0);
      return {
        body: STAND_BODY,
        head: { at: [4.0, 0, 4.85], pitch: 0.12, yaw: 0 },
        tail: [[-3.8, 0, 3.05, 0.34], [-4.5, tw * 0.6, 3.55, 0.26], [-5.15, tw * 1.2, 4.05, 0.18], [-5.6, tw * 1.7, 4.4, 0.1], [-5.85, tw * 2.0, 4.55, 0.03]],
        legs: { fl: L.fl, fr: mirrorLeg(L.fl), hl: L.hl, hr: mirrorLeg(L.hl) },
      };
    }
    case 'walk': {
      // a trot: diagonal pairs swing together
      const s = Math.sin(t * 7), c = Math.cos(t * 7);
      const swing = (L, ph) => L.map(([x, y, z], i) => [x + (i ? ph * 0.45 * (i / 3) : 0), y, z + (i === 3 && ph > 0 ? ph * 0.25 : i === 2 && ph > 0 ? ph * 0.18 : 0)]);
      const L = legs4(2.45, -3.0);
      const bob = Math.abs(c) * 0.08;
      return {
        body: STAND_BODY.map(([x, z, w, h]) => [x, z + bob, w, h]),
        head: { at: [4.0, 0, 4.85 + bob], pitch: 0.18 + s * 0.04, yaw: 0 },
        tail: [[-3.8, 0, 3.05 + bob, 0.34], [-4.5, tw * 0.7, 3.5, 0.26], [-5.15, tw * 1.4, 3.95, 0.18], [-5.6, tw * 1.9, 4.25, 0.1], [-5.85, tw * 2.2, 4.4, 0.03]],
        legs: { fl: swing(L.fl, s), fr: mirrorLeg(swing(L.fl, -s)), hl: swing(L.hl, -s), hr: mirrorLeg(swing(L.hl, s)) },
      };
    }
    case 'sit': {
      // hips down, chest up; front legs straight, hind legs folded under
      const body = [[-2.9, 1.0, 0.8, 0.85], [-2.65, 1.1, 1.15, 1.12], [-1.75, 1.35, 1.3, 1.2], [-0.55, 1.8, 1.34, 1.3], [0.6, 2.25, 1.36, 1.42], [1.45, 2.7, 1.28, 1.5], [1.95, 3.25, 1.02, 1.15], [2.25, 3.95, 0.78, 0.84], [2.4, 4.5, 0.6, 0.62]];
      const fl = [[1.5, 0.75, 2.0], [1.7, 0.8, 1.1], [1.8, 0.84, 0.45], [1.84, 0.86, 0.22]];
      const hl = [[-1.9, 0.86, 1.35], [-0.95, 1.0, 0.85], [-1.55, 0.95, 0.35], [-0.9, 0.92, 0.22]];
      return {
        body, head: { at: [2.18, 0, 4.85], pitch: 0.08, yaw: 0 },
        tail: [[-2.85, 0, 0.9, 0.32], [-3.6, 0.15, 0.45, 0.24], [-4.4, 0.45 + tw * 0.3, 0.3, 0.17], [-5.0, 0.9 + tw * 0.6, 0.28, 0.1], [-5.3, 1.2 + tw * 0.8, 0.28, 0.03]],
        legs: { fl, fr: mirrorLeg(fl), hl, hr: mirrorLeg(hl) }, haunch: true,
      };
    }
    case 'sphinx': case 'sleep': {
      // lying down: belly on the floor, front legs out in front, hind legs tucked to the side
      const asleep = name === 'sleep';
      const br = asleep ? Math.sin(t * 1.6) * 0.035 : 0; // breathing
      const body = [[-3.75, 1.3, 0.75, 0.8], [-3.35, 1.25, 1.12 + br, 1.08 + br], [-2.2, 1.22, 1.32 + br, 1.18 + br], [-0.6, 1.22, 1.34 + br, 1.22 + br], [1.0, 1.25, 1.36 + br, 1.25 + br], [2.2, 1.35, 1.26, 1.3], [3.0, 1.75, 1.02, 1.1], [3.55, asleep ? 1.75 : 2.5, 0.8, 0.84], [4.0, asleep ? 1.6 : 3.15, 0.68, 0.72]];
      const fl = [[2.5, 0.72, 0.85], [3.4, 0.62, 0.38], [4.4, 0.58, 0.3], [5.0, 0.55, 0.22]];
      const hl = [[-2.9, 0.95, 1.0], [-2.1, 1.25, 0.42], [-3.0, 1.2, 0.3], [-2.4, 1.15, 0.22]];
      // asleep: a slow double thump of the tail every few seconds
      const thump = asleep ? Math.max(0, Math.sin(t * 6)) * (Math.sin(t * 0.9) > 0.6 ? 1 : 0) * 0.5 : tw * 0.6;
      return {
        body,
        head: asleep ? { at: [4.0, 0.05, 1.45], pitch: 0.12, yaw: 0.12, roll: 0.1 } : { at: [3.95, 0, 3.6], pitch: 0.12, yaw: 0 },
        tail: [[-3.6, 0, 1.4, 0.32], [-4.4, 0.3, 0.75, 0.24], [-5.1, 0.9 + thump, 0.35, 0.17], [-5.55, 1.6 + thump * 1.4, 0.26, 0.1], [-5.7, 2.0 + thump * 1.7, 0.26, 0.03]],
        legs: { fl, fr: mirrorLeg(fl), hl, hr: mirrorLeg(hl) }, paws: 'out',
      };
    }
    case 'curl': {
      // curled up asleep: the spine bends round in a tight arc on the floor (no hole in the middle),
      // the head lies along the arc with its chin by the rump, and the tail wraps round the nose
      const br = Math.sin(t * 1.6) * 0.03;
      const R = 1.75, body = [];
      const A0 = -2.55, A1 = 1.75; // the spine's sweep (radians), rump → neck
      const at = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
      const W = [0.72, 1.08, 1.24, 1.3, 1.32, 1.24, 1.0, 0.72], H = [0.72, 1.0, 1.1, 1.14, 1.16, 1.14, 0.98, 0.7];
      for (let i = 0; i <= 7; i++) {
        const a = lerp(A0, A1, i / 7);
        body.push([Math.cos(a) * R, H[i] * 0.95 + (i === 7 ? -0.15 : 0), W[i] + br, H[i] + br, Math.sin(a) * R]);
      }
      const ha = A1 + 0.42; // the head: along the arc, turned in a little, chin down
      return {
        body,
        head: { at: at(ha, R * 1.02, 0.6), pitch: 0.08, yaw: ha + Math.PI / 2 + 0.05, roll: -0.12 },
        tail: [at(A0 + 0.15, R + 0.4, 0.8), at(A0 - 0.12, R + 1.05, 0.36), at(A0 - 0.45, R + 1.3, 0.27), at(A0 - 0.78, R + 1.32, 0.26), at(A0 - 1.0, R + 1.2, 0.26)].map((p, i) => [...p, [0.3, 0.22, 0.16, 0.1, 0.03][i]]),
        legs: {
          // front legs tucked under the chin; hind legs folded along the belly
          fl: [at(A1 - 0.55, R - 0.55, 0.65), at(A1 - 0.1, R - 0.95, 0.32), at(A1 + 0.45, R - 1.05, 0.26), at(A1 + 0.75, R - 0.95, 0.22)],
          fr: [at(A1 - 0.75, R - 0.6, 0.6), at(A1 - 0.3, R - 1.15, 0.3), at(A1 + 0.2, R - 1.35, 0.26), at(A1 + 0.5, R - 1.3, 0.22)],
          hl: [at(A0 + 0.55, R - 0.5, 0.7), at(A0 + 1.05, R - 1.0, 0.32), at(A0 + 0.75, R - 1.25, 0.26), at(A0 + 1.15, R - 1.35, 0.22)],
          hr: [at(A0 + 0.75, R - 0.55, 0.65), at(A0 + 1.3, R - 1.05, 0.3), at(A0 + 1.0, R - 1.35, 0.25), at(A0 + 1.4, R - 1.45, 0.22)],
        }, paws: 'out', curl: true, haunchCurl: { a: A0 + 0.7, R },
      };
    }
  }
}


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
const HEAD = [ // head-local rings along +x from the back of the skull: [x, z, w, h]
  [0, 0.02, 0.6, 0.62], [0.35, 0.06, 0.82, 0.84], [0.85, 0.05, 0.82, 0.78], [1.3, -0.16, 0.6, 0.55],
  [1.85, -0.36, 0.42, 0.38], [2.25, -0.43, 0.28, 0.27], [2.42, -0.44, 0.16, 0.15],
];

function head(k, o, eyes) {
  const n = o.detail === 'low' ? 6 : 8;
  const rings = HEAD.map(([x, z, w, h]) => ({ c: [x, 0, z], w, h }));
  const [skull] = k.loft(rings, (i) => (i >= 5 ? 'onyx' : 'pup'), { n, rot: Math.PI / 2, merge: true });
  // the eyes lie on the head's sides, just behind the stop, a little above the middle
  const eye = (sg) => {
    const a = 0.62, ex = 1.12, w = 0.69, h = 0.64, ez = -0.07;
    const c = [ex, sg * Math.cos(a) * w * 1.07, ez + Math.sin(a) * h * 1.07];
    const tu = [0, -sg * Math.sin(a), Math.cos(a)]; // up the head's side
    const P = (dx, du) => [c[0] + dx, c[1] + tu[1] * du, c[2] + tu[2] * du];
    if (eyes === 'closed') return k.card([P(-0.15, 0.02), P(0, -0.035), P(0.15, 0.02), P(0, -0.0)], 'onyx');
    return k.card([P(-0.14, 0), P(0, 0.1), P(0.13, 0.01), P(0, -0.09)], 'onyx');
  };
  const parts = [k.decal(skull, [eye(1), eye(-1)])];
  // the ears: long flaps hanging from the top of the skull, outside the cheeks
  const tips = o.tips === 'dark';
  for (const sg of [1, -1]) {
    const A = [0.95, 0.62, 0.66], B = [0.12, 0.66, 0.66], C = [-0.02, 1.12, -0.12], D = [0.42, 1.38, -0.92], E = [1.05, 1.2, -0.36];
    const cut = (p, q, f) => p.map((v, i) => lerp(v, q[i], f));
    const C2 = cut(C, D, 0.55), E2 = cut(E, D, 0.5);
    const Y = (p) => [p[0], p[1] * sg, p[2]];
    const anchor = Y([0.7, 2.6, 0.3]), pin = { p: [anchor, anchor, anchor], mat: 'pup' };
    parts.push({ ...k.card([A, B, C, C2, E2, E].map(Y), 'pup'), faces: [{ p: [A, B, C, C2, E2, E].map(Y), mat: 'pupEar' }, { p: [C2, D, E2].map(Y), mat: tips ? 'onyx' : 'pupEar' }, pin, pin, pin] });
  }
  return parts;
}

function placeHead(k, parts, { at, pitch = 0, yaw = 0, roll = 0 }) {
  return parts.map((m) => k.move(k.rotZ(k.rotY(k.rotX(m, roll), pitch), yaw), ...at));
}

function leg(k, pts, front, n, mat) {
  const W = front ? [0.56, 0.42, 0.34, 0.3] : [0.72, 0.46, 0.33, 0.3];
  const R = [{ c: legTop(pts[0]), w: W[0] * 0.8, h: W[0] * 0.8 }, ...pts.map((c, i) => ({ c, w: W[i], h: W[i] }))];
  return k.loft(R, mat, { n: Math.max(5, n - 2), up: [1, 0, 0] });
}
function paw(k, at, yaw, n, mat) {
  const R = [[-0.2, 0.17, 0.24, 0.17], [0.12, 0.18, 0.3, 0.19], [0.36, 0.14, 0.24, 0.13], [0.46, 0.12, 0.12, 0.08]];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return k.loft(R.map(([x, z, w, h]) => ({ c: [at[0] + x * c, at[1] + x * s, z], w, h })), mat, { n: Math.max(5, n - 2), merge: true });
}

export default {
  id: 'pepper', name: 'Pepper',
  coat: 'Red-brown dachshund, one colour; the ear tips can be dark',
  options: [
    { id: 'pose', label: 'Pose', type: 'choice', values: [['sleep', 'Asleep by the fire'], ['sphinx', 'Lying, head up'], ['curl', 'Curled up'], ['sit', 'Sitting'], ['stand', 'Standing'], ['walk', 'Trotting']] },
    { id: 'eyes', label: 'Eyes (asleep)', type: 'choice', values: [['closed', 'Closed'], ['open', 'One eye open']] },
    { id: 'tips', label: 'Ear tips', type: 'choice', values: [['dark', 'Dark'], ['plain', 'Plain']] },
    { id: 'detail', label: 'Detail', type: 'choice', values: [['high', 'High (8 sides)'], ['low', 'Low (6 sides)']] },
  ],
  moves: { sleep: 'breathing, a double thump of the tail now and then', curl: 'breathing', walk: 'a trot', stand: 'a wag', sit: 'a wag', sphinx: 'a wag' },
  build(k, o, t = 0) {
    const n = o.detail === 'low' ? 6 : 8;
    const P = pose(o.pose, t);
    const eyes = o.pose === 'sleep' || o.pose === 'curl' ? (o.eyes === 'open' ? 'open1' : 'closed') : 'open';
    const meshes = [];
    // the body and neck
    const rings = P.body.map(([x, z, w, h, y = 0]) => ({ c: [x, y, z], w, h }));
    rings.push({ c: headPoint([0.5, 0, 0.02], P.head), w: 0.34, h: 0.34 }); // into the skull
    rings.unshift({ c: rings[0].c.map((v, i) => v + (v - rings[1].c[i]) * 0.4), w: rings[0].w * 0.55, h: rings[0].h * 0.55 }); // the rump, rounded
    meshes.push(...k.loft(rings, 'pup', { n, rot: Math.PI / 2 }));
    // the head: one eye open means the near (left) eye only
    let hp = head(k, o, eyes === 'closed' || eyes === 'open1' ? 'closed' : 'open');
    if (eyes === 'open1') { const open = head(k, o, 'open'); hp = [hp[0], ...hp.slice(1)]; hp[0] = mixEyes(k, o, open[0], hp[0]); }
    meshes.push(...placeHead(k, hp, P.head));
    // the tail
    meshes.push(...k.loft(tailRings(P.tail), 'pup', { n: 5 }));
    // the legs and paws
    for (const id of ['fl', 'fr', 'hl', 'hr']) {
      const L = P.legs[id];
      meshes.push(...leg(k, L, id[0] === 'f', n, 'pup'));
      const end = L[L.length - 1], prev = L[L.length - 2];
      const yaw = P.paws === 'out' ? Math.atan2(end[1] - prev[1], end[0] - prev[0]) : (id[1] === 'l' ? 0.12 : -0.12);
      meshes.push(...paw(k, [end[0], end[1], 0], yaw, n, 'pup'));
    }
    if (P.haunchCurl) {
      const { a, R } = P.haunchCurl, at = (b, r, z) => [Math.cos(b) * r, Math.sin(b) * r, z];
      meshes.push(...k.loft([{ c: at(a - 0.45, R + 0.15, 1.35), w: 0.25, h: 0.22 }, { c: at(a - 0.15, R + 0.2, 1.62), w: 0.7, h: 0.5 }, { c: at(a + 0.3, R + 0.05, 1.58), w: 0.62, h: 0.45 }, { c: at(a + 0.6, R - 0.15, 1.3), w: 0.22, h: 0.2 }], 'pup', { n: 7, merge: true }));
    }
    // sitting: the haunch, a rounded thigh over each folded hind leg
    if (P.haunch) for (const sg of [1, -1]) meshes.push(...k.loft([{ c: [-2.55, sg * 0.98, 1.0], w: 0.3, h: 0.3 }, { c: [-2.1, sg * 1.06, 1.1], w: 0.66, h: 0.86 }, { c: [-1.3, sg * 1.08, 0.95], w: 0.62, h: 0.74 }, { c: [-0.75, sg * 1.02, 0.7], w: 0.3, h: 0.32 }], 'pup', { n: 7, merge: true }));
    return { meshes };
  },
};

/** One eye open: the left eye from `open`, the right from `closed` (decal faces after the head's own). */
function mixEyes(k, o, open, closed) {
  const body = open.faces.filter((f) => !f.decal);
  const left = (m) => m.faces.filter((f) => f.decal && f.p[0][1] > 0);
  const right = (m) => m.faces.filter((f) => f.decal && f.p[0][1] < 0);
  return { faces: [...body, ...left(open), ...right(closed)] };
}
