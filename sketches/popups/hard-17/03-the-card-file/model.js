// hard-17/03-the-card-file: memorising, the way Hard 17 does it. A desk at night, and on it a
// wooden card file, the old spaced-repetition box: playing cards filed behind divider tabs in the
// app's four colours, struggling at the front (due now), then new, then learning, and mastered at
// the back, where the gaps between reviews are longest. The hand that's due has been pulled out and
// stands beside the file as a flash card: hard 16 against a ten. On the wall, the chart and a calendar
// whose review days spread further apart; on the desk, a green banker's lamp, a mug, chips kept as
// counters, and the phone, showing the app's drill.
export default function model(k) {
  const { ground, flat, card, deco, lay, rect, circle, boxParts, rng } = k;
  const R = rng(1603);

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

  const HARD = ['HHHHHHHHHH', 'HDDDDHHHHH', 'DDDDDDDDHH', 'DDDDDDDDDD', 'HHSSSHHHHH', 'SSSSSHHHHH', 'SSSSSHHHHH', 'SSSSSHHHRR', 'SSSSSHHRRR', 'SSSSSSSSSR'];
  const ACT = { H: 'cobalt', S: 'pumpkin', D: 'emerald', P: 'violet', R: 'scarlet' };

  // ---------- the desk: wood, its grain cut to the ground's outline ----------
  const G = ground('kraft', 1603);
  const across = (y) => {
    const xs = [], P = G.groundTop;
    for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; if ((ay - y) * (by - y) < 0) xs.push(ax + (bx - ax) * (y - ay) / (by - ay)); }
    return xs.length >= 2 ? [Math.min(...xs) + 4, Math.max(...xs) - 4] : null;
  };
  const grain = [];
  for (let y = 30; y < 236; y += 9 + R() * 8) {
    const a = across(y); if (!a) continue;
    const w = a[1] - a[0], x0 = a[0] + R() * w * 0.3, x1 = a[1] - R() * w * 0.3;
    grain.push(lay(rect(x0, y, x1, y + 0.7), 5, 0.2, 'kraftDark'));
  }
  // the phone, lying on the desk, open on the drill
  const PH = { x: 128, y: 58, a: 0.18 };
  const at = (u, v) => [PH.x + u * Math.cos(PH.a) - v * Math.sin(PH.a), PH.y + u * Math.sin(PH.a) + v * Math.cos(PH.a)];
  const pr = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const phone = [
    lay(rr(-17, -30, 17, 30, 5).map(([u, v]) => at(u, v)), 5, 2, 'onyx'),
    lay(pr(-15, -27, 15, 27), 7, 0.2, 'feltDark'),
    lay(pr(-7, 9, -1, 18), 7.2, 0.2, 'ivory'), lay(pr(1, 9, 7, 18), 7.2, 0.2, 'navy'),       // the dealer's cards
    lay(pr(-7, -6, -1, 3), 7.2, 0.2, 'ivory'), lay(pr(1, -6, 7, 3), 7.2, 0.2, 'ivory'),      // the hand
    lay(pr(-13, -16, -5, -12), 7.2, 0.2, 'cobalt'), lay(pr(-4, -16, 4, -12), 7.2, 0.2, 'pumpkin'), lay(pr(5, -16, 13, -12), 7.2, 0.2, 'emerald'),
    lay(pr(-13, -22, 13, -18), 7.2, 0.2, 'scarlet'),
  ];
  G.ground.push(...grain, ...phone, ...chips(170, 92, 5, 7, 'scarlet'), ...chips(158, 108, 5, 4, 'emerald'), ...chips(-60, 66, 5, 5, 'cobalt'), ...chips(-42, 58, 5, 2, 'ivory'));

  // ---------- the wall: the chart and the calendar, pinned up ----------
  const pin = (x, z, L) => [deco(circle(x, z, 2.6, 10), 'scarlet', L)];
  const chartCard = (x0, z0) => {
    const out = [deco(rect(x0 - 4, z0 - 4, x0 + 112, z0 + 112), 'ivory', 2), deco(rect(x0 - 4, z0 + 104, x0 + 112, z0 + 112), 'feltDark', 3)];
    HARD.forEach((row, r) => [...row].forEach((a, c) => out.push(deco(rect(x0 + 6 + c * 10.2, z0 + 92 - r * 9.6, x0 + 6 + c * 10.2 + 9, z0 + 92 - r * 9.6 + 8.4), ACT[a], 3))));
    return [...out, ...pin(x0 + 54, z0 + 108, 4)];
  };
  const calendar = (x0, z0) => {
    const out = [deco(rect(x0, z0, x0 + 84, z0 + 76), 'ivory', 2), deco(rect(x0, z0 + 62, x0 + 84, z0 + 76), 'scarlet', 3)];
    // review days at widening gaps: 1, 2, 4, 8, 16, as the app's intervals grow
    const marked = new Set([1, 2, 4, 8, 16]);
    for (let d = 0; d < 28; d++) {
      const c = d % 7, r = Math.floor(d / 7), x = x0 + 5 + c * 11, z = z0 + 48 - r * 13;
      out.push(deco(rect(x, z, x + 9, z + 10), marked.has(d + 1) ? 'gold' : 'parchment', 3));
      if (marked.has(d + 1)) out.push(deco(circle(x + 4.5, z + 5, 2.2, 10), 'emerald', 4));
    }
    return [...out, ...pin(x0 + 42, z0 + 72, 4)];
  };
  // the app's progress screen, printed and pinned up: hard, soft, pairs, each bar mastered, learning,
  // struggling, new (the demo numbers from Claude's look at the app, never real ones)
  const progress = (x0, z0) => {
    const out = [deco(rect(x0, z0, x0 + 96, z0 + 70), 'ivory', 2), deco(rect(x0 + 6, z0 + 58, x0 + 50, z0 + 63), 'gold', 3)];
    [[41, 30, 6, 23], [25, 31, 11, 33], [35, 22, 4, 39]].forEach((parts, i) => {
      let x = x0 + 6; const z = z0 + 40 - i * 16, W = 84;
      parts.forEach((v, j) => { const w = (v / 100) * W; out.push(deco(rect(x, z, x + w, z + 7), ['emerald', 'mustard', 'scarlet', 'slate'][j], 3)); x += w; });
    });
    return [...out, ...pin(x0 + 48, z0 + 66, 4)];
  };
  const wall = [
    card(rr(-212, 0, 212, 166, 18), 'feltDark'),
    deco(rect(-212, 0, 212, 30), 'pupDark', 1),                                         // the wainscot
    deco(rect(-212, 28, 212, 32), 'gold', 2),
    ...chartCard(-176, 46),
    ...progress(-38, 70),
    ...calendar(98, 64),
  ];

  // ---------- the lamp, the mug ----------
  const lamp = (x) => [
    card(grow([[x - 20, 0], [x + 20, 0], [x + 16, 6], [x - 16, 6]], 1.2), 'loam'), deco([[x - 20, 0], [x + 20, 0], [x + 16, 6], [x - 16, 6]], 'gold'),
    card(rect(x - 2, 6, x + 2, 74), 'gold'),
    card(grow([[x - 34, 70], [x + 34, 70], [x + 30, 82], [x - 30, 82]], 1.4), 'gold'),
    deco([[x - 34, 70], [x + 34, 70], [x + 30, 82], [x - 30, 82]], 'emerald', 1),
    deco(rect(x - 28, 67, x + 28, 71), 'goldLight', 2),
    deco(rect(x + 18, 54, x + 19, 68), 'gold', 2), deco(circle(x + 18.5, 53, 1.8, 8), 'gold', 2),     // the pull chain
  ];
  const mug = (x) => [
    card(grow(rr(x - 10, 0, x + 10, 24, 2), 1.2), 'loam'), deco(rr(x - 10, 0, x + 10, 24, 2), 'ivory'),
    card(grow([[x + 10, 6], [x + 17, 8], [x + 17, 18], [x + 10, 20], [x + 10, 16], [x + 13, 15], [x + 13, 11], [x + 10, 10]], 1), 'loam'),
    deco([[x + 10, 6], [x + 17, 8], [x + 17, 18], [x + 10, 20], [x + 10, 16], [x + 13, 15], [x + 13, 11], [x + 10, 10]], 'ivory'),
    deco(rect(x - 10, 14, x + 10, 18), 'emerald', 1),
  ];

  // ---------- the card file ----------
  const BOX = { x0: -66, x1: 66, h: 30, d: 58 };
  const boxFront = [
    deco(rect(BOX.x0, BOX.h - 4, BOX.x1, BOX.h), 'pupDark'),
    deco(rect(-16, 12, 16, 22), 'gold', 1), deco(rect(-13, 14, 13, 20), 'ivory', 2),     // the label holder
    deco(rr(-8, 4, 8, 9, 2), 'gold', 1),                                                  // the pull
  ];
  // a row in the file: the divider (its tab in the row's colour) at the back, the edges of the cards
  // filed behind it, and the row's front card, face out, a few of its pips showing
  const SUITS = ['s', 'h', 'c', 'd'];
  const row = (tab, tabX, n, lift, seed) => {
    const out = [], top = 16 + lift;
    out.push(card(grow(rect(-60, 0, 60, top + n * 1.6 + 1), 0.6), 'charcoal'), deco(rect(-60, 0, 60, top + n * 1.6 + 1), 'sand', 1));
    out.push(deco(rr(tabX - 14, top + n * 1.6 - 2, tabX + 14, top + n * 1.6 + 9, 2), 'sand', 1), deco(rect(tabX - 11, top + n * 1.6 + 1, tabX + 11, top + n * 1.6 + 7), tab, 2));
    for (let i = n - 1; i >= 0; i--) out.push(deco(rect(-58, top + i * 1.6, 58, top + i * 1.6 + 1.1), i % 2 ? 'navy' : 'ivory', 2));
    // the front card: ivory, with a line of the suits across it
    out.push(deco(rect(-58.6, 0, 58.6, top - 0.4), 'charcoal', 3), deco(rect(-58, 0, 58, top - 1), 'ivory', 4));
    for (let i = 0; i < 9; i++) { const s = SUITS[(i + seed) % 4]; for (const p of suit(s, -48 + i * 12, top - 6, 5)) out.push(deco(p, s === 'h' || s === 'd' ? 'scarlet' : 'onyx', 5)); }
    return out;
  };
  const file = {
    kind: 'box', y: 132, ...BOX, ...boxParts({ ...BOX, wall: 'kraftDark', topMat: 'pupDark', front: boxFront }), cls: 'k',
    onTop: [
      { y: 48, meshes: row('emerald', 42, 8, 6, 0), cls: 'k' },     // mastered: the most cards, the longest gaps
      { y: 34, meshes: row('mustard', 14, 5, 3, 1), cls: 'k' },     // learning
      { y: 21, meshes: row('slate', -14, 3, 1, 2), cls: 'k' },      // new
      { y: 9, meshes: row('scarlet', -42, 1, 0, 3), cls: 'k' },     // struggling: due now
    ],
  };

  // ---------- the flash card that's due, pulled out: hard 16 against a ten ----------
  const FX = -112;   // set down to the left of the file
  const flash = (() => {
    const out = [card(grow(rect(FX - 52, 0, FX + 52, 72), 0.9), 'charcoal'), deco(rect(FX - 52, 0, FX + 52, 72), 'ivory', 1)];
    out.push(deco(rect(FX - 52, 64, FX + 52, 65.2), 'scarlet', 2));
    for (let z = 8; z < 62; z += 7) out.push(deco(rect(FX - 52, z, FX + 52, z + 0.5), 'cobalt', 2));
    out.push(...pcard(FX, 37, 17, '10', 'c', 3));                                         // the dealer's ten
    out.push(...pcard(FX - 11, 4, 19, '10', 's', 3), ...pcard(FX + 11, 4, 19, '6', 'h', 3));     // your hand
    return out;
  })();

  return {
    ...G,
    pieces: [
      flat(0, 238, wall, 'k'),
      flat(0, 196, lamp(-130), 'acc'),
      flat(0, 190, mug(150), 't'),
      file,
      flat(0, 104, flash, 'acc'),
    ],
  };
}
