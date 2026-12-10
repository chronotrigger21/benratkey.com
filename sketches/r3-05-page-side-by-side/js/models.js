// r3-05: the three project dioramas, as pure data (geometry.js island definitions, no DOM).
//
// Each is a small papercraft model of the project's structure on a card plinth: the landmark from
// the Projects island, grown up and surrounded by the things the project is made of. They are
// ordinary island definitions, so js/modelgl.js draws them with the islands' own shaders: card
// tiers with lamination lines and cut edges, baked soft shadows, relighting by the live sun, and
// Night moss wireframe in dev mode.
//
//   monoco    r2-06's flag house, task board, inbox tray and calendar (its screenshot standees are
//             gone: screenshots live in the folder now), plus a filing cabinet for its projects
//   memex     a library: a domed reading room, the book-stack landmark grown tall, a shelf of
//             spines, a card catalogue, and one corner each for films, TV and games, on a lawn with
//             an activity heatmap laid out like a calendar
//   mosswick  the mushroom house and its garden: the 5 x 6 forage patch (a few tiles turned over),
//             the sorting table and its crates, a fairy ring, a mossy log and a lantern
//
// A prop's `label` is a part name: modelgl.js projects it to a point so the page can pin a small
// paper flag to it (labels only, never prose). Coordinates: +x runs to the lower right on screen,
// +y to the lower left, so the back corner is (-, -) and tall things go there.
import { prism, box, cyl, cone, frustum, gable, thin, PROPS, rng } from './geometry.js';

/** A rounded square (half-size h, corner radius r), counter-clockwise, relative to the centre. */
function roundedSquare(h, r, sx = 1, sy = 1) {
  const pts = [], k = h - r, steps = 4;
  [[k, k], [-k, k], [-k, -k], [k, -k]].forEach(([cx, cy], q) => {
    for (let i = 0; i <= steps; i++) {
      const a = (q * 0.5 + (i / steps) * 0.5) * Math.PI;
      pts.push([(cx + Math.cos(a) * r) * sx, (cy + Math.sin(a) * r) * sy]);
    }
  });
  return pts;
}
/** A flat rectangle lying on the ground at height z (a decal: thin, so it never self-culls). */
const flat = (x0, y0, x1, y1, z, mat) => thin({ p: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], mat });
/** A rectangle standing on the +y face of something (facing the lower left). */
const faceY = (x0, x1, y, z0, z1, mat) => thin({ p: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], mat });
/** A rectangle standing on the +x face of something (facing the lower right). */
const faceX = (x, y0, y1, z0, z1, mat) => thin({ p: [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], mat });

/** The plinth every model stands on: kraft card, a cream sheet, then the ground. */
function plinth(half, corner, ground, side = 'moss') {
  return [
    { poly: roundedSquare(half, corner), h: 11, side: 'kraftDark', top: 'kraft' },
    { poly: roundedSquare(half - 3, corner - 1), h: 2.2, side: 'cream', top: 'cream', sheet: true },
    { poly: roundedSquare(half - 9, corner - 4), h: 4.5, side, top: ground },
  ];
}
const tree = (at, s, round) => ({ type: 'tree', tier: 1, at, s, round });

