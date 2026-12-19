// The study's furniture, built with the knick-knacks' kit (site/world/knicks/kit.js) and drawn in the
// world's card stocks, so the room is paper by day and Night moss in dev mode. Model space as for any
// piece: +x toward the viewer, +y to the viewer's left, z up. 1 unit is about 5 cm (Pepper is 12 long).
//
// Every piece returns { meshes, lamps, anchors, hits }:
//   anchors  named points (where a pet lies, where the clock is)
//   hits     [{ id, pts }]: what a tap can find, as a cloud of 3D points (the painter projects them)
// Faces tagged `scr: <name>` are screens: the painter hands their quad to a screen painter (the
// window's sky, the fire, the clock's hands, the monitor, the handheld, the breadboard's LEDs), so
// what changes every frame never rebuilds a mesh. A screen's quad is [top left, top right, bottom
// right, bottom left] as seen from its front.
//
// study(k, o) puts them together into the standard square study (back wall x = -42, left wall
// y = +42; open at the front and on the right, like a stage).

export const ROOM = { x0: -42, x1: 42, y0: -42, y1: 42, H: 50 };

const corners = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
const boxPts = (cx, cy, z, w, d, h) => corners(cx - w / 2, cy - d / 2, z, cx + w / 2, cy + d / 2, z + h);
/** Tag every face of a mesh as a screen. */
const scr = (m, name) => ({ ...m, faces: m.faces.map((f) => ({ ...f, scr: name })) });
/** A card on a wall facing +x (the back wall) at x, from (y0, z0) to (y1, z1); quad from the front. */
const onBack = (k, x, y0, z0, y1, z1, mat) => k.card([[x, Math.max(y0, y1), z1], [x, Math.min(y0, y1), z1], [x, Math.min(y0, y1), z0], [x, Math.max(y0, y1), z0]], mat);
/** A card on a wall facing -y (the left wall) at y, from (x0, z0) to (x1, z1). */
const onLeft = (k, y, x0, z0, x1, z1, mat) => k.card([[Math.min(x0, x1), y, z1], [Math.max(x0, x1), y, z1], [Math.max(x0, x1), y, z0], [Math.min(x0, x1), y, z0]], mat);
/** A card on a face looking +x at x (an object's front). */
const front = onBack;

/** Turn and move a piece's output (meshes, lamps, anchors, hits) about z by `rot`, then by (x, y, z). */
export function put(k, out, x, y, z = 0, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const T = (p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c, z + p[2]];
  const anchors = {};
  for (const [n, v] of Object.entries(out.anchors || {})) anchors[n] = Array.isArray(v[0]) ? v.map(T) : T(v);
  return {
    meshes: (out.meshes || []).flat(Infinity).filter(Boolean).map((m) => k.map(m, T)),
    lamps: (out.lamps || []).map(T),
    anchors,
    hits: (out.hits || []).map((hh) => ({ ...hh, pts: hh.pts.map(T) })),
  };
}
/** Hang a piece on a wall: it lifts away with the wall when a turning room leaves that wall out. */
export const onWall = (out, side) => ({ ...out, meshes: (out.meshes || []).flat(Infinity).filter(Boolean).map((m) => ({ ...m, withWall: side })), hits: (out.hits || []).map((hh) => ({ withWall: side, ...hh })) });
/** Merge several pieces' outputs into one. */
export function merge(...parts) {
  const out = { meshes: [], lamps: [], anchors: {}, hits: [] };
  for (const p of parts.flat()) {
    if (!p) continue;
    out.meshes.push(...(p.meshes || []).flat(Infinity).filter(Boolean));
    out.lamps.push(...(p.lamps || []));
    Object.assign(out.anchors, p.anchors || {});
    out.hits.push(...(p.hits || []));
  }
  return out;
}

// ======================================================================
//  The shell: floor boards, a rug, walls with wainscot, a picture rail
// ======================================================================
export function floor(k, { x0, x1, y0, y1 } = ROOM, { rug = true } = {}) {
  const boards = [];
  for (let y = y0 + 6; y < y1; y += 6) boards.push(k.flat([[x0, y - 0.15], [x1, y - 0.15], [x1, y + 0.15], [x0, y + 0.15]], 0.02, 'kraftDark'));
  const meshes = [k.bias(k.decal(k.box((x0 + x1) / 2, (y0 + y1) / 2, -2, x1 - x0, y1 - y0, 2, 'kraft'), boards), -2000)];
  if (rug) {
    // the hearth rug in front of the fire: oxblood with a mustard border
    const rx = 2, ry = 20, rw = 30, rd = 24;
    meshes.push(k.bias(k.decal(k.box(rx, ry, 0, rw, rd, 0.06, 'oxblood'),
      [k.flat([[rx - rw / 2 + 1.4, ry - rd / 2 + 1.4], [rx + rw / 2 - 1.4, ry - rd / 2 + 1.4], [rx + rw / 2 - 1.4, ry + rd / 2 - 1.4], [rx - rw / 2 + 1.4, ry + rd / 2 - 1.4]], 0.08, 'mustard')],
      [k.flat([[rx - rw / 2 + 2.2, ry - rd / 2 + 2.2], [rx + rw / 2 - 2.2, ry - rd / 2 + 2.2], [rx + rw / 2 - 2.2, ry + rd / 2 - 2.2], [rx - rw / 2 + 2.2, ry + rd / 2 - 2.2]], 0.1, 'oxblood')],
      [k.flat([[rx - 3, ry - 3], [rx + 3, ry - 3], [rx + 3, ry + 3], [rx - 3, ry + 3]].map(([x, y]) => [rx + (x - rx) * 0.7 - (y - ry) * 0.7, ry + (x - rx) * 0.7 + (y - ry) * 0.7]), 0.12, 'mustard')]), -1900));
  }
  return { meshes, anchors: { rug: [2, 20, 0.1] } };
}

