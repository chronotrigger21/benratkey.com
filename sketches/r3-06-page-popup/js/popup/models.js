// r3-06: the three pop-ups, one per real project page. Each is themed on the project's landmark on
// the Projects island (geometry.js PROPS: monoco, books, mushroom), scaled up into a small scene.
// Design units: the inside cover is 480 wide; x = 0 is its middle, y = 0 its bottom edge (the
// gutter on a phone), z is height off the card. Pieces are rig.js flats and boxes; every detail is a
// separate glued-on card (kit.js deco), so it catches the light and casts a shadow of its own.
//
// Everything here is a symbolic stand-in drawn from the project's name and landmark, not a picture
// of the app (listed in notes.md).
import { slab, deco, lay, rect, circle, arch, dome, conifer, roundTree, T } from './kit.js';
import { boxParts } from './rig.js';
import { rng } from '../geometry.js';

export const DESIGN_W = 480;
export const DESIGN_H = 470;      // desktop: the model sits in the lower part, the cover's print above
export const DESIGN_H_PHONE = 420; // phone: cropped tighter (the tallest card lying flat still fits)

const card = (pts, mat) => slab(pts, -T, T, mat);
const flat = (x, y, meshes, cls = 't') => ({ kind: 'flat', y, meshes, cls });

/** A seeded paper blob for the ground card. */
function blob(cx, cy, rx, ry, seed, n = 30) {
  const R = rng(seed), ph = [R() * 6, R() * 6, R() * 6];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.06 * Math.sin(a * 2 + ph[0]) + 0.05 * Math.sin(a * 3 + ph[1]) + 0.03 * Math.sin(a * 5 + ph[2]);
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
}
const inset = (pts, cx, cy, k) => pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
/** The ground: two layers of card glued to the cover, like a small island's tiers. */
function ground(topMat, seed, extra = []) {
  const b = blob(0, 130, 222, 112, seed);
  const t = inset(b, 0, 130, 0.955);
  return {
    groundZ: 5,
    ground: [lay(b, 0, 3, 'kraftDark'), lay(t, 3, 2, topMat), ...extra],
    groundTop: t,
  };
}
const disc = (cx, cy, r, z, mat, t = 1.2, n = 9) => lay(circle(cx, cy, r, n), z, t, mat);

