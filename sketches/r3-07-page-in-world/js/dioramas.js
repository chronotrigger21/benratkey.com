// r3-07: the three project dioramas, as pure data (no DOM). When a project page opens, the
// landmark on the Projects island unfolds into its diorama in the live world (gl.js dioramas,
// main.js "DIORAMAS"): the main building grows from the landmark's own size while the rest of the
// model stands up around it, outward from the hub, like a pop-up card.
//
// Each diorama is an ordinary island definition (geometry.js buildIsland), so it gets what the
// islands get for free: card tiers with lamination lines and cut edges, baked soft shadows, the
// live ambience (grade, relit sides, lamps that light at dusk, snow on the tops) and the dev-mode
// wireframe with every transition.
//
// Fields per diorama:
//   def()  the island definition, in design units, built around the hub at (0, 0)
//   hub    where the main building stands (design units); it lands on the landmark's base
//   hubR   everything within this radius of the hub is standing from the start (the building)
//   s0     the scale at which the main building matches the landmark (the unfold starts here)
//   scale  the full-size scale (design units -> world units). Kept compact on purpose: round 2's
//          Monoco diorama filled the screen (r2-06 drew it at 1.0, 168 units across)
//
// Placeholders only: no screenshots stand in the scene (they live in the folder, where they can
// be read). The props are symbolic stand-ins for each project's structure, listed in notes.md.
import { prism, box, cyl, cone, frustum, gable, thin, PROPS, rng } from './geometry.js';

const PI = Math.PI;
/** A rounded square (half-size h, corner radius r), counter-clockwise, relative to the centre. */
function roundedSquare(h, r, sx = 1, sy = 1) {
  const pts = [], k = h - r, steps = 4;
  [[k, k], [-k, k], [-k, -k], [k, -k]].forEach(([cx, cy], q) => {
    for (let i = 0; i <= steps; i++) {
      const a = (q * 0.5 + (i / steps) * 0.5) * PI;
      pts.push([(cx + Math.cos(a) * r) * sx, (cy + Math.sin(a) * r) * sy]);
    }
  });
  return pts;
}
/** The plinth every diorama stands on: a laminated card base, a cream sheet, then its own ground. */
function plinth(half, corner, top = { side: 'moss', top: 'meadow', h: 5 }) {
  return [
    { poly: roundedSquare(half, corner), h: 12, side: 'kraftDark', top: 'kraft' },
    { poly: roundedSquare(half - 3, corner - 1), h: 2.2, side: 'cream', top: 'cream', sheet: true },
    { poly: roundedSquare(half - 10, corner - 4), h: top.h, side: top.side, top: top.top },
  ];
}
const tuft = (at) => ({ type: 'tuft', tier: 1, at, s: 1.1 });