/**
 * A wall: 'back' (x = x0, facing +x), 'left' (y = y1, facing -y), 'front' (x = x1, facing -x) or
 * 'right' (y = y0, facing +y). Plaster above a panelled wainscot, a picture rail; `extra` decals
 * (windows, frames) lie on it. Returns the wall's mesh with `wall: side` and its inward normal, so a
 * turning painter can leave out the walls in front.
 */
export function wall(k, side, { x0, x1, y0, y1, H } = ROOM, extra = []) {
  const T = 2, WZ = 15; // thickness, wainscot height
  const deco = [], deco2 = [];
  let base, n;
  if (side === 'back' || side === 'front') {
    const x = side === 'back' ? x0 : x1, out = side === 'back' ? -1 : 1, fx = x - out * 0.03;
    base = k.box(x + (out * T) / 2, (y0 + y1) / 2, 0, T, y1 - y0, H, 'cream');
    n = [-out, 0, 0];
    deco.push(front(k, fx, y0, 0, y1, WZ, 'kraftDark'));
    for (let y = y0 + 3; y < y1 - 6; y += 10) deco2.push(front(k, fx - out * 0.02, y + 1.2, 2.5, y + 8.8, WZ - 3, 'kraft'));
    deco2.push(front(k, fx - out * 0.02, y0, WZ - 0.8, y1, WZ + 0.4, 'kraftDark'));
    deco.push(front(k, fx, y0, H - 7, y1, H - 6.2, 'kraftDark'));
  } else {
    const y = side === 'left' ? y1 : y0, out = side === 'left' ? 1 : -1, fy = y - out * 0.03;
    base = k.box((x0 + x1) / 2, y + (out * T) / 2, 0, x1 - x0, T, H, 'cream');
    n = [0, -out, 0];
    deco.push(onLeft(k, fy, x0, 0, x1, WZ, 'kraftDark'));
    for (let x = x0 + 3; x < x1 - 6; x += 10) deco2.push(onLeft(k, fy - out * 0.02, x + 1.2, 2.5, x + 8.8, WZ - 3, 'kraft'));
    deco2.push(onLeft(k, fy - out * 0.02, x0, WZ - 0.8, x1, WZ + 0.4, 'kraftDark'));
    deco.push(onLeft(k, fy, x0, H - 7, x1, H - 6.2, 'kraftDark'));
  }
  const layers = [deco, deco2, ...extra];
  return { meshes: [{ ...k.bias(k.decal(base, ...layers), -1500), wall: side, normal: n }] };
}

// ======================================================================
//  The window on the back wall, its sill and the mushroom
// ======================================================================
/** Decal layers for a window on the back wall (x = x0) between y0..y1, z0..z1 (the glass is a screen). */
export function windowDecals(k, x0, y0, z0, y1, z1) {
  const fx = x0 + 0.06;
  const glass = scr(front(k, fx, y0, z0, y1, z1, 'sky'), 'window');
  const fr = [], f2 = [];
  const b = 1.1;
  fr.push(front(k, fx + 0.02, y0 - b, z0 - b, y1 + b, z0, 'cream'), front(k, fx + 0.02, y0 - b, z1, y1 + b, z1 + b, 'cream'));
  fr.push(front(k, fx + 0.02, y0 - b, z0, y0, z1, 'cream'), front(k, fx + 0.02, y1, z0, y1 + b, z1, 'cream'));
  const ym = (y0 + y1) / 2, zm = (z0 + z1) / 2;
  f2.push(front(k, fx + 0.04, ym - 0.35, z0, ym + 0.35, z1, 'cream'), front(k, fx + 0.04, y0, zm - 0.35, y1, zm + 0.35, 'cream'));
  return [[glass], fr, f2];
}
/** The sill (a ledge under the window) with the mushroom in its pot. stage 0..4 (it grows on return visits). */
export function sill(k, x0, ya, yb, z, { mushroom = 1 } = {}) {
  const meshes = [k.box(x0 + 1.6, (ya + yb) / 2, z - 1.2, 3.2, Math.abs(yb - ya) + 4, 1.2, 'cream')];
  const anchors = {}, hits = [];
  if (mushroom != null) {
    const mx = x0 + 1.8, my = Math.min(ya, yb) + 3.5, mz = z;
    const s = 0.7 + Math.min(4, mushroom) * 0.16;
    meshes.push(k.frustum(mx, my, mz, 1.1, 1.4, 1.8, 'pumpkin', 8, 'loam'));
    meshes.push(k.cyl(mx, my, mz + 1.8, 0.3 * s, 1.8 * s, 'ivory', 6));
    const cap = k.frustum(mx, my, mz + 1.8 + 1.7 * s, 1.5 * s, 0.4 * s, 1.1 * s, 'scarlet', 8);
    const spots = [0, 2.1, 4.2].map((a) => k.flat(k.ngon(mx + Math.cos(a) * 0.55 * s, my + Math.sin(a) * 0.55 * s, 0.22 * s, 5), mz + 1.8 + 2.82 * s, 'ivory'));
    meshes.push(k.decal(cap, spots));
    anchors.mushroom = [mx, my, mz + 3];
    hits.push({ id: 'mushroom', pts: boxPts(mx, my, mz, 3.2, 3.2, 4 * s + 2) });
  }
  return { meshes, anchors, hits };
}