// =====================================================================
//  Monoco: the flag house (from r2-06's diorama)
// =====================================================================
function hq(x, y, z) {
  const w = 52, d = 42, h = 28, rh = 20;
  const m = [box(x, y, z, w, d, h, 'parchment')];
  m.push(box(x - w * 0.2, y + d / 2 + 0.4, z, 8, 0.8, 16, 'kraftDark'));                // door
  for (const dx of [0.12, 0.32]) m.push(box(x + w * dx, y + d / 2 + 0.4, z + 12, 6, 0.8, 7, 'lamp'));
  for (const dy of [-0.25, 0.15]) m.push(box(x + w / 2 + 0.4, y + d * dy, z + 12, 0.8, 6, 7, 'lamp'));
  m.push(gable(x, y, z + h, w + 6, d + 6, rh, 'olive', false, 'parchment'));
  m.push(box(x + w * 0.22, y - d * 0.2, z + h + rh * 0.4, 6, 6, rh * 0.8, 'kraftDark'));  // chimney
  return { meshes: m, top: z + h + rh };
}
function flag(x, y, z) {
  const ph = 84;
  return { meshes: [cyl(x, y, z, 3, 2, 'slate', 6), cyl(x, y, z, 1.2, ph, 'charcoal', 6),
    thin({ p: [[x, y, z + ph - 1], [x, y, z + ph - 17], [x + 20, y - 20, z + ph - 9]], mat: 'oxblood' })], top: z + ph };
}
/** The task board: two posts and a board, with paper task slips (some ticked off). */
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
/** The inbox: an open tray with a few letters in it. */
function inbox(x, y, z, o, R) {
  const m = [box(x, y, z, 26, 20, 1.4, 'kraftDark', 'kraft')];
  m.push(box(x, y - 9.4, z + 1.4, 26, 1.2, 6, 'kraftDark'), box(x - 12.4, y, z + 1.4, 1.2, 20, 6, 'kraftDark'));
  m.push(...PROPS.paperStack(x + 1, y + 1, z + 1.4, { n: 4 }, R).meshes);
  m.push(box(x, y + 9.4, z + 1.4, 26, 1.2, 4, 'kraft'), box(x + 12.4, y, z + 1.4, 1.2, 20, 4, 'kraft'));
  return { meshes: m, top: z + 8 };
}
/** A desk calendar: a slab with a grid of day squares, one circled in oxblood (the day's list). */
function calendar(x, y, z) {
  const m = [box(x, y, z, 32, 26, 2.2, 'kraftDark', 'cream')];
  const zt = z + 2.25;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const cx = x - 10.5 + c * 7, cy = y - 7 + r * 7;
    m.push(flat(cx - 2.6, cy - 2.6, cx + 2.6, cy + 2.6, zt, r === 1 && c === 2 ? 'oxblood' : 'parchment'));
  }
  return { meshes: m, top: zt };
}
/** A filing cabinet: one drawer per project, with label slips and pulls. */
function cabinet(x, y, z) {
  const w = 16, d = 14, h = 26;
  const m = [box(x, y, z, w, d, h, 'slate', 'charcoal')];
  for (let i = 0; i < 3; i++) {
    const z0 = z + 2 + i * 8;
    m.push(faceX(x + w / 2 + 0.2, y - d / 2 + 1.4, y + d / 2 - 1.4, z0, z0 + 6.6, 'charcoal'));
    m.push(faceX(x + w / 2 + 0.35, y - 3, y + 3, z0 + 3.6, z0 + 5.4, 'cream'));
    m.push(box(x + w / 2 + 0.9, y, z0 + 1.6, 1, 4, 1, 'sand'));
  }
  return { meshes: m, top: z + h };
}
export function monocoDef() {
  const HALF = 78;
  return {
    id: 'model-monoco', name: 'Monoco', seed: 5, deco: false, noTufts: true, r: HALF,
    tiers: plinth(HALF, 22, 'meadow'),
    props: [
      { type: 'flag', tier: 1, at: [-30, -14], build: flag, label: 'Flag' },
      { type: 'board', tier: 1, at: [26, -42], build: board, label: 'Task board' },
      { type: 'cabinet', tier: 1, at: [-50, 8], build: cabinet, label: 'Projects' },
      { type: 'hq', tier: 1, at: [4, 4], build: hq },
      { type: 'inbox', tier: 1, at: [-40, 44], build: inbox, label: 'Inbox' },
      { type: 'calendar', tier: 1, at: [46, 26], build: calendar, label: 'Today' },
      tree([-52, -52], 0.9, true), tree([58, -6], 0.75), tree([-10, 58], 0.7, true), tree([-56, -24], 0.6),
      { type: 'lamppost', tier: 1, at: [24, 50] },
      { type: 'stones', tier: 1, at: [44, 56], build: (x, y, z) => ({ meshes: [0, 1, 2, 3].map((i) => cyl(x - i * 9, y - i * 7.5, z, 3.6, 0.9, 'slate', 7)) }) },
    ],
  };
}

