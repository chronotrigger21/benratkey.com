// Hard 17's pop-up: hard-17/05-the-table-3, approved by Ben on 2026-12-12 (the concept and its
// history: sketches/popups/hard-17/, docs/popups/hard-17.md). A blackjack table, stripped to its
// core: the table is the ground itself, green felt in a padded rail, with nothing on it but four
// cards standing on the felt, the dealer's ace and hole card and the player's hard 17. Behind, the
// card room's wall with the H17 sign in its gold frame and two green banker's lamps.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle } = k;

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
  // ---------- the table, which is the whole ground: a D of felt in a padded rail ----------
  const TY = 234, TR = 178, TD = 158;   // the straight dealer's edge at y TY; the curve TR wide, TD deep
  const FELT = 6.4;                     // the felt's top: the cards stand here
  const D = (rx, ry, n = 44) => { const pts = [[rx, TY], [-rx, TY]]; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; pts.push([rx * Math.cos(a), TY + ry * Math.sin(a)]); } return pts; };
  const arcBand = (r0, r1, n = 44) => {
    const outer = [], inner = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; outer.push([TR * r1 * Math.cos(a), TY + TD * r1 * Math.sin(a)]); inner.push([TR * r0 * Math.cos(a), TY + TD * r0 * Math.sin(a)]); }
    return [...outer, ...inner.reverse()];
  };
  const ground = [
    lay(D(TR + 12, TD + 12), 0, FELT - 0.4, 'loam'),
    lay(D(TR, TD), 0, FELT, 'felt'),
    lay(arcBand(1.0, 1.075), 0, FELT + 2.6, 'loam'),            // the padded rail, standing proud of the felt
    lay(arcBand(1.025, 1.045), FELT + 2.6, 0.2, 'pupDark'),     // its stitching
  ];

  // ---------- the card room's wall: the H17 sign, the lamps ----------
  const stencil = (x, z, h) => {   // the app's logo letters, H 1 7, each a few strips of card
    const w = h * 0.6, st = h * 0.22, g = h * 0.16, out = [];
    out.push(rect(x, z, x + st, z + h), rect(x + w - st, z, x + w, z + h), rect(x, z + h * 0.4, x + w, z + h * 0.6));
    const x1 = x + w + g + w * 0.25;
    out.push(rect(x1, z, x1 + st, z + h), [[x1, z + h], [x1 + st, z + h], [x1, z + h * 0.74], [x1 - w * 0.3, z + h * 0.66], [x1 - w * 0.3, z + h * 0.84]]);
    const x2 = x1 + st + g;
    out.push(rect(x2, z + h - st, x2 + w, z + h), [[x2 + w - st * 1.1, z + h - st], [x2 + w, z + h - st], [x2 + w * 0.42 + st, z], [x2 + w * 0.42, z]]);
    return out;
  };
  /** Move polygons so their bounding box is centred on (cx, cz). */
  const centre = (polys, cx, cz) => {
    const all = polys.flat(), xs = all.map((p) => p[0]), zs = all.map((p) => p[1]);
    const dx = cx - (Math.min(...xs) + Math.max(...xs)) / 2, dz = cz - (Math.min(...zs) + Math.max(...zs)) / 2;
    return polys.map((p) => p.map(([x, z]) => [x + dx, z + dz]));
  };
  const WALL_H = 196;
  const SIGN = { x: 0, z: 144, w: 108, h: 54 };   // its frame's top 8 below the gold trim (04 touched it)
  const wall = [
    card(rr(-212, 0, 212, WALL_H, 24), 'feltDark'),
    ...[[-198, 8, -196, WALL_H - 12], [196, 8, 198, WALL_H - 12], [-198, WALL_H - 14, 198, WALL_H - 12], [-198, 8, 198, 10]].map(([a, b, c, d]) => deco(rect(a, b, c, d), 'gold')),
    deco(rr(SIGN.x - SIGN.w / 2 - 5, SIGN.z - SIGN.h / 2 - 5, SIGN.x + SIGN.w / 2 + 5, SIGN.z + SIGN.h / 2 + 5, 10), 'gold', 1),
    deco(rr(SIGN.x - SIGN.w / 2, SIGN.z - SIGN.h / 2, SIGN.x + SIGN.w / 2, SIGN.z + SIGN.h / 2, 8), 'felt', 2),
    ...centre(stencil(0, 0, 34), SIGN.x, SIGN.z).map((p) => deco(p, 'ivory', 3)),
  ];
  // two lamps hanging from the top of the wall: green banker's shades, lit beneath
  const lamp = (x) => [
    card(rect(x - 1, 140, x + 1, WALL_H), 'gold'),
    card(grow([[x - 28, 120], [x + 28, 120], [x + 16, 140], [x - 16, 140]], 1.4), 'gold'),
    deco([[x - 28, 120], [x + 28, 120], [x + 16, 140], [x - 16, 140]], 'emerald', 1),
    deco(rect(x - 22, 117, x + 22, 121), 'goldLight', 2),
  ];

  // ---------- the hands, a little over twice 01's (wider would hide the dealer's behind the player's): the dealer's ace and hole card, the player's hard 17 ----------
  const dealer = [...pcard(-37, 0, 64, 'A', 'c'), ...pback(37, 0, 64)];
  const player = [...pcard(-43, 0, 76, '10', 's'), ...pcard(43, 0, 76, '7', 'h')];

  return {
    groundZ: FELT,
    ground,
    groundTop: D(TR + 12, TD + 12),
    pieces: [
      flat(0, TY - 4, wall, 'k'),
      flat(0, TY - 8, [...lamp(-138), ...lamp(138)], 'acc'),
      flat(0, 218, dealer, 'acc'),
      flat(0, 110, player, 'acc'),
    ],
  };
}
