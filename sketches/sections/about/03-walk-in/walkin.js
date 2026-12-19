// The walk-in study: the same square room as the others, but every wall has its own thing, since you
// stand in front of one wall at a time: the desk on the back wall, the fire on the left, the shelves
// on the front, the window on the right. Everything against a wall is hung on it (onWall), so the
// walls between you and the one you face lift away with what stands against them.
import { ROOM, put, merge, onWall, floor, wall, windowDecals, sill, desk, chair, fireplace, bookshelf, armchair } from '../_shared/furniture.js';

const { x0, x1, y0, y1 } = ROOM;
// the window, drawn as if on the back wall (local), then turned onto the right wall
const WA = 11, WB = -11, WZ0 = 22, WZ1 = 42;

export function walkIn(k, o = {}) {
  const parts = [floor(k)];
  parts.push(wall(k, 'back'), wall(k, 'left'), wall(k, 'front'));
  // the right wall with its window: a back wall turned a quarter round (+x -> +y), retagged
  {
    const local = merge(
      wall(k, 'back', ROOM, windowDecals(k, x0, WB, WZ0, WA, WZ1)),
      sill(k, x0, WA, WB, WZ0, { mushroom: o.mushroom ?? 1 }),
      { hits: [{ id: 'window', wall: 'right', pts: [[x0, WA, WZ1], [x0, WB, WZ1], [x0, WB, WZ0], [x0, WA, WZ0], [x0 + 1, WA, WZ1], [x0 + 1, WB, WZ0]] }] },
    );
    const r = put(k, local, 0, 0, 0, Math.PI / 2);
    r.meshes = r.meshes.map((m) => (m.wall ? { ...m, wall: 'right', normal: [0, 1, 0] } : { ...m, withWall: 'right' }));
    r.hits = r.hits.map((hh) => ({ withWall: 'right', ...hh }));
    parts.push(r);
    // a plant under the window, to its left
    parts.push(onWall({ meshes: [k.frustum(-18, y0 + 5, 0, 2.6, 3.2, 4.4, 'pumpkin', 9, 'loam'), ...k.ball(-18, y0 + 5, 4, 4, 'forest', 8, 3), ...k.ball(-19.5, y0 + 6.5, 7, 2.8, 'moss', 7, 3), ...k.ball(-17, y0 + 3.5, 8.5, 2.2, 'forest', 7, 3)] }, 'right'));
  }
  // the back wall: the desk in the middle, the empty chair pushed back
  parts.push(onWall(put(k, desk(k, { lampOn: o.lampOn, drawerOpen: false, claude: 'sticker' }), x0 + 7, 2, 0, 0), 'back'));
  parts.push(onWall(put(k, chair(k), x0 + 24, 6, 0, 0.55), 'back'));
  // the left wall: the fire (the barn print over it), the hearth rug, the armchair beside it
  parts.push(onWall(fireplace(k, { x: 0, y1, seasonal: o.seasonal, barn: true }), 'left'));
  parts.push(onWall(put(k, armchair(k), 26, 28, 0, 3.75), 'left'));
  // the front wall: the bookcase of 2023 books, the snake's gap in it
  const shelf = put(k, bookshelf(k, { books: o.books || [] }), x1 - 3.6, 0, 0, Math.PI);
  parts.push(onWall(shelf, 'front'));
  const out = merge(parts);
  out.room = ROOM;
  out.anchors.snakeWall = 'front';
  out.anchors.pepper = [2, 22, 0.1];
  out.anchors.bigboy = [2, y0 + 15, 0];
  out.anchors.shelfClimb = [x1 - 9, 0, 0];
  out.anchors.floorRect = [-30, -34, 30, 30];
  out.anchors.keyboardHeading = 0;
  out.anchors.keyboardWall = 'back'; // she isn't drawn when the desk lifts away
  // the zoomies: across the floor to the bookcase, up it, a leap down into the room, home
  const fx = x1 - 9.2;
  out.anchors.zoomPath = (home) => [home, [14, -16, 0], [fx - 8, -8, 0], [fx - 1, -1, 0], [fx, 0, 0], [fx + 0.6, 0, 22], [fx + 0.8, 0, 40.5], [fx - 12, 8, 14], [fx - 18, 12, 0], [6, -4, 0], home];
  return out;
}

/** The four walls you can stand in front of: the turn that faces each, where to look, how much to show. */
export const STOPS = [
  { id: 'desk', name: 'The desk', turn: 0, focus: [x0 + 12, 2, 21], span: [84, 84] },
  { id: 'fire', name: 'The fire', turn: Math.PI / 2, focus: [4, y1 - 13, 22], span: [88, 86] },
  { id: 'shelves', name: 'The shelves', turn: Math.PI, focus: [x1 - 12, 0, 22], span: [80, 86] },
  { id: 'window', name: 'The window', turn: Math.PI * 1.5, focus: [-2, y0 + 12, 23], span: [84, 84] },
];