// ======================================================================
//  Monoco: the flag house, its task board, inbox tray and calendar (r2-06's, minus the standees)
// ======================================================================
function hq(x, y, z) {
  const w = 52, d = 42, h = 28, rh = 20;
  const m = [box(x, y, z, w, d, h, 'parchment')];
  m.push(box(x - w * 0.2, y + d / 2 + 0.4, z, 8, 0.8, 16, 'kraftDark'));                // door
  for (const dx of [0.12, 0.32]) m.push(box(x + w * dx, y + d / 2 + 0.4, z + 12, 6, 0.8, 7, 'lamp'));
  for (const dy of [-0.25, 0.15]) m.push(box(x + w / 2 + 0.4, y + d * dy, z + 12, 0.8, 6, 7, 'lamp'));
  m.push(gable(x, y, z + h, w + 6, d + 6, rh, 'olive', false, 'parchment'));
  m.push(box(x + w * 0.22, y - d * 0.2, z + h + rh * 0.4, 6, 6, rh * 0.8, 'kraftDark'));  // chimney
  const px = x - 34, py = y - 12, ph = 84;                                               // the flag
  m.push(cyl(px, py, z, 3, 2, 'slate', 6), cyl(px, py, z, 1.2, ph, 'charcoal', 6));
  m.push(thin({ p: [[px, py, z + ph - 1], [px, py, z + ph - 17], [px + 20, py - 20, z + ph - 9]], mat: 'oxblood' }));
  return { meshes: m, top: z + ph };
}
function board(x, y, z) {
  const W = 46, H = 26, z0 = z + 6;
  const m = [box(x - W / 2 + 2, y, z, 2.4, 2.4, z0 + H - z, 'kraftDark'), box(x + W / 2 - 2, y, z, 2.4, 2.4, z0 + H - z, 'kraftDark')];
  m.push(box(x, y, z0, W, 2, H, 'kraft', 'kraftDark'));
  const fy = y + 1.15;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const cx = x - W / 4 + c * (W / 2), cz = z0 + H - 6 - r * 8;
    m.push(thin({ p: [[cx - 10, fy, cz - 2.6], [cx + 10, fy, cz - 2.6], [cx + 10, fy, cz + 2.6], [cx - 10, fy, cz + 2.6]], mat: 'cream' }));
    const done = (r + c) % 3 !== 2;
    m.push(thin({ p: [[cx - 8.5, fy + 0.1, cz - 1.4], [cx - 6, fy + 0.1, cz - 1.4], [cx - 6, fy + 0.1, cz + 1.4], [cx - 8.5, fy + 0.1, cz + 1.4]], mat: done ? 'oxblood' : 'slate' }));
    m.push(thin({ p: [[cx - 4.5, fy + 0.1, cz - 0.4], [cx + 7, fy + 0.1, cz - 0.4], [cx + 7, fy + 0.1, cz + 0.4], [cx - 4.5, fy + 0.1, cz + 0.4]], mat: 'charcoal' }));
  }
  return { meshes: m, top: z0 + H };
}
function inbox(x, y, z, o, R) {
  const m = [box(x, y, z, 26, 20, 1.4, 'kraftDark', 'kraft')];
  m.push(box(x, y - 9.4, z + 1.4, 26, 1.2, 6, 'kraftDark'), box(x - 12.4, y, z + 1.4, 1.2, 20, 6, 'kraftDark'));
  m.push(...PROPS.paperStack(x + 1, y + 1, z + 1.4, { n: 4 }, R).meshes);
  m.push(box(x, y + 9.4, z + 1.4, 26, 1.2, 4, 'kraft'), box(x + 12.4, y, z + 1.4, 1.2, 20, 4, 'kraft'));
  return { meshes: m, top: z + 8 };
}
function calendar(x, y, z) {
  const m = [box(x, y, z, 32, 26, 2.2, 'kraftDark', 'cream')];
  const zt = z + 2.25;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const cx = x - 10.5 + c * 7, cy = y - 7 + r * 7;
    m.push(thin({ p: [[cx - 2.6, cy - 2.6, zt], [cx + 2.6, cy - 2.6, zt], [cx + 2.6, cy + 2.6, zt], [cx - 2.6, cy + 2.6, zt]], mat: r === 1 && c === 2 ? 'oxblood' : 'parchment' }));
  }
  return { meshes: m, top: zt };
}
const monoco = {
  hub: [2, 4], hubR: 44, s0: 20 / 52, scale: 0.6,
  def: () => ({
    id: 'monoco-diorama', name: 'Monoco', seed: 5, deco: false, noTufts: true, r: 84,
    tiers: plinth(84, 22),
    props: [
      { type: 'hq', tier: 1, at: [2, 4], build: hq },
      { type: 'board', tier: 1, at: [28, -44], build: board },
      { type: 'inbox', tier: 1, at: [-46, 44], build: inbox },
      { type: 'calendar', tier: 1, at: [48, 30], build: calendar },
      { type: 'mailbox', tier: 1, at: [-58, 14] },
      { type: 'paperStack', tier: 1, at: [56, -8], n: 5 },
      { type: 'pencil', tier: 1, at: [30, 60], rot: -0.6 },
      { type: 'tree', tier: 1, at: [-58, -58], s: 0.9, round: true },
      { type: 'tree', tier: 1, at: [-30, -60], s: 0.7 },
      { type: 'tree', tier: 1, at: [-14, 62], s: 0.7, round: true },
      { type: 'lamppost', tier: 1, at: [14, 46] },
      { type: 'stones', tier: 1, at: [-6, 30], build: (x, y, z) => ({ meshes: [0, 1, 2, 3].map((i) => cyl(x - i * 2 + i * 6, y + i * 8, z, 3.4, 0.9, 'slate', 7)) }) },
      tuft([-40, -20]), tuft([60, 54]), tuft([-60, 50]), tuft([-26, 30]),
    ],
  }),
};