// =====================================================================
//  Memex: the library (books, films, TV and games)
// =====================================================================
/** The reading room: a hall with a columned porch on its +y side and a dome. */
function library(x, y, z) {
  const w = 54, d = 36, h = 24;
  const m = [box(x, y, z, w + 6, d + 10, 3, 'slate', 'sand')];                               // plinth step
  const zb = z + 3;
  m.push(box(x, y - 4, zb, w, d, h, 'parchment'));
  for (const dx of [-0.3, 0, 0.3]) m.push(faceY(x + w * dx - 4, x + w * dx + 4, y - 4 + d / 2 + 0.3, zb + 8, zb + 18, 'lamp'));
  for (const dy of [-0.22, 0.18]) m.push(faceX(x + w / 2 + 0.3, y - 4 + d * dy - 4, y - 4 + d * dy + 4, zb + 8, zb + 18, 'lamp'));
  // the porch: steps, six columns, an architrave and a pediment
  const py = y - 4 + d / 2 + 6;
  m.push(box(x, py + 2, z, w - 4, 10, 1.6, 'slate', 'cream'), box(x, py + 5, z, w - 4, 5, 0.8, 'slate', 'cream'));
  for (let i = 0; i < 6; i++) m.push(cyl(x - (w - 12) / 2 + i * ((w - 12) / 5), py, zb, 1.9, h - 2, 'cream', 8));
  m.push(box(x, py - 3, zb + h - 2, w - 2, 10, 2.4, 'cream', 'parchment'));
  m.push(gable(x, py - 3, zb + h + 0.4, w - 2, 10, 7, 'cream', true, 'parchment'));
  m.push(faceY(x - 4, x + 4, py + 2.1, zb, zb + 11, 'kraftDark'));                           // the door, behind the columns
  // the dome: a drum, two frustums and a lantern
  const dz = zb + h;
  m.push(cyl(x, y - 8, dz, 14, 5, 'parchment', 14, 'sand'));
  m.push(frustum(x, y - 8, dz + 5, 14, 10, 6, 'slate', 14, 'slate'));
  m.push(frustum(x, y - 8, dz + 11, 10, 4, 5, 'slate', 14, 'slate'));
  m.push(cyl(x, y - 8, dz + 16, 2.4, 4, 'cream', 8), cone(x, y - 8, dz + 20, 3, 4, 'oxblood', 8));
  return { meshes: m, top: dz + 24 };
}
/** The landmark from the Projects island (PROPS.books), grown tall: a leaning tower of books. */
function bookTower(x, y, z, o, R) {
  const spec = [[30, 22, 6, 'oxblood'], [28, 20, 5, 'forest'], [29, 19, 6.5, 'kraft'], [25, 19, 4.5, 'cream'], [26, 17, 6, 'olive'],
    [23, 16, 5, 'oxblood'], [24, 17, 4.5, 'slate'], [21, 15, 5.5, 'forest'], [20, 14, 4, 'parchment'], [18, 13, 5, 'kraftDark']];
  let zz = z; const m = [];
  spec.forEach(([w, d, h, mat], i) => {
    m.push(box(x + (R() - 0.5) * 3 + i * 0.25, y + (R() - 0.5) * 3, zz, w, d, h, mat, mat === 'cream' || mat === 'parchment' ? 'parchment' : undefined, (R() - 0.5) * 0.6));
    zz += h;
  });
  // a bookmark ribbon hanging out of the top book
  m.push(thin({ p: [[x + 2, y + 6.4, zz - 1], [x + 4, y + 6.4, zz - 1], [x + 4, y + 6.4, zz - 13], [x + 3, y + 6.4, zz - 11], [x + 2, y + 6.4, zz - 13]], mat: 'oxblood' }));
  return { meshes: m, top: zz };
}
/** A freestanding bookshelf along x, its spines facing +y. */
function shelf(x, y, z, o, R) {
  const w = 34, d = 7, h = 22, m = [box(x, y, z, w, d, h, 'kraftDark', 'kraft')];
  const cols = ['oxblood', 'forest', 'cream', 'olive', 'kraft', 'slate', 'parchment', 'moss', 'charcoal'];
  for (let r = 0; r < 3; r++) {
    const z0 = z + 1.4 + r * 7;
    m.push(faceY(x - w / 2 + 1.2, x + w / 2 - 1.2, y + d / 2 + 0.15, z0 - 0.2, z0 + 6, 'charcoal'));       // the shelf's dark back
    let xx = x - w / 2 + 1.6;
    while (xx < x + w / 2 - 3) {
      const bw = 1.6 + R() * 1.6, bh = 4 + R() * 1.8;
      m.push(faceY(xx, xx + bw - 0.25, y + d / 2 + 0.3, z0, z0 + bh, cols[Math.floor(R() * cols.length)]));
      xx += bw;
    }
  }
  return { meshes: m, top: z + h };
}
/** The card catalogue: a cabinet of little drawers with brass pulls. */
function catalogue(x, y, z) {
  const w = 14, d = 12, h = 18;
  const m = [box(x, y, z, w, d, h, 'kraftDark', 'kraft')];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const y0 = y - d / 2 + 1.2 + c * 3.4, z0 = z + 2 + r * 4;
    m.push(faceX(x + w / 2 + 0.2, y0, y0 + 2.8, z0, z0 + 3.2, 'kraft'));
    m.push(faceX(x + w / 2 + 0.3, y0 + 0.9, y0 + 1.9, z0 + 1.2, z0 + 2, 'sand'));
  }
  return { meshes: m, top: z + h };
}
/** Films: a reel lying flat, its strip snaking off across the lawn. */
function reel(x, y, z) {
  const m = [cyl(x, y, z, 10, 2, 'charcoal', 14, 'slate')];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; m.push(cyl(x + Math.cos(a) * 5.4, y + Math.sin(a) * 5.4, z + 2, 2.2, 0.15, 'charcoal', 8)); }
  m.push(cyl(x, y, z + 2, 1.6, 0.6, 'sand', 8));
  for (let i = 0; i < 4; i++) {
    const x0 = x + 9 + i * 6.2, y0 = y + 4 + Math.sin(i * 1.3) * 2.6;
    m.push(flat(x0, y0, x0 + 5.8, y0 + 4.4, z + 0.2, 'charcoal'));
    m.push(flat(x0 + 1.2, y0 + 1, x0 + 4.6, y0 + 3.4, z + 0.3, 'cream'));
  }
  return { meshes: m, top: z + 3 };
}
/** TV: a little set on a stand, its screen facing +x, with rabbit ears. */
function tv(x, y, z) {
  const m = [box(x, y, z, 6, 10, 5, 'kraftDark', 'kraft'), box(x, y, z + 5, 11, 14, 11, 'charcoal', 'charcoal')];
  m.push(faceX(x + 5.7, y - 5.4, y + 3.2, z + 6.6, z + 14.6, 'slate'));
  m.push(faceX(x + 5.8, y - 4.4, y + 2.2, z + 7.6, z + 13.6, 'cream'));
  m.push(box(x + 5.8, y + 5, z + 12, 0.8, 1.6, 1.6, 'lamp'));
  m.push(thin({ p: [[x - 1, y, z + 16], [x - 0.4, y, z + 16], [x - 6, y - 6, z + 25]], mat: 'charcoal' }));
  m.push(thin({ p: [[x + 0.4, y, z + 16], [x + 1, y, z + 16], [x + 6, y + 3, z + 25]], mat: 'charcoal' }));
  return { meshes: m, top: z + 25 };
}
/** Games: an arcade cabinet with a lit screen and a joystick, facing +y. */
function arcade(x, y, z) {
  const w = 12, d = 10, m = [box(x, y, z, w, d, 26, 'oxblood', 'charcoal')];
  m.push(box(x, y + d / 2 + 2, z, w, 4, 12, 'oxblood', 'charcoal'));                           // the control deck
  m.push(faceY(x - w / 2 + 1.5, x + w / 2 - 1.5, y + d / 2 + 0.2, z + 14, z + 23, 'charcoal'));
  m.push(faceY(x - w / 2 + 2.5, x + w / 2 - 2.5, y + d / 2 + 0.3, z + 15, z + 22, 'lamp'));
  m.push(cyl(x - 2.5, y + d / 2 + 2, z + 12, 0.5, 3, 'charcoal', 5), box(x - 2.5, y + d / 2 + 2, z + 15, 1.6, 1.6, 1.6, 'oxblood'));
  m.push(cyl(x + 1.5, y + d / 2 + 2, z + 12, 1, 0.6, 'cream', 6), cyl(x + 4, y + d / 2 + 2, z + 12, 1, 0.6, 'sand', 6));
  return { meshes: m, top: z + 26 };
}
/** The activity heatmap: a mat of day squares in five shades of green, like a calendar. */
function heatmap(x, y, z, o, R) {
  const cols = 9, rows = 5, s = 4.2;
  const m = [box(x, y, z, cols * s + 3, rows * s + 3, 1.2, 'kraftDark', 'cream')];
  const shades = ['parchment', 'meadow', 'moss', 'olive', 'forest'];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = Math.min(4, Math.floor(R() * R() * 6 + (c > 5 ? 1 : 0)));
    const cx = x - (cols * s) / 2 + c * s + s / 2, cy = y - (rows * s) / 2 + r * s + s / 2;
    m.push(flat(cx - s / 2 + 0.45, cy - s / 2 + 0.45, cx + s / 2 - 0.45, cy + s / 2 - 0.45, z + 1.25, shades[v]));
  }
  return { meshes: m, top: z + 1.3 };
}
export function memexDef() {
  const HALF = 80;
  return {
    id: 'model-memex', name: 'Memex', seed: 11, deco: false, noTufts: true, r: HALF,
    tiers: [...plinth(HALF, 20, 'meadow'),
      { poly: roundedSquare(30, 6, 1.35, 1.15).map(([x, y]) => [x - 14, y - 18]), h: 2.2, side: 'slate', top: 'sand', base: 2 }],
    props: [
      { type: 'library', tier: 2, at: [-14, -18], build: library, label: 'Reading room' },
      { type: 'tower', tier: 1, at: [46, -32], build: bookTower, label: 'Books' },
      { type: 'catalogue', tier: 1, at: [-56, -4], build: catalogue, label: 'Catalogue' },
      { type: 'shelf', tier: 1, at: [-30, 40], build: shelf },
      { type: 'arcade', tier: 1, at: [-56, 44], build: arcade, label: 'Games' },
      { type: 'tv', tier: 1, at: [50, 10], build: tv, label: 'TV' },
      { type: 'reel', tier: 1, at: [8, 46], build: reel, label: 'Films' },
      { type: 'heatmap', tier: 1, at: [36, 50], build: heatmap, label: 'Heatmap' },
      { type: 'lectern', tier: 1, at: [24, 22] },
      tree([-58, -50], 0.85, true), tree([18, -60], 0.7), tree([60, -58], 0.6, true),
      { type: 'lamppost', tier: 1, at: [-8, 26] },
    ],
  };
}

