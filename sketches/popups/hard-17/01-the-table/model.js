// hard-17/01-the-table: a blackjack table, seen from the player's seat. Green felt in a padded rail,
// the gold printing with its five betting spots (left empty: Hard 17 has no betting), the dealer's
// chip tray, the shoe and the discard holder. The dealer shows an ace; the player holds a hard 17,
// the app's namesake and one of its edge cases (with the dealer hitting soft 17, hard 17 against an
// ace is a surrender). A basic strategy card stands at the table's corner, as casinos allow, and
// two green-shaded lamps hang over the table, either side of the card room's H17 sign.
export default function model(k) {
  const { ground, flat, card, deco, lay, rect, circle, boxParts, rng } = k;
  const R = rng(1717);

  // ---------- helpers: shapes ----------
  const grow = (pts, e) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = (x1 - x0 + 2 * e) / (x1 - x0), sz = (z1 - z0 + 2 * e) / (z1 - z0);
    return pts.map(([x, z]) => [cx + (x - cx) * sx, cz + (z - cz) * sz]);
  };
  const rr = (x0, z0, x1, z1, r, n = 4) => {
    const out = [], c = [[x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI]];
    for (const [cx, cz, a0] of c) for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    return out;
  };
  const quad = (cx, cz, w, h, a) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, z]) => [cx + x * Math.cos(a) - z * Math.sin(a), cz + x * Math.sin(a) + z * Math.cos(a)]);

  // ---------- helpers: the suits, the cards, the chips ----------
  const heartPts = (cx, cz, s, flip = 1) => Array.from({ length: 26 }, (_, i) => {
    const t = (i / 26) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [cx + (x * s) / 32, cz + flip * ((y + 2.5) * s) / 32];
  });
  /** A suit symbol as polygons, about s wide, centred on (cx, cz). */
  const suit = (kind, cx, cz, s) => {
    if (kind === 'h') return [heartPts(cx, cz, s)];
    if (kind === 'd') return [[[cx, cz - s * 0.62], [cx + s * 0.44, cz], [cx, cz + s * 0.62], [cx - s * 0.44, cz]]];
    const stem = [[cx - s * 0.16, cz - s * 0.5], [cx + s * 0.16, cz - s * 0.5], [cx, cz - s * 0.08]];
    if (kind === 's') return [heartPts(cx, cz + s * 0.1, s * 0.92, -1), stem];
    return [circle(cx, cz + s * 0.2, s * 0.24, 12), circle(cx - s * 0.23, cz - s * 0.08, s * 0.24, 12), circle(cx + s * 0.23, cz - s * 0.08, s * 0.24, 12), stem];
  };
  const PIPS = {
    A: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
    7: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, 0.5]],
    8: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, 0.5], [0, -0.5]],
    9: [[-1, -1], [1, -1], [-1, -1 / 3], [1, -1 / 3], [-1, 1 / 3], [1, 1 / 3], [-1, 1], [1, 1], [0, 0]],
    10: [[-1, -1], [1, -1], [-1, -1 / 3], [1, -1 / 3], [-1, 1 / 3], [1, 1 / 3], [-1, 1], [1, 1], [0, 0.66], [0, -0.66]],
  };
  /** A playing card standing on a flat: its foot at z0, w wide; the pips say the rank, as on a real card. */
  const pcard = (x, z0, w, rank, s, L = 0) => {
    const h = w * 1.4, ink = s === 'h' || s === 'd' ? 'scarlet' : 'onyx';
    const base = rr(x - w / 2, z0, x + w / 2, z0 + h, w * 0.08);
    const out = [L ? deco(grow(base, 0.9), 'charcoal', L) : card(grow(base, 0.9), 'charcoal'), deco(base, 'ivory', L + 1)];
    const big = rank === 'A', ps = big ? w * 0.42 : w * 0.19;
    for (const [u, v] of PIPS[rank]) for (const p of suit(s, x + u * w * 0.22, z0 + h / 2 + v * h * 0.3, ps)) out.push(deco(p, ink, L + 2));
    for (const [cx, cz] of [[x - w * 0.36, z0 + h * 0.88], [x + w * 0.36, z0 + h * 0.12]]) for (const p of suit(s, cx, cz, w * 0.12)) out.push(deco(p, ink, L + 2));
    return out;
  };
  /** The same card face down: the app's navy back with its gold border. */
  const pback = (x, z0, w, L = 0) => {
    const h = w * 1.4, base = rr(x - w / 2, z0, x + w / 2, z0 + h, w * 0.08);
    const out = [L ? deco(grow(base, 0.9), 'charcoal', L) : card(grow(base, 0.9), 'charcoal'), deco(base, 'navy', L + 1)];
    const ix = w * 0.36, iz = h * 0.4, cz = z0 + h / 2;
    out.push(deco(rect(x - ix, cz - iz, x + ix, cz + iz), 'gold', L + 2), deco(rect(x - ix + 1, cz - iz + 1, x + ix - 1, cz + iz - 1), 'night', L + 3));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) out.push(deco(quad(x - ix * 0.6 + i * ix * 0.6, cz - iz * 0.72 + j * iz * 0.48, 3.4, 3.4, Math.PI / 4), 'navy', L + 4));
    return out;
  };
  /** A stack of chips glued to the table: n discs, a groove between each, the top chip's inlay. */
  const chips = (x, y, z, n, mat, r = 8) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(lay(circle(x, y, r * 0.96, 18), z + i * 1.7, 0.3, 'onyx'));
      out.push(lay(circle(x, y, r, 18), z + i * 1.7 + 0.3, 1.4, mat));
    }
    const top = z + n * 1.7;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; out.push(lay(quad(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.34, r * 0.2, a), top, 0.2, 'ivory')); }
    out.push(lay(circle(x, y, r * 0.5, 14), top, 0.25, 'ivory'), lay(circle(x, y, r * 0.42, 14), top + 0.25, 0.2, mat));
    return out;
  };

  // ---------- the chart (the app's, from hard17's strategyChart.ts): rows hard 8..17, dealer 2..A ----------
  const HARD = ['HHHHHHHHHH', 'HDDDDHHHHH', 'DDDDDDDDHH', 'DDDDDDDDDD', 'HHSSSHHHHH', 'SSSSSHHHHH', 'SSSSSHHHHH', 'SSSSSHHHRR', 'SSSSSHHRRR', 'SSSSSSSSSR'];
  const ACT = { H: 'cobalt', S: 'pumpkin', D: 'emerald', P: 'violet', R: 'scarlet' };

  // ---------- the floor: the card room's carpet ----------
  const G = ground('oxblood', 1717);
  const inside = (x, y) => { let c = false; const P = G.groundTop; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

  // ---------- the table: a D of felt in a padded rail, glued to the floor ----------
  const TY = 190, TR = 162, TD = 142;   // the straight dealer's edge at y TY; the curve TR wide, TD deep
  const D = (rx, ry, n = 40) => { const pts = [[rx, TY], [-rx, TY]]; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; pts.push([rx * Math.cos(a), TY + ry * Math.sin(a)]); } return pts; };
  const arcBand = (r0, r1, a0, a1, n = 28) => {   // a thin curved band of the felt's printing, as fractions of the D
    const outer = [], inner = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (a1 - a0); outer.push([TR * r1 * Math.cos(a), TY + TD * r1 * Math.sin(a)]); inner.push([TR * r0 * Math.cos(a), TY + TD * r0 * Math.sin(a)]); }
    return [...outer, ...inner.reverse()];
  };
  const carpet = [];
  for (let y = 26; y < 240; y += 22) for (let x = -216 + ((y / 22) % 2) * 14; x < 220; x += 28) {
    const onTable = ((x / (TR + 14)) ** 2 + ((y - TY) / (TD + 14)) ** 2 < 1 && y < TY + 4);
    if (!onTable && inside(x, y)) carpet.push(lay(quad(x, y, 6, 6, Math.PI / 4), 5, 0.25, R() < 0.3 ? 'gold' : 'pupDark'));
  }
  const spots = [-0.62, -0.31, 0, 0.31, 0.62].flatMap((f) => {
    const a = -Math.PI / 2 + f * 1.1, x = TR * 0.74 * Math.cos(a), y = TY + TD * 0.74 * Math.sin(a);
    return [lay(circle(x, y, 14, 22), 10.4, 0.3, 'gold'), lay(circle(x, y, 12.4, 22), 10.7, 0.3, 'felt')];
  });
  const printing = [
    lay(arcBand(0.52, 0.535, Math.PI * 1.17, Math.PI * 1.83), 10.4, 0.25, 'gold'),
    lay(arcBand(0.44, 0.455, Math.PI * 1.2, Math.PI * 1.8), 10.4, 0.25, 'gold'),
    // the suits along the band, where the casino prints its rules
    ...['s', 'h', 'c', 'd', 's', 'h', 'c'].flatMap((s, i) => {
      const a = Math.PI * (1.26 + i * 0.08), x = TR * 0.488 * Math.cos(a), y = TY + TD * 0.488 * Math.sin(a);
      return suit(s, x, y, 7).map((p) => lay(p, 10.5, 0.2, 'gold'));
    }),
  ];
  const tableLays = [
    lay(D(TR + 12, TD + 12), 5, 3, 'loam'),
    lay(D(TR, TD), 8, 2.2, 'felt'),
    lay(arcBand(1.0, 1.075, Math.PI * 1.0, Math.PI * 2.0, 40), 8, 4.4, 'loam'),         // the padded rail
    lay(arcBand(1.02, 1.04, Math.PI * 1.02, Math.PI * 1.98, 40), 12.4, 0.2, 'pupDark'), // its stitching
    ...printing, ...spots,
    // the dealer's chips set out to the right of the tray
    ...chips(-82, 176, 10.2, 5, 'scarlet'), ...chips(-64, 180, 10.2, 3, 'cobalt'),
    ...chips(-88, 160, 10.2, 2, 'ivory'),
  ];
  G.ground.push(...carpet, ...tableLays);

  // ---------- the card room's wall: the H17 sign, the lamp over the table ----------
  const stencil = (x, z, h) => {   // the app's logo letters, H 1 7, each a few strips of card
    const w = h * 0.6, st = h * 0.22, g = h * 0.16, out = [];
    out.push(rect(x, z, x + st, z + h), rect(x + w - st, z, x + w, z + h), rect(x, z + h * 0.4, x + w, z + h * 0.6));
    const x1 = x + w + g + w * 0.25;
    out.push(rect(x1, z, x1 + st, z + h), [[x1, z + h], [x1 + st, z + h], [x1, z + h * 0.74], [x1 - w * 0.3, z + h * 0.66], [x1 - w * 0.3, z + h * 0.84]]);
    const x2 = x1 + st + g;
    out.push(rect(x2, z + h - st, x2 + w, z + h), [[x2 + w - st * 1.1, z + h - st], [x2 + w, z + h - st], [x2 + w * 0.42 + st, z], [x2 + w * 0.42, z]]);
    return out;
  };
  const SIGN = { x: 0, z: 92, w: 108, h: 54 };
  const wall = [
    card(rr(-212, 0, 212, 150, 24), 'feltDark'),
    // a gold pinstripe round the wall's panel
    ...[[-198, 8, -196, 138], [196, 8, 198, 138], [-198, 136, 198, 138], [-198, 8, 198, 10]].map(([a, b, c, d]) => deco(rect(a, b, c, d), 'gold')),
    // the sign: the app's icon, green felt and white letters, in a gold frame
    deco(rr(SIGN.x - SIGN.w / 2 - 5, SIGN.z - SIGN.h / 2 - 5, SIGN.x + SIGN.w / 2 + 5, SIGN.z + SIGN.h / 2 + 5, 10), 'gold', 1),
    deco(rr(SIGN.x - SIGN.w / 2, SIGN.z - SIGN.h / 2, SIGN.x + SIGN.w / 2, SIGN.z + SIGN.h / 2, 8), 'felt', 2),
    ...stencil(SIGN.x - 42, SIGN.z - 17, 34).map((p) => deco(p, 'ivory', 3)),
    // wall sconces either side, glowing
    ...[-150, 150].flatMap((x) => [deco(rect(x - 1, 70, x + 1, 90), 'gold', 1), deco([[x - 12, 90], [x + 12, 90], [x + 7, 106], [x - 7, 106]], 'lamp', 2), deco(rect(x - 13, 88, x + 13, 91), 'gold', 3)]),
  ];
  // two lamps over the table, hanging from the top of the wall: green banker's shades, lit beneath
  const lamp = (x) => [
    card(rect(x - 1, 90, x + 1, 150), 'gold'),
    card(grow([[x - 26, 72], [x + 26, 72], [x + 15, 90], [x - 15, 90]], 1.4), 'gold'),
    deco([[x - 26, 72], [x + 26, 72], [x + 15, 90], [x - 15, 90]], 'emerald', 1),
    deco(rect(x - 20, 69, x + 20, 73), 'goldLight', 2),
  ];

  // ---------- on the table: the tray, the shoe, the discards ----------
  const TRAY = { x0: -50, x1: 50, h: 9, d: 18 };
  const trayTop = [];
  const COLS = ['ivory', 'scarlet', 'scarlet', 'cobalt', 'emerald', 'emerald', 'onyx', 'cobalt', 'scarlet', 'ivory'];
  COLS.forEach((m, i) => {
    const x0 = TRAY.x0 + 3 + i * 9.4;
    trayTop.push(lay(rect(x0, 3, x0 + 8.4, 15), 0.4, 1.2, m));
    for (let j = 0; j < 4; j++) trayTop.push(lay(rect(x0, 4.4 + j * 2.6, x0 + 8.4, 5 + j * 2.6), 1.6, 0.2, 'onyx'));
  });
  const tray = { kind: 'box', y: 170, ...TRAY, ...boxParts({ ...TRAY, wall: 'charcoal', topMat: 'onyx', top: trayTop, front: [deco(rect(TRAY.x0, TRAY.h - 2, TRAY.x1, TRAY.h), 'gold')] }), cls: 'k' };
  const SHOE = { x0: 86, x1: 118, h: 20, d: 24 };
  const shoe = {
    kind: 'box', y: 160, ...SHOE,
    ...boxParts({ ...SHOE, wall: 'onyx', topMat: 'charcoal', front: [deco(rect(SHOE.x0 + 4, 4, SHOE.x1 - 4, 14), 'charcoal'), deco(rect(SHOE.x0 + 8, 6, SHOE.x1 - 8, 8), 'navy', 2)] }),
    cls: 'k', onTop: [{ y: 6, meshes: pback(102, 0, 18), cls: 'k' }],
  };
  const DISC = { x0: -124, x1: -100, h: 14, d: 18 };
  const discards = {
    kind: 'box', y: 162, ...DISC,
    ...boxParts({ ...DISC, wall: 'onyx', topMat: 'onyx', top: Array.from({ length: 6 }, (_, i) => lay(rect(DISC.x0 + 3, 3 + i * 2.4, DISC.x1 - 3, 4.4 + i * 2.4), 0.4, 0.4 + i * 0.1, i % 2 ? 'ivory' : 'navy')) }),
    cls: 'k',
  };

  // ---------- the hands: the dealer's ace and hole card; the player's hard 17 ----------
  const dealer = [...pcard(-18, 0, 30, 'A', 'c'), ...pback(18, 0, 30)];
  const player = [...pcard(-21, 0, 36, '10', 's'), ...pcard(21, 0, 36, '7', 'h')];

  // ---------- the basic strategy card at the table's corner ----------
  const stratCard = (x) => {
    const out = [card(grow(rect(x - 30, 0, x + 30, 40), 1), 'gold'), deco(rect(x - 30, 0, x + 30, 40), 'ivory', 1)];
    out.push(deco(rect(x - 27, 33, x + 27, 37), 'feltDark', 2));
    HARD.forEach((row, r) => [...row].forEach((a, c) => out.push(deco(rect(x - 26 + c * 5.2, 30 - (r + 1) * 2.9, x - 26 + c * 5.2 + 4.6, 30 - (r + 1) * 2.9 + 2.5), ACT[a], 2))));
    return out;
  };

  return {
    ...G,
    pieces: [
      flat(0, 240, wall, 'k'),
      flat(0, 226, [...lamp(-86), ...lamp(86)], 'acc'),
      tray, shoe, discards,
      flat(0, 140, dealer, 'acc'),
      flat(0, 84, player, 'acc'),
      flat(0, 62, stratCard(-150), 't'),
    ],
  };
}
