// memex/03-the-catalogue: Memex as the library's card catalogue, the system rather than the
// machine. A wooden catalogue cabinet, its drawers colour-coded by medium (books, film, TV,
// games), with a tray of index cards and a rotary file on top and a banker's lamp. Behind it, the
// app icon as a lit sign: a double strand twisting across ruled lines. The four media stand on
// classical plinths like museum pieces. In front: a gauge, an easel with a streak grid and a bar
// chart (the history and the stats), and an open ledger lying on the floor.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, blob, inset, boxParts } = k;

  const roundRect = (x0, z0, x1, z1, r, n = 5) => {
    const pts = [];
    const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI);
    return pts;
  };
  const wedge = (cx, cz, r0, r1, a0, a1) => [[cx + Math.cos(a0) * r0, cz + Math.sin(a0) * r0], [cx + Math.cos(a0) * r1, cz + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, cz + Math.sin(a1) * r1], [cx + Math.cos(a1) * r0, cz + Math.sin(a1) * r0]];
  /** One strand of the icon: a band `w` wide, waving `turns` times about the line z = cz. */
  const twist = (x0, x1, cz, amp, turns, sign, w, n = 48) => {
    const top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, zc = cz + sign * amp * Math.sin(2 * Math.PI * turns * t);
      top.push([x, zc + w / 2]); bot.push([x, zc - w / 2]);
    }
    return [...bot, ...top.reverse()];
  };
  const MEDIA = ['oxblood', 'forest', 'slate', 'ginger']; // books, film, TV, games

  // ---------- the floor: a reading-room island, a cream border, the trail of cards ----------
  const b = blob(0, 136, 228, 122, 31);
  const t = inset(b, 0, 136, 0.958);
  const ground = [
    lay(b, 0, 3, 'kraftDark'),
    lay(t, 3, 2, 'cream'),
    lay(inset(b, 0, 136, 0.9), 5, 0.8, 'moss'),
    // index cards dropped along a path from the ledger to the cabinet
    ...[[-8, 100, -0.2], [14, 116, 0.25], [-4, 130, -0.1]].map(([x, y, a], i) => {
      const c = Math.cos(a), s = Math.sin(a);
      const pts = rect(-11, -7, 11, 7).map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
      return lay(pts, 5.8 + i * 0.1, 0.5, 'parchment');
    }),
  ];

  // ---------- the open ledger, lying on the floor ----------
  const ledger = [
    lay(rect(-46, 40, 46, 90), 6, 0.8, 'oxblood'),
    lay(rect(-42, 44, -2, 87), 6.8, 0.5, 'parchment'), lay(rect(2, 44, 42, 87), 6.8, 0.5, 'parchment'),
    ...Array.from({ length: 6 }, (_, i) => [
      lay(rect(-37, 50 + i * 6, -7, 50.8 + i * 6), 7.3, 0.2, 'kraftDark'),
      lay(rect(7, 50 + i * 6, 37 - (i % 3) * 6, 50.8 + i * 6), 7.3, 0.2, 'kraftDark'),
    ]).flat(),
    lay(rect(-1, 44, 1, 87), 7.3, 0.2, 'kraftDark'),
  ];

  // ---------- the sign: the app icon, a double strand across ruled lines ----------
  const sign = [
    card([[-30, 0], [30, 0], [30, 6], [6, 6], [6, 30], [-6, 30], [-6, 6], [-30, 6]], 'charcoal'),
    card(roundRect(-72, 30, 72, 174, 18), 'lamp'),
    deco(roundRect(-64, 38, 64, 166, 13), 'charcoal'),
    ...Array.from({ length: 7 }, (_, i) => deco(rect(-56, 56 + i * 15, 56, 57.6 + i * 15), 'slate', 2)),
    deco(twist(-58, 58, 102, 34, 1, 1, 11), 'cream', 3),
    deco(twist(-58, 58, 102, 34, 1, -1, 11), 'lamp', 4),
  ];

  // ---------- the plinths and the four media on them ----------
  const plinth = (cx, w, h) => [
    card([[cx - w / 2 - 5, 0], [cx + w / 2 + 5, 0], [cx + w / 2 + 5, 7], [cx + w / 2, 7], [cx + w / 2, h - 7], [cx + w / 2 + 5, h - 7], [cx + w / 2 + 5, h], [cx - w / 2 - 5, h], [cx - w / 2 - 5, h - 7], [cx - w / 2, h - 7], [cx - w / 2, 7], [cx - w / 2 - 5, 7]], 'parchment'),
    ...[-0.3, 0, 0.3].map((f) => deco(rect(cx + f * w - 1, 11, cx + f * w + 1, h - 11), 'cream')),
    deco(rect(cx - w / 2 - 5, h - 7, cx + w / 2 + 5, h - 5), 'kraft'), deco(rect(cx - w / 2 - 5, 5, cx + w / 2 + 5, 7), 'kraft'),
  ];
  const book = (cx, z) => [
    card([[cx - 24, z], [cx, z + 4], [cx + 24, z], [cx + 24, z + 26], [cx, z + 30], [cx - 24, z + 26]], 'oxblood'),
    deco([[cx - 21, z + 3], [cx - 1, z + 7], [cx - 1, z + 27], [cx - 21, z + 23]], 'parchment'),
    deco([[cx + 1, z + 7], [cx + 21, z + 3], [cx + 21, z + 23], [cx + 1, z + 27]], 'parchment'),
    ...[0, 1, 2, 3].map((i) => deco([[cx - 18, z + 9 + i * 4], [cx - 4, z + 12 + i * 4], [cx - 4, z + 12.8 + i * 4], [cx - 18, z + 9.8 + i * 4]], 'kraftDark', 2)),
    ...[0, 1, 2, 3].map((i) => deco([[cx + 4, z + 12 + i * 4], [cx + 18, z + 9 + i * 4], [cx + 18, z + 9.8 + i * 4], [cx + 4, z + 12.8 + i * 4]], 'kraftDark', 2)),
  ];
  const reel = (cx, z) => {
    const c = z + 28;
    return [
      card(rect(cx - 5, z, cx + 5, z + 6), 'charcoal'),
      card(circle(cx, c, 25, 28), 'charcoal'),
      deco(circle(cx, c, 21, 24), 'slate'),
      ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return deco(circle(cx + Math.cos(a) * 12, c + Math.sin(a) * 12, 5, 12), 'forest', 2); }),
      deco(circle(cx, c, 3.5, 10), 'cream', 2),
    ];
  };
  const tv = (cx, z) => [
    card([[cx - 26, z], [cx - 22, z], [cx - 20, z + 8], [cx + 20, z + 8], [cx + 22, z], [cx + 26, z], [cx + 26, z + 10], [cx + 24, z + 46], [cx - 24, z + 46], [cx - 26, z + 10]], 'pup'),
    deco(roundRect(cx - 20, z + 13, cx + 8, z + 41, 5), 'charcoal'), deco(roundRect(cx - 17, z + 16, cx + 5, z + 38, 4), 'slate', 2),
    deco(circle(cx + 16, z + 34, 2.8, 8), 'cream'), deco(circle(cx + 16, z + 25, 2.8, 8), 'cream'), deco(rect(cx + 12, z + 14, cx + 20, z + 18), 'charcoal'),
    card([[cx - 2, z + 46], [cx + 1, z + 46], [cx - 12, z + 64], [cx - 14, z + 63]], 'charcoal'),
    card([[cx - 1, z + 46], [cx + 2, z + 46], [cx + 14, z + 62], [cx + 12, z + 64]], 'charcoal'),
  ];
  const pad = (cx, z) => [
    card(rect(cx - 4, z, cx + 4, z + 5), 'charcoal'),
    card(roundRect(cx - 26, z + 4, cx + 26, z + 32, 12), 'charcoal'),
    deco(rect(cx - 17, z + 16, cx - 5, z + 20), 'slate'), deco(rect(cx - 13, z + 12, cx - 9, z + 24), 'slate'),
    deco(circle(cx + 10, z + 21, 3.4, 10), 'ginger'), deco(circle(cx + 17, z + 15, 3.4, 10), 'lamp'),
  ];
  const stand = (cx, w, h, thing) => [...plinth(cx, w, h), ...thing(cx, h)];

  // ---------- the catalogue cabinet ----------
  const drawers = [];
  MEDIA.forEach((mat, col) => {
    const x0 = -104 + col * 53, x1 = x0 + 49, cx = (x0 + x1) / 2;
    for (let row = 0; row < 3; row++) {
      const z0 = 9 + row * 18, z1 = z0 + 15;
      drawers.push(
        deco(rect(x0, z0, x1, z1), mat),
        deco(rect(cx - 11, z1 - 7, cx + 11, z1 - 2.5), 'cream', 2),
        deco(circle(cx, z0 + 4, 2.4, 10), 'lamp', 2),
      );
    }
  });
  const CAB = { x0: -110, x1: 110, h: 70, d: 44 };
  const tray = [
    card(rect(-92, 0, 92, 8), 'kraftDark'),
    ...Array.from({ length: 6 }, (_, i) => {
      const x0 = -88 + i * 30, x1 = x0 + 26, tx = x0 + 3 + (i % 3) * 7, top = 30 + (i % 2) * 3;
      return [
        card([[x0, 8], [x1, 8], [x1, top], [tx + 10, top], [tx + 10, top + 6], [tx, top + 6], [tx, top], [x0, top]], 'parchment'),
        deco(rect(tx, top, tx + 10, top + 6), MEDIA[i % 4]),
        ...[0, 1, 2].map((j) => deco(rect(x0 + 3, 13 + j * 5, x1 - 3 - ((i + j) % 3) * 4, 13.8 + j * 5), 'kraftDark')),
      ];
    }).flat(),
  ];
  const desk = [
    // a rotary card file
    card([[-96, 0], [-52, 0], [-56, 6], [-92, 6]], 'charcoal'),
    card(circle(-74, 30, 24, 24), 'parchment'),
    ...[-0.9, -0.55, -0.2, 0.2, 0.55, 0.9].map((f) => deco(wedge(-74, 30, 4, 23, Math.PI / 2 + f - 0.02, Math.PI / 2 + f + 0.02), 'kraftDark')),
    deco(circle(-74, 30, 4, 10), 'charcoal', 2), deco(rect(-77, 6, -71, 27), 'charcoal'),
    // a banker's lamp
    card([[56, 0], [92, 0], [88, 5], [60, 5]], 'charcoal'),
    card(rect(72, 5, 76, 34), 'lamp'),
    card([[50, 34], [98, 34], [92, 48], [56, 48]], 'forest'),
    deco(rect(52, 34, 96, 36), 'lamp'),
  ];
  const cabinet = {
    kind: 'box', y: 140, ...CAB,
    ...boxParts({ ...CAB, wall: 'kraft', topMat: 'kraftDark', front: [
      deco(rect(-110, 0, 110, 6), 'kraftDark'), deco(rect(-110, 63, 110, 70), 'kraftDark'),
      ...drawers,
    ] }),
    onTop: [{ y: 8, meshes: tray, cls: 'acc' }, { y: 32, meshes: desk, cls: 'acc' }],
  };

  // ---------- the gauge and the easel ----------
  const GX = -152, GZ = 50;
  const gauge = [
    card([[GX - 18, 0], [GX + 18, 0], [GX + 14, 6], [GX + 3, 6], [GX + 3, 24], [GX - 3, 24], [GX - 3, 6], [GX - 14, 6]], 'charcoal'),
    card(circle(GX, GZ, 28, 28), 'charcoal'),
    deco(circle(GX, GZ, 24, 26), 'cream'),
    deco(wedge(GX, GZ, 15, 20, Math.PI * 1.1, Math.PI * 0.7), 'oxblood', 2),
    deco(wedge(GX, GZ, 15, 20, Math.PI * 0.7, Math.PI * 0.3), 'ginger', 2),
    deco(wedge(GX, GZ, 15, 20, Math.PI * 0.3, -Math.PI * 0.1), 'forest', 2),
    ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * 1.1 - i * (Math.PI * 1.2 / 8); return deco(wedge(GX, GZ, 20.5, 23, a - 0.025, a + 0.025), 'charcoal', 2); }),
    deco([[GX - 1.6, GZ - 1.6], [GX + 1.6, GZ + 1.6], [GX + 15, GZ + 12.5], [GX + 15.5, GZ + 11]], 'oxblood', 3),
    deco(circle(GX, GZ, 3, 10), 'charcoal', 4),
  ];
  const HEAT = [
    [0, 1, 2, 1, 0, 3], [1, 2, 3, 2, 1, 2], [2, 3, 1, 3, 2, 3], [1, 0, 2, 3, 3, 2], [3, 2, 3, 2, 1, 3],
  ];
  const SHADE = ['sand', 'meadow', 'moss', 'forest'];
  const easel = [
    card([[116, 0], [122, 0], [130, 20], [124, 20]], 'kraft'),
    card([[178, 0], [184, 0], [176, 20], [170, 20]], 'kraft'),
    card(rect(110, 18, 190, 22), 'kraftDark'),
    card(rect(114, 22, 186, 74), 'parchment'),
    deco(rect(119, 66, 181, 69), 'slate'),
    ...HEAT.map((row, r) => row.map((v, c) => deco(rect(119 + c * 6.5, 58 - r * 6.5, 124 + c * 6.5, 63 - r * 6.5), SHADE[v]))).flat(),
    deco(rect(159, 27, 182, 28), 'charcoal'),
    ...[14, 26, 19, 32].map((h, i) => deco(rect(160 + i * 5.6, 28, 164 + i * 5.6, 28 + h), MEDIA[i], 2)),
  ];

  return {
    groundZ: 5,
    ground: [...ground, ...ledger],
    groundTop: t,
    pieces: [
      flat(0, 240, sign, 'k'),
      flat(0, 214, stand(-114, 40, 54, reel)),
      flat(0, 214, stand(114, 44, 54, tv)),
      flat(0, 186, stand(-182, 40, 44, book)),
      flat(0, 186, stand(182, 44, 44, pad)),
      cabinet,
      flat(0, 84, gauge, 'acc'),
      flat(0, 80, easel, 'acc'),
    ],
  };
}
