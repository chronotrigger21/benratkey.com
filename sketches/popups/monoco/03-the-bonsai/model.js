// monoco/03-the-bonsai: Monoco as something grown and shaped by hand over months, to fit one
// person. A bonsai on a black lacquer stand, gold leaf on a twisting trunk, before a folding screen
// (gold mountains, a gold moon, on black). In front, a row of four pots shows the same tree at four
// stages, from a single sprout to a shaped little tree: growth and evolution, one version after
// another. On the floor, the tools that did the shaping (shears, wire, a rake) on a cloth, and a
// raked gravel garden for the calm. Customization, patience, and a thing that keeps evolving.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, blob, boxParts } = k;

  const at = (cx, z, s = 1) => (pts) => pts.map(([x, y]) => [cx + x * s, z + y * s]);
  // a limb: a path of points with a width tapering from w0 to w1, as one outline
  const limb = (path, w0, w1) => {
    const L = [], Rt = [];
    path.forEach(([x, y], i) => {
      const [ax, ay] = path[Math.max(0, i - 1)], [bx, by] = path[Math.min(path.length - 1, i + 1)];
      const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
      const w = (w0 + (w1 - w0) * (i / (path.length - 1))) / 2;
      L.push([x + nx * w, y + ny * w]); Rt.push([x - nx * w, y - ny * w]);
    });
    return [...Rt, ...L.reverse()];
  };
  const ring = (cx, cy, r0, r1, n = 20) => [...circle(cx, cy, r1, n), ...circle(cx, cy, r1, n).slice(0, 1), ...circle(cx, cy, r0, n).slice(0, 1), ...circle(cx, cy, r0, n).reverse()];

  // ---------- the floor: black, a gold border, a raked gravel garden, the tool cloth ----------
  const floor = rect(-222, 15, 222, 245);
  const arcs = [];
  [8, 13, 18].forEach((r, i) => {
    const n = 22, pts = [];
    for (let j = 0; j <= n; j++) { const a = Math.PI * 0.05 + (j / n) * Math.PI * 1.9; pts.push([-150 + Math.cos(a) * r, 52 + Math.sin(a) * r * 0.8]); }
    for (let j = n; j >= 0; j--) { const a = Math.PI * 0.05 + (j / n) * Math.PI * 1.9; pts.push([-150 + Math.cos(a) * (r + 1.4), 52 + Math.sin(a) * (r + 1.4) * 0.8]); }
    arcs.push(lay(pts, 7.2 + i * 0.05, 0.3, 'gold'));
  });
  const ground = [
    lay(rect(-226, 11, 226, 249), 0, 3, 'gold'),
    lay(floor, 3, 2, 'onyx'),
    lay(rect(-212, 24, 212, 236), 5, 0.3, 'gold'),
    lay(rect(-209, 27, 209, 233), 5.3, 0.3, 'onyx'),
    // the gravel garden: a cream bed, raked lines, one stone
    lay(rect(-204, 30, -96, 76), 5.6, 1.4, 'parchment'),
    ...[34, 40, 66, 71].map((y, i) => lay(rect(-200, y, -100, y + 1.2), 7 + i * 0.01, 0.3, 'gold')),
    ...arcs,
    lay(blob(-150, 52, 9, 7, 3, 16), 7, 5, 'charcoal'),
    lay(blob(-153, 54, 4, 3, 5, 10), 12, 0.4, 'slate'),
    // the tool cloth: shears, a coil of wire, a little rake
    lay(rect(60, 28, 192, 74), 5.6, 0.6, 'oxblood'),
    lay(rect(64, 32, 188, 33), 6.2, 0.2, 'gold'), lay(rect(64, 69, 188, 70), 6.2, 0.2, 'gold'),
    lay([[78, 44], [112, 52], [112, 55], [80, 48]], 6.4, 0.6, 'gold'),
    lay([[78, 58], [112, 52], [112, 55], [80, 61]], 6.5, 0.6, 'gold'),
    lay(ring(72, 43, 4, 6.4), 6.4, 0.6, 'gold'), lay(ring(72, 60, 4, 6.4), 6.5, 0.6, 'gold'),
    ...[13, 11, 9].map((r, i) => lay(ring(140, 51, r - 1.4, r, 22), 6.4 + i * 0.1, 0.6, 'gold')),
    lay(rect(160, 49.5, 184, 51.5), 6.4, 0.6, 'kraftDark'),
    lay(rect(158, 42, 161, 60), 6.5, 0.6, 'gold'),
    ...[44, 48, 52, 56].map((y) => lay(rect(154, y, 158, y + 1.2), 6.6, 0.4, 'gold')),
  ];

  // ---------- the folding screen: four panels, gold mountains and a moon ----------
  const panels = [-150, -50, 50, 150];
  const ridge = (x) => 40 + 34 * Math.sin(x / 46 + 1) + 22 * Math.sin(x / 19);
  const screen = [];
  panels.forEach((cx, i) => {
    screen.push(card(rect(cx - 48, 0, cx + 48, 150), 'onyx'));
    screen.push(deco(rect(cx - 48, 0, cx + 48, 4), 'gold'), deco(rect(cx - 48, 146, cx + 48, 150), 'gold'));
    screen.push(deco(rect(cx - 48, 4, cx - 45, 146), 'gold'), deco(rect(cx + 45, 4, cx + 48, 146), 'gold'));
    // the mountain line across the panels, two ranges
    const top = [], top2 = [];
    for (let j = 0; j <= 12; j++) { const x = cx - 45 + (j / 12) * 90; top.push([x, ridge(x)]); top2.push([x, ridge(x * 1.7 + 60) * 0.6 + 6]); }
    screen.push(deco([[cx - 45, 4], [cx + 45, 4], ...top.slice().reverse()], 'charcoal', 1));
    screen.push(deco(top.flatMap(([x, y], j) => (j === 0 ? [] : [])).concat([...top, ...top.slice().reverse().map(([x, y]) => [x, y - 2.4])]), 'gold', 2));
    screen.push(deco([[cx - 45, 4], [cx + 45, 4], ...top2.slice().reverse()], 'onyx', 3));
    screen.push(deco([...top2, ...top2.slice().reverse().map(([x, y]) => [x, y - 2])], 'goldLight', 4));
    if (i === 2) { screen.push(deco(circle(cx + 12, 112, 18, 26), 'gold', 2), deco(circle(cx + 12, 112, 15, 26), 'goldLight', 3)); }
    if (i === 0) [[-170, 120], [-140, 132], [-126, 106]].forEach(([x, y]) => screen.push(deco(circle(x, y, 1.6, 6), 'gold', 2)));
  });
  // the gaps between panels read as hinges
  [-100, 0, 100].forEach((x) => screen.push(deco(rect(x - 1.5, 4, x + 1.5, 146), 'charcoal', 5)));

  // ---------- the stand and the bonsai ----------
  const S = { x0: -86, x1: 86, h: 30, d: 40 };
  const standFront = [
    deco(rect(-86, 0, -74, 30), 'gold'), deco(rect(74, 0, 86, 30), 'gold'),
    deco(rect(-86, 26, 86, 30), 'gold'),
    deco([[-74, 8], [74, 8], [64, 18], [-64, 18]], 'charcoal'),
    deco([[-60, 11], [60, 11], [54, 15], [-54, 15]], 'gold', 2),
  ];
  const tree = (P, stage) => {
    const parts = [];
    const pot = [card(P([[-30, 0], [30, 0], [36, 12], [-36, 12]]), 'onyx'), deco(P(rect(-36, 9, 36, 12)), 'gold'), deco(P(blob(0, 13, 30, 3, 4, 14)), 'moss')];
    parts.push(...pot);
    if (stage === 0) {
      parts.push(card(P(limb([[0, 12], [2, 22], [-1, 30]], 3, 2)), 'kraftDark'), card(P(blob(-5, 31, 6, 3, 2, 12)), 'gold'), card(P(blob(5, 33, 6, 3, 3, 12)), 'gold'));
      return parts;
    }
    const trunks = [
      null,
      [[0, 12], [-6, 26], [4, 40], [0, 50]],
      [[0, 12], [-8, 26], [6, 42], [-4, 58], [4, 70]],
      [[0, 12], [-10, 28], [7, 46], [-5, 64], [9, 82], [2, 98]],
    ][stage];
    const branches = [
      null,
      [[[-6, 26], [-26, 34]]],
      [[[-8, 26], [-36, 36]], [[6, 42], [32, 52]]],
      [[[-10, 28], [-44, 40]], [[7, 46], [40, 60]], [[-5, 64], [-32, 80]]],
    ][stage];
    const pads = [
      null,
      [[-28, 36, 16, 7], [2, 52, 18, 8]],
      [[-38, 40, 20, 8], [34, 56, 19, 8], [4, 72, 22, 10]],
      [[-46, 44, 24, 10], [42, 64, 23, 10], [-34, 84, 21, 9], [4, 102, 26, 12]],
    ][stage];
    parts.push(card(P(limb(trunks, 6 + stage * 4, 3)), 'kraftDark'));
    branches.forEach((b) => parts.push(card(P(limb(b, 4 + stage, 2)), 'kraftDark')));
    pads.forEach(([x, y, rx, ry], i) => {
      parts.push(card(P(blob(x, y, rx, ry, 11 + i * 3 + stage, 22)), 'gold'));
      parts.push(deco(P(blob(x - rx * 0.15, y + ry * 0.25, rx * 0.6, ry * 0.45, 31 + i, 16)), 'goldLight'));
    });
    if (stage === 3) {
      parts.push(deco(P(limb([[-4, 22], [-8, 34], [-2, 46]], 2, 1)), 'gold'));
      // the wire wrapped round a branch, and a cream tag hung from it
      [-18, -24, -30].forEach((x) => parts.push(deco(P(rect(x, 29 + (x + 18) * -0.3, x + 1.2, 37 + (x + 18) * -0.3)), 'gold', 2)));
      parts.push(card(P(rect(30.6, 48, 31.4, 58)), 'gold'), card(P([[26, 38], [36, 38], [36, 48], [31, 50], [26, 48]]), 'cream'));
      parts.push(deco(P(rect(28, 44, 34, 45)), 'charcoal'), deco(P(rect(28, 41, 32, 42)), 'charcoal'));
    }
    return parts;
  };
  const stand = {
    kind: 'box', y: 186, ...S,
    ...boxParts({ ...S, wall: 'onyx', topMat: 'onyx', front: standFront }),
    onTop: [{ y: 20, meshes: tree(at(0, 0, 1.36), 3), cls: 'acc' }],
  };

  // ---------- the growth row: four pots, four stages ----------
  const row = [
    card(rect(-196, 0, 196, 5), 'onyx'),
    deco(rect(-196, 3, 196, 5), 'gold'),
    ...[0, 1, 2, 3].flatMap((st) => tree(at(-150 + st * 100, 5, 0.4 + st * 0.1), st)),
    // a gold tick under each, one more each time: version one, two, three, four
    ...[0, 1, 2, 3].flatMap((st) => Array.from({ length: st + 1 }, (_, j) => deco(rect(-150 + st * 100 - st * 3 + j * 6 - 1.2, 0.6, -150 + st * 100 - st * 3 + j * 6 + 1.2, 2.6), 'goldLight', 2))),
  ];

  return {
    groundZ: 5,
    ground,
    groundTop: floor,
    pieces: [
      flat(0, 244, screen, 'k'),
      stand,
      flat(0, 104, row, 'acc'),
    ],
  };
}