// ======================================================================
//  The fireplace on the left wall: a stone chimney breast, the mantel, the clock, seasonal things
// ======================================================================
export function fireplace(k, { x = -12, y1 = ROOM.y1, H = ROOM.H, seasonal = null, claude = null, barn = false } = {}) {
  const W = 26, D = 7, fy = y1 - D / 2, face = y1 - D - 0.03;
  const MW = 14, MH = 12; // the mouth
  const mouth = [onLeft(k, face, x - MW / 2, 0, x + MW / 2, MH, 'onyx')];
  const arch = [onLeft(k, face - 0.01, x - MW / 2 - 1.2, MH, x + MW / 2 + 1.2, MH + 1.6, 'kraftDark')];
  const fire = [scr(onLeft(k, face - 0.02, x - MW / 2 + 0.6, 0.3, x + MW / 2 - 0.6, MH - 1.2, 'onyx'), 'fire')];
  // stones: a few darker blocks on the breast
  const stones = [];
  const R = (i) => ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1;
  for (let i = 0; i < 26; i++) {
    const sx = x - W / 2 + 1.5 + R(i) * (W - 4), sz = 16 + R(i + 40) * (H - 20);
    stones.push(onLeft(k, face - 0.01, sx, sz, sx + 2 + R(i + 9) * 2, sz + 1.2 + R(i + 3), 'slate'));
  }
  const meshes = [k.decal(k.box(x, fy, 0, W, D, H, 'pebble'), mouth, [...arch, ...stones], fire)];
  // the hearth slab and the mantel shelf
  meshes.push(k.box(x, y1 - D - 2.5, 0, MW + 8, 5, 0.7, 'slate'));
  const MZ = 21;
  meshes.push(k.bias(k.box(x, y1 - D - 1.3, MZ, W + 2, 2.8, 1.4, 'kraftDark'), -30)); // under what stands on it
  const top = MZ + 1.4, my = y1 - D - 1.3;
  const anchors = { fire: [x, face, 5], hearth: [x, y1 - D - 3, 0.7], mantel: [x, my, top] };
  const hits = [{ id: 'fire', pts: corners(x - MW / 2, face - 1, 0, x + MW / 2, face, MH) }];
  const lamps = [];
  {
    const mi = put(k, mantelItems(k, { top, seasonal, claude, spread: 9.5 }), x, my, 0, 0);
    meshes.push(...mi.meshes); lamps.push(...mi.lamps); Object.assign(anchors, mi.anchors); hits.push(...mi.hits);
  }
  // the print above the mantel: a red barn under a big sky (Wisconsin, quietly), or a plain mirror
  if (barn) {
    const pz = 30, px = x;
    const pic = [onLeft(k, face - 0.02, px - 6, pz, px + 6, pz + 9, 'kraftDark')];
    const sky = [onLeft(k, face - 0.04, px - 5.2, pz + 0.8, px + 5.2, pz + 8.2, 'peach')];
    const land = [k.card([[px - 5.2, face - 0.06, pz + 0.8], [px + 5.2, face - 0.06, pz + 0.8], [px + 5.2, face - 0.06, pz + 3.4], [px - 5.2, face - 0.06, pz + 2.6]], 'moss')];
    const barnQ = [onLeft(k, face - 0.08, px - 1.6, pz + 2.6, px + 1.4, pz + 4.8, 'oxblood'), k.card([[px - 1.9, face - 0.08, pz + 4.8], [px + 1.7, face - 0.08, pz + 4.8], [px - 0.1, face - 0.08, pz + 6.2]], 'oxblood'), k.card([[px + 2.2, face - 0.08, pz + 2.6], [px + 3, face - 0.08, pz + 2.6], [px + 3, face - 0.08, pz + 6.4], [px + 2.2, face - 0.08, pz + 6.4]], 'slate')];
    meshes[0] = k.decal(k.box(x, fy, 0, W, D, H, 'pebble'), mouth, [...arch, ...stones, ...pic], [...fire, ...sky], land, barnQ);
    hits.push({ id: 'barn', pts: corners(px - 6, face - 1, pz, px + 6, face, pz + 9) });
  }
  // the breast stands against the wall and nothing goes behind it: it draws before what's in front of
  // it (a tall box's middle would otherwise sort it over the mantel's things at some angles)
  meshes[0] = k.bias(meshes[0], -60);
  return { meshes, lamps, anchors, hits };
}

/** What stands on a mantel or a shelf: the clock in the middle (a screen), candlesticks, the seasonal
 *  touch, and Claude's postcard or a pile of books. Along x, facing -y, the shelf's top at `top`. */