// ---------------------------------------------------------------------------------------------
// Monoco: the flag house, its task board, the inbox tray, the calendar mat and the flag
// ---------------------------------------------------------------------------------------------
function monoco() {
  const G = ground('meadow', 11, [
    // the calendar mat, glued flat: a slab with a grid of days, one circled
    lay(rect(-22, 22, 30, 54), 5, 1.6, 'cream'),
    ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => lay(rect(-18 + c * 12, 26 + r * 9.5, -10 + c * 12, 33 + r * 9.5), 6.6, 0.6, r === 1 && c === 2 ? 'oxblood' : 'parchment'))),
    // stepping stones from the door
    disc(-36, 118, 6, 5, 'slate'), disc(-28, 102, 5.5, 5, 'slate'), disc(-38, 86, 6, 5, 'slate'), disc(-30, 70, 5, 5, 'slate'),
  ]);
  const house = { x0: -66, x1: 56, h: 72, d: 40 };
  const hp = boxParts({ ...house, wall: 'parchment', front: [
    deco(arch(-48, 0, -24, 42), 'kraftDark'),
    deco(rect(-52, 0, -20, 4), 'slate', 2),
    deco(rect(-10, 28, 14, 52), 'cream'), deco(rect(-7, 31, 11, 49), 'lamp', 2), deco(rect(1, 31, 3, 49), 'charcoal', 3),
    deco(rect(26, 28, 50, 52), 'cream'), deco(rect(29, 31, 47, 49), 'lamp', 2), deco(rect(37, 31, 39, 49), 'charcoal', 3),
  ] });
  const roofW = house.x1 - house.x0 + 24, rcx = (house.x0 + house.x1) / 2;
  return {
    ...G,
    pieces: [
      // the back row: trees
      flat(0, 206, [card(conifer(-186, 0, 50, 122), 'forest')]),
      flat(0, 214, [card(roundTree(168, 0, 58, 98), 'moss')]),
      flat(0, 200, [card(conifer(204, 0, 36, 82), 'olive')]),
      // the flag: a tall charcoal pole with an oxblood pennant
      flat(0, 224, [
        card(rect(-104, 0, -99, 208), 'charcoal'), card(circle(-101.5, 210, 4, 8), 'charcoal'),
        deco([[-99, 201], [-99, 170], [-44, 188]], 'oxblood'),
        deco(rect(-114, 0, -89, 9), 'slate'),
      ], 'acc'),
      // the HQ: a parallel-fold box, its gable roof and chimney standing on the top panel
      { kind: 'box', y: 134, ...house, ...hp, cls: 'k', onTop: [
        { y: 26, meshes: [card(rect(22, 0, 34, 66), 'kraftDark'), deco(rect(20, 62, 36, 66), 'charcoal')] },
        { y: 5, meshes: [
          card([[house.x0 - 12, 0], [house.x1 + 12, 0], [rcx, 54]], 'olive'),
          deco([[house.x0 - 12, 0], [house.x1 + 12, 0], [house.x1 + 4, 5], [house.x0 - 4, 5]], 'forest'),
          deco(circle(rcx, 24, 8, 12), 'cream'), deco(circle(rcx, 24, 5.5, 12), 'lamp', 2),
        ] },
      ] },
      // the task board: two posts, a board, task slips (some ticked off)
      flat(0, 108, [
        card(rect(92, 0, 97, 90), 'kraftDark'), card(rect(163, 0, 168, 90), 'kraftDark'),
        card(rect(84, 36, 176, 92), 'kraft'),
        deco(rect(84, 86, 176, 92), 'oxblood'),
        ...[0, 1, 2].flatMap((r) => [0, 1].flatMap((c) => {
          const x = 90 + c * 44, z = 70 - r * 15, done = (r + c) % 3 !== 2;
          return [deco(rect(x, z, x + 38, z + 11), 'cream'), deco(rect(x + 3, z + 3, x + 8, z + 8), done ? 'oxblood' : 'slate', 2), deco(rect(x + 11, z + 5, x + 34, z + 6.4), 'charcoal', 2)];
        })),
      ]),
      // the inbox: a low tray (a box) with letters standing in it
      { kind: 'box', y: 50, x0: -172, x1: -108, h: 16, d: 28, ...boxParts({ x0: -172, x1: -108, h: 16, d: 28, wall: 'kraftDark', topMat: 'kraft', front: [deco(rect(-150, 5, -130, 11), 'cream')] }), onTop: [
        { y: 5, meshes: [card(rect(-164, 0, -132, 22), 'cream'), deco(rect(-160, 14, -146, 16), 'slate')] },
        { y: 14, meshes: [card(rect(-146, 0, -116, 28), 'parchment'), deco(rect(-126, 18, -119, 25), 'oxblood')] },
      ] },
      // the lamppost
      flat(0, 90, [card(rect(64, 0, 68, 62), 'charcoal'), card(rect(58, 62, 74, 75), 'lamp'), card([[56, 75], [76, 75], [66, 83]], 'charcoal'), deco(rect(60, 0, 72, 4), 'charcoal')], 'acc'),
    ],
  };
}

