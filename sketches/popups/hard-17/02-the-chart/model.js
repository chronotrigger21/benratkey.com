// hard-17/02-the-chart: the basic strategy chart, the thing Hard 17 exists to put in your head. The
// app's whole chart stands at the back as a board, every one of its 280 hands (hard totals, soft
// totals, pairs) coloured with the app's own action buttons: hit blue, stand amber, double green,
// split purple, surrender red. One cell is ringed in gold: hard 17 against an ace. In front, the
// drill deals that very hand, and the five answers stand on the felt as chips; the right one, red
// for surrender, has stepped forward. A ribbon-spread deck and a few stacks of chips lie around.
export default function model(k) {
  const { ground, flat, card, deco, lay, rect, circle } = k;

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

  // ---------- the chart, the app's own (hard17's strategyChart.ts), dealer 2..A in each row ----------
  // H hit, S stand, D double, P split, R surrender; the pair rows that don't split show the play
  // they fall back to, as the app grades them. 100 + 80 + 100 = the app's 280 hands.
  const HARD = ['HHHHHHHHHH', 'HDDDDHHHHH', 'DDDDDDDDHH', 'DDDDDDDDDD', 'HHSSSHHHHH', 'SSSSSHHHHH', 'SSSSSHHHHH', 'SSSSSHHHRR', 'SSSSSHHRRR', 'SSSSSSSSSR'];
  const SOFT = ['HHHDDHHHHH', 'HHHDDHHHHH', 'HHDDDHHHHH', 'HHDDDHHHHH', 'HDDDDHHHHH', 'DDDDDSSHHH', 'SSSSDSSSSS', 'SSSSSSSSSS'];
  const PAIR = ['PPPPPPHHHH', 'PPPPPPHHHH', 'HHHPPHHHHH', 'DDDDDDDDHH', 'PPPPPHHHHH', 'PPPPPPHHHH', 'PPPPPPPPPR', 'PPPPPSPPSS', 'SSSSSSSSSS', 'PPPPPPPPPP'];
  const ACT = { H: 'cobalt', S: 'pumpkin', D: 'emerald', P: 'violet', R: 'scarlet' };

  // ---------- the felt ----------
  const G = ground('felt', 2817);
  // a ribbon-spread deck at the back left, glued down card over card
  const ribbon = [];
  for (let i = 0; i < 13; i++) {
    const a = -0.5 + i * 0.07, cx = -178 + i * 7, cy = 150 + Math.sin(i * 0.3) * 4;
    ribbon.push(lay(quad(cx, cy, 22, 31, a), 5 + i * 0.35, 0.3, 'charcoal'), lay(quad(cx, cy, 21, 30, a), 5.3 + i * 0.35, 0.05, i === 12 ? 'ivory' : 'navy'));
  }
  // the last card turned over: the seven of hearts' twin
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, 0.5]]) {
    const a = -0.5 + 12 * 0.07, ox = u * 4.6, oy = v * 8.4, cx = -178 + 12 * 7 + ox * Math.cos(a) - oy * Math.sin(a), cy = 150 + Math.sin(12 * 0.3) * 4 + ox * Math.sin(a) + oy * Math.cos(a);
    for (const p of suit('h', cx, cy, 4)) ribbon.push(lay(p, 9.6, 0.1, 'scarlet'));
  }
  G.ground.push(...ribbon,
    ...chips(150, 74, 5, 6, 'emerald'), ...chips(168, 86, 5, 4, 'scarlet'), ...chips(146, 96, 5, 9, 'ivory'),
    ...chips(-150, 84, 5, 3, 'cobalt'), ...chips(-130, 74, 5, 5, 'pumpkin'));

  // ---------- the chart board at the back ----------
  const CELL = 10.6, GAP = 1.2, LAB = 7;
  const panelW = LAB + 10 * CELL;
  const board = [];
  const B = { x0: -206, x1: 206, z0: 0, z1: 150 };
  board.push(card(rr(B.x0, B.z0, B.x1, B.z1, 14), 'feltDark'));
  board.push(deco(rr(B.x0 + 6, 6, B.x1 - 6, B.z1 - 6, 8), 'gold', 1));
  board.push(deco(rr(B.x0 + 8, 8, B.x1 - 8, B.z1 - 8, 7), 'ivory', 2));
  const top = B.z1 - 24;
  const panel = (x0, rows, mark) => {
    // the header: the dealer's up cards, 2 to A, as little cards along the top
    for (let c = 0; c < 10; c++) {
      const cx = x0 + LAB + c * CELL + CELL / 2;
      board.push(deco(rect(cx - 3.6, top + 3, cx + 3.6, top + 12.6), 'charcoal', 3), deco(rect(cx - 3, top + 3.6, cx + 3, top + 12), 'ivory', 4));
      board.push(deco(circle(cx, top + 7.8, 1.3, 8), c % 2 ? 'scarlet' : 'onyx', 5));
    }
    rows.forEach((row, r) => {
      const z1 = top - r * CELL, z0 = z1 - CELL + GAP;
      board.push(deco(rect(x0, z0, x0 + LAB - GAP, z1 - GAP / 2), 'feltDark', 3));     // the row's label tab
      [...row].forEach((a, c) => {
        const x = x0 + LAB + c * CELL;
        if (mark && mark[0] === r && mark[1] === c) board.push(deco(rect(x - 2.6, z0 - 2.6, x + CELL - GAP + 2.6, z1 - GAP / 2 + 2.6), 'gold', 3));
        board.push(deco(rect(x, z0, x + CELL - GAP, z1 - GAP / 2), ACT[a], 4));
      });
    });
  };
  const span = 3 * panelW + 2 * 14, px = -span / 2;
  panel(px, HARD, [9, 9]);                          // hard 17 against an ace: surrender
  panel(px + panelW + 14, SOFT);
  panel(px + 2 * (panelW + 14), PAIR);
  // the key along the bottom: the five plays, in the app's button colours
  const kz = top - 8 * CELL - 12, kx = px + panelW + 14 + LAB + 5 * CELL;   // under the soft panel, the shortest
  ['H', 'S', 'D', 'P', 'R'].forEach((a, i) => { const x = kx + (i - 2) * 21; board.push(deco(rr(x - 8.5, kz, x + 8.5, kz + 7, 2), ACT[a], 3)); });

  // ---------- the drill: the dealer's ace, the player's hard 17 ----------
  const dealer = [...pcard(-18, 0, 28, 'A', 'c'), ...pback(18, 0, 28)];
  const player = [...pcard(-21, 0, 34, '10', 's'), ...pcard(21, 0, 34, '7', 'h')];

  // ---------- the five answers, as chips standing on edge ----------
  const chipFace = (x, r, mat, L = 0) => {
    const out = [L ? deco(circle(x, r, r + 1, 28), 'onyx', L) : card(circle(x, r, r + 1, 28), 'onyx'), deco(circle(x, r, r, 28), mat, L + 1)];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; out.push(deco(quad(x + Math.cos(a) * r * 0.82, r + Math.sin(a) * r * 0.82, r * 0.3, r * 0.2, a), 'ivory', L + 2)); }
    out.push(deco(circle(x, r, r * 0.56, 22), 'ivory', L + 2), deco(circle(x, r, r * 0.48, 22), mat, L + 3));
    return out;
  };
  const answers = ['H', 'S', 'D', 'P'].flatMap((a, i) => chipFace(-108 + i * 46, 15, ACT[a]));
  const right = [deco(circle(96, 18, 23, 30), 'goldLight'), ...chipFace(96, 18, 'scarlet', 1)];

  return {
    ...G,
    pieces: [
      flat(0, 238, board, 'k'),
      flat(0, 150, dealer, 'acc'),
      flat(0, 110, player, 'acc'),
      flat(0, 74, answers, 't'),
      flat(0, 60, right, 'acc'),
    ],
  };
}