export function mantelItems(k, { top = 0, seasonal = null, claude = null, spread = 9.5 } = {}) {
  const meshes = [], lamps = [], anchors = {}, hits = [];
  // the mantel clock, in the middle: a little wooden case with an ivory face (a screen)
  {
    const cx = 0, cw = 4.2, cd = 2, ch = 5.4;
    const cy = 0;
    const faceQ = scr(onLeft(k, cy - cd / 2 - 0.04, cx - 1.6, top + 1.2, cx + 1.6, top + 4.4, 'ivory'), 'clock');
    meshes.push(k.decal(k.box(cx, cy, top, cw, cd, ch, 'kraftDark'), [faceQ]));
    meshes.push(k.gable(cx, cy, top + ch, cw + 0.4, cd + 0.4, 1.2, 'kraftDark', true));
    anchors.clock = [cx, cy - cd / 2, top + 2.8];
    hits.push({ id: 'clock', pts: boxPts(cx, cy, top, cw + 1, cd + 1, ch + 1.4) });
  }
  // candlesticks either side
  for (const dx of [-spread, spread]) {
    meshes.push(k.cyl(dx, 0, top, 0.7, 0.4, 'gold', 6), k.cyl(dx, 0, top + 0.4, 0.3, 3, 'gold', 6), k.cyl(dx, 0, top + 3.4, 0.35, 2.4, 'ivory', 6));
    if (seasonal === 'candles' || seasonal === 'greenery') { meshes.push(k.cls(k.cone(dx, 0, top + 5.8, 0.3, 0.9, 'lamp', 5), 'flicker')); lamps.push([dx, 0, top + 6.3]); }
  }
  // the seasonal touch, to the left of the clock
  const sx = -5.5;
  if (seasonal === 'pumpkin' || seasonal === 'gourds') {
    meshes.push(...k.ball(sx, 0, top, 1.8, 'pumpkin', 8, 3), k.cyl(sx, 0, top + 3.4, 0.25, 0.8, 'forest', 5));
    if (seasonal === 'gourds') meshes.push(...k.ball(sx + 2.6, 0, top, 1, 'mustard', 7, 2), ...k.ball(sx - 2.4, - 0.3, top, 0.9, 'moss', 7, 2));
  } else if (seasonal === 'greenery') {
    for (let i = -6; i <= 6; i++) meshes.push(...k.ball(i * 2.1, -1.3, top - 1.6 + Math.abs(i) * 0.12, 1.1, i % 2 ? 'forest' : 'moss', 6, 2));
    meshes.push(...k.ball(-3.2, -1.9, top - 1.2, 0.45, 'scarlet', 5, 2), ...k.ball(4.4, -1.9, top - 1.1, 0.45, 'scarlet', 5, 2));
  } else if (seasonal === 'flowers') {
    meshes.push(k.frustum(sx, 0, top, 0.8, 1, 2.6, 'sky', 7));
    for (const [ddx, dz, c] of [[-0.6, 4.6, 'rose'], [0.5, 5.2, 'mustard'], [0.1, 4.2, 'ivory'], [0.9, 4.0, 'rose']]) {
      meshes.push(k.rod([sx, 0, top + 2.4], [sx + ddx, 0, top + dz - 0.4], 0.15, 'moss'));
      meshes.push(...k.ball(sx + ddx, 0, top + dz - 0.6, 0.55, c, 6, 2));
    }
  } else if (seasonal === 'shell') {
    meshes.push(k.frustum(sx, 0, top, 1.6, 0.2, 1.6, 'peach', 7, 'peach', 0.3));
  }
  // to the right of the clock: Claude's postcard (one concept's form), or a small pile of books
  if (claude === 'postcard') {
    const px = 5.6, py = 0;
    meshes.push(k.card([[px - 1.8, py + 0.5, top], [px + 1.8, py + 0.5, top], [px + 1.8, py - 0.4, top + 4.6], [px - 1.8, py - 0.4, top + 4.6]], 'cream'));
    anchors.claude = [px, py, top + 2.3];
    hits.push({ id: 'claude', pts: boxPts(px, py, top, 4, 2, 5) });
  } else {
    meshes.push(k.box(5.6, 0, top, 3.2, 2.2, 0.8, 'harbor'), k.box(5.5, 0, top + 0.8, 3, 2, 0.7, 'oxblood'));
  }
  return { meshes, lamps, anchors, hits };
}

/** A lighthouse keeper's stove: a round cast-iron body, a fire window (a screen) facing +x, a kettle,
 *  and its pipe up to the ceiling (height H). Centred at the origin. */
export function stove(k, { H = 46 } = {}) {
  const n = 10, r = 5, rot = Math.PI / n, fx = r * Math.cos(Math.PI / n);
  const win = scr(k.card([[fx + 0.04, 1.4, 10], [fx + 0.04, -1.4, 10], [fx + 0.04, -1.4, 5], [fx + 0.04, 1.4, 5]], 'onyx'), 'fire');
  const frame = [k.card([[fx + 0.02, 1.7, 10.4], [fx + 0.02, -1.7, 10.4], [fx + 0.02, -1.7, 4.6], [fx + 0.02, 1.7, 4.6]], 'gold')];
  const meshes = [k.decal(k.cyl(0, 0, 2, r, 10, 'onyx', n, 'charcoal', rot), frame, [win])];
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; meshes.push(k.rod([Math.cos(a) * 3.6, Math.sin(a) * 3.6, 2], [Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0], 0.7, 'onyx')); }
  meshes.push(k.cyl(0, 0, 12, 5.6, 0.8, 'charcoal', n, 'charcoal', rot));
  meshes.push(k.frustum(1.8, 1.2, 12.8, 1.6, 1.0, 2.2, 'oxblood', 8), k.rod([3.2, 1.2, 14], [4.4, 1.2, 15], 0.4, 'oxblood'), k.cyl(1.8, 1.2, 15, 0.3, 0.6, 'charcoal', 5));
  meshes.push(k.cyl(-1.6, -0.8, 12.8, 1, H - 12.8, 'charcoal', 8));
  meshes.push(k.box(0, 0, 0, 13, 13, 0.6, 'slate'));
  return { meshes, anchors: { fire: [fx, 0, 7.5] }, hits: [{ id: 'fire', pts: corners(fx - 1, -2, 4, fx + 0.5, 2, 11) }, { id: 'stove', pts: corners(-5, -5, 0, 5, 5, 13) }] };
}

/** A closed logbook lying on a surface at z (the keeper's log): oxblood boards, a cream page block. */
export function logbook(k, z = 0) {
  return {
    meshes: [k.box(0, 0, z, 4.6, 6.4, 0.3, 'oxblood'), k.box(-0.1, 0, z + 0.3, 4.2, 6, 1.1, 'cream'), k.decal(k.box(0, 0, z + 1.4, 4.6, 6.4, 0.3, 'oxblood'), [k.flat([[-0.9, -1.8], [0.9, -1.8], [0.9, 1.8], [-0.9, 1.8]], z + 1.72, 'gold')])],
    hits: [{ id: 'logbook', pts: boxPts(0, 0, z, 5.6, 7.4, 2.6) }],
    anchors: { logbook: [0, 0, z + 1.8] },
  };
}