// ---------------------------------------------------------------------------------------------
// Memex: a library round its book stack: the stack, a card catalogue, a reading lamp, a ladder
// ---------------------------------------------------------------------------------------------
function memex() {
  const G = ground('sand', 23, [
    lay(rect(-18, 22, 18, 196), 5, 1, 'parchment'),                   // the path to the door
  ]);
  const stack = { x0: -44, x1: 44, h: 72, d: 26 };
  const books = [[0, 11, -4, 3, 'oxblood'], [11, 21, 3, -2, 'forest'], [21, 33, -6, -5, 'kraft'], [33, 42, 4, 6, 'olive'], [42, 53, -2, -7, 'slate'], [53, 62, 5, 2, 'charcoal'], [62, 72, -3, -4, 'oxblood']];
  const sp = boxParts({ ...stack, wall: 'cream', topMat: 'oxblood', front: books.flatMap(([z0, z1, a, b, m], i) => [
    deco(rect(stack.x0 + a, z0 + 0.6, stack.x1 + b, z1 - 0.6), m),
    deco(rect(-12 + (i % 3) * 6, (z0 + z1) / 2 - 1.6, 10 + (i % 3) * 6, (z0 + z1) / 2 + 1.6), 'cream', 2),
  ]) });
  const cat = { x0: 72, x1: 152, h: 54, d: 30 };
  const cp = boxParts({ ...cat, wall: 'kraft', topMat: 'kraftDark', front: [0, 1, 2].flatMap((r) => [0, 1].flatMap((c) => {
    const x = 77 + c * 38, z = 38 - r * 17;
    return [deco(rect(x, z, x + 33, z + 13), 'cream'), deco(rect(x + 12, z + 3, x + 21, z + 6), 'charcoal', 2), deco(rect(x + 10, z + 8, x + 23, z + 10.5), 'oxblood', 2)];
  })) });
  const facade = [[-150, 0], [150, 0], [150, 116], [162, 116], [0, 162], [-162, 116], [-150, 116]];
  return {
    ...G,
    pieces: [
      flat(0, 220, [card(conifer(-204, 0, 42, 100), 'forest')]),
      flat(0, 218, [card(roundTree(206, 0, 50, 90), 'moss')]),
      // the library's front: a facade with columns, a pediment and a door
      flat(0, 198, [
        card(facade, 'parchment'),
        deco(rect(-150, 108, 150, 116), 'kraft'),
        deco([[-146, 118], [146, 118], [0, 156]], 'cream'),
        deco(circle(0, 132, 10, 14), 'lamp', 2),
        ...[-122, -84, -46, 46, 84, 122].flatMap((x) => [deco(rect(x - 6, 12, x + 6, 104), 'cream'), deco(rect(x - 9, 100, x + 9, 107), 'kraft', 2), deco(rect(x - 9, 12, x + 9, 17), 'kraft', 2)]),
        deco(arch(-22, 0, 22, 72, 10), 'kraftDark'),
        deco(rect(-132, 0, 132, 6), 'slate'), deco(rect(-112, 0, 112, 11), 'slate', 2),
      ], 'k'),
      // the rolling ladder
      flat(0, 178, [card(rect(-198, 0, -193, 140), 'kraftDark'), card(rect(-171, 0, -166, 140), 'kraftDark'),
        ...[14, 34, 54, 74, 94, 114].map((z) => card(rect(-193, z, -171, z + 3.5), 'kraftDark'))]),
      // the book stack (Memex's landmark): a parallel-fold box, spines on the front, an open book on top
      { kind: 'box', y: 116, ...stack, ...sp, cls: 'k', onTop: [
        { y: 12, meshes: [card([[-30, 0], [30, 0], [30, 12], [0, 7], [-30, 12]], 'cream'), deco([[-28, 2], [-2, 2], [-2, 6], [-28, 10]], 'parchment'), deco([[2, 2], [28, 2], [28, 10], [2, 6]], 'parchment')] },
      ] },
      // the card catalogue: drawers on the front, an index card standing on top
      { kind: 'box', y: 84, ...cat, ...cp, onTop: [
        { y: 9, meshes: [card(rect(94, 0, 130, 24), 'cream'), deco(rect(97, 18, 127, 19.5), 'oxblood'), deco(rect(97, 12, 124, 13), 'slate'), deco(rect(97, 7, 118, 8), 'slate')] },
      ] },
      // the reading lamp
      flat(0, 124, [card(rect(-112, 0, -108, 82), 'charcoal'), card(rect(-126, 0, -94, 5), 'charcoal'),
        card([[-130, 80], [-90, 80], [-99, 100], [-121, 100]], 'forest'), deco(rect(-116, 74, -104, 80), 'lamp')], 'acc'),
      // a pile of books on the floor
      flat(0, 38, [card(rect(-48, 0, 6, 8), 'oxblood'), card(rect(-44, 8, 2, 14), 'olive'), card(rect(-50, 14, -4, 21), 'kraft'),
        deco(rect(-40, 3, -20, 5), 'cream'), deco(rect(-36, 16, -16, 18), 'cream')]),
    ],
  };
}

