// memex/05-the-archive-hall: round 2, refining 03 (the catalogue) in front of 02's rotunda, read
// as the library itself: a colonnaded hall raised on a podium with a grand stair, its patina dome lit by a lantern,
// shelves of records glimpsed between the columns and in two long archive wings. On the stone
// floor in front, the catalogue cabinet, its drawers colour-coded by medium, with a tray of index
// cards, a gauge and a banker's lamp on top; a floor globe and an easel (a streak grid, one bar per
// medium) beside it. The four media are the heroes: big, on classical plinths across the front,
// each banded in its medium's drawer colour.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, arch, blob, inset, boxParts, rng } = k;

  const roundRect = (x0, z0, x1, z1, r, n = 5) => {
    const pts = [];
    const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI);
    return pts;
  };
  const wedge = (cx, cz, r0, r1, a0, a1) => [[cx + Math.cos(a0) * r0, cz + Math.sin(a0) * r0], [cx + Math.cos(a0) * r1, cz + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, cz + Math.sin(a1) * r1], [cx + Math.cos(a1) * r0, cz + Math.sin(a1) * r0]];
  /** Places a shape drawn at unit size around (0, 0): centred on cx, standing on z, scaled by s. */
  const at = (cx, z, s) => (pts) => pts.map(([x, y]) => [cx + x * s, z + y * s]);
  const MEDIUM = { books: 'oxblood', film: 'forest', tv: 'slate', games: 'ginger' };

  // ---------- the floor: a stone island, a cream kerb, paving ----------
  const isle = blob(0, 136, 230, 122, 47);
  const top = inset(isle, 0, 136, 0.958);
  const ground = [
    lay(isle, 0, 3, 'kraftDark'),
    lay(top, 3, 2, 'cream'),
    lay(inset(isle, 0, 136, 0.92), 5, 0.8, 'sand'),
    // paving joints, then a parchment runner from the front to the hall's door
    ...Array.from({ length: 7 }, (_, i) => lay(rect(-200 + i * 4, 40 + i * 26, 200 - i * 4, 40.7 + i * 26), 5.8, 0.2, 'kraft')),
    lay(rect(-26, 24, 26, 238), 6.1, 0.5, 'parchment'),
    lay(rect(-20, 24, 20, 238), 6.6, 0.3, 'cream'),
    ...[[-6, 46, -0.2], [10, 34, 0.3]].map(([x, y, a], i) => {
      const c = Math.cos(a), s = Math.sin(a);
      return lay(rect(-11, -7, 11, 7).map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]), 7.0 + i * 0.1, 0.5, 'parchment');
    }),
  ];

  // ---------- the hall: a rotunda on a podium, with archive wings ----------
  const SPINES = ['oxblood', 'forest', 'slate', 'ginger', 'cream', 'parchment', 'kraft'];
  /** Rows of record spines filling a bay from x0 to x1, z0 to z1. */
  const stacks = (x0, x1, z0, z1, seed, layer = 2) => {
    const R = rng(seed), out = [], rows = Math.max(1, Math.floor((z1 - z0) / 17));
    const rh = (z1 - z0) / rows;
    for (let r = 0; r < rows; r++) {
      const z = z0 + r * rh;
      for (let x = x0 + 1; x < x1 - 3;) {
        const w = 2.5 + Math.floor(R() * 3), h = rh * (0.62 + R() * 0.28);
        if (R() < 0.1) { x += 3; continue; }
        out.push(deco(rect(x, z + 1.5, Math.min(x + w, x1 - 1), z + 1.5 + h), SPINES[Math.floor(R() * SPINES.length)], layer));
        x += w + 0.7;
      }
    }
    return out;
  };
  const POD = 44, COL = 72, DRUM = 8, DOME_W = 140, DOME_H = 50, LANT = 10, WING = 100; // the podium lifts the colonnade clear of the cabinet
  const zc = POD + COL, zd = zc + DRUM;
  const domePts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI, x = Math.cos(a) * DOME_W / 2, z = zd + DOME_H * Math.pow(Math.sin(a), 0.8);
    if (i === 12) domePts.push([7, z - 1], [7, z + LANT], [-7, z + LANT], [-7, z - 1]); else domePts.push([x, z]);
  }
  const bays = [-84, -56, 28, 56].map((x, i) => stacks(x + 4, x + 24, POD + 8, POD + 60, 5 + i * 7));
  const columns = [-90, -62, -34, 28, 56, 84].map((x) => [deco(rect(x, POD + 4, x + 6, POD + 62), 'cream'), deco(rect(x - 2, POD + 60, x + 8, POD + 65), 'kraft', 2), deco(rect(x - 2, POD + 3, x + 8, POD + 7), 'kraft', 2)]);
  const hall = [
    card([[-206, 0], [206, 0], [206, WING], [112, WING], [112, POD + COL], [DOME_W / 2 + 4, POD + COL], [DOME_W / 2 + 4, zd], ...domePts, [-DOME_W / 2 - 4, zd], [-DOME_W / 2 - 4, POD + COL], [-112, POD + COL], [-112, WING], [-206, WING]], 'parchment'),
    // the podium's steps
    deco(rect(-112, 0, 112, POD), 'cream'),
    ...Array.from({ length: 7 }, (_, i) => deco(rect(-40 + i * 2, i * 6.3, 40 - i * 2, i * 6.3 + 1.2), 'kraft', 2)),
    deco(rect(-112, POD - 4, 112, POD), 'kraft', 2), deco(rect(-112, 0, -46, POD - 4), 'parchment', 2), deco(rect(46, 0, 112, POD - 4), 'parchment', 2),
    // the colonnade: dark bays of records between the columns, the door in the middle
    deco(rect(-96, POD + 3, 96, POD + 65), 'charcoal'),
    ...bays.flat(), ...columns.flat(),
    deco(arch(-22, POD, 22, POD + 60, 10), 'kraftDark', 2), deco(arch(-16, POD, 16, POD + 54, 10), 'lamp', 3),
    ...stacks(-14, 14, POD + 4, POD + 40, 61, 4),
    deco(rect(-112, POD + 65, 112, POD + COL), 'kraft'),
    deco(rect(-DOME_W / 2, zc, DOME_W / 2, zd), 'cream'),
    // the dome, its ribs, the lantern
    deco([[-DOME_W / 2, zd], [DOME_W / 2, zd], ...domePts.slice(1, -1).filter(([x]) => Math.abs(x) < DOME_W / 2)], 'meadow'),
    ...[-0.62, -0.31, 0, 0.31, 0.62].map((f) => { const x = f * DOME_W / 2, t = zd + DOME_H * Math.pow(Math.max(0, 1 - f * f), 0.4); return deco(rect(x - 1.2, zd + 2, x + 1.2, t - 3), 'cream', 2); }),
    deco(rect(-5, zd + DOME_H, 5, zd + DOME_H + LANT - 2), 'lamp', 3),
    // the archive wings: a cornice, tall windows full of shelves
    ...[-1, 1].flatMap((sd) => {
      const xa = sd < 0 ? -200 : 120, out = [deco(rect(sd < 0 ? -206 : 112, WING - 8, sd < 0 ? -112 : 206, WING), 'kraft'), deco(rect(sd < 0 ? -206 : 112, 0, sd < 0 ? -112 : 206, 5), 'cream')];
      for (let w = 0; w < 3; w++) {
        const x0 = xa + w * 28;
        out.push(deco(arch(x0, 34, x0 + 22, 86, 8), 'charcoal'), ...stacks(x0 + 2, x0 + 20, 35, 78, 90 + w + (sd > 0 ? 9 : 0)));
      }
      return out;
    }),
  ];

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
  const CAB = { x0: -110, x1: 110, h: 66, d: 40 };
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
  const GX = -70, GZ = 30;
  const onDesk = [
    // the gauge
    card([[GX - 16, 0], [GX + 16, 0], [GX + 12, 5], [GX + 3, 5], [GX + 3, 12], [GX - 3, 12], [GX - 3, 5], [GX - 12, 5]], 'charcoal'),
    card(circle(GX, GZ, 20, 24), 'charcoal'),
    deco(circle(GX, GZ, 17, 22), 'cream'),
    deco(wedge(GX, GZ, 10, 14, Math.PI * 1.1, Math.PI * 0.7), 'oxblood', 2),
    deco(wedge(GX, GZ, 10, 14, Math.PI * 0.7, Math.PI * 0.3), 'ginger', 2),
    deco(wedge(GX, GZ, 10, 14, Math.PI * 0.3, -Math.PI * 0.1), 'forest', 2),
    deco([[GX - 1.2, GZ - 1.2], [GX + 1.2, GZ + 1.2], [GX + 10.5, GZ + 9], [GX + 11, GZ + 8]], 'charcoal', 3),
    deco(circle(GX, GZ, 2.4, 8), 'charcoal', 4),
    // the banker's lamp
    card([[56, 0], [92, 0], [88, 5], [60, 5]], 'charcoal'),
    card(rect(72, 5, 76, 34), 'lamp'),
    card([[50, 34], [98, 34], [92, 48], [56, 48]], 'forest'),
    deco(rect(52, 34, 96, 36), 'lamp'),
  ];
  const cabinet = {
    kind: 'box', y: 178, ...CAB,
    ...boxParts({ ...CAB, wall: 'kraft', topMat: 'kraftDark', front: [deco(rect(-110, 0, 110, 5), 'kraftDark'), deco(rect(-110, 61, 110, 66), 'kraftDark'), ...drawers] }),
    onTop: [{ y: 6, meshes: tray, cls: 'acc' }, { y: 28, meshes: onDesk, cls: 'acc' }],
  };

  // ---------- the globe and the easel, at the back ----------
  // a floor globe, tall enough to show over the film reel and the cabinet
  const GL = 84;
  const globe = (cx) => [
    card([[cx - 20, 0], [cx + 20, 0], [cx + 14, 6], [cx + 3, 6], [cx + 3, GL - 26], [cx - 3, GL - 26], [cx - 3, 6], [cx - 14, 6]], 'charcoal'),
    card(circle(cx, GL, 27, 28), 'kraft'),
    deco(circle(cx, GL, 23, 26), 'slate'),
    deco(blob(cx - 7, GL + 7, 9, 7, 3, 12), 'moss', 2), deco(blob(cx + 9, GL - 8, 7, 9, 8, 12), 'moss', 2), deco(blob(cx - 5, GL - 13, 5, 4, 5, 10), 'moss', 2),
    deco(circle(cx, GL, 2.4, 8), 'lamp', 3),
  ];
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
    groundTop: top,
    pieces: [
      flat(0, 240, hall, 'k'),
      flat(0, 210, [...globe(-170), ...easel(170)], 'acc'),
      cabinet,
      flat(0, 134, plinth(-170, 54, 44, 'film', reel, 1.5), 't'),
      flat(0, 134, plinth(170, 56, 40, 'tv', tv, 1.4), 't'),
      flat(0, 102, plinth(-62, 60, 38, 'books', book, 1.65), 'acc'),
      flat(0, 102, plinth(62, 60, 38, 'games', pad, 1.55), 'acc'),
    ],
  };
}