// ======================================================================
//  The bookshelf: a carcass with its books as decals on the front (so they never mis-sort as the
//  room turns), the snake's hiding place on the second shelf
// ======================================================================
const SPINES = ['oxblood', 'harbor', 'forest', 'mustard', 'cream', 'navy', 'rust', 'olive', 'charcoal', 'sienna', 'parchment', 'moss', 'violet', 'rose', 'kraftDark', 'night'];
/** books: [{ title, author, stars }]; returns hits 'book:<i>' per spine and an anchor where the snake peeks. */
export function bookshelf(k, { books = [], w = 26, d = 7, h = 40, shelves = 5, memex = false } = {}) {
  // facing +x, centred at the origin, back at x = -d/2
  const fx = d / 2 + 0.03, rows = [], spines = [], tops = [], gaps = [];
  const hits = [];
  const rowH = (h - 2) / shelves;
  let bi = 0;
  const R = (i) => ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1;
  for (let r = 0; r < shelves; r++) {
    const z0 = 1.2 + r * rowH, z1 = z0 + rowH - 1.1;
    rows.push(front(k, fx, -w / 2 + 1, z0, w / 2 - 1, z1, 'loam'));
    let y = w / 2 - 1.3;
    while (y > -w / 2 + 2 && (memex ? true : bi < books.length)) {
      const t = memex ? 1.6 : 0.9 + R(bi) * 0.9, tall = (rowH - 1.6) * (0.68 + R(bi + 50) * 0.28);
      if (y - t < -w / 2 + 1.3) break;
      if (memex && r === 0) { // a stand-in shelf: plain spines with a paper label "lately, from Memex"
        if (y < w / 2 - 12) break;
      }
      const mat = memex ? (bi % 3 ? 'parchment' : 'kraft') : SPINES[Math.floor(R(bi + 7) * SPINES.length)];
      const lean = !memex && R(bi + 3) > 0.93 ? 0.6 : 0;
      spines.push(k.card([[fx + 0.04, y, z0 + tall + lean * 0], [fx + 0.04, y - t, z0 + tall - lean * 0.6], [fx + 0.04, y - t, z0], [fx + 0.04, y, z0]], mat));
      tops.push(front(k, fx + 0.07, y - 0.15, z0 + tall - 1.4, y - t + 0.15, z0 + tall - 1.0, mat === 'cream' || mat === 'parchment' ? 'kraft' : 'gold'));
      hits.push({ id: memex ? `memex:${bi}` : `book:${bi}`, pts: [[fx, y, z0], [fx, y - t, z0], [fx, y, z0 + tall], [fx, y - t, z0 + tall], [fx - 1, y, z0], [fx - 1, y - t, z0 + tall]] });
      y -= t + (R(bi + 21) > 0.86 ? 1.4 : 0.06);
      bi++;
      if (r === 1 && bi % 7 === 0 && !gaps.length) { gaps.push([y + 0.6, z0]); y -= 2.4; } // the snake's gap
    }
    if (!memex && bi >= books.length && r < shelves - 1) {
      // what's left of the row: a small object (a jar, a bookend)
    }
  }
  const boards = [];
  for (let r = 0; r <= shelves; r++) boards.push(front(k, fx + 0.1, -w / 2, r * rowH, w / 2, r * rowH + 1.2, 'kraftDark'));
  const sides = [front(k, fx + 0.1, -w / 2, 0, -w / 2 + 1, h, 'kraftDark'), front(k, fx + 0.1, w / 2 - 1, 0, w / 2, h, 'kraftDark')];
  const carcass = k.decal(k.box(0, 0, 0, d, w, h, 'kraftDark', 'kraft'), rows, spines, [...tops, ...boards, ...sides]);
  // against a wall, nothing behind it: drawn before what's in front (a cat climbing it, the snake)
  const meshes = [k.bias(carcass, -40), k.bias(k.box(0.3, 0, h, d + 0.8, w + 0.8, 1, 'kraftDark'), -40)];
  const g = gaps[0] || [-2, 1.2 + rowH];
  return { meshes, hits, anchors: { snake: [fx + 0.4, g[0], g[1]], shelfTop: [0, 0, h + 1], shelfFront: [fx, 0, h * 0.5] } };
}

/** The garter snake peeking out of its gap: peek 0 (hidden) … 1 (head and neck out). */
export function snake(k, at, peek = 0, t = 0) {
  if (peek <= 0.02) return { meshes: [] };
  const [x, y, z] = at;
  const out = 2.6 * peek, sway = Math.sin(t * 2.2) * 0.25 * peek;
  const rings = [
    { c: [x - 1.6, y, z + 0.6], w: 0.42, h: 0.38 },
    { c: [x - 0.2 + out * 0.3, y + sway * 0.4, z + 0.8 + out * 0.15], w: 0.4, h: 0.36 },
    { c: [x + out * 0.75, y + sway, z + 1.0 + out * 0.4], w: 0.38, h: 0.34 },
    { c: [x + out, y + sway, z + 1.2 + out * 0.5], w: 0.42, h: 0.3 },
    { c: [x + out + 0.7, y + sway, z + 1.15 + out * 0.5], w: 0.26, h: 0.2 },
    { c: [x + out + 1.0, y + sway, z + 1.1 + out * 0.5], w: 0, h: 0 },
  ];
  // a dark body with the garter's pale stripe along the top
  const meshes = k.loft(rings, (i, j, n) => (j === Math.round(n / 4) ? 'mustard' : j >= 0 && j > n / 2 ? 'feltDark' : 'olive'), { n: 6 });
  const hx = x + out + 0.4, hz = z + 1.35 + out * 0.5;
  meshes.push(k.cyl(hx, y + sway + 0.3, hz, 0.07, 0.07, 'onyx', 4), k.cyl(hx, y + sway - 0.3, hz, 0.07, 0.07, 'onyx', 4));
  return { meshes, hits: [{ id: 'snake', pts: corners(x - 0.5, y - 1.2 + sway, z, x + out + 1.4, y + 1.2 + sway, z + 2.4 + out * 0.5) }] };
}

