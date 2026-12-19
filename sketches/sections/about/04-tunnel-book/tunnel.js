// The tunnel book's study: one room seen straight on through the front (the painter's frontCam), cut
// into four slabs by depth, each drawn on its own paper layer so they can shift against each other.
// Front view: +x toward you, +y to your left, z up. Each slab has its own strip of floor.
//   A, the back wall: the fireplace (left), the window (right of centre), the bookcase (far right)
//   B: the desk in front of the window, Pepper asleep on the hearth
//   C: the armchair between the fire and the desk (Bramble on it), the empty chair at the desk
//   D, the front: a plant, Big Boy watching
import { ROOM, put, merge, floor, wall, windowDecals, sill, desk, chair, fireplace, bookshelf, armchair } from '../_shared/furniture.js';

const { x0, y0, y1 } = ROOM;
export const SLABS = [
  { id: 'A', x: [-42, -30], depth: 330 },
  { id: 'B', x: [-30, -12], depth: 230 },
  { id: 'C', x: [-12, 10], depth: 130 },
  { id: 'D', x: [10, 42], depth: 40 },
];
const strip = (k, [a, b]) => floor(k, { x0: a, x1: b, y0, y1 }, { rug: false });
// the window: right of centre on the back wall
const WA = -2, WB = -20, WZ0 = 22, WZ1 = 40;

export function slab(k, id, o = {}) {
  const S = SLABS.find((s) => s.id === id);
  const parts = [strip(k, S.x)];
  if (id === 'A') {
    parts.push(wall(k, 'back', ROOM, windowDecals(k, x0, WB, WZ0, WA, WZ1)));
    parts.push(sill(k, x0, WA, WB, WZ0, { mushroom: o.mushroom ?? 1 }));
    // the fireplace, built for a left wall and turned to face you
    parts.push(put(k, fireplace(k, { x: 0, y1: 0, seasonal: o.seasonal, barn: true }), x0, 26, 0, Math.PI / 2));
    parts.push(put(k, bookshelf(k, { books: o.books || [], w: 18 }), x0 + 3.6, -32, 0, 0));
    const out = merge(parts);
    out.hits.push({ id: 'window', pts: [[x0, WA, WZ1], [x0, WB, WZ1], [x0, WB, WZ0], [x0, WA, WZ0]] });
    return out;
  }
  if (id === 'B') {
    parts.push(put(k, desk(k, { lampOn: o.lampOn }), -24, -17, 0, 0));
    const out = merge(parts);
    out.anchors.pepper = [-27, 24, 0.7];
    out.anchors.pepperHeading = Math.PI / 2 + 0.25;
    return out;
  }
  if (id === 'C') {
    parts.push(put(k, armchair(k), -2, 5, 0, -Math.PI / 2 + 0.9));
    parts.push(put(k, chair(k), -4, -20, 0, Math.PI - 0.5));
    const out = merge(parts);
    out.anchors.brambleHeading = -Math.PI / 2 + 0.5;
    return out;
  }
  // D: a plant, front left; Big Boy on the floor, watching
  parts.push({ meshes: [k.frustum(26, 34, 0, 3.2, 3.8, 5.4, 'pumpkin', 9, 'loam'), ...k.ball(26, 34, 5, 5, 'forest', 8, 3), ...k.ball(24.5, 36, 9, 3.4, 'moss', 7, 3), ...k.ball(27.5, 31.5, 10.5, 2.8, 'forest', 7, 3)] });
  const out = merge(parts);
  out.anchors.bigboy = [22, 4, 0];
  out.anchors.floorRect = [12, -36, 38, 30];
  return out;
}
