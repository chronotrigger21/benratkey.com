// Monoco's pop-up: monoco/06-the-lighthouse-4, approved by Ben on 2026-12-12 (the concept and its
// history: sketches/popups/monoco/, docs/popups/monoco.md). A lighthouse on its own rock at night,
// banded gold and black, its lantern lit and its beam swept over the sea; the whitewashed keeper's
// cottage with lit windows and smoke from the chimney; lamps at the head of the jetty and a boat
// come home by the light. Night-blue sky and sea, olive land, gold specks and a cream moon.
// Independence, self-hosting, a light you can trust, and the calm that comes with it.
const PAL = {
  sky: 'night', land: 'olive', lawn: null, tufts: 'moss', sea: 'night', foam: 'cream',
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
  // waves: five staggered rows on an even spacing, nudged a little, never overlapping; none under
  // the boat, the jetty or the beam's glitter
  const keepOut = [
    [BOAT.x - 48, BOAT.y - 14, BOAT.x + 48, BOAT.y + 14], // the boat's hull
    [-96, 44, -56, 130],                                   // the jetty and its posts
    [-212, 64, -136, 106],                                 // the beam's glitter
  ];
  const waves = [];
  for (let row = 0; row < 5; row++) {
    const y = 26 + row * 19, n = 5, step = 400 / n, off = row % 2 ? step / 2 : 0;
    for (let c = 0; c < n; c++) {
      const w = 26 + R() * 12, x = -200 + off + c * step + (R() - 0.5) * 14;
      if (x < -214 || x + w > 214) continue;
      if (keepOut.some(([x0, y0, x1, y1]) => x + w > x0 && x < x1 && y + 5 > y0 && y < y1)) continue;
      if (y + 5 > 112) continue;
      waves.push(lay([[x, y], [x + w * 0.5, y + 3], [x + w, y], [x + w, y + 1.6], [x + w * 0.5, y + 4.6], [x, y + 1.6]], 4.2 + waves.length * 0.02, 0.3, (row + c) % 4 === 3 ? PAL.foam : 'gold'));
    }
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
  // the stars: three kinds, each placed by best candidate (of many random tries, the one farthest
  // from everything already placed), so each kind spreads evenly and no two crowd each other
  const inSky = (x, z, r) =>
    z > r + 8 && Math.hypot(x / 202, z / 174) * 188 + r < 176 &&           // clear of the gold arch
    Math.hypot(x - MOON[0], z - MOON[1]) > 26 &&                            // clear of the moon
    !(x > -130 && x < -20 && z < 100) &&                                    // clear of the chimney's smoke
    !(Math.abs(x - 92) < 40 && z < 156) &&                                  // not behind the tower
    !(z > 50 && z < 106);                                                   // not behind the beam
  const placed = [];
  const place = (count, r, kind, mat, layer) => {
    for (let i = 0; i < count; i++) {
      let best = null, bestD = -1;
      for (let t = 0; t < 60; t++) {
        const x = (R() * 2 - 1) * 196, z = R() * 172; // sky units: the front pieces cover z 50-106 (the beam)
        if (!inSky(x, z, r)) continue;
        // distance to the nearest star, weighted so a star keeps farther from its own kind
        const d = Math.min(Infinity, ...placed.map((p) => Math.hypot(p.x - x, p.z - z) / (p.kind === kind ? 1 : 0.6)));
        if (d > bestD) { best = { x, z }; bestD = d; }
      }
      if (best) placed.push({ ...best, kind, r, mat, layer });
    }
  };
  place(6, 7, 'twinkle', 'gold', 1);
  place(9, 2.6, 'glow', 'goldLight', 2);
  place(12, 2, 'dot', 'gold', 1);
  const specks = placed.map((p) => deco(p.kind === 'twinkle' ? star(p.x, p.z, p.r) : circle(p.x, p.z, p.r, 6), p.mat, p.layer));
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
    ...[49, 93].map((z) => deco(arch(TX - 4, z, TX + 4, z + 12), 'goldLight', 2)), // inside the black bands (44-66, 88-110)
    deco(arch(TX - 5.5, 10, TX + 5.5, 21), 'charcoal'), // under the first gold band (22-44)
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