// ======================================================================
//  The desk, against the back wall: the computer, the lamp, the breadboard, the handheld on its dock,
//  the locked drawer, the server underneath
// ======================================================================
export function desk(k, { lampOn = false, drawerOpen = false, claude = null, server = true } = {}) {
  // centred at the origin, its back against x = -D/2, the front (where you sit) toward +x
  const W = 32, D = 14, H = 15, top = H + 1.2;
  const meshes = [], anchors = {}, hits = [], lamps = [];
  const fx = D / 2;
  // pedestals: left (+y) with three drawers, right (-y) with two; the lowest left drawer is locked
  const ped = (py, n, lockLast) => {
    const pw = 9, dec = [], dec2 = [];
    const dh = (H - 1.5) / n;
    for (let i = 0; i < n; i++) {
      const z0 = 0.8 + i * dh, z1 = z0 + dh - 0.6;
      dec.push(front(k, fx + 0.03, py + pw / 2 - 0.7, z0, py - pw / 2 + 0.7, z1, 'kraft'));
      dec2.push(front(k, fx + 0.06, py + 1.4, z0 + dh / 2 - 0.55, py - 1.4, z0 + dh / 2 - 0.15, 'gold'));
      if (lockLast && i === 0) dec2.push(front(k, fx + 0.06, py + 0.3, z0 + dh / 2 + 0.6, py - 0.3, z0 + dh / 2 + 1.5, 'onyx'));
    }
    return k.decal(k.box(0, py, 0, D, pw, H, 'kraftDark'), dec, dec2);
  };
  meshes.push(ped(W / 2 - 4.5, 3, true), ped(-W / 2 + 4.5, 2, false));
  meshes.push(k.box(0.4, 0, H, D + 1.4, W + 1.2, 1.2, 'kraft'));
  // the modesty panel at the back of the kneehole
  meshes.push(k.box(-D / 2 + 0.6, 0, 2, 1, W - 18, H - 2, 'kraftDark'));
  hits.push({ id: 'drawer', pts: corners(fx - 1, W / 2 - 9, 0, fx + 1, W / 2, 5.5) });
  anchors.drawer = [fx + 0.2, W / 2 - 4.5, 3];
  if (drawerOpen) {
    // the drawer slid out: its box, and a folded note inside (the note's words are a copy slot)
    const dy = W / 2 - 4.5, out = 6;
    meshes.push(k.box(fx + out / 2 - 0.5, dy, 0.9, out + 1, 7.8, 3.6, 'kraft', 'loam'));
    meshes.push(k.decal(k.box(fx + out - 0.2, dy, 0.8, 0.8, 8.4, 4.4, 'kraft'), [front(k, fx + out + 0.23, dy + 1.4, 2.4, dy - 1.4, 2.8, 'gold')]));
    meshes.push(k.card([[fx + 1, dy + 2.2, 4.6], [fx + 4.2, dy + 2.2, 4.6], [fx + 4.2, dy - 1.8, 4.7], [fx + 1, dy - 1.8, 4.7]], 'ivory'));
    anchors.note = [fx + 2.6, dy, 4.8];
  }
  // the computer: a chunky paper monitor on the desk's middle, a keyboard in front
  {
    const mx = -2.5, my = -1, mw = 10, mh = 8, md = 6;
    const screen = scr(front(k, mx + md / 2 + 0.04, my + mw / 2 - 1.1, top + 2.6, my - mw / 2 + 1.1, top + mh - 0.6, 'onyx'), 'monitor');
    const decs = [];
    if (claude === 'sticker') decs.push(scr(front(k, mx + md / 2 + 0.05, my - mw / 2 + 3.2, top + 0.9, my - mw / 2 + 1.2, top + 2.3, 'cream'), 'claude-sticker'));
    meshes.push(k.decal(k.box(mx, my, top + 1.6, md, mw, mh, 'cream'), [screen], decs));
    meshes.push(k.box(mx - 0.8, my, top, 4, 5, 1.6, 'cream'));
    meshes.push(k.decal(k.box(mx + 6.4, my, top, 3.2, 8.4, 0.6, 'parchment'), [k.flat([[mx + 5.2, my + 3.6], [mx + 7.6, my + 3.6], [mx + 7.6, my - 3.6], [mx + 5.2, my - 3.6]], top + 0.64, 'kraft')]));
    anchors.monitor = [mx + md / 2, my, top + 5];
    if (claude === 'sticker') anchors.claude = [mx + md / 2, my - mw / 2 + 2.2, top + 1.6];
    hits.push({ id: 'computer', pts: boxPts(mx, my, top, md + 2, mw, mh + 2) });
    if (claude === 'sticker') hits.push({ id: 'claude', pts: corners(mx + md / 2 - 0.5, my - mw / 2 + 1, top + 0.6, mx + md / 2 + 0.5, my - mw / 2 + 3.4, top + 2.6) });
  }
  // the desk lamp, left: a banker's lamp, green glass shade
  {
    const lx = -3.5, ly = W / 2 - 4;
    meshes.push(k.cyl(lx, ly, top, 1.6, 0.6, 'gold', 8), k.rod([lx, ly, top + 0.6], [lx, ly, top + 4.6], 0.4, 'gold'));
    meshes.push(k.box(lx + 0.5, ly, top + 4.4, 2.8, 5.4, 1.4, lampOn ? 'lamp' : 'forest', 'forest'));
    meshes.push(k.gable(lx + 0.5, ly, top + 5.8, 2.8, 5.4, 1, 'forest', false, 'forest'));
    if (lampOn) lamps.push([lx + 1, ly, top + 3.8]);
    anchors.lamp = [lx + 0.5, ly, top + 5];
    anchors.lampPool = [lx + 2, ly - 2, top];
    hits.push({ id: 'lamp', pts: boxPts(lx, ly, top, 5, 6.5, 7.4) });
  }
  // the breadboard, front left: an ivory board, eight LEDs (a screen: they count in binary)
  {
    const bx = 3.6, by = W / 2 - 8.5;
    const leds = scr(k.flat([[bx - 1.2, by + 2.6], [bx + 1.2, by + 2.6], [bx + 1.2, by - 2.6], [bx - 1.2, by - 2.6]], top + 0.52, 'charcoal'), 'breadboard');
    meshes.push(k.decal(k.box(bx, by, top, 3.2, 6.6, 0.5, 'ivory'), [leds]));
    meshes.push(k.box(bx - 1.9, by + 2.2, top, 1.2, 1.6, 0.9, 'charcoal'));
    anchors.breadboard = [bx, by, top + 0.6];
    hits.push({ id: 'breadboard', pts: boxPts(bx, by, top, 4, 7.4, 1.6) });
  }
  // the handheld on its charging dock, right of the keyboard
  {
    const hx = 2.8, hy = -W / 2 + 6.5;
    meshes.push(k.box(hx - 0.4, hy, top, 2, 4.8, 0.9, 'charcoal'));
    const tilt = 0.45, hw = 4.4, hh2 = 2.6;
    const base = [hx - 0.2, hy, top + 0.9];
    const P = (u, v, w = 0) => [base[0] - Math.sin(tilt) * v + Math.cos(tilt) * w, base[1] + u, base[2] + Math.cos(tilt) * v + Math.sin(tilt) * w];
    const body = { faces: [] };
    const q = (a, b, c, d2, mat) => ({ p: [a, b, c, d2], mat });
    const t2 = 0.45;
    const c8 = [P(hw / 2, 0), P(-hw / 2, 0), P(-hw / 2, hh2), P(hw / 2, hh2), P(hw / 2, 0, t2), P(-hw / 2, 0, t2), P(-hw / 2, hh2, t2), P(hw / 2, hh2, t2)];
    body.faces.push(q(c8[4], c8[5], c8[6], c8[7], 'slate'), q(c8[0], c8[1], c8[5], c8[4], 'slate'), q(c8[1], c8[2], c8[6], c8[5], 'slate'), q(c8[2], c8[3], c8[7], c8[6], 'slate'), q(c8[3], c8[0], c8[4], c8[7], 'slate'), q(c8[3], c8[2], c8[1], c8[0], 'slate'));
    const sc = scr(k.card([P(1.1, hh2 - 0.4, t2 + 0.04), P(-1.1, hh2 - 0.4, t2 + 0.04), P(-1.1, 0.5, t2 + 0.04), P(1.1, 0.5, t2 + 0.04)], 'onyx'), 'handheld');
    const pads = [k.card([P(1.95, 1.7, t2 + 0.04), P(1.45, 1.7, t2 + 0.04), P(1.45, 1.1, t2 + 0.04), P(1.95, 1.1, t2 + 0.04)], 'charcoal'), k.card([P(-1.5, 1.6, t2 + 0.04), P(-1.9, 1.6, t2 + 0.04), P(-1.9, 1.2, t2 + 0.04), P(-1.5, 1.2, t2 + 0.04)], 'scarlet')];
    meshes.push(k.decal(body, [sc, ...pads]));
    meshes.push(k.cls(k.box(hx + 0.6, hy + 2, top + 0.3, 0.3, 0.3, 0.3, 'lamp'), 'blink'));
    anchors.handheld = P(0, hh2 / 2, t2);
    hits.push({ id: 'handheld', pts: [...c8, [hx - 1.4, hy - 2.4, top], [hx + 0.6, hy + 2.4, top]] });
  }
  // the server under the desk: a small black box in the kneehole, a light that blinks
  if (server) {
    const sx = -1.5, sy = -3;
    const vents = [];
    for (let i = 0; i < 5; i++) vents.push(front(k, sx + 3.03, sy + 2.2, 5.2 - i * 0.8, sy - 0.6, 5.5 - i * 0.8, 'onyx'));
    const led = [k.cls(front(k, sx + 3.06, sy - 1.6, 6.2, sy - 2.2, 6.8, 'lamp'), 'blink')];
    meshes.push(k.decal(k.box(sx, sy, 0, 6, 6, 8, 'charcoal'), vents, led));
    anchors.server = [sx + 3, sy, 4];
    hits.push({ id: 'server', pts: boxPts(sx, sy, 0, 6.5, 6.5, 8.5) });
    if (claude === 'critter') {
      // the boxy little critter by the server: Claude, in paper boxes
      const cx = sx + 6, cy = sy + 5.6, o = 'rust';
      const eyes = [front(k, cx + 1.53, cy + 0.9, 2.6, cy + 0.4, 3.4, 'onyx'), front(k, cx + 1.53, cy - 0.4, 2.6, cy - 0.9, 3.4, 'onyx')];
      meshes.push(k.decal(k.box(cx, cy, 1, 3, 4.2, 3.2, o), eyes));
      for (const [lx, ly] of [[0.9, 1.4], [0.9, -1.4], [-0.9, 1.4], [-0.9, -1.4]]) meshes.push(k.box(cx + lx, cy + ly, 0, 0.7, 0.7, 1, o));
      meshes.push(k.box(cx, cy + 2.6, 2, 1.2, 1, 1, o), k.box(cx, cy - 2.6, 2, 1.2, 1, 1, o));
      anchors.claude = [cx, cy, 3];
      hits.push({ id: 'claude', pts: boxPts(cx, cy, 0, 3.6, 6.4, 4.4) });
    }
  }
  anchors.top = [0, 0, top];
  anchors.deskFront = [D / 2 + 8, 0, 0];
  anchors.keyboard = [6.4 - 2.5, -1, top + 0.7];
  return { meshes, anchors, hits, lamps };
}

