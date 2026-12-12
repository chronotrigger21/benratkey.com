// mosswick/05-the-walk-home-autumn: 02, the walk home, with three more trees nearer the front: a
// third birch behind the owl, and two of the game's round autumn trees (Sunny Glade's pumpkin and
// rust crowns) at the sides, framing the path. Warmer than 04, and it brings
// the forage map's trees into the clearing. Everything else is 02 unchanged.
export default function model(k) {
  const { ground, flat, card, deco, lay, rect, circle, arch, dome, conifer, blob, boxParts, rng } = k;
  const R = rng(808);

  // ---------- helpers ----------
  const leaf = (cx, cy, L, W, a) => {
    const n = 8, half = [];
    for (let i = 0; i <= n; i++) { const t = i / n; half.push([(t - 0.5) * L, Math.sin(Math.PI * t) * W / 2]); }
    const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
    return pts.map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
  };
  const grow = (pts, e) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = (x1 - x0 + 2 * e) / (x1 - x0), sz = (z1 - z0 + 2 * e) / (z1 - z0);
    return pts.map(([x, z]) => [cx + (x - cx) * sx, cz + (z - cz) * sz]);
  };
  const band = ([ax, ay], [bx, by], w) => { const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; return [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]; };
  const ellipse = (cx, cz, rx, rz, n = 20, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / (n - (a1 - a0 < 6.28 ? 1 : 0))) * (a1 - a0); return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
  const capOf = (kind, cx, z, w, h) => {
    if (kind === 'dome') return dome(cx, z, w, h, 0.12);
    if (kind === 'bell') return dome(cx, z, w, h, 0.24);
    if (kind === 'flat') return dome(cx, z, w, h, 0.3);
    if (kind === 'funnel') {
      return [[cx - w * 0.14, z - h * 0.2], [cx + w * 0.14, z - h * 0.2], [cx + w / 2, z + h * 0.8], [cx + w * 0.42, z + h],
        [cx + w * 0.2, z + h * 0.84], [cx, z + h * 0.8], [cx - w * 0.2, z + h * 0.84], [cx - w * 0.42, z + h], [cx - w / 2, z + h * 0.8]];
    }
    return Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 - Math.PI / 2; const r = 1 - 0.12 * Math.max(0, Math.sin(a)); return [cx + Math.cos(a) * (w / 2) * r, Math.max(z, z + h / 2 + Math.sin(a) * h / 2)]; });
  };
  /** A mushroom with the game's ink outline, its foot at (x, z0). */
  const shroom = (o) => {
    const s = o.s ?? 1, x = o.x, z0 = o.z0 ?? 0, sh = (o.sh ?? 16) * s, w = (o.w ?? 30) * s, h = (o.h ?? 16) * s, sw = (o.sw ?? 7) * s;
    const puff = o.kind === 'puff';
    const stem = puff ? null : [[x - sw / 2, z0], [x + sw / 2, z0], [x + sw * 0.4, z0 + sh], [x - sw * 0.4, z0 + sh]];
    const cap = capOf(o.kind, x, z0 + (puff ? 0 : sh), w, h);
    const out = [];
    if (stem) out.push(card(grow(stem, 1.6), 'loam'));
    out.push(card(grow(cap, 1.8), 'loam'));
    if (stem) out.push(deco(stem, o.stem ?? 'cream'));
    out.push(deco(cap, o.cap, 2));
    for (const [dx, dz, r] of o.spots ?? []) out.push(deco(circle(x + dx * w, z0 + (puff ? 0 : sh) + dz * h, r * s, 10), o.spot ?? 'cream', 3));
    return out;
  };

  // ---------- the ground: grass, the stepping-stone path home, fallen leaves ----------
  const PATH = [[22, 26], [30, 46], [20, 66], [2, 84], [-8, 104], [-4, 124], [-14, 146]];
  const LEAVES = ['mustard', 'pumpkin', 'rust', 'moss'];
  const strewn = [];
  for (let i = 0; i < 40; i++) {
    const a = R() * Math.PI * 2, rr = 0.35 + R() * 0.6;
    const x = Math.cos(a) * 210 * rr, y = 130 + Math.sin(a) * 100 * rr;
    if (PATH.some(([px, py]) => Math.hypot(px - x, py - y) < 16)) continue;
    strewn.push(lay(leaf(x, y, 8 + R() * 5, 3.6 + R() * 2, R() * Math.PI), 5 + (i % 3) * 0.3, 0.3, LEAVES[i % 4]));
  }
  const G = ground('meadow', 52, [
    // moss under the trees, at the back
    lay(blob(-150, 196, 62, 26, 3, 24), 5, 0.5, 'moss'),
    lay(blob(150, 200, 64, 24, 4, 24), 5, 0.5, 'moss'),
    ...strewn,
    ...PATH.map(([x, y], i) => lay(blob(x, y, 11 - i * 0.4, 7 - i * 0.25, 90 + i, 12), 6, 1, 'sand')),
  ]);

  // ---------- the sky: dusk, the sun going down behind the hills ----------
  const arc = (rx, rz, n = 33) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI; return [Math.cos(a) * rx, Math.sin(a) * rz]; });
  const hill = (z0, amp, ph, n = 24) => {
    const pts = [[212, 0], [-212, 0]];
    for (let i = 0; i <= n; i++) { const x = -212 + (i / n) * 424; pts.push([x, z0 + amp * Math.sin(x / 80 + ph) + amp * 0.4 * Math.sin(x / 33 + ph * 3)]); }
    return pts.map(([x, zz]) => [x, Math.min(zz, Math.sqrt(Math.max(0, 1 - (x / 212) ** 2)) * 166)]);
  };
  const bird = (x, z, s) => [[x - 6 * s, z + 2 * s], [x, z - 0.6 * s], [x + 6 * s, z + 2 * s], [x + 6 * s, z + 1 * s], [x, z - 2 * s], [x - 6 * s, z + 1 * s]];
  const sky = [
    card(arc(214, 172), 'apricot'),
    deco(arc(206, 128), 'peach', 1),
    deco(circle(-84, 56, 26, 28), 'cream', 2),
    deco(hill(52, 7, 1.2), 'sienna', 3),
    deco(hill(28, 6, 4.1), 'rust', 4),
    deco(bird(40, 132, 1), 'loam', 2), deco(bird(58, 124, 0.8), 'loam', 2), deco(bird(-140, 120, 0.7), 'loam', 2),
  ];

  // ---------- the woods round the clearing ----------
  const fir = (x, w, h, mat) => [card(grow(conifer(x, 0, w, h, 4), 1.8), 'loam'), deco(conifer(x, 0, w, h, 4), mat)];
  const birch = (x, h, lean = 0) => {
    const trunk = [[x - 3.4, 0], [x + 3.4, 0], [x + 2.4 + lean, h], [x - 2.4 + lean, h]];
    const marks = [0.2, 0.36, 0.55, 0.7, 0.86].map((t, i) => deco(rect(x + lean * t - 3 + (i % 2) * 2, h * t, x + lean * t + (i % 2 ? 3 : 0), h * t + 1.6), 'loam', 2));
    const puffs = [[0, 4, 15], [-11, -4, 10], [11, -2, 11], [3, 15, 10]].map(([dx, dz, r]) => circle(x + lean + dx, h + dz, r, 16));
    return [card(grow(trunk, 1.4), 'loam'), deco(trunk, 'cream'), ...marks, ...puffs.map((p) => card(grow(p, 1.8), 'loam')), ...puffs.map((p, i) => deco(p, i % 2 ? 'mustard' : 'stripe', 3 + (i % 2)))];
  };

  // the game's round autumn trees (Sunny Glade's), with the same ink outline
  const autumnTree = (x, h, r, mats) => {
    const trunk = [[x - 4, 0], [x + 4, 0], [x + 2.6, h - r], [x - 2.6, h - r]];
    const branch = band([x, h - r - 10], [x + r * 0.5, h - r + 4], 1.4);
    const puffs = [[0, 0, r], [-r * 0.62, -r * 0.34, r * 0.66], [r * 0.64, -r * 0.3, r * 0.7], [r * 0.1, r * 0.62, r * 0.62]].map(([dx, dz, rr]) => circle(x + dx, h - r + dz, rr, 18));
    return [card(grow(trunk, 1.4), 'loam'), deco(trunk, 'pup'), card(grow(branch, 1), 'loam'), deco(branch, 'pup', 1),
      ...puffs.map((p) => card(grow(p, 1.8), 'loam')), ...puffs.map((p, i) => deco(p, mats[i % mats.length], 3 + i))];
  };

  // ---------- the cottage ----------
  const C = { x0: -64, x1: 44, h: 50, d: 34 };
  const WIN = [16, 27];
  const front = [
    deco(rect(C.x0, 0, C.x1, 5), 'kraftDark'),                               // the stone footing
    ...[-46, -6, 26].map((x) => deco(rect(x - 1.6, 5, x + 1.6, C.h), 'kraftDark')), // timber posts
    deco(rect(C.x0, C.h - 4, C.x1, C.h), 'kraftDark'),
    // the round window, lit (the one the game looks out of, seen from outside)
    deco(circle(WIN[0], WIN[1], 11.5, 22), 'loam'),
    deco(circle(WIN[0], WIN[1], 9.5, 22), 'lamp', 2),
    deco(rect(WIN[0] - 0.9, WIN[1] - 9.5, WIN[0] + 0.9, WIN[1] + 9.5), 'loam', 3), deco(rect(WIN[0] - 9.5, WIN[1] - 0.9, WIN[0] + 9.5, WIN[1] + 0.9), 'loam', 3),
    deco(rect(WIN[0] - 13, 12, WIN[0] + 13, 16), 'kraftDark', 2),
    ...[-9, -4, 1, 6, 10].map((dx, j) => deco(circle(WIN[0] + dx, 17, 2.4, 8), ['rust', 'mustard', 'pumpkin', 'rust', 'mustard'][j], 3)),
    // the door, round-topped and green, with a lit knob
    deco(arch(-36, 0, -16, 36), 'loam'),
    deco(arch(-34, 0, -18, 34), 'moss', 2),
    deco(rect(-26.6, 2, -25.4, 30), 'olive', 3),
    deco(circle(-20.5, 15, 1.4, 8), 'lamp', 3),
    // a little window by the door
    deco(rect(-58, 22, -44, 36), 'loam'), deco(rect(-56.5, 23.5, -45.5, 34.5), 'lamp', 2), deco(rect(-51.6, 23.5, -50.4, 34.5), 'loam', 3),
  ];
  const roofOutline = [[-80, 0], [60, 0], [56, 10], [44, 30], [24, 44], [-2, 50], [-30, 46], [-54, 34], [-72, 16]];
  const roof = [
    // the chimney behind, with smoke drifting off
    card(grow(rect(20, 20, 34, 62), 1.6), 'loam'), card(rect(20, 20, 34, 62), 'slate'),
    deco(rect(18, 58, 36, 63), 'charcoal'),
    ...[[28, 72, 5, 4], [22, 82, 7, 5], [12, 92, 9, 6], [-2, 101, 10, 6.5]].map(([x, z, rx, rz], i) => (i ? deco : card)(blob(x, z, rx, rz, 40 + i, 14), 'parchment', i)),
    // the mossy roof, scalloped, with mushrooms growing on it
    card(grow(roofOutline, 2), 'loam'),
    deco(roofOutline, 'moss'),
    ...[[-64, 10], [-44, 26], [-18, 36], [8, 34], [30, 22], [48, 8], [-30, 12], [-4, 18], [22, 8]].map(([x, z], i) => deco(blob(x, z, 11, 5, 70 + i, 12), i % 2 ? 'meadow' : 'olive', 2)),
    deco(rect(-80, 0, 60, 3), 'loam', 2),
    ...shroom({ x: -40, z0: 34, kind: 'dome', cap: 'oxblood', sh: 6, w: 13, h: 7, sw: 3.5, spots: [[-0.2, 0.55, 1.1], [0.2, 0.6, 0.9]] }),
    ...shroom({ x: -30, z0: 38, kind: 'dome', cap: 'oxblood', sh: 4, w: 8, h: 5, sw: 2.5 }),
  ];
  const cottage = { kind: 'box', y: 172, ...C, ...boxParts({ ...C, wall: 'parchment', topMat: 'kraftDark', front }), cls: 'k', onTop: [{ y: 20, meshes: roof, cls: 'k' }] };

  // ---------- by the door: the lantern; on the path: the basket ----------
  const lantern = (x) => [
    card(grow(rect(x - 1.6, 0, x + 1.6, 44), 1.2), 'loam'), card(rect(x - 1.6, 0, x + 1.6, 44), 'kraftDark'),
    card(grow([[x - 6, 44], [x + 6, 44], [x + 5, 58], [x - 5, 58]], 1.4), 'loam'),
    deco([[x - 6, 44], [x + 6, 44], [x + 5, 58], [x - 5, 58]], 'lamp'),
    deco(rect(x - 1, 47, x + 1, 53), 'cream', 2),                                  // the wick's candle
    deco(circle(x, 54.5, 1.4, 8), 'mustard', 3),
    card([[x - 8, 58], [x + 8, 58], [x, 65]], 'loam'),
  ];
  const basket = (x, s = 1) => {
    const X = (v) => x + v * s, Z = (v) => v * s;
    return [
      ...shroom({ x: X(-14), z0: Z(14), s: s, kind: 'dome', cap: 'oxblood', sh: 9, w: 20, h: 11, spots: [[-0.2, 0.55, 1.6], [0.18, 0.7, 1.3]] }),
      ...shroom({ x: X(10), z0: Z(14), s: s, kind: 'funnel', cap: 'mustard', sh: 9, w: 20, h: 11 }),
      ...shroom({ x: X(-2), z0: Z(14), s: s, kind: 'flat', cap: 'kraft', sh: 13, w: 22, h: 6, sw: 4, spots: [[-0.2, 0.6, 1.2], [0.15, 0.5, 1.2]], spot: 'kraftDark' }),
      ...shroom({ x: X(20), z0: Z(14), s: s, kind: 'bell', cap: 'oxblood', sh: 5, w: 12, h: 10, sw: 3 }),
      card(grow([[X(-26), Z(20)], [X(-22), Z(20)], [X(-18), Z(36)], [X(0), Z(44)], [X(18), Z(36)], [X(22), Z(20)], [X(26), Z(20)], [X(22), Z(40)], [X(0), Z(48)], [X(-22), Z(40)]], 1.2), 'loam'),
      card([[X(-26), Z(20)], [X(-22), Z(20)], [X(-18), Z(36)], [X(0), Z(44)], [X(18), Z(36)], [X(22), Z(20)], [X(26), Z(20)], [X(22), Z(40)], [X(0), Z(48)], [X(-22), Z(40)]], 'kraftDark'),
      card(grow([[X(-30), Z(22)], [X(30), Z(22)], [X(23), 0], [X(-23), 0]], 1.4), 'loam'),
      deco([[X(-30), Z(22)], [X(30), Z(22)], [X(23), 0], [X(-23), 0]], 'kraft'),
      ...[5, 11, 16].map((zz) => deco([[X(-30 + (22 - zz) * 0.32), Z(zz)], [X(30 - (22 - zz) * 0.32), Z(zz)], [X(30 - (20 - zz) * 0.32), Z(zz + 2)], [X(-30 + (20 - zz) * 0.32), Z(zz + 2)]], 'kraftDark', 2)),
    ];
  };

  // ---------- the neighbours, as the game draws them ----------
  const owl = (x, z0) => [
    card(grow(ellipse(x, z0 + 15, 11, 15), 1.6), 'loam'),
    deco(ellipse(x, z0 + 15, 11, 15), 'pup'),
    deco([[x - 10, z0 + 24], [x - 6, z0 + 34], [x - 3, z0 + 26]], 'pup'), deco([[x + 10, z0 + 24], [x + 6, z0 + 34], [x + 3, z0 + 26]], 'pup'), // ear tufts
    deco(ellipse(x, z0 + 10, 7, 8), 'ginger', 2),                                                                   // the breast
    ...[-4.6, 4.6].flatMap((dx) => [deco(circle(x + dx, z0 + 21, 4.6, 14), 'cream', 2), deco(circle(x + dx, z0 + 21, 2.2, 10), 'loam', 3)]),
    deco([[x - 1.8, z0 + 17], [x + 1.8, z0 + 17], [x, z0 + 13]], 'mustard', 3),
    ...[-8, 8].map((dx) => deco(circle(x + dx, z0 + 15, 1.6, 8), 'rust', 3)),                                       // rosy cheeks
  ];
  const hedgehog = (x) => {
    const spikes = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); spikes.push([x - 2 + Math.cos(a) * (i % 2 ? 15 : 19), Math.sin(a) * (i % 2 ? 13 : 17)]); }
    const body = [[x + 14, 0], ...spikes, [x - 18, 0]];
    const face = [[x + 8, 0], [x + 8, 14], [x + 14, 10], [x + 25, 4], [x + 24, 1], [x + 16, 0]];
    return [
      card(grow(body, 1.6), 'loam'), deco(body, 'kraftDark'),
      ...[[-8, 6], [-2, 10], [-12, 11], [3, 4], [-6, 2]].map(([dx, dz]) => deco(band([x + dx, dz], [x + dx - 3, dz + 4], 0.6), 'loam', 2)),
      card(grow(face, 1.4), 'loam'), deco(face, 'sand', 2),
      deco(circle(x + 24.6, 3, 1.6, 8), 'loam', 3),
      deco(circle(x + 14, 8.4, 1.3, 8), 'loam', 3),
      deco(circle(x + 13, 4.4, 1.6, 8), 'rust', 3),
    ];
  };
  const fencePost = (x) => [card(grow(rect(x - 4, 0, x + 4, 30), 1.4), 'loam'), deco(rect(x - 4, 0, x + 4, 30), 'kraftDark'), deco(rect(x - 5, 28, x + 5, 31), 'kraft', 2)];
  const fence = (x0, x1) => {
    const out = [];
    for (let x = x0; x <= x1; x += 13) out.push(card(grow([[x - 2.5, 0], [x + 2.5, 0], [x + 2.5, 16], [x, 19], [x - 2.5, 16]], 1), 'loam'), deco([[x - 2.5, 0], [x + 2.5, 0], [x + 2.5, 16], [x, 19], [x - 2.5, 16]], 'kraft'));
    out.push(card(rect(x0 - 3, 7, x1 + 3, 10), 'kraftDark'), card(rect(x0 - 3, 12, x1 + 3, 14.5), 'kraftDark'));
    return out;
  };
  const patch = (list) => list.flatMap((o) => shroom(o));

  return {
    ...G,
    pieces: [
      flat(0, 240, sky, 'k'),
      flat(0, 226, [...fir(-196, 40, 120, 'olive'), ...fir(-160, 30, 92, 'moss'), ...fir(198, 38, 116, 'olive'), ...fir(160, 30, 88, 'moss')]),
      flat(0, 208, [...birch(-118, 96, -4), ...birch(108, 104, 5), ...birch(132, 76, 2)]),
      cottage,
      flat(0, 150, birch(172, 84, -8)),
      flat(0, 150, lantern(-46), 'acc'),
      // mushrooms along the path
      flat(0, 132, patch([
        { x: -140, kind: 'dome', cap: 'oxblood', sh: 14, w: 28, h: 15, spots: [[-0.22, 0.5, 2], [0.14, 0.72, 1.8], [0.3, 0.38, 1.4]] },
        { x: -118, kind: 'dome', cap: 'oxblood', sh: 9, w: 18, h: 10, spots: [[-0.1, 0.6, 1.3]] },
        { x: 92, kind: 'flat', cap: 'kraft', sh: 22, w: 32, h: 8, sw: 5, spots: [[-0.25, 0.55, 1.6], [0.1, 0.65, 1.6], [0.3, 0.4, 1.2]], spot: 'kraftDark' },
      ]), 'k'),
      flat(0, 112, autumnTree(-182, 98, 24, ['pumpkin', 'rust', 'mustard', 'pumpkin'])),
      flat(0, 110, [...fencePost(150), ...owl(150, 30), ...fence(166, 200)], 'acc'),
      flat(0, 100, autumnTree(194, 82, 19, ['rust', 'pumpkin', 'rust', 'mustard'])),
      flat(0, 96, patch([
        { x: -94, kind: 'funnel', cap: 'mustard', sh: 10, w: 18, h: 10 },
        { x: -80, kind: 'funnel', cap: 'mustard', sh: 7, w: 13, h: 8 },
        { x: 66, kind: 'puff', cap: 'cream', w: 15, h: 17, spots: [[0, 0.7, 1]] },
      ]), 'k'),
      flat(0, 70, basket(48, 1.1), 'acc'),
      flat(0, 52, hedgehog(-62), 'acc'),
      flat(0, 40, patch([
        { x: -170, kind: 'bell', cap: 'oxblood', sh: 10, w: 14, h: 12, sw: 4 },
        { x: 132, kind: 'dome', cap: 'kraft', sh: 9, w: 16, h: 9 },
        { x: 146, kind: 'dome', cap: 'kraft', sh: 6, w: 11, h: 7 },
      ]), 'k'),
    ],
  };
}