// ---------------------------------------------------------------------------------------------
// Mosswick: the mushroom house and its garden
// ---------------------------------------------------------------------------------------------
function mushroomCap(cx, z0, w, h, mat, spots) {
  return [card(dome(cx, z0, w, h), mat), deco(rect(cx - w * 0.4, z0, cx + w * 0.4, z0 + h * 0.08), 'cream'),
    ...spots.map(([dx, dz, r]) => deco(circle(cx + dx, z0 + dz, r, 12), 'cream'))];
}
function mosswick() {
  const G = ground('meadow', 37, [
    lay(rect(-132, 14, -24, 54), 5, 1.4, 'kraftDark'),                // the garden bed
    lay([[-16, 150], [4, 150], [16, 20], [-8, 20]], 5, 0.8, 'sand'),  // the path to the door
    disc(80, 168, 7, 5, 'slate'), disc(-160, 176, 9, 5, 'slate'),
  ]);
  const stem = { x0: -40, x1: 30, h: 64, d: 38 };
  const hp = boxParts({ ...stem, wall: 'cream', front: [
    deco(arch(-24, 0, 0, 34), 'kraftDark'), deco(circle(-4, 15, 1.8, 8), 'lamp', 2),
    deco(circle(16, 42, 10, 16), 'parchment'), deco(circle(16, 42, 7.5, 16), 'lamp', 2), deco(rect(15.2, 34.5, 16.8, 49.5), 'charcoal', 3),
    deco(rect(-28, 0, 4, 4), 'slate', 2),
  ] });
  const shroom = (x, y, sw, sh, cw, ch, mat) => flat(0, y, [card(rect(x - sw / 2, 0, x + sw / 2, sh + 2), 'cream'),
    ...mushroomCap(x, sh, cw, ch, mat, [[-cw * 0.22, ch * 0.5, cw * 0.07], [cw * 0.18, ch * 0.62, cw * 0.06]])], 'k');
  const sprouts = (x0, x1, h, mat) => {
    const pts = [[x0, 0], [x1, 0]];
    for (let x = x1; x > x0; x -= 9) pts.push([x - 2, h * (0.7 + 0.3 * Math.sin(x))], [x - 4.5, h * 0.45]);
    return card(pts, mat);
  };
  return {
    ...G,
    pieces: [
      flat(0, 214, [card(conifer(-196, 0, 40, 88), 'forest')]),
      flat(0, 208, [card(roundTree(192, 0, 60, 102), 'moss')]),
      flat(0, 196, [card(conifer(150, 0, 30, 64), 'olive')]),
      // the mushroom house: a stem box, the cap standing on its top panel
      { kind: 'box', y: 152, ...stem, ...hp, cls: 'k', onTop: [
        { y: 4, meshes: mushroomCap(-5, 0, 172, 80, 'oxblood', [[-50, 30, 9], [-8, 52, 11], [40, 34, 8], [62, 16, 6], [-72, 12, 5]]) },
      ] },
      // the little mushrooms of the garden
      shroom(-128, 104, 8, 20, 40, 18, 'kraft'),
      shroom(96, 92, 9, 24, 36, 18, 'oxblood'),
      shroom(130, 74, 6, 14, 24, 12, 'oxblood'),
      // the lantern on its hooked pole
      flat(0, 96, [card(rect(-168, 0, -164, 84), 'charcoal'), card(rect(-168, 80, -144, 84), 'charcoal'),
        card(rect(-152, 56, -140, 74), 'lamp'), card([[-154, 74], [-138, 74], [-146, 80]], 'charcoal'), card(rect(-147, 74, -145, 80), 'charcoal')], 'acc'),
      // the fence
      flat(0, 46, [...Array.from({ length: 10 }, (_, i) => { const x = 34 + i * 14; return card([[x, 0], [x + 8, 0], [x + 8, 22], [x + 4, 27], [x, 22]], 'kraft'); }),
        deco(rect(30, 7, 172, 11), 'kraftDark'), deco(rect(30, 16, 172, 20), 'kraftDark')]),
      // two rows of sprouts in the garden bed
      flat(0, 42, [sprouts(-128, -30, 16, 'moss')]),
      flat(0, 26, [sprouts(-124, -34, 13, 'forest')]),
    ],
  };
}

export const MODELS = { monoco, memex, mosswick };
export const hasModel = (slug) => !!MODELS[slug];