/** The desk chair, pushed back and turned a little, as if he's just stepped out. */
export function chair(k) {
  const meshes = [];
  const S = 9, mat = 'kraftDark';
  meshes.push(k.box(0, 0, S - 1, 8, 8, 1.2, 'oxblood', 'oxblood'));
  for (const [x, y] of [[3.2, 3.2], [3.2, -3.2], [-3.2, 3.2], [-3.2, -3.2]]) meshes.push(k.rod([x, y, 0], [x, y, S - 1], 0.8, mat));
  meshes.push(k.rod([-3.4, 3.2, S], [-3.8, 3.2, S + 10], 0.8, mat), k.rod([-3.4, -3.2, S], [-3.8, -3.2, S + 10], 0.8, mat));
  meshes.push(k.box(-3.7, 0, S + 5.4, 0.8, 7.2, 4.4, mat));
  return { meshes };
}

/** A deep armchair by the fire, a folded throw over its arm. */
export function armchair(k) {
  const m = [], c = 'harbor';
  m.push(k.box(0, 0, 0, 13, 13, 6.5, c));
  m.push(k.box(0.5, 0, 6.5, 11, 9.6, 1.8, 'sky'));
  m.push(k.box(-5.2, 0, 4, 2.6, 13, 13, c));
  m.push(k.box(0.6, 5.5, 6.5, 11.8, 2.2, 4, c), k.box(0.6, -5.5, 6.5, 11.8, 2.2, 4, c));
  m.push(k.box(1.6, 5.6, 10.5, 6, 2.6, 0.6, 'mustard'), k.box(4.6, 6.75, 7.2, 0.6, 0.5, 3.6, 'mustard'));
  return { meshes: m, anchors: { armchair: [1, 0, 8.3] }, hits: [{ id: 'armchair', pts: boxPts(0, 0, 0, 13, 13, 17) }] };
}

