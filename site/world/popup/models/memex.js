// Memex's pop-up: memex/06-the-reading-room-2, approved by Ben on 2026-12-11 (the concept and its
// history: sketches/popups/memex/, docs/popups/memex.md). The rug is moss
// with its cream stripe. The four media stand apart from the cabinet: the cabinet moves back and
// gets shallower, the book and the controller come forward, and every plinth is a little taller.
// The globe and the gauge are gone; the banker's lamp moves to the gauge's place on the left.
// Otherwise as 04: a reading room at sunrise, the arched window between two bookshelves, the
// catalogue cabinet with its drawers colour-coded by medium and a tray of index cards on top, the
// easel (a streak grid, one bar per medium) at the back.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, arch, boxParts, rng } = k;

  const roundRect = (x0, z0, x1, z1, r, n = 5) => {
    const pts = [];
    const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI);
    return pts;
  };
  /** Places a shape drawn at unit size around (0, 0): centred on cx, standing on z, scaled by s. */
  const at = (cx, z, s) => (pts) => pts.map(([x, y]) => [cx + x * s, z + y * s]);
  const MEDIUM = { books: 'oxblood', film: 'forest', tv: 'slate', games: 'ginger' };

  // ---------- the floor: boards and an oxblood rug ----------
  const floor = rect(-222, 15, 222, 245);
  const ground = [
    lay(rect(-226, 11, 226, 249), 0, 3, 'kraftDark'),
    lay(floor, 3, 2, 'kraft'),
    ...Array.from({ length: 9 }, (_, i) => lay(rect(-222, 38 + i * 24, 222, 38.8 + i * 24), 5, 0.3, 'kraftDark')),
    lay(rect(-200, 52, 200, 214), 5.3, 1, 'moss'),
    lay(rect(-190, 60, 190, 206), 6.3, 0.5, 'cream'),
    lay(rect(-184, 65, 184, 201), 6.8, 0.5, 'moss'),
    // index cards dropped on the rug
    ...[[-10, 40, -0.2], [12, 30, 0.3]].map(([x, y, a], i) => {
      const c = Math.cos(a), s = Math.sin(a);
      return lay(rect(-11, -7, 11, 7).map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]), 5.4 + i * 0.1, 0.5, 'parchment');
    }),
  ];

  // ---------- the back wall: the arched window between two bookshelves ----------
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.1 + 0.8 * (i / 8)), r0 = 32, r1 = 96, s = 0.07;
    return deco([[Math.cos(a - s) * r0, 70 + Math.sin(a - s) * r0], [Math.cos(a + s) * r0, 70 + Math.sin(a + s) * r0], [Math.cos(a) * r1, 70 + Math.sin(a) * r1]], 'lamp', 3);
  });
  const windowWall = [
    card(arch(-92, 0, 92, 206, 14), 'parchment'),
    deco(arch(-62, 30, 62, 188, 12), 'charcoal'),
    deco(arch(-56, 36, 56, 182, 12), 'cream', 2),
    ...rays,
    deco(circle(0, 70, 26, 18), 'lamp', 3),
    deco([[-56, 36], [56, 36], [56, 62], [30, 72], [4, 64], [-24, 74], [-56, 60]], 'meadow', 4),
    deco(rect(-1.5, 36, 1.5, 182), 'charcoal', 5), deco(rect(-56, 108, 56, 111), 'charcoal', 5),
    deco(rect(-86, 0, -70, 190), 'cream'), deco(rect(70, 0, 86, 190), 'cream'),
    deco(rect(-90, 184, -66, 192), 'kraft', 2), deco(rect(66, 184, 90, 192), 'kraft', 2),
    deco(rect(-90, 0, -66, 8), 'kraft', 2), deco(rect(66, 0, 90, 8), 'kraft', 2),
  ];
  const SPINES = ['oxblood', 'forest', 'slate', 'ginger', 'cream', 'parchment', 'kraft'];
  const shelf = (x0, x1, seed) => {
    const R = rng(seed), out = [card(rect(x0, 0, x1, 164), 'kraftDark'), deco(rect(x0 - 3, 158, x1 + 3, 166), 'charcoal')];
    for (let r = 0; r < 5; r++) {
      const z = 8 + r * 30;
      out.push(deco(rect(x0 + 4, z - 3, x1 - 4, z), 'kraft'));
      for (let x = x0 + 6; x < x1 - 10;) {
        const w = 4 + Math.floor(R() * 4), h = 17 + Math.floor(R() * 8);
        if (R() < 0.12) { x += 5; continue; }
        out.push(deco(rect(x, z, x + w, z + h), SPINES[Math.floor(R() * SPINES.length)], 2));
        x += w + 0.8;
      }
    }
    return out;
  };

  // ---------- the media, at unit size: each stands on (0, 0) ----------
  const book = (P) => [
    card(P([[-24, 0], [0, 4], [24, 0], [24, 26], [0, 30], [-24, 26]]), 'oxblood'),
    deco(P([[-21, 3], [-1, 7], [-1, 27], [-21, 23]]), 'parchment'),
    deco(P([[1, 7], [21, 3], [21, 23], [1, 27]]), 'parchment'),
    ...[0, 1, 2, 3].map((i) => deco(P([[-18, 9 + i * 4], [-4, 12 + i * 4], [-4, 12.8 + i * 4], [-18, 9.8 + i * 4]]), 'kraftDark', 2)),
    ...[0, 1, 2, 3].map((i) => deco(P([[4, 12 + i * 4], [18, 9 + i * 4], [18, 9.8 + i * 4], [4, 12.8 + i * 4]]), 'kraftDark', 2)),
    deco(P([[10, 29], [13, 28.4], [13, 18], [11.5, 20], [10, 18]]), 'ginger', 3), // a ribbon marker
  ];
  const reel = (P) => [
    card(P(rect(-5, 0, 5, 6)), 'charcoal'),
    card(P(circle(0, 28, 25, 28)), 'charcoal'),
    deco(P(circle(0, 28, 21, 24)), 'slate'),
    ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return deco(P(circle(Math.cos(a) * 12, 28 + Math.sin(a) * 12, 5, 12)), 'forest', 2); }),
    deco(P(circle(0, 28, 3.5, 10)), 'cream', 2),
  ];
  const tv = (P) => [
    card(P([[-26, 0], [-22, 0], [-20, 8], [20, 8], [22, 0], [26, 0], [26, 10], [24, 46], [-24, 46], [-26, 10]]), 'pup'),
    deco(P(roundRect(-20, 13, 8, 41, 5)), 'charcoal'), deco(P(roundRect(-17, 16, 5, 38, 4)), 'slate', 2),
    deco(P([[-15, 34], [-9, 36], [-15, 24]]), 'cream', 3),
    deco(P(circle(16, 34, 2.8, 8)), 'cream'), deco(P(circle(16, 25, 2.8, 8)), 'cream'), deco(P(rect(12, 14, 20, 18)), 'charcoal'),
    card(P([[-2, 46], [1, 46], [-12, 64], [-14, 63]]), 'charcoal'),
    card(P([[-1, 46], [2, 46], [14, 62], [12, 64]]), 'charcoal'),
  ];
  const pad = (P) => [
    card(P(rect(-4, 0, 4, 5)), 'charcoal'),
    card(P(roundRect(-26, 4, 26, 32, 12)), 'charcoal'),
    deco(P(rect(-17, 16, -5, 20)), 'slate'), deco(P(rect(-13, 12, -9, 24)), 'slate'),
    deco(P(circle(10, 21, 3.4, 10)), 'ginger'), deco(P(circle(17, 15, 3.4, 10)), 'lamp'),
  ];
  /** A plinth `w` wide and `h` tall, banded in its medium's colour, with the medium on top. */
  const plinth = (cx, w, h, kind, thing, s) => [
    card([[cx - w / 2 - 6, 0], [cx + w / 2 + 6, 0], [cx + w / 2 + 6, 8], [cx + w / 2, 8], [cx + w / 2, h - 8], [cx + w / 2 + 6, h - 8], [cx + w / 2 + 6, h], [cx - w / 2 - 6, h], [cx - w / 2 - 6, h - 8], [cx - w / 2, h - 8], [cx - w / 2, 8], [cx - w / 2 - 6, 8]], 'parchment'),
    deco(rect(cx - w / 2, h - 17, cx + w / 2, h - 10), MEDIUM[kind]),
    ...[-0.3, 0, 0.3].map((f) => deco(rect(cx + f * w - 1.2, 12, cx + f * w + 1.2, h - 20), 'cream')),
    deco(rect(cx - w / 2 - 6, h - 8, cx + w / 2 + 6, h - 6), 'kraft'), deco(rect(cx - w / 2 - 6, 6, cx + w / 2 + 6, 8), 'kraft'),
    ...thing(at(cx, h, s)),
  ];

  // ---------- the catalogue cabinet ----------
  const ORDER = ['film', 'books', 'games', 'tv']; // the drawers follow the plinths, left to right
  const CAB = { x0: -110, x1: 110, h: 66, d: 30 };
  const drawers = ORDER.flatMap((kind, col) => {
    const x0 = -104 + col * 53, x1 = x0 + 49, cx = (x0 + x1) / 2;
    return [0, 1, 2].flatMap((row) => {
      const z0 = 8 + row * 18, z1 = z0 + 15;
      return [deco(rect(x0, z0, x1, z1), MEDIUM[kind]), deco(rect(cx - 11, z1 - 7, cx + 11, z1 - 2.5), 'cream', 2), deco(circle(cx, z0 + 4, 2.4, 10), 'lamp', 2)];
    });
  });
  const tray = [
    card(rect(-92, 0, 92, 8), 'kraftDark'),
    ...Array.from({ length: 6 }, (_, i) => {
      const x0 = -88 + i * 30, x1 = x0 + 26, tx = x0 + 3 + (i % 3) * 7, top = 28 + (i % 2) * 3;
      return [
        card([[x0, 8], [x1, 8], [x1, top], [tx + 10, top], [tx + 10, top + 6], [tx, top + 6], [tx, top], [x0, top]], 'parchment'),
        deco(rect(tx, top, tx + 10, top + 6), MEDIUM[ORDER[i % 4]]),
        ...[0, 1, 2].map((j) => deco(rect(x0 + 3, 13 + j * 5, x1 - 3 - ((i + j) % 3) * 4, 13.8 + j * 5), 'kraftDark')),
      ];
    }).flat(),
  ];
  // the banker's lamp, on the left
  const onDesk = [
    card([[-88, 0], [-52, 0], [-56, 5], [-84, 5]], 'charcoal'),
    card(rect(-72, 5, -68, 34), 'lamp'),
    card([[-94, 34], [-46, 34], [-52, 48], [-88, 48]], 'forest'),
    deco(rect(-92, 34, -48, 36), 'lamp'),
  ];
  const cabinet = {
    kind: 'box', y: 190, ...CAB,
    ...boxParts({ ...CAB, wall: 'kraft', topMat: 'kraftDark', front: [deco(rect(-110, 0, 110, 5), 'kraftDark'), deco(rect(-110, 61, 110, 66), 'kraftDark'), ...drawers] }),
    onTop: [{ y: 6, meshes: tray, cls: 'acc' }, { y: 22, meshes: onDesk, cls: 'acc' }],
  };

  // ---------- the easel, at the back ----------
  const HEAT = [[0, 1, 2, 1, 0, 3], [1, 2, 3, 2, 1, 2], [2, 3, 1, 3, 2, 3], [1, 0, 2, 3, 3, 2], [3, 2, 3, 2, 1, 3]];
  const SHADE = ['sand', 'meadow', 'moss', 'forest'];
  const easel = (cx) => [
    // tall legs lift the board clear of the TV in front
    card([[cx - 38, 0], [cx - 32, 0], [cx - 20, 40], [cx - 26, 40]], 'kraft'),
    card([[cx + 32, 0], [cx + 38, 0], [cx + 26, 40], [cx + 20, 40]], 'kraft'),
    card(rect(cx - 40, 38, cx + 40, 42), 'kraftDark'),
    card(rect(cx - 36, 42, cx + 36, 94), 'parchment'),
    deco(rect(cx - 31, 86, cx + 31, 89), 'slate'),
    ...HEAT.flatMap((row, r) => row.map((v, c) => deco(rect(cx - 31 + c * 6.5, 78 - r * 6.5, cx - 26 + c * 6.5, 83 - r * 6.5), SHADE[v]))),
    deco(rect(cx + 8, 47, cx + 32, 48), 'charcoal'),
    ...ORDER.map((kind, i) => deco(rect(cx + 9 + i * 5.6, 48, cx + 13 + i * 5.6, 48 + [26, 32, 14, 20][i]), MEDIUM[kind], 2)),
  ];

  return {
    groundZ: 5,
    ground,
    groundTop: floor,
    pieces: [
      flat(0, 238, windowWall, 'k'),
      flat(0, 228, [...shelf(-216, -104, 11), ...shelf(104, 216, 29)]),
      flat(0, 224, easel(158), 'acc'),
      cabinet,
      flat(0, 134, plinth(-170, 54, 52, 'film', reel, 1.5), 't'),
      flat(0, 134, plinth(170, 56, 48, 'tv', tv, 1.35), 't'),
      flat(0, 98, plinth(-62, 60, 46, 'books', book, 1.65), 'acc'),
      flat(0, 98, plinth(62, 60, 46, 'games', pad, 1.55), 'acc'),
    ],
  };
}