// ======================================================================
//  Memex: a reading room around the book tower (the landmark's stack of books, grown up)
// ======================================================================
const SPINES = ['oxblood', 'forest', 'kraft', 'cream', 'olive', 'slate', 'charcoal', 'parchment', 'kraftDark', 'moss'];
function tower(x, y, z, o, R) {
  const m = [];
  let zz = z;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), w = 44 - t * 16 + (R() - 0.5) * 4, d = 34 - t * 12 + (R() - 0.5) * 3, h = 4 + R() * 1.8;
    const mat = ['oxblood', 'forest', 'kraft', 'cream', 'olive', 'oxblood', 'parchment', 'slate', 'forest', 'kraft', 'oxblood'][i];
    m.push(box(x + (R() - 0.5) * 3, y + (R() - 0.5) * 3, zz, w, d, h, mat, mat === 'cream' || mat === 'parchment' ? 'parchment' : 'cream', (R() - 0.5) * 0.35));
    zz += h;
  }
  // an open book on top, pages fanned
  m.push(box(x - 5, y, zz, 10, 14, 1.2, 'cream', 'parchment', 0.2), box(x + 5, y, zz, 10, 14, 1.2, 'cream', 'parchment', 0.2));
  m.push(box(x, y, zz + 1.2, 0.8, 13, 0.6, 'oxblood', 'oxblood', 0.2));
  return { meshes: m, top: zz + 2 };
}
/** A rug on the floor: two flat sheets of card (a border and its field). */
function rug(x, y, z) {
  const ring = (h, r, sx, sy, dz) => thin({ p: roundedSquare(h, r, sx, sy).map(([u, v]) => [x + u, y + v, z + dz]), mat: dz > 0.2 ? 'kraft' : 'oxblood' });
  return { meshes: [ring(30, 6, 1.45, 1.2, 0.15), ring(26, 5, 1.45, 1.2, 0.3)], top: z + 0.3 };
}
/** A bookcase along x (face toward +y) or along y (face toward +x), full of book spines. */
function bookcase(x, y, z, o, R) {
  const L = o.len, H = 44, D = 12, rows = 3, alongX = o.alongX;
  const m = [];
  const B = (u, v, zz, w, d, h, mat, top) => (alongX ? box(x + u, y + v, zz, w, d, h, mat, top) : box(x + v, y + u, zz, d, w, h, mat, top));
  m.push(B(0, -D / 2 + 1, z, L, 2, H, 'kraftDark', 'kraft'));            // back panel
  for (const s of [-1, 1]) m.push(B(s * (L / 2 - 1), 0, z, 2, D, H, 'kraftDark', 'kraft'));
  for (let r = 0; r <= rows; r++) m.push(B(0, 0, z + r * (H - 2) / rows, L - 4, D, 1.6, 'kraft', 'kraft'));
  m.push(B(0, 0, z + H - 1, L + 2, D + 2, 2, 'kraftDark', 'kraft'));        // crown
  for (let r = 0; r < rows; r++) {
    const z0 = z + r * (H - 2) / rows + 1.6, room = (H - 2) / rows - 2.4;
    let u = -L / 2 + 3;
    while (u < L / 2 - 4) {
      const w = 2.2 + R() * 2.2;
      if (R() < 0.08) { u += w + 1.5; continue; } // a gap on the shelf
      const h = room * (0.7 + R() * 0.3), mat = SPINES[Math.floor(R() * SPINES.length)];
      m.push(B(u + w / 2, 0.5, z0, w - 0.3, D - 3, h, mat, mat === 'cream' ? 'parchment' : 'cream'));
      u += w;
    }
  }
  return { meshes: m, top: z + H + 1 };
}
/** The card catalogue: a cabinet of little drawers on both visible faces. */
function catalogue(x, y, z) {
  const W = 26, D = 18, H = 24;
  const m = [box(x, y, z, W, D, H, 'kraftDark', 'kraft'), box(x, y, z + H, W + 2, D + 2, 1.6, 'kraft', 'kraft')];
  const f = 0.15;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const zc = z + 3.5 + r * 5.4, uc = -W / 2 + 4.5 + c * 8.5;
    m.push(thin({ p: [[x + uc - 3.4, y + D / 2 + f, zc - 1.9], [x + uc + 3.4, y + D / 2 + f, zc - 1.9], [x + uc + 3.4, y + D / 2 + f, zc + 1.9], [x + uc - 3.4, y + D / 2 + f, zc + 1.9]], mat: 'parchment' }));
    m.push(thin({ p: [[x + uc - 0.9, y + D / 2 + f * 2, zc - 0.5], [x + uc + 0.9, y + D / 2 + f * 2, zc - 0.5], [x + uc + 0.9, y + D / 2 + f * 2, zc + 0.5], [x + uc - 0.9, y + D / 2 + f * 2, zc + 0.5]], mat: 'charcoal' }));
  }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
    const zc = z + 3.5 + r * 5.4, vc = -D / 2 + 5 + c * 8;
    m.push(thin({ p: [[x + W / 2 + f, y + vc - 3.2, zc - 1.9], [x + W / 2 + f, y + vc + 3.2, zc - 1.9], [x + W / 2 + f, y + vc + 3.2, zc + 1.9], [x + W / 2 + f, y + vc - 3.2, zc + 1.9]], mat: 'parchment' }));
  }
  return { meshes: m, top: z + H + 1.6 };
}
/** A reading table: an open book and a green banker's lamp. */
function readingTable(x, y, z) {
  const W = 36, D = 20, H = 12;
  const m = [];
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.push(box(x + a * (W / 2 - 2), y + b * (D / 2 - 2), z, 2, 2, H, 'kraftDark'));
  m.push(box(x, y, z + H, W, D, 1.8, 'kraftDark', 'kraft'));
  const zt = z + H + 1.8;
  m.push(box(x - 4, y + 1, zt, 8, 11, 0.8, 'cream', 'parchment', -0.25), box(x + 4, y + 1, zt, 8, 11, 0.8, 'cream', 'parchment', -0.25));
  m.push(cyl(x + 11, y - 4, zt, 2.6, 1, 'charcoal', 7), cyl(x + 11, y - 4, zt + 1, 0.6, 8, 'charcoal', 5));
  m.push(box(x + 11, y - 4, zt + 9, 3.2, 3.2, 1.2, 'lamp'));
  m.push(gable(x + 11, y - 4, zt + 9, 9, 4.6, 3.4, 'forest', true, 'forest'));
  // a chair, pulled out
  m.push(box(x - 4, y + 16, z, 10, 9, 7, 'kraft', 'kraft'), box(x - 4, y + 20, z + 7, 10, 1.6, 10, 'kraftDark', 'kraft'));
  return { meshes: m, top: zt + 12 };
}
function ladder(x, y, z, o) {
  const H = 40, m = [], along = o.alongX;
  for (const s of [-4, 4]) m.push(along ? box(x + s, y, z, 1.4, 1.4, H, 'kraft', 'kraft') : box(x, y + s, z, 1.4, 1.4, H, 'kraft', 'kraft'));
  for (let k = 1; k < 8; k++) m.push(along ? box(x, y, z + k * 5, 8, 1, 0.9, 'kraftDark') : box(x, y, z + k * 5, 1, 8, 0.9, 'kraftDark'));
  return { meshes: m, top: z + H };
}
function globe(x, y, z) {
  return { meshes: [
    cyl(x, y, z, 4, 1.2, 'kraftDark', 8), cyl(x, y, z + 1.2, 0.7, 8, 'kraftDark', 5),
    frustum(x, y, z + 9, 3, 6.6, 3, 'olive', 10, 'olive'), frustum(x, y, z + 12, 6.6, 6.6, 3, 'slate', 10, 'slate'),
    frustum(x, y, z + 15, 6.6, 3, 3, 'olive', 10, 'olive'), cone(x, y, z + 18, 3, 1.2, 'olive', 10),
  ], top: z + 19 };
}
function reels(x, y, z) {
  const m = [];
  for (let i = 0; i < 3; i++) { m.push(cyl(x + i * 0.8, y - i * 0.6, z + i * 2.2, 8, 2, 'charcoal', 12, 'charcoal')); m.push(cyl(x + i * 0.8, y - i * 0.6, z + i * 2.2 + 2, 2.2, 0.2, 'cream', 8)); }
  return { meshes: m, top: z + 7 };
}
const memex = {
  hub: [6, 8], hubR: 30, s0: 20 / 44, scale: 0.62,
  def: () => ({
    id: 'memex-diorama', name: 'Memex', seed: 9, deco: false, noTufts: true, r: 82,
    tiers: plinth(82, 20, { side: 'kraftDark', top: 'sand', h: 4 }),
    props: [
      { type: 'rug', tier: 1, at: [2, 22], build: rug },
      { type: 'bookcaseX', tier: 1, at: [-4, -64], build: bookcase, len: 110, alongX: true },
      { type: 'bookcaseY', tier: 1, at: [-64, 8], build: bookcase, len: 96, alongX: false },
      { type: 'ladder', tier: 1, at: [34, -54], build: ladder, alongX: true },
      { type: 'tower', tier: 1, at: [6, 8], build: tower },
      { type: 'catalogue', tier: 1, at: [50, -22], build: catalogue },
      { type: 'table', tier: 1, at: [-24, 44], build: readingTable },
      { type: 'globe', tier: 1, at: [52, 46], build: globe },
      { type: 'reels', tier: 1, at: [56, 16], build: reels },
      { type: 'tree', tier: 1, at: [-56, 58], s: 0.7, round: true },
      { type: 'stack', tier: 1, at: [24, 58], build: (x, y, z, o, R) => PROPS.books(x, y, z, o, R) },
    ],
  }),
};