// =====================================================================
//  Mosswick: the mushroom house and its garden
// =====================================================================
/** The mushroom house (the landmark, about 2.4x): a cream stem with a door and windows, a spotted cap. */
function mushroomHouse(x, y, z) {
  const m = [cyl(x, y, z, 13, 26, 'cream', 14)];
  m.push(faceY(x - 6, x + 1, y + 12.6, z, z + 13, 'kraftDark'));                                // door (on the stem's +y side)
  m.push(box(x - 2.5, y + 13.2, z + 13.4, 9, 1, 1, 'kraftDark'));                                // lintel
  m.push(faceX(x + 12.6, y - 4, y + 2, z + 14, z + 20, 'lamp'));
  m.push(faceY(x + 5, x + 9, y + 11.4, z + 16, z + 21, 'lamp'));
  const zc = z + 24;
  m.push(frustum(x, y, zc, 30, 22, 9, 'oxblood', 16));
  m.push(cone(x, y, zc + 9, 22, 15, 'oxblood', 16));
  // cream spots on the cap, on the side that faces the viewer
  const spot = (a, t, r) => { // t: 0 at the cap's rim .. 1 at its tip; a: angle around
    const rr = 30 - 8 * Math.min(1, t * 1.6) - (t > 0.6 ? (t - 0.6) * 40 : 0), zz = zc + (t < 0.6 ? t * 15 : 9 + (t - 0.6) * 37.5);
    const c = Math.cos(a), s = Math.sin(a), tx = -s, ty = c;
    const p = (u, v) => [x + c * (rr - v * 0.3 + 0.6) + tx * u, y + s * (rr - v * 0.3 + 0.6) + ty * u, zz + v];
    return thin({ p: [p(-r, -r * 0.7), p(r, -r * 0.7), p(r * 0.7, r * 0.8), p(-r * 0.7, r * 0.8)], mat: 'cream' });
  };
  m.push(spot(0.55, 0.25, 2.6), spot(1.25, 0.4, 2.2), spot(0.95, 0.75, 2), spot(0.2, 0.62, 1.8), spot(1.6, 0.15, 2.4));
  m.push(box(x - 10, y - 8, zc + 14, 3.4, 3.4, 10, 'kraftDark'));                               // a chimney through the cap
  return { meshes: m, top: zc + 24 };
}
/** The forage patch: a 5 x 6 grid of leaf litter, a few tiles rustled to bare soil (some with a find). */
function foragePatch(x, y, z, o, R) {
  const cols = 6, rows = 5, s = 6.2, m = [box(x, y, z, cols * s + 3, rows * s + 3, 1.4, 'kraftDark', 'kraft')];
  const leaf = ['kraft', 'sand', 'olive', 'kraftDark', 'moss'];
  const open = new Set([7, 8, 13, 14, 20, 21, 26]), found = { 8: 'oxblood', 14: 'sand', 21: 'oxblood' };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, cx = x - (cols * s) / 2 + c * s + s / 2, cy = y - (rows * s) / 2 + r * s + s / 2, zt = z + 1.45;
    if (open.has(i)) {
      m.push(flat(cx - s / 2 + 0.5, cy - s / 2 + 0.5, cx + s / 2 - 0.5, cy + s / 2 - 0.5, zt, 'kraftDark'));
      if (found[i]) m.push(cyl(cx, cy, zt, 0.7, 2.4, 'cream', 5), cone(cx, cy, zt + 2.2, 2, 1.6, found[i], 6));
      else m.push(flat(cx - 0.6, cy - 0.6, cx + 0.6, cy + 0.6, zt + 0.05, 'cream'));                // a mycelium knot
    } else {
      m.push(box(cx, cy, zt, s - 1.2, s - 1.2, 0.9 + R() * 0.6, leaf[Math.floor(R() * leaf.length)], undefined, (R() - 0.5) * 0.5));
    }
  }
  return { meshes: m, top: z + 6 };
}
/** The sorting table with three villagers' crates beside it. */
function sorting(x, y, z, o, R) {
  const m = [];
  for (const [dx, dy] of [[-8, -5], [8, -5], [-8, 5], [8, 5]]) m.push(box(x + dx, y + dy, z, 1.6, 1.6, 8, 'kraftDark'));
  m.push(box(x, y, z + 8, 20, 14, 1.6, 'kraftDark', 'kraft'));
  const caps = ['oxblood', 'sand', 'kraft', 'cream', 'oxblood'];
  for (let i = 0; i < 4; i++) m.push(cone(x - 6 + i * 4, y - 2 + (i % 2) * 4, z + 9.6, 1.8, 1.6, caps[i], 6));
  for (let i = 0; i < 3; i++) {
    const cx = x - 8 + i * 9.5, cy = y + 15;
    m.push(box(cx, cy, z, 8, 7, 5, i === 1 ? 'sand' : 'kraft', 'kraftDark'));
    m.push(flat(cx - 2.6, cy + 3.6, cx + 2.6, cy + 3.6, z + 2.8, 'cream'));
    m.push(cone(cx, cy, z + 5, 2.2, 1.6, caps[i + 1], 6));
  }
  return { meshes: m, top: z + 12 };
}
/** A fairy ring: eight small mushrooms in a circle, one taller in the middle. */
function fairyRing(x, y, z) {
  const m = [];
  const pts = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + 0.2).sort((a, b) => Math.sin(a + Math.PI / 4) - Math.sin(b + Math.PI / 4));
  for (const a of pts) { const cx = x + Math.cos(a) * 11, cy = y + Math.sin(a) * 11; m.push(cyl(cx, cy, z, 0.8, 3, 'cream', 5), cone(cx, cy, z + 2.8, 2.4, 2, 'sand', 7)); }
  m.push(cyl(x, y, z, 1.2, 6, 'cream', 6), frustum(x, y, z + 5.6, 4, 2.6, 1.6, 'oxblood', 8), cone(x, y, z + 7.2, 2.6, 2.2, 'oxblood', 8));
  return { meshes: m, top: z + 10 };
}
/** A mossy log lying along y, its cut end facing +x... approximated by an octagon prism on its side. */
function log(x, y, z) {
  const r = 4.6, L = 26, n = 8, pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.PI / 8; return [Math.cos(a) * r, Math.sin(a) * r + r]; });
  // the octagon lies in the x-z plane; extrude along y
  const faces = pts.map((a, i) => { const b = pts[(i + 1) % n]; return { p: [[x + a[0], y - L / 2, z + a[1]], [x + b[0], y - L / 2, z + b[1]], [x + b[0], y + L / 2, z + b[1]], [x + a[0], y + L / 2, z + a[1]]], mat: i < 4 ? 'moss' : 'kraftDark' }; });
  faces.push({ p: pts.map(([u, v]) => [x + u, y + L / 2, z + v]), mat: 'sand' }, { p: pts.map(([u, v]) => [x + u, y - L / 2, z + v]), mat: 'sand' });
  const m = [{ faces }];
  m.push(cyl(x + 2, y + 6, z + 2 * r - 0.4, 0.6, 2, 'cream', 5), cone(x + 2, y + 6, z + 2 * r + 1.4, 2, 1.4, 'sand', 6));
  return { meshes: m, top: z + 2 * r + 3 };
}
function fence(x, y, z, o) {
  const m = [], n = o.n || 5, dx = o.dx || 0, dy = o.dy || 7;
  for (let i = 0; i < n; i++) m.push(box(x + dx * i, y + dy * i, z, 1.4, 1.4, 7, 'kraftDark', 'kraft'));
  const ax = x + dx * (n - 1), ay = y + dy * (n - 1);
  for (const h of [2.6, 5.2]) m.push(thin({ p: [[x, y, z + h], [ax, ay, z + h], [ax, ay, z + h + 1.2], [x, y, z + h + 1.2]], mat: 'kraft' }));
  return { meshes: m, top: z + 7 };
}
export function mosswickDef() {
  const HALF = 78;
  return {
    id: 'model-mosswick', name: 'Mosswick', seed: 17, deco: false, noTufts: true, r: HALF,
    tiers: [...plinth(HALF, 26, 'moss', 'olive'),
      { poly: roundedSquare(26, 14, 1.1, 1).map(([x, y]) => [x - 18, y - 20]), h: 3, side: 'olive', top: 'meadow', base: 2 }],
    props: [
      { type: 'house', tier: 2, at: [-18, -20], build: mushroomHouse, label: 'Cottage' },
      { type: 'ring', tier: 1, at: [44, -40], build: fairyRing, label: 'Fairy ring' },
      { type: 'log', tier: 1, at: [-54, 10], build: log },
      { type: 'sorting', tier: 1, at: [-34, 30], build: sorting, label: 'Sorting table' },
      { type: 'patch', tier: 1, at: [32, 24], build: foragePatch, label: 'Forage patch' },
      { type: 'fence', tier: 1, at: [10, 6], build: fence, n: 5, dx: 0, dy: 8.5 },
      { type: 'lantern', tier: 1, at: [6, 52], build: PROPS.lamppost },
      { type: 'stones', tier: 1, at: [-6, 10], build: (x, y, z) => ({ meshes: [0, 1, 2, 3].map((i) => cyl(x + i * 2, y + i * 9, z, 3.2, 0.9, 'slate', 7)) }) },
      tree([-58, -48], 0.9), tree([10, -60], 0.75, true), tree([60, 0], 0.65), tree([-60, 50], 0.6, true),
      { type: 'tufts', tier: 1, at: [50, -10], build: (x, y, z, o, R) => ({ meshes: [0, 1, 2].flatMap((i) => PROPS.tuft(x + i * 5, y + i * 3, z, { s: 1.2 }, R).meshes) }) },
    ],
  };
}

/** The models by project slug, with their paper tag's label. */
export const MODELS = {
  monoco: { def: monocoDef, tag: 'the flag house' },
  memex: { def: memexDef, tag: 'the library' },
  mosswick: { def: mosswickDef, tag: 'the mushroom house' },
};
export { rng, prism };
