// Concept 10's copy of 08's lobby (kept apart so 08 stays as rated): the book on the desk is now
// 09's, thick, in dark cloth with brass corners and month tabs on its fore-edge.
//
// The tall timber inn's lobby, as a kit model (the knick-knacks' kit, the world's paper materials):
// the room you step into. Model space as for any piece: +x toward the viewer, +y to the left, z up.
// The room is open at the front and on the right, like a stage. Meshes carry `bias` so the painter
// draws the shell (floor, walls) first; everything else is drawn far to near.
//
// build(k, { book }) -> { meshes, lamps, anchors }   book: false leaves the desk bare (it's lifted)
export const ROOM = { x0: -36, x1: 30, y0: -58, y1: 58, H: 42, DESK: { x: 6, y: 0, w: 10, d: 54, h: 12 } };

export function build(k, { book = true } = {}) {
  const m = [], lamps = [];
  const { x0, x1, y0, y1, H, DESK } = ROOM;
  const T = 'charcoal', shell = (mesh) => k.bias(mesh, -1000);
  const strip = (p, mat = T) => k.card(p, mat);

  // ---------- the floor: boards, a rug ----------
  const boards = [];
  for (let y = y0 + 7; y < y1; y += 7) boards.push(k.flat([[x0, y - 0.15], [x1, y - 0.15], [x1, y + 0.15], [x0, y + 0.15]], 0.02, 'kraftDark'));
  m.push(shell(k.decal(k.box((x0 + x1) / 2, 0, -2, x1 - x0, y1 - y0, 2, 'kraft'), boards)));
  m.push(k.bias(k.decal(k.box((DESK.x + 8 + x1 - 3) / 2, 0, 0, x1 - 3 - DESK.x - 8, 36, 0.05, 'oxblood'),
    [k.flat([[DESK.x + 9.5, -16.5], [x1 - 4.5, -16.5], [x1 - 4.5, 16.5], [DESK.x + 9.5, 16.5]], 0.07, 'mustard')],
    [k.flat([[DESK.x + 10.5, -15.5], [x1 - 5.5, -15.5], [x1 - 5.5, 15.5], [DESK.x + 10.5, 15.5]], 0.09, 'oxblood')]), -900));

  // ---------- the back wall: limewash between black timbers, a leaded window, a chart, the counter ----------
  const bx = x0 + 0.03, bt = [];
  for (const y of [-56, -29, 0, 29, 56]) bt.push(strip([[bx, y - 1, 0], [bx, y + 1, 0], [bx, y + 1, H], [bx, y - 1, H]]));
  for (const z of [0.6, 21, H - 0.8]) bt.push(strip([[bx, y0, z - 0.8], [bx, y1, z - 0.8], [bx, y1, z + 0.8], [bx, y0, z + 0.8]]));
  for (const [ya, yb] of [[-27.5, -2], [27.5, 2]]) bt.push(strip([[bx, ya, 21.8], [bx, ya + Math.sign(yb - ya) * 1.6, 21.8], [bx, yb, H - 1.6], [bx, yb - Math.sign(yb - ya) * 1.6, H - 1.6]]));
  // the window, left bay of the upper row: glass, then its leads
  const W0 = 33, win = [strip([[bx, W0, 25], [bx, W0 + 16, 25], [bx, W0 + 16, 38], [bx, W0, 38]], 'sky')];
  // leads: diamond quarries, two families of diagonals clipped to the glass
  const leads = [], Y0 = W0, Y1 = W0 + 16, Z0 = 25, Z1 = 38;
  for (const sgn of [1, -1]) {
    for (let c = -40; c <= 80; c += 3.4) {
      // the line z = Z0 + sgn * (y - Y0) + c - 20, clipped to the window
      const zAt = (y) => Z0 + sgn * (y - Y0) + c - 20, yAt = (z) => Y0 + sgn * (z - Z0 - c + 20);
      const pts = [];
      for (const y of [Y0, Y1]) { const z = zAt(y); if (z >= Z0 && z <= Z1) pts.push([y, z]); }
      for (const z of [Z0, Z1]) { const y = yAt(z); if (y > Y0 && y < Y1) pts.push([y, z]); }
      if (pts.length < 2) continue;
      const [a, b] = pts;
      leads.push(strip([[bx, a[0], a[1]], [bx, a[0] + 0.3, a[1]], [bx, b[0] + 0.3, b[1]], [bx, b[0], b[1]]], 'charcoal'));
    }
  }
  const frame = [[0, 25, 16, 25.6], [0, 37.4, 16, 38], [0, 25, 0.6, 38], [15.4, 25, 16, 38], [7.7, 25, 8.3, 38]].map(([a, za, b, zb]) => [W0 + a, za, W0 + b, zb]).map(([ya, za, yb, zb]) => strip([[bx, ya, za], [bx, yb, za], [bx, yb, zb], [bx, ya, zb]], 'kraftDark'));
  // the chart of the islands, right bay; the visitors' counter over the desk
  const chart = [strip([[bx, -24, 25], [bx, -8, 25], [bx, -8, 36], [bx, -24, 36]], 'kraftDark')];
  const chartIn = [strip([[bx, -23, 26], [bx, -9, 26], [bx, -9, 35], [bx, -23, 35]], 'parchment')];
  const isles = [strip([[bx, -21, 29], [bx, -15, 28.5], [bx, -14, 31.5], [bx, -19, 33]], 'meadow'), strip([[bx, -13, 28], [bx, -10.5, 28], [bx, -10.5, 30], [bx, -12.5, 30.5]], 'meadow')];
  const odo = [strip([[bx, -5.5, 30], [bx, 5.5, 30], [bx, 5.5, 34], [bx, -5.5, 34]], 'charcoal')];
  const digits = [0, 1, 2, 3, 4].map((i) => strip([[bx, -4.6 + i * 1.9, 30.7], [bx, -3.2 + i * 1.9, 30.7], [bx, -3.2 + i * 1.9, 33.3], [bx, -4.6 + i * 1.9, 33.3]], 'cream'));
  m.push(shell(k.decal(k.box(x0 - 1, 0, 0, 2, y1 - y0, H, 'cream'), bt, [...win, ...chart, ...odo], [...leads, ...frame, ...chartIn, ...digits], isles)));

  // ---------- the left wall: timbers, the inglenook fireplace ----------
  const ly = y1 - 0.03, lt = [];
  for (const x of [-34, -10, 14, 29]) lt.push(strip([[x - 1, ly, 0], [x + 1, ly, 0], [x + 1, ly, H], [x - 1, ly, H]]));
  for (const z of [0.6, 21, H - 0.8]) lt.push(strip([[x0, ly, z - 0.8], [x1, ly, z - 0.8], [x1, ly, z + 0.8], [x0, ly, z + 0.8]]));
  m.push(shell(k.decal(k.box((x0 + x1) / 2, y1 + 1, 0, x1 - x0, 2, H, 'cream'), lt)));
  // the chimney breast in stone, its hearth, a fire, the mantel with a candle
  const fy = y1 - 5.5;
  const mouth = [k.card([[-18, fy - 5.03, 0], [-6, fy - 5.03, 0], [-6, fy - 5.03, 11], [-18, fy - 5.03, 11]], 'charcoal')];
  const fire = [k.cls(k.card([[-15.5, fy - 5.06, 0.4], [-8.5, fy - 5.06, 0.4], [-10, fy - 5.06, 5.5], [-12, fy - 5.06, 3.6], [-13.5, fy - 5.06, 6], [-15, fy - 5.06, 3]], 'lamp'), 'flicker')];
  m.push(k.decal(k.box(-12, fy, 0, 20, 11, H, 'pebble'), mouth, fire));
  m.push(k.box(-12, fy - 6, 11.6, 22, 3, 1.3, 'kraftDark'));
  m.push(k.box(-12, fy - 7.5, 0, 16, 4, 0.6, 'pebble'));
  lamps.push([-12, fy - 6.5, 3]);
  m.push(k.cyl(-16, fy - 6, 12.9, 0.6, 2.4, 'ivory', 6), k.cls(k.cone(-16, fy - 6, 15.3, 0.35, 0.9, 'lamp', 5), 'flicker'));

  // ---------- the stair, back right, rising to the gallery ----------
  const sy = y0 + 8;
  for (let i = 0; i < 9; i++) m.push(k.box(-6 - i * 3.3, sy, 0, 3.3, 14, 3 + i * 3.6, 'kraftDark', 'kraft'));
  m.push(k.rod([-6, sy - 7, 9], [-36, sy - 7, 41], 0.8, T));
  for (let i = 0; i < 9; i += 2) m.push(k.rod([-6 - i * 3.3, sy - 7, 3 + i * 3.6], [-6 - i * 3.3, sy - 7, 3 + i * 3.6 + 6], 0.5, T));

  // ---------- behind the desk: the long-case clock, a hanging lantern ----------
  m.push(k.decal(k.box(x0 + 4, 20, 0, 6, 8, 28, 'kraftDark'), [k.card([[x0 + 7.03, 18.2, 19], [x0 + 7.03, 21.8, 19], [x0 + 7.03, 21.8, 25], [x0 + 7.03, 18.2, 25]], 'ivory')], [k.card([[x0 + 7.06, 19.8, 21.8], [x0 + 7.06, 20.2, 21.8], [x0 + 7.06, 20.2, 24], [x0 + 7.06, 19.8, 24]], 'charcoal')]));
  m.push(k.gable(x0 + 4, 20, 28, 6.4, 8.4, 2.4, 'kraftDark', false));
  m.push(k.rod([x0 + 0.2, -38, 33], [x0 + 6, -38, 33], 0.5, T), k.rod([x0 + 6, -38, 33], [x0 + 6, -38, 30], 0.2, T));
  m.push(k.box(x0 + 6, -38, 26, 3, 3, 4, 'lamp'), k.gable(x0 + 6, -38, 30, 3.4, 3.4, 1.4, T));
  lamps.push([x0 + 6, -38, 28]);

  // ---------- the desk: a long oak counter; on it the book, the bell, a lamp, the ink ----------
  const { x: dx, y: dy, w: dw, d: dd, h: dh } = DESK, top = dh + 1.2;
  const panels = [-18, -6, 6, 18].map((y) => k.card([[dx + dw / 2 + 0.03, y - 5, 2], [dx + dw / 2 + 0.03, y + 5, 2], [dx + dw / 2 + 0.03, y + 5, dh - 2.5], [dx + dw / 2 + 0.03, y - 5, dh - 2.5]], 'kraft'));
  m.push(k.decal(k.box(dx, dy, 0, dw, dd, dh, 'kraftDark'), panels));
  m.push(k.box(dx + 0.6, dy, dh, dw + 2.4, dd + 2.4, 1.2, 'kraft'));
  const anchors = {};
  if (book) {
    // the guestbook, closed: thick, boards in dark cloth, a deep page block, brass corners, a gilt
    // title, month tabs standing out of the fore-edge, the ribbon
    const bxc = dx + 1.2, byc = dy + 3, bw = 8.6, bd = 12, ph = 3, lid = top + 0.4 + ph;
    m.push(k.box(bxc, byc, top, bw, bd, 0.4, 'loam'));
    m.push(k.box(bxc - 0.2, byc + 0.1, top + 0.4, bw - 0.6, bd - 0.5, ph, 'parchment'));
    const corners = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([sx, sy]) => {
      const cx = bxc + sx * bw / 2, cy = byc + sy * bd / 2, e = 1.6;
      return k.flat([[cx, cy], [cx - sx * e, cy], [cx, cy - sy * e]], lid + 0.46, 'gold');
    });
    m.push(k.decal(k.box(bxc, byc, lid, bw, bd, 0.45, 'loam'),
      [k.flat([[bxc - 1.3, byc - 3.4], [bxc + 1.3, byc - 3.4], [bxc + 1.3, byc + 3.4], [bxc - 1.3, byc + 3.4]], lid + 0.46, 'gold')], corners));
    // month tabs: little cards standing out of the page block on the fore-edge (toward the viewer)
    for (const [i, mat] of [[0, 'cream'], [1, 'parchment'], [2, 'cream'], [3, 'parchment']]) {
      const y = byc - bd / 2 + 1.8 + i * 2.6, x = bxc + bw / 2 - 0.3;
      m.push(k.box(x + 0.5, y, top + 0.6 + (i % 2) * 0.9, 1.1, 1.8, 1.2, mat));
    }
    m.push(k.card([[bxc + bw / 2 - 0.5, byc + 3.2, top + 0.4], [bxc + bw / 2 + 2.6, byc + 3.0, top - 0.6], [bxc + bw / 2 + 2.6, byc + 4.0, top - 0.6], [bxc + bw / 2 - 0.5, byc + 3.8, top + 0.4]], 'oxblood'));
    const tz = lid + 0.5;
    anchors.book = [[bxc - bw / 2, byc - bd / 2, tz], [bxc + bw / 2 + 1, byc - bd / 2, tz], [bxc + bw / 2 + 1, byc + bd / 2, tz], [bxc - bw / 2, byc + bd / 2, tz], [bxc + bw / 2 + 1, byc - bd / 2, top], [bxc + bw / 2 + 1, byc + bd / 2, top]];
  }
  anchors.desk = [dx, dy + 3, top];
  // the bell, on the right of the book
  const bell = [dx + 2, dy - 13];
  m.push(k.cyl(bell[0], bell[1], top, 2, 0.5, 'charcoal', 10));
  m.push(...k.ball(bell[0], bell[1], top + 0.4, 1.6, 'gold', 10, 3));
  m.push(k.cyl(bell[0], bell[1], top + 3.4, 0.3, 0.7, 'gold', 6));
  anchors.bell = [bell[0], bell[1], top + 2];
  // the lamp, on the left
  const lp = [dx - 1.5, dy + 17];
  m.push(k.cyl(lp[0], lp[1], top, 1.6, 0.5, 'gold', 8), k.rod([lp[0], lp[1], top + 0.5], [lp[0], lp[1], top + 7], 0.5, 'gold'));
  m.push(k.frustum(lp[0], lp[1], top + 6, 3.2, 1.2, 2.6, 'forest', 8));
  lamps.push([lp[0], lp[1], top + 5.6]);
  // the ink and a pen
  m.push(k.cyl(dx + 2.5, dy + 11, top, 1, 1.4, 'onyx', 7), k.rod([dx + 2.5, dy + 11, top + 1.2], [dx + 1, dy + 12.5, top + 6], 0.3, 'ivory'));

  // ---------- the front: a plant, a bench by the fire ----------
  m.push(k.cyl(x1 - 6, y1 - 8, 0, 3, 4, 'pumpkin', 9));
  m.push(...k.ball(x1 - 6, y1 - 8, 4, 4.2, 'forest', 8, 3), ...k.ball(x1 - 7.5, y1 - 6.5, 7, 3, 'moss', 7, 3));
  m.push(k.box(10, y1 - 4, 0, 16, 5, 5, 'kraftDark', 'kraft'));
  m.push(k.box(10, y1 - 1.6, 5, 16, 1, 6, 'kraftDark'));
  return { meshes: m, lamps, anchors };
}