// ======================================================================
//  Mosswick: the mushroom house and its garden
// ======================================================================
/** A cream spot lying on a cone/frustum surface (angle a, height zz on a side of radius r at that height). */
function capSpot(x, y, a, zz, r, slope, size, mat = 'cream') {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * PI * 2, da = (Math.cos(t) * size) / r, dz = Math.sin(t) * size * 0.8;
    const rr = r - dz * slope + 0.35;
    pts.push([x + Math.cos(a + da) * rr, y + Math.sin(a + da) * rr, zz + dz]);
  }
  return thin({ p: pts, mat });
}
function mushroomHouse(x, y, z) {
  const m = [cyl(x, y, z, 13, 25, 'cream', 14, 'cream')];
  const at = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  // the door and two windows sit on the stem's lit side, tangent to it
  const [dx, dy] = at(PI / 4, 12.9);
  m.push(box(dx, dy, z, 8, 0.8, 13, 'kraftDark', 'kraftDark', -PI / 4));
  m.push(box(...at(PI / 4, 13.3), z + 6, 1.4, 0.5, 1.4, 'lamp', 'lamp', -PI / 4));
  for (const a of [0.02, PI / 2 - 0.02]) m.push(box(...at(a, 12.9), z + 15, 4.6, 0.8, 4.6, 'lamp', 'lamp', a + PI / 2));
  m.push(box(...at(0.85, 15), z, 9, 6, 0.8, 'slate', 'slate', -PI / 4)); // doorstep
  // the cap: a wide brim and a cone, with cream spots on the side you see
  m.push(frustum(x, y, z + 23, 31, 23, 7, 'oxblood', 16, 'oxblood'));
  m.push(cone(x, y, z + 30, 23, 17, 'oxblood', 16));
  for (const [a, zz, rr, sl, s] of [[0.2, 26.5, 27, 1.1, 2.8], [1.15, 25.6, 28, 1.1, 2.4], [0.7, 33, 19, 1.35, 2.6], [1.45, 34.5, 17, 1.35, 1.9], [-0.35, 32, 20, 1.35, 2], [1.9, 27, 27, 1.1, 2.2], [0.95, 39, 10.9, 1.35, 1.5]]) m.push(capSpot(x, y, a, z + zz, rr, sl, s));
  // a stovepipe through the cap
  m.push(cyl(x - 9, y - 8, z + 26, 2, 24, 'charcoal', 6), cyl(x - 9, y - 8, z + 50, 2.8, 1.4, 'charcoal', 6));
  return { meshes: m, top: z + 52 };
}
function smallShroom(x, y, z, o) {
  const s = o.s || 1, cap = o.cap || 'oxblood';
  return { meshes: [cyl(x, y, z, 2.2 * s, 6 * s, 'cream', 7), frustum(x, y, z + 5.6 * s, 6 * s, 4 * s, 2 * s, cap, 9), cone(x, y, z + 7.6 * s, 4 * s, 3.2 * s, cap, 9)], top: z + 11 * s };
}
function gardenBed(x, y, z, o, R) {
  const W = 40, D = 30, m = [box(x, y, z, W, D, 3, 'kraftDark', 'kraftDark')];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const px = x - W / 2 + 6 + c * 7, py = y - D / 2 + 7 + r * 8, s = 0.8 + R() * 0.4;
    m.push(cone(px, py, z + 3, 2 * s, 4.2 * s, r === 1 ? 'meadow' : 'moss', 5, R()));
    m.push(cone(px + 1.4, py + 0.8, z + 3, 1.4 * s, 3 * s, 'olive', 4, R()));
  }
  // a picket fence on the near sides
  const posts = [];
  for (let i = 0; i <= 8; i++) posts.push([x - W / 2 - 2 + i * ((W + 4) / 8), y + D / 2 + 2]);
  for (let i = 0; i < 6; i++) posts.push([x + W / 2 + 2, y - D / 2 - 2 + i * ((D + 4) / 6)]);
  for (const [px, py] of posts) m.push(box(px, py, z, 1.1, 1.1, 7, 'cream', 'cream'));
  m.push(box(x, y + D / 2 + 2, z + 4.4, W + 4, 0.6, 1.2, 'parchment'), box(x + W / 2 + 2, y, z + 4.4, 0.6, D + 4, 1.2, 'parchment'));
  return { meshes: m, top: z + 8 };
}
function wateringCan(x, y, z) {
  return { meshes: [cyl(x, y, z, 3, 5, 'slate', 8, 'slate'), box(x + 4.5, y - 1, z + 3, 6, 1, 1, 'slate', 'slate', -0.4), box(x - 0.8, y, z + 5, 1, 4.6, 1, 'charcoal')], top: z + 6 };
}
const mosswick = {
  hub: [-6, -4], hubR: 36, s0: 13 / 31, scale: 0.62,
  def: () => ({
    id: 'mosswick-diorama', name: 'Mosswick', seed: 13, deco: false, noTufts: true, r: 82,
    tiers: [
      ...plinth(82, 26),
      // a mossy knoll the house stands on
      { poly: roundedSquare(30, 16, 1.15, 1).map(([x, y]) => [x - 8, y - 8]), h: 3, side: 'moss', top: 'moss' },
    ],
    props: [
      { type: 'house', tier: 2, at: [-6, -4], build: mushroomHouse },
      { type: 'garden', tier: 1, at: [42, -30], build: gardenBed },
      { type: 'shroom', tier: 1, at: [-52, 34], build: smallShroom, s: 1.3, cap: 'kraft' },
      { type: 'shroom', tier: 1, at: [-40, 50], build: smallShroom, s: 0.9 },
      { type: 'shroom', tier: 1, at: [-62, 52], build: smallShroom, s: 0.7, cap: 'olive' },
      { type: 'shroom', tier: 1, at: [56, 44], build: smallShroom, s: 0.8 },
      { type: 'shroom', tier: 1, at: [-56, -50], build: smallShroom, s: 1.1, cap: 'kraftDark' },
      { type: 'stones', tier: 1, at: [20, 22], build: (x, y, z) => ({ meshes: [0, 1, 2, 3, 4].map((i) => cyl(x + i * 7, y + i * 6.5 + (i % 2) * 2, z, 3.4, 0.9, 'slate', 7)) }) },
      { type: 'lamppost', tier: 1, at: [10, 40] },
      { type: 'can', tier: 1, at: [24, -6], build: wateringCan },
      { type: 'signpost', tier: 1, at: [58, 14] },
      { type: 'tree', tier: 1, at: [-62, -14], s: 0.85, round: true },
      { type: 'tree', tier: 1, at: [-20, -62], s: 0.8 },
      { type: 'tree', tier: 1, at: [62, -64], s: 0.7, round: true },
      tuft([-30, 30]), tuft([30, 60]), tuft([-62, 10]), tuft([0, 62]), tuft([62, 64]), tuft([-40, -36]),
    ],
  }),
};

/** slug -> diorama. Projects not listed here keep the "page coming" card. */
export const DIORAMAS = { monoco, memex, mosswick };
export { prism, rng };
