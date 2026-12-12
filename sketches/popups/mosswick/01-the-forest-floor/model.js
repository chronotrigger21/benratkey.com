// mosswick/01-the-forest-floor: the forage. Sunny Glade at the start of the game: its peach sky,
// pale sun and rolling hills of lollipop trees behind, and in front the game's one bold element,
// the leaf-litter grid, glued flat to the card. Some tiles are still under their leaves; some are
// rustled, showing mycelium knots (a dot for each mushroom next door) or an acorn; and from four of
// them the mushrooms stand up: a fly agaric, a pair of chanterelles, a puffball and the glade's
// legendary, the Sleepy Sunbonnet, with its little face. The basket waits at the side, and a snail.
// Every mushroom has the game's storybook ink outline: a loam card a little bigger, behind.
export default function model(k) {
  const { ground, flat, card, deco, lay, disc, rect, circle, dome, blob, rng } = k;
  const R = rng(5150);

  // ---------- helpers (outlines in x/z for cards, x/y for things glued flat) ----------
  /** A leaf: a lens `L` long and `W` wide, turned by `a`. */
  const leaf = (cx, cy, L, W, a) => {
    const n = 8, half = [];
    for (let i = 0; i <= n; i++) { const t = i / n; half.push([(t - 0.5) * L, Math.sin(Math.PI * t) * W / 2]); }
    const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
    return pts.map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
  };
  /** Grows an outline about its middle by `e` on every side (the ink outline behind a piece). */
  const grow = (pts, e) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = (x1 - x0 + 2 * e) / (x1 - x0), sz = (z1 - z0 + 2 * e) / (z1 - z0);
    return pts.map(([x, z]) => [cx + (x - cx) * sx, cz + (z - cz) * sz]);
  };
  /** A thin band from a to b, `w` either side (mycelium threads, trunks). */
  const band = ([ax, ay], [bx, by], w) => { const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; return [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]; };

  /** The game's six cap shapes, sitting on z (the stem's top). */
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
    // puff: a soft pear, flattened where it sits
    return Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 - Math.PI / 2;
      const r = 1 - 0.12 * Math.max(0, Math.sin(a));
      return [cx + Math.cos(a) * (w / 2) * r, Math.max(z, z + h / 2 + Math.sin(a) * h / 2)];
    });
  };
  /**
   * A mushroom standing on a card, its foot at (x, 0): an ink card behind, then the stem, the gills,
   * the cap and its spots, glued on in front. o: { x, s, kind, cap, stem, sh (stem height), w, h,
   * spots: [[dx, dz, r]...], spot, gill, face }
   */
  const shroom = (o) => {
    const s = o.s ?? 1, x = o.x, sh = (o.sh ?? 16) * s, w = (o.w ?? 30) * s, h = (o.h ?? 16) * s, sw = (o.sw ?? 7) * s;
    const puff = o.kind === 'puff';
    const stem = puff ? null : [[x - sw / 2, 0], [x + sw / 2, 0], [x + sw * 0.4, sh], [x - sw * 0.4, sh]];
    const cap = capOf(o.kind, x, puff ? 0 : sh, w, h);
    const out = [];
    if (stem) out.push(card(grow(stem, 1.8), 'loam'));
    out.push(card(grow(cap, 2), 'loam'));
    if (stem) out.push(deco(stem, o.stem ?? 'cream'));
    if (o.gill && (o.kind === 'dome' || o.kind === 'flat' || o.kind === 'bell')) out.push(deco(rect(x - w * 0.42, sh, x + w * 0.42, sh + h * 0.14), o.gill, 2));
    out.push(deco(cap, o.cap, o.gill ? 3 : 2));
    if (o.kind === 'funnel') out.push(...[-0.24, 0, 0.24].map((f) => deco(band([x + f * 0.3 * w, sh + h * 0.05], [x + f * w, sh + h * 0.74], 0.5), 'loam', 3)));
    for (const [dx, dz, r] of o.spots ?? []) out.push(deco(circle(x + dx * w, (puff ? 0 : sh) + dz * h, r * s, 10), o.spot ?? 'cream', 4));
    if (o.face) {
      // the legendaries' little faces: sleepy eyes and rosy cheeks, on the stem
      const fz = sh * 0.55;
      out.push(deco(rect(x - sw * 0.32, fz, x - sw * 0.1, fz + 0.9), 'loam', 2), deco(rect(x + sw * 0.1, fz, x + sw * 0.32, fz + 0.9), 'loam', 2));
      out.push(deco(circle(x - sw * 0.34, fz - 2.2, 1.3, 8), 'rust', 2), deco(circle(x + sw * 0.34, fz - 2.2, 1.3, 8), 'rust', 2));
    }
    return out;
  };
  /** One of the game's lollipop trees: an ink trunk and a crown of two round puffs. */
  const lolly = (x, h, r, mat, flip = 1) => {
    const crownZ = h - r;
    const small = [x - flip * r * 0.62, crownZ - r * 0.28], sr = r * 0.62;
    return [
      card(rect(x - 3, 0, x + 3, crownZ), 'loam'),
      card(circle(x, crownZ, r + 2.2, 20), 'loam'),
      card(circle(small[0], small[1], sr + 2.2, 16), 'loam'),
      deco(circle(x, crownZ, r, 20), mat),
      deco(circle(small[0], small[1], sr, 16), mat, 2),
      deco(circle(x + flip * r * 0.32, crownZ + r * 0.36, r * 0.2, 10), 'peach', 2), // the glint
    ];
  };

  // ---------- the leaf-litter grid: 5 by 4 tiles, front row first ----------
  const COLS = 5, ROWS = 4, TW = 38, TD = 24, GAP = 5;
  const GX = -((COLS * TW + (COLS - 1) * GAP) / 2), GY = 36;
  const tile = (r, c) => ({ x0: GX + c * (TW + GAP), y0: GY + r * (TD + GAP), cx: GX + c * (TW + GAP) + TW / 2, cy: GY + r * (TD + GAP) + TD / 2 });
  // where the mushrooms are (two still hidden under their leaves), what's rustled, the acorns
  const MUSH = ['3,1', '3,0', '2,2', '1,3', '1,4', '0,1'];
  const SHOWN = new Set(['3,1', '2,2', '1,3', '0,1']);
  const OPEN = new Set([...SHOWN, '3,2', '2,1', '2,3', '1,2', '0,2', '0,0']);
  const ACORN = new Set(['2,4']);
  OPEN.add('2,4');
  const near = (r, c) => MUSH.filter((m) => { const [mr, mc] = m.split(',').map(Number); return Math.max(Math.abs(mr - r), Math.abs(mc - c)) === 1; }).length;
  const LEAVES = ['mustard', 'pumpkin', 'rust', 'moss'];

  const board = [lay(rect(GX - 8, GY - 8, -GX + 8, GY + ROWS * (TD + GAP) - GAP + 8), 5, 1.4, 'pupDark')];
  let z = 6.4;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const key = `${r},${c}`, t = tile(r, c);
    if (!OPEN.has(key)) {
      // still under its leaves: a raised tile with a little heap on it
      board.push(lay(rect(t.x0, t.y0, t.x0 + TW, t.y0 + TD), z, 1.2, 'kraft'));
      for (let i = 0; i < 6; i++) {
        const a = R() * Math.PI, L = 14 + R() * 8;
        board.push(lay(leaf(t.cx + (R() - 0.5) * 16, t.cy + (R() - 0.5) * 8, L, L * 0.42, a), z + 1.2 + i * 0.35, 0.35, LEAVES[(r * 7 + c * 3 + i) % 4]));
      }
      continue;
    }
    // rustled: bare soil, sunk into the board
    board.push(lay(rect(t.x0, t.y0, t.x0 + TW, t.y0 + TD), z, 0.3, 'kraftDark'));
    const zt = z + 0.3;
    if (ACORN.has(key)) {
      board.push(lay(circle(t.cx, t.cy - 1, 4.4, 12), zt, 0.8, 'pumpkin'), lay(rect(t.cx - 5, t.cy + 2, t.cx + 5, t.cy + 5), zt + 0.8, 0.6, 'pupDark'));
      continue;
    }
    if (MUSH.includes(key)) continue; // a mushroom stands here
    const n = near(r, c);
    if (!n) { board.push(lay(circle(t.cx - 6, t.cy + 2, 1.4, 6), zt, 0.3, 'pupDark'), lay(circle(t.cx + 7, t.cy - 3, 1.2, 6), zt, 0.3, 'pupDark')); continue; }
    // the knots: a dot for each mushroom next door, on threads of mycelium
    const pts = n === 1 ? [[0, 0]] : Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.4; return [Math.cos(a) * 5.5, Math.sin(a) * 4.2]; });
    for (const [dx, dy] of pts) board.push(lay(band([t.cx, t.cy], [t.cx + dx * 1.9 + (dx ? 0 : 7), t.cy + dy * 1.9 + (dy ? 0 : 3)], 0.5), zt, 0.2, 'cream'));
    for (const [dx, dy] of pts) board.push(disc(t.cx + dx, t.cy + dy, 3, zt + 0.2, 'cream', 0.6, 10));
  }

  // fallen leaves all round the board, on the grass
  const strewn = [];
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, rr = 0.55 + R() * 0.42;
    const x = Math.cos(a) * 214 * rr, y = 130 + Math.sin(a) * 104 * rr;
    if (x > GX - 12 && x < -GX + 12 && y > GY - 12 && y < GY + 128) continue;
    if (y > 168) continue; // behind: under the trees
    strewn.push(lay(leaf(x, y, 9 + R() * 6, 4 + R() * 2, R() * Math.PI), 5 + (i % 3) * 0.3, 0.3, LEAVES[i % 4]));
  }

  const G = ground('meadow', 23, [...board, ...strewn,
    // a little path of trodden earth out of the glade, past the basket
    ...[[-150, 40, 7], [-162, 58, 6], [-170, 78, 6]].map(([x, y, rr], i) => lay(blob(x, y, rr, rr * 0.6, 60 + i, 10), 5, 0.5, 'kraftDark')),
  ]);

  // ---------- the glade behind: sky, sun, hills ----------
  const arc = (rx, rz, n = 33) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI; return [Math.cos(a) * rx, Math.sin(a) * rz]; });
  const hill = (z0, amp, ph, n = 24) => {
    const pts = [[214, 0], [-214, 0]];
    for (let i = 0; i <= n; i++) { const x = -214 + (i / n) * 428; pts.push([x, z0 + amp * Math.sin(x / 70 + ph) + amp * 0.5 * Math.sin(x / 31 + ph * 2)]); }
    // keep inside the sky's arch
    return pts.map(([x, zz]) => [x, Math.min(zz, Math.sqrt(Math.max(0, 1 - (x / 212) ** 2)) * 168)]);
  };
  const SUN = [70, 112];
  const farTrees = [[-170, 50, 7, 'pumpkin'], [-122, 56, 6, 'mustard'], [-60, 46, 7, 'rust'], [8, 52, 6, 'pumpkin'], [128, 56, 7, 'mustard'], [176, 46, 6, 'rust']];
  const falling = [[-120, 140, 0.6, 'mustard'], [-40, 158, 2.2, 'rust'], [20, 128, 1.2, 'pumpkin'], [150, 136, 2.6, 'mustard'], [-176, 108, 1.8, 'pumpkin']];
  const sky = [
    card(arc(214, 172), 'peach'),
    deco(circle(SUN[0], SUN[1], 24, 28), 'cream', 2),
    deco(hill(58, 9, 0.4), 'apricot', 3),
    ...farTrees.flatMap(([x, zz, r, m]) => [deco(rect(x - 1, zz - 14, x + 1, zz - 3), 'loam', 4), deco(circle(x, zz - 2, r + 1.4, 12), 'loam', 4), deco(circle(x, zz - 2, r, 12), m, 5)]),
    deco(hill(30, 8, 2.1), 'sienna', 6),
    ...falling.map(([x, zz, a, m]) => deco(leaf(x, zz, 9, 4, a), m, 3)),
  ];

  // ---------- the pieces, back to front ----------
  const heap = (x, w, seed) => {
    const Rh = rng(seed), out = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, L = 16 + Rh() * 8;
      out.push(card(leaf(x + (t - 0.5) * w, 4 + Math.sin(Math.PI * t) * 12 + Rh() * 4, L, L * 0.42, Rh() * Math.PI), LEAVES[(i + seed) % 4]));
    }
    return out;
  };
  const basket = (x) => [
    // the mushrooms in it, peeking over the rim
    ...shroom({ x: x - 12, kind: 'dome', cap: 'oxblood', sh: 18, w: 22, h: 12, spots: [[-0.2, 0.55, 1.8], [0.2, 0.7, 1.5]] }),
    ...shroom({ x: x + 10, kind: 'funnel', cap: 'mustard', sh: 16, w: 22, h: 12 }),
    ...shroom({ x: x + 1, kind: 'puff', cap: 'cream', w: 13, h: 22, spots: [[0, 0.7, 1]] }),
    // the handle and the wicker
    card([[x - 26, 22], [x - 22, 22], [x - 20, 38], [x - 12, 47], [x, 50], [x + 12, 47], [x + 20, 38], [x + 22, 22], [x + 26, 22], [x + 23, 41], [x + 14, 51], [x, 54], [x - 14, 51], [x - 23, 41]], 'kraftDark'),
    card([[x - 30, 24], [x + 30, 24], [x + 23, 0], [x - 23, 0]], 'kraft'),
    ...[5, 11, 17].map((zz) => deco([[x - 30 + (24 - zz) * 0.29, zz], [x + 30 - (24 - zz) * 0.29, zz], [x + 30 - (24 - zz - 2) * 0.29, zz + 2], [x - 30 + (24 - zz - 2) * 0.29, zz + 2]], 'kraftDark')),
    deco(rect(x - 31, 21, x + 31, 25), 'kraftDark', 2),
  ];
  const snail = (x) => [
    card([[x - 14, 0], [x + 12, 0], [x + 16, 3], [x + 15, 12], [x + 12, 12], [x + 10, 4], [x - 12, 4]], 'loam'),
    deco([[x - 13, 1], [x + 12, 1], [x + 14, 3], [x + 13.5, 10.5], [x + 12.5, 10.5], [x + 11, 3], [x - 12, 3]], 'sand'),
    card(rect(x + 12.6, 10, x + 13.6, 17), 'loam'), card(rect(x + 14.8, 10, x + 15.8, 16), 'loam'),
    card(circle(x - 1, 11, 11.5, 20), 'loam'),
    deco(circle(x - 1, 11, 9.8, 20), 'pumpkin', 2),
    deco(circle(x - 1, 11, 6.2, 16), 'apricot', 3),
    deco(circle(x - 1, 11, 2.8, 12), 'pumpkin', 4),
  ];
  const row = (r, list) => flat(0, tile(r, 0).cy + 2, list.flatMap((o) => shroom({ s: 1.3, ...o, x: tile(r, o.c).cx + (o.dx ?? 0) * 1.3 })), 'k');

  return {
    ...G,
    pieces: [
      flat(0, 240, sky, 'k'),
      flat(0, 214, [...lolly(-186, 96, 30, 'pumpkin'), ...lolly(184, 90, 28, 'mustard', -1)]),
      flat(0, 196, [...lolly(-128, 70, 22, 'mustard', -1), ...lolly(132, 74, 23, 'rust'), ...lolly(-14, 52, 15, 'pumpkin')]),
      flat(0, 172, [...heap(-118, 60, 1), ...heap(108, 64, 2)]),
      // the mushrooms, each on its rustled tile
      row(3, [{ c: 1, kind: 'dome', cap: 'oxblood', sh: 18, w: 34, h: 19, spots: [[-0.22, 0.5, 2.6], [0.12, 0.72, 2.2], [0.3, 0.38, 1.8], [-0.02, 0.32, 1.6]], gill: 'parchment' }]),
      row(2, [{ c: 2, dx: -6, kind: 'funnel', cap: 'mustard', sh: 13, w: 24, h: 13 }, { c: 2, dx: 9, kind: 'funnel', cap: 'mustard', sh: 9, w: 17, h: 10 }]),
      row(1, [{ c: 3, kind: 'puff', cap: 'cream', w: 22, h: 24, spots: [[-0.18, 0.6, 1.2], [0.15, 0.75, 1], [0.05, 0.45, 0.9]] }]),
      row(0, [{ c: 1, kind: 'bell', cap: 'mustard', stem: 'cream', sh: 15, sw: 9, w: 26, h: 21, spots: [[-0.2, 0.55, 2], [0.18, 0.66, 1.8], [0, 0.85, 1.5]], spot: 'cream', gill: 'parchment', face: true }]),
      flat(0, 92, basket(-168), 'acc'),
      flat(0, 54, snail(160), 'acc'),
    ],
  };
}
