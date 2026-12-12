// mosswick/03-the-sorting-table: sorting, inside the cottage. The game's home screen, opened up:
// the warm plank wall and the round window looking out at Sunny Glade, a shelf of the neighbours'
// keepsakes (the stew pot, the specimen jar with its glowing mushroom, the winter preserves), leaf
// bunting and string lights on the beam. On the sorting table, three neighbours' crates, each
// labelled with its cap colour and holding what was sorted into it: Pip's pantry (white caps),
// Bramble's soup pot (red caps) and Fern's dye vats (yellow caps), with the almanac open beside
// them. On the floor, the woven rug with the sleepy cat on it, the basket still half full, the
// mushroom lamp and a potted fern.
export default function model(k) {
  const { ground, flat, card, deco, lay, rect, circle, arch, dome, blob, boxParts, rng } = k;
  const R = rng(4242);

  // ---------- helpers ----------
  const grow = (pts, e) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = (x1 - x0 + 2 * e) / (x1 - x0), sz = (z1 - z0 + 2 * e) / (z1 - z0);
    return pts.map(([x, z]) => [cx + (x - cx) * sx, cz + (z - cz) * sz]);
  };
  const ellipse = (cx, cz, rx, rz, n = 20) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
  const capOf = (kind, cx, z, w, h) => {
    if (kind === 'dome') return dome(cx, z, w, h, 0.12);
    if (kind === 'bell') return dome(cx, z, w, h, 0.24);
    if (kind === 'flat') return dome(cx, z, w, h, 0.3);
    if (kind === 'cone') {
      const n = 8, right = [], left = [];
      for (let i = 0; i <= n; i++) { const t = i / n; right.push([cx + (w / 2) * Math.pow(1 - t, 0.75), z + h * t]); }
      for (let i = n - 1; i >= 1; i--) { const [x, zz] = right[i]; left.push([2 * cx - x, zz]); }
      return [[cx - w / 2, z], ...right, ...left];
    }
    if (kind === 'funnel') {
      return [[cx - w * 0.14, z - h * 0.2], [cx + w * 0.14, z - h * 0.2], [cx + w / 2, z + h * 0.8], [cx + w * 0.42, z + h],
        [cx + w * 0.2, z + h * 0.84], [cx, z + h * 0.8], [cx - w * 0.2, z + h * 0.84], [cx - w * 0.42, z + h], [cx - w / 2, z + h * 0.8]];
    }
    return Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 - Math.PI / 2; const r = 1 - 0.12 * Math.max(0, Math.sin(a)); return [cx + Math.cos(a) * (w / 2) * r, Math.max(z, z + h / 2 + Math.sin(a) * h / 2)]; });
  };
  /** A mushroom with the game's ink outline, its foot at (x, z0); `layer` pushes it forward on its card. */
  const shroom = (o) => {
    const s = o.s ?? 1, x = o.x, z0 = o.z0 ?? 0, sh = (o.sh ?? 16) * s, w = (o.w ?? 30) * s, h = (o.h ?? 16) * s, sw = (o.sw ?? 7) * s, L = o.layer ?? 0;
    const puff = o.kind === 'puff';
    const stem = puff ? null : [[x - sw / 2, z0], [x + sw / 2, z0], [x + sw * 0.4, z0 + sh], [x - sw * 0.4, z0 + sh]];
    const cap = capOf(o.kind, x, z0 + (puff ? 0 : sh), w, h);
    const out = [];
    const ink = (pts, e) => (L ? deco(grow(pts, e), 'loam', L) : card(grow(pts, e), 'loam'));
    if (stem) out.push(ink(stem, 1.4));
    out.push(ink(cap, 1.6));
    if (stem) out.push(deco(stem, o.stem ?? 'cream', L + 1));
    out.push(deco(cap, o.cap, L + 2));
    for (const [dx, dz, r] of o.spots ?? []) out.push(deco(circle(x + dx * w, z0 + (puff ? 0 : sh) + dz * h, r * s, 10), o.spot ?? 'cream', L + 3));
    return out;
  };
  const lolly = (x, z0, h, r, mat, L) => [
    deco(rect(x - 1.2, z0, x + 1.2, z0 + h - r), 'loam', L),
    deco(circle(x, z0 + h - r, r + 1.2, 14), 'loam', L),
    deco(circle(x, z0 + h - r, r, 14), mat, L + 1),
  ];

  // ---------- the floor: boards (cut to the ground's outline), the woven rug ----------
  const G = ground('kraft', 71);
  const across = (y) => {   // where the line y crosses the ground's top card
    const xs = [], P = G.groundTop;
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
      if ((ay - y) * (by - y) < 0) xs.push(ax + (bx - ax) * (y - ay) / (by - ay));
    }
    return xs.length >= 2 ? [Math.min(...xs) + 4, Math.max(...xs) - 4] : null;
  };
  const boards = [];
  for (let y = 36; y < 236; y += 15) { const a = across(y); if (a) boards.push(lay(rect(a[0], y, a[1], y + 0.8), 5, 0.25, 'kraftDark')); }
  for (let i = 0; i < 22; i++) {
    const y = 36 + Math.floor(R() * 13) * 15, a = across(y), b = across(y + 15);
    if (!a || !b) continue;
    const lo = Math.max(a[0], b[0]) + 6, hi = Math.min(a[1], b[1]) - 6, x = lo + R() * (hi - lo);
    if (hi > lo) boards.push(lay(rect(x, y, x + 0.8, y + 15), 5, 0.25, 'kraftDark'));
  }
  const RUG = { x0: -86, x1: 86, y0: 26, y1: 92 };
  const rug = [
    lay(rect(RUG.x0, RUG.y0, RUG.x1, RUG.y1), 5.3, 0.8, 'pumpkin'),
    lay(rect(RUG.x0 + 6, RUG.y0 + 6, RUG.x1 - 6, RUG.y1 - 6), 6.1, 0.3, 'mustard'),
    lay(rect(RUG.x0 + 10, RUG.y0 + 10, RUG.x1 - 10, RUG.y1 - 10), 6.4, 0.3, 'pumpkin'),
    ...[0, 1, 2].map((i) => lay(rect(RUG.x0 + 10, RUG.y0 + 22 + i * 12, RUG.x1 - 10, RUG.y0 + 25 + i * 12), 6.7, 0.25, i === 1 ? 'cream' : 'rust')),
    // fringe
    ...Array.from({ length: 22 }, (_, i) => [RUG.x0 + 4 + i * 7.8, RUG.y0 - 4]).flatMap(([x, y]) => [lay(rect(x, y, x + 1.6, y + 4), 5.3, 0.4, 'cream'), lay(rect(x, RUG.y1, x + 1.6, RUG.y1 + 4), 5.3, 0.4, 'cream')]),
  ];
  G.ground.push(...boards, ...rug);

  // ---------- the back wall: planks, the round window, the shelf, a painting, bunting ----------
  const WALL = { x0: -206, x1: 206, h: 176 };
  const W = [0, 104]; // the window's middle
  const view = [
    deco(circle(W[0], W[1], 40, 32), 'loam', 1),
    deco(circle(W[0], W[1], 36, 32), 'peach', 2),
    deco(circle(W[0] + 14, W[1] + 14, 8, 18), 'cream', 3),
    deco([[-36, W[1] - 2], [-20, W[1] + 4], [-4, W[1] + 2], [14, W[1] + 6], [30, W[1] + 2], [36, W[1] - 2], [32, W[1] - 18], [20, W[1] - 30], [0, W[1] - 36], [-20, W[1] - 30], [-32, W[1] - 18]], 'apricot', 3),
    deco([[-34, W[1] - 14], [-14, W[1] - 8], [10, W[1] - 12], [34, W[1] - 10], [28, W[1] - 22], [14, W[1] - 32], [0, W[1] - 36], [-16, W[1] - 32], [-28, W[1] - 22]], 'sienna', 4),
    ...lolly(-18, W[1] - 10, 22, 6, 'pumpkin', 5), ...lolly(20, W[1] - 8, 18, 5, 'mustard', 5), ...lolly(4, W[1] - 4, 12, 3.5, 'rust', 5),
    deco(rect(W[0] - 1.6, W[1] - 36, W[0] + 1.6, W[1] + 36), 'loam', 7),
    deco(rect(W[0] - 36, W[1] - 1.6, W[0] + 36, W[1] + 1.6), 'loam', 7),
    deco(rect(W[0] - 50, W[1] - 44, W[0] + 50, W[1] - 38), 'pupDark', 2),       // the sill
  ];
  const shelf = (x0, x1, z) => [
    deco(rect(x0, z - 4, x1, z), 'pupDark', 2),
    deco([[x0 + 6, z - 4], [x0 + 10, z - 4], [x0 + 10, z - 14]], 'pupDark', 2), deco([[x1 - 6, z - 4], [x1 - 10, z - 4], [x1 - 10, z - 14]], 'pupDark', 2),
    // Bramble's old stew pot
    deco(grow(ellipse(x0 + 18, z + 9, 12, 9), 1.2), 'loam', 3), deco(ellipse(x0 + 18, z + 9, 12, 9), 'charcoal', 4),
    deco(rect(x0 + 5, z + 15, x0 + 31, z + 18), 'charcoal', 5),
    // Hoot's specimen jar, with its tiny glowing mushroom
    deco(grow(rect(x0 + 38, z, x0 + 54, z + 22), 1.2), 'loam', 3), deco(rect(x0 + 38, z, x0 + 54, z + 22), 'slate', 4),
    deco(rect(x0 + 37, z + 22, x0 + 55, z + 25), 'kraftDark', 5),
    deco(rect(x0 + 45.4, z + 2, x0 + 46.6, z + 9), 'cream', 5), deco(dome(x0 + 46, z + 9, 8, 6), 'lamp', 6),
    // Pip's winter preserves
    deco(grow(rect(x0 + 62, z, x0 + 74, z + 15), 1.2), 'loam', 3), deco(rect(x0 + 62, z, x0 + 74, z + 15), 'oxblood', 4),
    deco(rect(x0 + 61, z + 15, x0 + 75, z + 18), 'mustard', 5), deco(rect(x0 + 64, z + 5, x0 + 72, z + 10), 'cream', 5),
  ];
  // Juniper's painting of the woods
  const painting = (cx, cz) => [
    deco(rect(cx - 25, cz - 19, cx + 25, cz + 19), 'loam', 2),
    deco(rect(cx - 22, cz - 16, cx + 22, cz + 16), 'kraftDark', 3),
    deco(rect(cx - 19, cz - 13, cx + 19, cz + 13), 'peach', 4),
    deco([[cx - 19, cz - 13], [cx + 19, cz - 13], [cx + 19, cz - 2], [cx + 6, cz + 2], [cx - 8, cz - 3], [cx - 19, cz + 1]], 'moss', 5),
    ...[[-10, 'olive'], [2, 'forest'], [12, 'olive']].map(([dx, m]) => deco([[cx + dx - 5, cz - 6], [cx + dx + 5, cz - 6], [cx + dx, cz + 9]], m, 6)),
  ];
  const BUNT = ['rust', 'cream', 'moss', 'mustard'];
  const sag = (x, z0, z1, d) => z0 + (z1 - z0) * ((x + 190) / 380) - d * (1 - ((x / 190) ** 2));
  const bunting = [];
  for (let x = -182; x <= 182; x += 20) {
    const z = sag(x, 160, 160, 12);
    bunting.push(deco([[x - 7, z], [x + 7, z], [x, z - 12]], BUNT[((x + 182) / 20) % 4], 4));
  }
  for (let x = -190; x < 190; x += 6) bunting.push(deco([[x, sag(x, 160, 160, 12)], [x + 6.2, sag(x + 6, 160, 160, 12)], [x + 6.2, sag(x + 6, 160, 160, 12) + 0.9], [x, sag(x, 160, 160, 12) + 0.9]], 'loam', 3));
  const lights = Array.from({ length: 13 }, (_, i) => { const x = -168 + i * 28; return deco(circle(x, sag(x, 146, 146, 20) - 2, 2.2, 8), 'lamp', 4); });
  const wall = [
    card(rect(WALL.x0, 0, WALL.x1, WALL.h), 'apricot'),
    ...Array.from({ length: 13 }, (_, i) => deco(rect(WALL.x0 + 30 + i * 30, 0, WALL.x0 + 31.2 + i * 30, WALL.h - 10), 'sienna')),
    deco(rect(WALL.x0, WALL.h - 12, WALL.x1, WALL.h), 'pupDark', 2),             // the beam
    deco(rect(WALL.x0, 0, WALL.x1, 6), 'pupDark', 2),                             // the skirting
    ...view,
    ...shelf(-186, -100, 112),
    ...painting(146, 108),
    ...bunting, ...lights,
  ];

  // ---------- the sorting table, and on it the crates ----------
  const T = { x0: -128, x1: 128, h: 40, d: 44 };
  const tableFront = [
    deco(rect(T.x0, T.h - 7, T.x1, T.h), 'kraftDark'),
    ...[T.x0 + 4, T.x1 - 12].map((x) => deco(rect(x, 0, x + 8, T.h - 7), 'kraftDark')),
    deco(rect(T.x0 + 12, 4, T.x1 - 12, T.h - 7), 'pupDark'),                     // the dark under the table
    deco(rect(-30, T.h - 18, 30, T.h - 9), 'kraft', 2), deco(rect(-4, T.h - 15, 4, T.h - 12), 'mustard', 3), // a drawer
  ];
  // the almanac, open on the table
  const almanac = [
    lay([[-100, 8], [-62, 6], [-60, 34], [-98, 36]], 0.6, 0.8, 'moss'),
    lay([[-98, 10], [-80, 9], [-80, 32], [-96, 33]], 1.4, 0.5, 'parchment'),
    lay([[-80, 9], [-63, 8], [-62, 31], [-80, 32]], 1.4, 0.5, 'cream'),
    lay(circle(-71, 23, 4, 12), 1.9, 0.2, 'oxblood'),
    ...[14, 17, 20].map((y) => lay(rect(-95, y, -84, y + 0.8), 1.9, 0.2, 'kraftDark')),
  ];
  const tag = (cx, mat) => [deco(rect(cx - 13, 30, cx + 13, 40), 'loam', 2), deco(rect(cx - 12, 31, cx + 12, 39), 'parchment', 3), deco(circle(cx - 6, 35, 3, 12), 'loam', 4), deco(circle(cx - 6, 35, 2.4, 12), mat, 5), deco(rect(cx - 1, 34.4, cx + 9, 35.6), 'kraftDark', 4)];
  const crate = (cx, label, contents) => [
    ...contents,
    card(grow(rect(cx - 30, 0, cx + 30, 22), 1.4), 'loam'),
    deco(rect(cx - 30, 0, cx + 30, 22), 'kraft', 6),
    ...[6, 13].map((z) => deco(rect(cx - 30, z, cx + 30, z + 1.2), 'kraftDark', 7)),
    ...[cx - 30, cx + 26].map((x) => deco(rect(x, 0, x + 4, 22), 'kraftDark', 7)),
    ...tag(cx, label).map((m) => m),
  ];
  const pot = (cx, contents) => [
    ...contents,
    card(grow([[cx - 26, 22], [cx + 26, 22], [cx + 22, 2], [cx + 14, 0], [cx - 14, 0], [cx - 22, 2]], 1.4), 'loam'),
    deco([[cx - 26, 22], [cx + 26, 22], [cx + 22, 2], [cx + 14, 0], [cx - 14, 0], [cx - 22, 2]], 'charcoal', 6),
    deco(rect(cx - 28, 19, cx + 28, 24), 'slate', 7),
    deco(rect(cx - 33, 12, cx - 26, 15), 'charcoal', 7), deco(rect(cx + 26, 12, cx + 33, 15), 'charcoal', 7),
  ];
  // what's been sorted: white caps, red caps, yellow caps (the crate's mushrooms stand on the card
  // behind its front, glued on before it, so the front hides their feet)
  const C1 = -36, C2 = 34, C3 = 98;
  const onTable = [
    ...crate(C1, 'cream', [
      ...shroom({ x: C1 - 16, z0: 8, kind: 'dome', cap: 'cream', sh: 12, w: 18, h: 10, layer: 1 }),
      ...shroom({ x: C1 + 2, z0: 8, kind: 'puff', cap: 'cream', w: 16, h: 20, spots: [[0, 0.7, 0.9]], layer: 1 }),
      ...shroom({ x: C1 + 18, z0: 8, kind: 'bell', cap: 'cream', sh: 14, w: 14, h: 13, sw: 4, spots: [[-0.1, 0.6, 1.2]], spot: 'kraftDark', layer: 1 }),
    ]),
    ...pot(C2, [
      ...shroom({ x: C2 - 12, z0: 10, kind: 'dome', cap: 'oxblood', sh: 14, w: 20, h: 11, spots: [[-0.2, 0.55, 1.5], [0.2, 0.7, 1.2]], layer: 1 }),
      ...shroom({ x: C2 + 10, z0: 10, kind: 'cone', cap: 'rust', sh: 12, w: 14, h: 15, sw: 4, layer: 1 }),
    ]),
    ...crate(C3, 'mustard', [
      ...shroom({ x: C3 - 14, z0: 8, kind: 'funnel', cap: 'mustard', sh: 12, w: 18, h: 10, layer: 1 }),
      ...shroom({ x: C3 + 2, z0: 8, kind: 'funnel', cap: 'mustard', sh: 15, w: 20, h: 11, layer: 1 }),
      ...shroom({ x: C3 + 17, z0: 8, kind: 'cone', cap: 'mustard', sh: 12, w: 11, h: 12, sw: 3, layer: 1 }),
    ]),
    // the teapot (always warm; nobody knows how)
    card(grow(ellipse(-110, 12, 13, 11), 1.2), 'loam'), deco(ellipse(-110, 12, 13, 11), 'moss', 1),
    deco([[-97, 12], [-88, 22], [-86, 21], [-95, 8]], 'moss', 1), deco(rect(-113, 22, -107, 26), 'olive', 2),
  ];
  const table = { kind: 'box', y: 156, ...T, ...boxParts({ ...T, wall: 'kraft', topMat: 'kraft', front: tableFront, top: almanac }), cls: 'k', onTop: [{ y: 32, meshes: onTable, cls: 'k' }] };

  // ---------- on the floor ----------
  const cat = (x) => {
    const body = ellipse(x, 9, 26, 10, 24).map(([px, pz]) => [px, Math.max(0, pz)]);
    const head = ellipse(x + 20, 12, 9, 8, 18);
    return [
      card(grow(body, 1.4), 'loam'), deco(body, 'ginger'),
      ...[-14, -4, 6].map((dx) => deco(rect(x + dx, 12, x + dx + 3, 18), 'pup', 2)),     // stripes
      deco([[x - 26, 4], [x - 34, 12], [x - 30, 16], [x - 22, 8]], 'ginger', 2),           // the tail, curled round
      card(grow(head, 1.4), 'loam'), deco(head, 'ginger', 2),
      deco([[x + 13, 16], [x + 15, 25], [x + 19, 18]], 'ginger', 2), deco([[x + 21, 18], [x + 26, 25], [x + 27, 16]], 'ginger', 2),
      deco(rect(x + 15, 12, x + 19, 13), 'loam', 3), deco(rect(x + 22, 12, x + 26, 13), 'loam', 3),        // asleep
      deco(circle(x + 20.5, 9.4, 1, 8), 'rust', 3),
    ];
  };
  const basket = (x) => [
    ...shroom({ x: x - 12, z0: 14, kind: 'dome', cap: 'kraft', sh: 9, w: 18, h: 10 }),
    ...shroom({ x: x + 6, z0: 14, kind: 'dome', cap: 'oxblood', sh: 12, w: 20, h: 11, spots: [[-0.2, 0.55, 1.5], [0.2, 0.7, 1.2]] }),
    ...shroom({ x: x + 18, z0: 14, kind: 'flat', cap: 'pup', sh: 10, w: 16, h: 5, sw: 3 }),
    card(grow([[x - 26, 20], [x - 22, 20], [x - 18, 34], [x, 42], [x + 18, 34], [x + 22, 20], [x + 26, 20], [x + 22, 38], [x, 46], [x - 22, 38]], 1.2), 'loam'),
    card([[x - 26, 20], [x - 22, 20], [x - 18, 34], [x, 42], [x + 18, 34], [x + 22, 20], [x + 26, 20], [x + 22, 38], [x, 46], [x - 22, 38]], 'kraftDark'),
    card(grow([[x - 30, 22], [x + 30, 22], [x + 23, 0], [x - 23, 0]], 1.4), 'loam'),
    deco([[x - 30, 22], [x + 30, 22], [x + 23, 0], [x - 23, 0]], 'kraft'),
    ...[5, 11, 16].map((zz) => deco([[x - 30 + (22 - zz) * 0.32, zz], [x + 30 - (22 - zz) * 0.32, zz], [x + 30 - (20 - zz) * 0.32, zz + 2], [x - 30 + (20 - zz) * 0.32, zz + 2]], 'kraftDark', 2)),
  ];
  const lamp = (x) => [
    card(grow(rect(x - 3, 0, x + 3, 40), 1.2), 'loam'), card(rect(x - 3, 0, x + 3, 40), 'cream'),
    card(grow(rect(x - 10, 0, x + 10, 4), 1.2), 'loam'), deco(rect(x - 10, 0, x + 10, 4), 'kraftDark'),
    card(grow(dome(x, 38, 40, 24), 1.6), 'loam'), deco(dome(x, 38, 40, 24), 'lamp'),
    ...[[-9, 50, 2.6], [5, 56, 2.2], [11, 45, 1.8]].map(([dx, z, r]) => deco(circle(x + dx, z, r, 10), 'cream', 2)),
  ];
  const fernPot = (x) => {
    const fronds = [[-16, 30, -0.6], [-8, 36, -0.25], [0, 38, 0], [8, 36, 0.25], [16, 30, 0.6]].map(([dx, h, lean]) => {
      const pts = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([x + dx * t + lean * 0 + 1.5 * (1 - t), 14 + h * t]); }
      const side = [];
      for (let i = 6; i >= 0; i--) { const t = i / 6; side.push([x + dx * t - 1.5 * (1 - t) - (i % 2 ? 3 : 0) * Math.sign(dx || 1), 14 + h * t + (i % 2 ? 2 : 0)]); }
      return [...pts, ...side];
    });
    return [
      ...fronds.map((p) => card(grow(p, 1.2), 'loam')), ...fronds.map((p, i) => deco(p, i % 2 ? 'olive' : 'moss')),
      card(grow([[x - 12, 16], [x + 12, 16], [x + 9, 0], [x - 9, 0]], 1.4), 'loam'), deco([[x - 12, 16], [x + 12, 16], [x + 9, 0], [x - 9, 0]], 'rust', 2),
      deco(rect(x - 13, 13, x + 13, 17), 'sienna', 3),
    ];
  };

  return {
    ...G,
    pieces: [
      flat(0, 238, wall, 'k'),
      table,
      flat(0, 112, [...lamp(166), ...fernPot(-176)], 'acc'),
      flat(0, 70, basket(-150), 'acc'),
      flat(0, 58, cat(8), 'acc'),
    ],
  };
}
