// The keeper's room: the round room under the lighthouse's lantern, as kit models. Twelve wall panels
// (whitewash, a dark skirting, windows in eight of them), each its own `wall` so a turning painter
// leaves out the ones in front; what stands against a panel lifts away with it. The stove where a
// cottage would have its fire, a shelf over it for the clock and the season, the desk under the
// back window with the keeper's log on it, a curved run of shelves, the armchair, a round rug.
import { put, merge, onWall, windowDecals, desk, chair, armchair, bookshelf, mantelItems, stove, logbook, sill } from '../_shared/furniture.js';

export const R = 40, N = 12, H = 46;
const ang = (i) => ((i + 0.5) / N) * Math.PI * 2; // a panel's centre, from +x (toward the viewer at turn 0)
// which panels hold what (the back of the room is at angle π)
const AT = { desk: 6, stove: 8, shelf: 4, armchair: 9, door: 1 };
const SOLID = new Set([AT.stove, AT.shelf - 1, AT.shelf, AT.shelf + 1, AT.door]);

export function keeperRoom(k, o = {}) {
  const parts = [];
  // the floor: boards in a ring, a round rug by the stove
  const fl = k.decal(k.cyl(0, 0, -2, R + 1.5, 2, 'kraft', 24, 'kraft'),
    Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return k.flat([[Math.cos(a) * 2, Math.sin(a) * 2], [Math.cos(a) * (R + 1), Math.sin(a) * (R + 1)], [Math.cos(a + 0.012) * (R + 1), Math.sin(a + 0.012) * (R + 1)]], 0.02, 'kraftDark'); }),
    [k.flat(k.ngon(0, 0, 3, 12), 0.03, 'kraftDark')]);
  parts.push({ meshes: [k.bias(fl, -2000)] });
  const sa = ang(AT.stove), rugC = [Math.cos(sa) * 16, Math.sin(sa) * 16];
  parts.push({ meshes: [k.bias(k.decal(k.cyl(rugC[0], rugC[1], 0, 11, 0.06, 'oxblood', 16), [k.flat(k.ngon(rugC[0], rugC[1], 9.6, 16), 0.08, 'mustard')], [k.flat(k.ngon(rugC[0], rugC[1], 8.8, 16), 0.1, 'oxblood')], [k.flat(k.ngon(rugC[0], rugC[1], 2.4, 8, 0.4), 0.12, 'mustard')]), -1900)] });

  // the wall: twelve panels
  const w = 2 * R * Math.tan(Math.PI / N) + 0.6;
  for (let i = 0; i < N; i++) {
    const a = ang(i), fx = 0.03;
    const deco = [k.card([[fx, w / 2, 7], [fx, -w / 2, 7], [fx, -w / 2, 0], [fx, w / 2, 0]], 'kraftDark'), k.card([[fx, w / 2, H - 5], [fx, -w / 2, H - 5], [fx, -w / 2, H - 6], [fx, w / 2, H - 6]], 'kraftDark')];
    const layers = [deco];
    if (i === AT.door) layers.push([k.card([[fx + 0.02, 5, 32], [fx + 0.02, -5, 32], [fx + 0.02, -5, 0], [fx + 0.02, 5, 0]], 'kraftDark')], [k.card([[fx + 0.04, -3, 16], [fx + 0.04, -3.8, 16], [fx + 0.04, -3.8, 15], [fx + 0.04, -3, 15]], 'gold')]);
    else if (!SOLID.has(i)) layers.push(...windowDecals(k, 0, -6, 18, 6, 36));
    const base = k.box(-1, 0, 0, 2, w, H, 'cream');
    const panel = put(k, { meshes: [k.bias(k.decal(base, ...layers), -1500)] }, Math.cos(a) * R, Math.sin(a) * R, 0, a + Math.PI);
    panel.meshes = panel.meshes.map((m) => ({ ...m, wall: 'p' + i, normal: [-Math.cos(a), -Math.sin(a), 0] }));
    if (!SOLID.has(i)) {
      // the window's hit: its quad turned into place
      const q = [[0, 6, 36], [0, -6, 36], [0, -6, 18], [0, 6, 18]];
      const c = Math.cos(a + Math.PI), s = Math.sin(a + Math.PI);
      panel.hits = [{ id: 'window', wall: 'p' + i, pts: q.map(([x, y, z]) => [Math.cos(a) * R + x * c - y * s, Math.sin(a) * R + x * s + y * c, z]) }];
      if (i === AT.desk) panel.anchors = { windowQuad: panel.hits[0].pts };
    }
    parts.push(panel);
  }
  const place = (piece, i, off, z = 0) => {
    const a = ang(i), r = R - off;
    return onWall(put(k, piece, Math.cos(a) * r, Math.sin(a) * r, z, a + Math.PI), 'p' + i);
  };
  // the desk under the back window; its log, the chair pushed back
  const d = desk(k, { lampOn: o.lampOn, drawerOpen: o.drawerOpen, claude: o.claude });
  const lb = put(k, logbook(k, 16.2), -2.4, -11.6, 0, -0.25);
  parts.push(place(merge(d, lb), AT.desk, 12));
  parts.push(place(sill(k, 0, 6, -6, 18, { mushroom: o.mushroom ?? 1 }), AT.desk, 0));
  { const a = ang(AT.desk), r = R - 31; parts.push(onWall(put(k, chair(k), Math.cos(a) * r + 4, Math.sin(a) * r - 6, 0, a + Math.PI + 0.6), 'p' + AT.desk)); }
  // the stove and the shelf over it (the clock, the season)
  const st = place(stove(k, { H }), AT.stove, 9);
  st.anchors.fireWall = 'p' + AT.stove;
  parts.push(st);
  const shelf = merge({ meshes: [k.bias(k.box(-1.6, 0, 26, 3.2, 20, 1, 'kraftDark'), -30)] }, put(k, mantelItems(k, { top: 27, seasonal: o.seasonal, claude: o.claudeShelf, spread: 8 }), -1.6, 0, 0, Math.PI / 2));
  parts.push(place(shelf, AT.stove, 0.4));
  // the shelves: a run of three cases on the panels either side of AT.shelf, their books, the snake
  for (const [j, books] of [[AT.shelf - 1, o.books?.slice(0, 13)], [AT.shelf, o.books?.slice(13, 26)], [AT.shelf + 1, o.books?.slice(26)]]) {
    const bs = bookshelf(k, { books: books || [], memex: o.memex, w: 18, d: 6, h: 38 });
    // hits must stay unique: offset each case's ids by where its books start
    const off = j === AT.shelf - 1 ? 0 : j === AT.shelf ? 13 : 26;
    bs.hits = bs.hits.map((hh) => ({ ...hh, id: hh.id.replace(/:(\d+)$/, (m, n) => `:${+n + off}`) }));
    if (j !== AT.shelf) delete bs.anchors.snake;
    else bs.anchors.snakeWall = 'p' + j;
    parts.push(place(bs, j, 4.6));
  }
  // the armchair by the stove, turned to the room
  { const a = ang(AT.armchair), r = R - 12; parts.push(onWall(put(k, armchair(k), Math.cos(a) * r, Math.sin(a) * r, 0, a + Math.PI - 0.5), 'p' + AT.armchair)); }
  const out = merge(parts);
  out.anchors.pepper = [rugC[0] + 2, rugC[1] - 2, 0.1];
  out.anchors.pepperHeading = sa + Math.PI * 0.55;
  out.anchors.bigboy = [6, -4, 0];
  out.anchors.floorRect = [-26, -26, 26, 26];
  return out;
}
