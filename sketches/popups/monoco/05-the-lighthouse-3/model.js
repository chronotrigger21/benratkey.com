// monoco/05-the-lighthouse-3: round 2 of the lighthouse (02, Ben's ★), with his clean-ups and a
// second try at more colour: night blue. The sky turns a deep night blue (still the gold arch, gold
// specks and a cream moon), the sea a deep blue-green, the land olive green; the cottage is
// whitewashed with a charcoal roof and an oxblood door, the boat has an oxblood hull, and grey
// smoke curls from the chimney. 04 is the same scene with warm accents on black instead. The
// colours all live in PAL below.
const PAL = {
  sky: 'night', land: 'olive', lawn: null, tufts: 'moss', sea: 'harbor', foam: 'cream',
  wall: 'cream', roof: 'charcoal', roofLine: 'gold', door: 'oxblood', smoke: 'slate',
  hull: 'oxblood', sail: 'cream', jib: 'parchment', post: 'gold',
};

export default function model(k) {
  const { flat, card, deco, lay, rect, circle, arch, blob, boxParts, rng } = k;

  const at = (cx, z, s = 1) => (pts) => pts.map(([x, y]) => [cx + x * s, z + y * s]);
  const star = (cx, cz, r) => [[cx, cz + r], [cx + r * 0.28, cz + r * 0.28], [cx + r, cz], [cx + r * 0.28, cz - r * 0.28], [cx, cz - r], [cx - r * 0.28, cz - r * 0.28], [cx - r, cz], [cx - r * 0.28, cz + r * 0.28]];
  const band = ([ax, ay], [bx, by], w) => { const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; return [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]; };
  const R = rng(1977);

  // the boat sits here; waves keep clear of its hull
  const BOAT = { x: 58, y: 60, s: 1.05 };

  // ---------- the ground: the land (back), the sea (front), waves ----------
  const shore = [[-224, 250], [224, 250], [224, 150], [180, 140], [120, 146], [60, 128], [10, 120], [-40, 126], [-110, 118], [-170, 128], [-224, 122]];
  const sea = rect(-224, 12, 224, 250);
  const waves = [];
  for (let i = 0, n = 0; i < 40 && n < 15; i++) {
    const y = 24 + (i % 5) * 19 + R() * 6, x = -204 + ((i * 97) % 384) + R() * 10, w = 24 + R() * 28;
    if (x + w > BOAT.x - 50 && x < BOAT.x + 50 && y > BOAT.y - 14 && y < BOAT.y + 12) continue; // under the boat
    if (x + w > -92 && x < -60 && y > 48) continue; // under the jetty
    if (y > 108) continue;
    waves.push(lay([[x, y], [x + w * 0.5, y + 3], [x + w, y], [x + w, y + 1.6], [x + w * 0.5, y + 4.6], [x, y + 1.6]], 4.2 + n * 0.02, 0.3, n % 4 === 3 ? PAL.foam : 'gold'));
    n++;
  }
  const ground = [
    lay(rect(-228, 8, 228, 254), 0, 3, 'gold'),
    lay(sea, 3, 1, PAL.sea),
    ...waves,
    // the beam's glitter on the water
    ...[[-206, 98, 14], [-184, 92, 10], [-196, 84, 18], [-168, 100, 8], [-176, 78, 12], [-150, 88, 9], [-200, 70, 10]].map(([x, y, w]) => lay(rect(x, y, x + w, y + 1.8), 4.6, 0.3, 'goldLight')),
    // a wash of foam along the shore
    ...shore.slice(3, -1).map(([x, y], i) => lay(band([x, y - 4], [shore[i + 4][0], shore[i + 4][1] - 4], 1), 4.4, 0.3, PAL.foam)),
    lay(shore, 3, 4, PAL.land),
    // the lawn round the cottage, and tufts on the land
    ...(PAL.lawn ? [lay(blob(-112, 168, 74, 34, 5, 28).map(([x, y]) => [x, Math.max(132, y)]), 7, 0.5, PAL.lawn)] : []),
    ...[[-188, 140, 8], [-34, 138, 7], [18, 132, 6], [150, 156, 8], [196, 160, 6], [-150, 136, 5]].map(([x, y, r], i) => lay(blob(x, y, r, r * 0.6, 20 + i, 12), 7.5, 0.5, PAL.tufts)),
    // the shoreline, picked out in gold
    ...shore.slice(2, -1).map(([x, y], i) => lay(band([x, y], shore[i + 3], 1.6), 7, 0.3, 'gold')),
    // the jetty: planks out over the water from the path
    lay(rect(-86, 52, -66, 124), 7.3, 1.2, 'kraftDark'),
    ...Array.from({ length: 8 }, (_, i) => lay(rect(-86, 56 + i * 9, -66, 57 + i * 9), 8.5, 0.3, 'charcoal')),
    ...[[-89, 56], [-63, 56], [-89, 90], [-63, 90]].map(([x, y]) => lay(circle(x, y, 2.6, 8), 7.3, 2.6, 'charcoal')),
    // the path from the cottage door to the jetty
    ...[[-104, 150], [-98, 142], [-90, 135], [-82, 128]].map(([x, y]) => lay(blob(x, y, 4, 3, x, 10), 7.6, 0.4, 'parchment')),
  ];

  // ---------- the sky: an arch with gold specks and a cream moon ----------
  const MOON = [-40, 153];
  const specks = [];
  for (let i = 0; i < 30; i++) {
    const a = R() * Math.PI, rr = 30 + R() * 150;
    const x = Math.cos(a) * rr * 1.25, z = 10 + Math.sin(a) * rr * 0.92;
    const big = i % 4 === 0, r = big ? 5 + R() * 3 : 1.4 + R() * 1.4;
    if (Math.hypot(x - MOON[0], z - MOON[1]) < 24) continue;
    // clear of the gold arch: a star never touches the ring
    if (Math.hypot(x / 202, z / 174) * 188 + r > 178) continue;
    // and clear of the chimney's smoke, so the smoke reads as smoke
    if (x > -130 && x < -20 && z < 100) continue;
    specks.push(deco(big ? star(x, z, r) : circle(x, z, r, 6), i % 3 === 0 ? 'goldLight' : 'gold', 1 + (i % 2)));
  }
  const sky = [
    card(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.cos(a) * 214, Math.sin(a) * 186]; }), PAL.sky),
    deco(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.cos(a) * 206, Math.sin(a) * 178]; }).concat(Array.from({ length: 33 }, (_, i) => { const a = Math.PI - (i / 32) * Math.PI; return [Math.cos(a) * 202, Math.sin(a) * 174]; })), 'gold', 3),
    // the moon: a crescent
    deco(circle(MOON[0], MOON[1], 13, 24), 'cream', 3),
    deco(circle(MOON[0] + 7, MOON[1] + 4, 11.5, 24), PAL.sky, 4),
    ...specks,
  ];

  // ---------- the lighthouse on its rock, with its beam ----------
  const TX = 92;
  const tower = (z0, z1, w0, w1) => [[TX - w0, z0], [TX + w0, z0], [TX + w1, z1], [TX - w1, z1]];
  const W = (z) => 24 - (z / 124) * 9;
  const lighthouse = [
    card([[TX - 14, 138], [-198, 90], [-202, 138], [TX - 14, 148]], 'gold'),
    deco([[TX - 14, 141], [-150, 108], [-152, 132], [TX - 14, 145]], 'goldLight', 2),
    card([[TX + 14, 140], [200, 128], [200, 152], [TX + 14, 147]], 'gold'),
    // the rock, with moss on it
    card(blob(TX, 6, 54, 16, 7, 24).map(([x, y]) => [x, Math.max(0, y)]), 'charcoal'),
    deco(blob(TX - 18, 8, 18, 6, 9, 16).map(([x, y]) => [x, Math.max(1, y)]), 'slate', 2),
    deco(blob(TX + 30, 12, 14, 5, 13, 14).map(([x, y]) => [x, Math.max(2, y)]), PAL.tufts, 2),
    // the tower: gold and black bands
    card(tower(10, 124, 24, 15), 'onyx'),
    ...[[22, 44], [66, 88], [110, 124]].map(([a, b]) => deco(tower(a, b, W(a), W(b)), 'gold')),
    ...[34, 78].map((z) => deco(arch(TX - 4, z, TX + 4, z + 12), 'goldLight', 2)),
    deco(arch(TX - 6, 10, TX + 6, 24), 'charcoal'),
    // the gallery and the lantern room
    card(rect(TX - 24, 122, TX + 24, 128), 'charcoal'),
    deco(rect(TX - 24, 126, TX + 24, 128), 'gold'),
    ...Array.from({ length: 7 }, (_, i) => deco(rect(TX - 22 + i * 7.2, 128, TX - 21 + i * 7.2, 134), 'gold')),
    card(rect(TX - 14, 128, TX + 14, 152), 'onyx'),
    deco(rect(TX - 12, 130, TX + 12, 150), 'goldLight'),
    ...[-4, 4].map((dx) => deco(rect(TX + dx - 0.8, 130, TX + dx + 0.8, 150), 'onyx', 2)),
    card([[TX - 18, 152], [TX + 18, 152], [TX + 8, 164], [TX - 8, 164]], 'gold'),
    card(circle(TX, 166, 4, 10), 'gold'),
    card(rect(TX - 0.8, 168, TX + 0.8, 178), 'gold'),
  ];

  // ---------- the keeper's cottage: lit windows, a pitched roof, smoke from the chimney ----------
  const C = { x0: -158, x1: -60, h: 38, d: 32 };
  const windows = [-140, -78].flatMap((x) => [
    deco(rect(x - 10, 14, x + 10, 30), 'gold'),
    deco(rect(x - 8, 16, x + 8, 28), 'goldLight', 2),
    deco(rect(x - 0.8, 16, x + 0.8, 28), 'gold', 3), deco(rect(x - 8, 21.2, x + 8, 22.8), 'gold', 3),
    // a window box of flowers under each
    deco(rect(x - 11, 9, x + 11, 14), 'kraftDark'),
    ...[-8, -3, 2, 7].map((dx, j) => deco(circle(x + dx, 14.5, 2.2, 8), j % 2 ? 'ginger' : 'oxblood', 2)),
  ]);
  const cottageFront = [
    deco(rect(-158, 0, -60, 4), 'onyx'),
    ...windows,
    deco(arch(-118, 0, -100, 30), 'gold'),
    deco(arch(-116, 0, -102, 28), PAL.door, 2),
    deco(circle(-104, 13, 1.4, 8), 'goldLight', 3),
    deco(circle(-109, 36, 2.4, 10), 'goldLight'),
  ];
  const roof = [
    card([[-166, 0], [-52, 0], [-80, 30], [-138, 30]], PAL.roof),
    deco([[-166, 0], [-52, 0], [-54, 3], [-164, 3]], PAL.roofLine),
    ...[9, 18].map((z) => deco([[-166 + z * 0.93, z], [-52 - z * 0.93, z], [-52 - (z + 1.2) * 0.93, z + 1.2], [-166 + (z + 1.2) * 0.93, z + 1.2]], 'onyx')),
    card(rect(-82, 18, -72, 40), 'onyx'),
    deco(rect(-83, 38, -71, 41), 'gold'),
    // smoke: soft puffs drifting up and to the left
    card(blob(-78, 48, 5, 4, 41, 14), PAL.smoke),
    deco(blob(-83, 57, 7, 5, 42, 16), PAL.smoke, 1),
    deco(blob(-91, 67, 9, 6, 43, 16), PAL.smoke, 2),
    deco(blob(-102, 77, 10, 6.5, 44, 18), PAL.smoke, 3),
  ];
  const cottage = {
    kind: 'box', y: 172, ...C,
    ...boxParts({ ...C, wall: PAL.wall, topMat: 'charcoal', front: cottageFront }),
    onTop: [{ y: 18, meshes: roof, cls: 'k' }],
  };

  // ---------- two lamps at the head of the jetty, and the boat ----------
  const lamp = (x) => [
    card(rect(x - 1.4, 0, x + 1.4, 30), PAL.post),
    card(rect(x - 4, 0, x + 4, 3), PAL.post),
    card([[x - 7, 28], [x + 7, 28], [x + 6, 42], [x - 6, 42]], 'onyx'),
    deco(rect(x - 5, 30, x + 5, 40), 'goldLight'),
    deco(rect(x - 0.6, 30, x + 0.6, 40), 'onyx', 2),
    card([[x - 9, 42], [x + 9, 42], [x, 49]], PAL.post),
  ];
  const B = at(BOAT.x, 0, BOAT.s);
  const boat = [
    card(B([[-38, 8], [38, 8], [30, 0], [-30, 0]]), PAL.hull),
    deco(B([[-37, 6], [37, 6], [36.4, 7.2], [-36.4, 7.2]]), 'gold'),
    card(B(rect(-1, 8, 1, 50)), 'charcoal'),
    card(B([[2, 12], [28, 12], [2, 48]]), PAL.sail),
    card(B([[-2, 14], [-22, 14], [-2, 40]]), PAL.jib),
    card(B([[1, 50], [11, 47], [1, 44]]), 'gold'),
  ];

  return {
    groundZ: 7,
    ground,
    groundTop: shore,
    pieces: [
      flat(0, 248, sky, 'k'),
      flat(0, 206, lighthouse, 'acc'),
      cottage,
      flat(0, 130, [...lamp(-94), ...lamp(-58)], 'acc'),
      flat(0, BOAT.y, boat, 'acc'),
    ],
  };
}
