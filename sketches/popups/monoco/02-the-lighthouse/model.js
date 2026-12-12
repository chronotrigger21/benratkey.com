// monoco/02-the-lighthouse: Monoco as the light you keep yourself. A lighthouse on its own rock at
// night, gold on black: the tower striped gold and black, its lantern lit and its beam swept out
// over the sea; the keeper's cottage beside it with its windows lit (whoever keeps the light
// runs it: self-hosted); a lamplit path down to the jetty, and a small boat that came home by the
// light. The sky behind carries the gold specks of Monoco's icon and a cream moon. Independence,
// a light you can trust, and the calm that comes with it.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, arch, blob, boxParts, rng } = k;

  const at = (cx, z, s = 1) => (pts) => pts.map(([x, y]) => [cx + x * s, z + y * s]);
  const star = (cx, cz, r) => [[cx, cz + r], [cx + r * 0.28, cz + r * 0.28], [cx + r, cz], [cx + r * 0.28, cz - r * 0.28], [cx, cz - r], [cx - r * 0.28, cz - r * 0.28], [cx - r, cz], [cx - r * 0.28, cz + r * 0.28]];
  const R = rng(1977);

  // ---------- the ground: the rock (back), the sea (front), gold wave lines ----------
  const shore = [[-224, 250], [224, 250], [224, 150], [180, 140], [120, 146], [60, 128], [10, 120], [-40, 126], [-110, 118], [-170, 128], [-224, 122]];
  const sea = rect(-224, 12, 224, 250);
  const waves = [];
  for (let i = 0; i < 14; i++) {
    const y = 26 + (i % 5) * 20 + R() * 6, x = -200 + ((i * 97) % 380) + R() * 10, w = 26 + R() * 30;
    waves.push(lay([[x, y], [x + w * 0.5, y + 3], [x + w, y], [x + w, y + 1.6], [x + w * 0.5, y + 4.6], [x, y + 1.6]], 4.2 + i * 0.02, 0.3, 'gold'));
  }
  const ground = [
    lay(rect(-228, 8, 228, 254), 0, 3, 'gold'),
    lay(sea, 3, 1, 'slate'),
    ...waves,
    // the beam's glitter on the water
    ...[[-206, 98, 14], [-184, 92, 10], [-196, 84, 18], [-168, 100, 8], [-176, 78, 12], [-150, 88, 9], [-200, 70, 10]].map(([x, y, w]) => lay(rect(x, y, x + w, y + 1.8), 4.6, 0.3, 'goldLight')),
    lay(shore, 3, 4, 'onyx'),
    // the shoreline, picked out in gold
    ...shore.slice(2, -1).map(([x, y], i) => {
      const [bx, by] = shore[i + 3];
      const l = Math.hypot(bx - x, by - y), nx = (-(by - y) / l) * 1.6, ny = ((bx - x) / l) * 1.6;
      return lay([[x - nx, y - ny], [bx - nx, by - ny], [bx + nx, by + ny], [x + nx, y + ny]], 7, 0.3, 'gold');
    }),
    // the jetty: planks out over the water from the path
    lay(rect(-86, 52, -66, 124), 7.3, 1.2, 'kraftDark'),
    ...Array.from({ length: 8 }, (_, i) => lay(rect(-86, 56 + i * 9, -66, 57 + i * 9), 8.5, 0.3, 'charcoal')),
    ...[[-89, 56], [-63, 56], [-89, 90], [-63, 90]].map(([x, y]) => lay(circle(x, y, 2.6, 8), 7.3, 2.6, 'charcoal')),
    // the path from the cottage door to the jetty, in gold specks
    ...[[-90, 138], [-84, 130], [-78, 126]].map(([x, y]) => lay(circle(x, y, 2.6, 8), 7.3, 0.4, 'gold')),
  ];

  // ---------- the sky: an onyx arch with gold specks and a cream moon ----------
  const specks = [];
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI, rr = 30 + R() * 150;
    const x = Math.cos(a) * rr * 1.25, z = 10 + Math.sin(a) * rr * 0.92;
    if (Math.hypot(x + 40, z - 162) < 24) continue;
    specks.push(deco(i % 4 === 0 ? star(x, z, 5 + R() * 3) : circle(x, z, 1.4 + R() * 1.4, 6), i % 3 === 0 ? 'goldLight' : 'gold', 1 + (i % 2)));
  }
  const sky = [
    card(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.cos(a) * 214, Math.sin(a) * 186]; }), 'onyx'),
    deco(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.cos(a) * 206, Math.sin(a) * 178]; }).concat(Array.from({ length: 33 }, (_, i) => { const a = Math.PI - (i / 32) * Math.PI; return [Math.cos(a) * 202, Math.sin(a) * 174]; })), 'gold', 3),
    // the moon: a crescent
    deco(circle(-40, 162, 13, 24), 'cream', 3),
    deco(circle(-33, 166, 11.5, 24), 'onyx', 4),
    ...specks,
  ];

  // ---------- the lighthouse on its rock, with its beam ----------
  const TX = 92;
  const tower = (z0, z1, w0, w1) => [[TX - w0, z0], [TX + w0, z0], [TX + w1, z1], [TX - w1, z1]];
  const W = (z) => 24 - (z / 124) * 9;
  const lighthouse = [
    // the beam, swept out to the left over the sea, and a short one to the right
    card([[TX - 14, 138], [-198, 90], [-202, 138], [TX - 14, 148]], 'gold'),
    deco([[TX - 14, 141], [-150, 108], [-152, 132], [TX - 14, 145]], 'goldLight', 2),
    card([[TX + 14, 140], [200, 128], [200, 152], [TX + 14, 147]], 'gold'),
    // the rock
    card(blob(TX, 6, 54, 16, 7, 24).map(([x, y]) => [x, Math.max(0, y)]), 'charcoal'),
    deco(blob(TX - 18, 8, 18, 6, 9, 16).map(([x, y]) => [x, Math.max(1, y)]), 'slate', 2),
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

  // ---------- the keeper's cottage: lit windows, a pitched roof, a chimney ----------
  const C = { x0: -158, x1: -60, h: 38, d: 32 };
  const windows = [-140, -78].flatMap((x) => [
    deco(rect(x - 10, 14, x + 10, 30), 'gold'),
    deco(rect(x - 8, 16, x + 8, 28), 'goldLight', 2),
    deco(rect(x - 0.8, 16, x + 0.8, 28), 'gold', 3), deco(rect(x - 8, 21.2, x + 8, 22.8), 'gold', 3),
  ]);
  const cottageFront = [
    deco(rect(-158, 0, -60, 4), 'charcoal'),
    ...windows,
    deco(arch(-118, 0, -100, 30), 'gold'),
    deco(arch(-116, 0, -102, 28), 'oxblood', 2),
    deco(circle(-104, 13, 1.4, 8), 'goldLight', 3),
    deco(circle(-109, 36, 2.4, 10), 'goldLight'),
  ];
  const roof = [
    card([[-166, 0], [-52, 0], [-80, 30], [-138, 30]], 'charcoal'),
    deco([[-166, 0], [-52, 0], [-54, 3], [-164, 3]], 'gold'),
    ...[9, 18].map((z) => deco([[-166 + z * 0.93, z], [-52 - z * 0.93, z], [-52 - (z + 1.2) * 0.93, z + 1.2], [-166 + (z + 1.2) * 0.93, z + 1.2]], 'onyx')),
    card(rect(-82, 18, -72, 40), 'onyx'),
    deco(rect(-83, 38, -71, 41), 'gold'),
  ];
  const cottage = {
    kind: 'box', y: 172, ...C,
    ...boxParts({ ...C, wall: 'onyx', topMat: 'charcoal', front: cottageFront }),
    onTop: [{ y: 18, meshes: roof, cls: 'k' }],
  };

  // ---------- lamps along the path, and the boat ----------
  const lamp = (x) => [
    card(rect(x - 1, 0, x + 1, 26), 'charcoal'),
    card([[x - 5, 24], [x + 5, 24], [x + 4, 34], [x - 4, 34]], 'onyx'),
    deco(rect(x - 3, 26, x + 3, 32), 'goldLight'),
    card([[x - 6, 34], [x + 6, 34], [x, 39]], 'gold'),
  ];
  const B = at(28, 0, 1.15);
  const boat = [
    card(B([[-38, 8], [38, 8], [30, 0], [-30, 0]]), 'onyx'),
    deco(B([[-37, 6], [37, 6], [36.4, 7.2], [-36.4, 7.2]]), 'gold'),
    card(B(rect(-1, 8, 1, 50)), 'charcoal'),
    card(B([[2, 12], [28, 12], [2, 48]]), 'cream'),
    card(B([[-2, 14], [-22, 14], [-2, 40]]), 'parchment'),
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
      flat(0, 132, [...lamp(-96), ...lamp(-60)], 'acc'),
      flat(0, 74, boat, 'acc'),
    ],
  };
}