/** Claude, as a papercraft spark: a starburst of tapered paper rays on a little stand (Ben's idea). */
export function claudeSpark(k, { s = 1, spin = 0 } = {}) {
  const meshes = [], n = 10, z0 = 2.6 * s;
  meshes.push(k.cyl(0, 0, 0, 1.2 * s, 0.5 * s, 'kraftDark', 8), k.rod([0, 0, 0.5 * s], [0, 0, z0 - 0.6 * s], 0.3 * s, 'kraftDark'));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2, L = (i % 2 ? 1.5 : 1.9) * s, wd = 0.42 * s;
    const ca = Math.cos(a), sa = Math.sin(a), cs = Math.cos(spin), ss = Math.sin(spin);
    // rays in the plane facing +x (turned by spin about z)
    const P = (r, w2) => { const y = ca * r - sa * w2, z = sa * r + ca * w2; return [-y * ss, y * cs, z0 + z]; };
    meshes.push(k.card([P(0.25 * s, wd), P(L, wd * 0.35), P(L, -wd * 0.35), P(0.25 * s, -wd)], 'rust'));
  }
  meshes.push(k.cyl(0, 0, z0 - 0.45 * s, 0.5 * s, 0.9 * s, 'apricot', 8));
  return { meshes, hits: [{ id: 'claude', pts: boxPts(0, 0, 0, 3.6 * s, 4 * s, z0 + 2 * s) }], anchors: { claude: [0, 0, z0] } };
}

// ======================================================================
//  The standard study: every piece in its place
// ======================================================================
/**
 * o: { walls: ['back', 'left'], fire, seasonal, lampOn, drawerOpen, claude, barn, books, memex,
 *      mushroom, chairTurn }
 * Returns { meshes, lamps, anchors, hits }; the pets, the snake and the cranes are added per frame.
 */
export function study(k, o = {}) {
  const { walls = ['back', 'left'], books = [], claude = null } = o;
  const { x0, y1 } = ROOM;
  const parts = [floor(k)];
  // the window: back wall, right of the shelves, over the desk
  const WY0 = -6, WY1 = -26, WZ0 = 27, WZ1 = 42;
  for (const side of walls) parts.push(wall(k, side, ROOM, side === 'back' ? windowDecals(k, x0, WY1, WZ0, WY0, WZ1) : []));
  parts.push(onWall(put(k, sill(k, x0, WY0, WY1, WZ0, { mushroom: o.mushroom ?? 1 }), 0, 0), 'back'));
  parts.push(put(k, desk(k, { lampOn: o.lampOn, drawerOpen: o.drawerOpen, claude }), x0 + 7, -16, 0, 0));
  parts.push(put(k, chair(k), x0 + 26, -12, 0, (o.chairTurn ?? 0.5)));
  parts.push(onWall(fireplace(k, { x: -10, y1, seasonal: o.seasonal, claude, barn: o.barn }), 'left'));
  const shelf = bookshelf(k, { books, memex: o.memex });
  parts.push(onWall(put(k, shelf, x0 + 3.6, 22, 0, 0), 'back'));
  parts.push(put(k, armchair(k), 26, 32, 0, 3.0));
  if (claude === 'spark') parts.push(onWall(put(k, claudeSpark(k, { s: 1.7, spin: o.sparkSpin || 0 }), x0 + 4, 27, 41), 'back'));
  // a plant in the front right corner (fills the open corner, never in the way)
  parts.push({ meshes: [k.frustum(30, -32, 0, 2.6, 3.2, 4.4, 'pumpkin', 9, 'loam'), ...k.ball(30, -32, 4, 4, 'forest', 8, 3), ...k.ball(28.5, -30.5, 7, 2.8, 'moss', 7, 3), ...k.ball(31, -33.5, 8.5, 2.2, 'forest', 7, 3)] });
  const out = merge(parts);
  out.room = ROOM;
  out.anchors.window = [x0, (WY0 + WY1) / 2, (WZ0 + WZ1) / 2];
  out.anchors.windowQuad = [[x0, WY0, WZ1], [x0, WY1, WZ1], [x0, WY1, WZ0], [x0, WY0, WZ0]];
  out.hits.push({ id: 'window', wall: 'back', pts: [...out.anchors.windowQuad, [x0 + 1, WY0, WZ1], [x0 + 1, WY1, WZ0]] });
  out.anchors.pepper = [2, 20, 0.1];        // asleep on the hearth rug
  out.anchors.bigboy = [16, -2, 0];         // watching from the middle of the floor
  out.anchors.bramble = out.anchors.top;    // the desk top (she can walk up there)
  out.anchors.shelfClimb = [x0 + 9, 22, 0]; // where Big Boy's zoomies run up the bookcase
  out.anchors.floorRect = [x0 + 18, -36, 36, 36];
  return out;
}
