// monoco/01-the-control-room: Monoco as the hub everything runs from. A gold-on-black control room:
// on the back wall, the day's board (the Today / Tomorrow / All tabs, two columns of tasks, each
// with its checkbox and its project's glowing dot, a clock above, since it's checked close to
// hourly); in the middle, the console, with the inbox tray and a progress dial on top; in front,
// two of the AI agents hooked in over MCP, each carrying a card to the console along
// gold rails in the floor. Cards ride the rails in, the way tasks arrive from the agents.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, boxParts } = k;

  const roundRect = (x0, z0, x1, z1, r, n = 5) => {
    const pts = [];
    const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI);
    return pts;
  };
  const wedge = (cx, cz, r0, r1, a0, a1) => [[cx + Math.cos(a0) * r0, cz + Math.sin(a0) * r0], [cx + Math.cos(a0) * r1, cz + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, cz + Math.sin(a1) * r1], [cx + Math.cos(a1) * r0, cz + Math.sin(a1) * r0]];
  const band = ([ax, ay], [bx, by], w) => { const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; return [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]; };
  const at = (cx, z, s) => (pts) => pts.map(([x, y]) => [cx + x * s, z + y * s]);
  const GLOW = ['oxblood', 'forest', 'slate', 'ginger', 'gold', 'cream'];

  // ---------- the floor: black, a gold border, gold rails to the console ----------
  const floor = rect(-222, 15, 222, 245);
  const ground = [
    lay(rect(-226, 11, 226, 249), 0, 3, 'gold'),
    lay(floor, 3, 2, 'onyx'),
    lay(rect(-212, 24, 212, 236), 5, 0.3, 'gold'),
    lay(rect(-209, 27, 209, 233), 5.3, 0.3, 'onyx'),
    // the rails: from each agent to the console, and up the middle; cards riding them
    ...[-1, 1].flatMap((s) => [
      lay(band([s * 150, 34], [s * 150, 112], 3), 5.6, 0.3, 'gold'),
      lay(band([s * 150, 110], [s * 92, 146], 3), 5.6, 0.3, 'gold'),
      lay(circle(s * 150, 111, 5, 12), 5.9, 0.3, 'gold'),
    ]),
    lay(rect(-3, 30, 3, 150), 5.6, 0.3, 'gold'),
    ...[[-150, 56, 0.1], [150, 72, -0.08], [-118, 130, -0.5], [0, 128, 0.04], [133, 121, 0.55]].flatMap(([x, y, a], i) => {
      const c = Math.cos(a), sn = Math.sin(a), R = (pts) => pts.map(([px, py]) => [x + px * c - py * sn, y + px * sn + py * c]);
      return [lay(R(rect(-9, -12, 9, 12)), 6.2 + i * 0.3, 0.3, 'cream'), lay(R(rect(-5, 3, 5, 5)), 6.35 + i * 0.3, 0.2, 'gold'), lay(R(rect(-5, -3, 3, -1)), 6.35 + i * 0.3, 0.2, 'charcoal')];
    }),
    ...[48, 76, 104].map((y) => lay(circle(0, y, 4, 10), 5.9, 0.3, 'goldLight')),
  ];

  // ---------- the board: tabs, two columns of tasks, a clock ----------
  const rows = [];
  [[-150, -8], [8, 150]].forEach(([x0, x1], col) => {
    for (let r = 0; r < 6; r++) {
      const z = 128 - r * 18, done = (r + col * 2) % 5 === 0;
      const len = 40 + ((r * 37 + col * 23) % 70);
      rows.push(
        deco(rect(x0 + 6, z, x0 + 16, z + 10), 'gold', 2),
        deco(rect(x0 + 8, z + 2, x0 + 14, z + 8), done ? 'goldLight' : 'onyx', 3),
        deco(rect(x0 + 22, z + 3, Math.min(x0 + 22 + len, x1 - 16), z + 7), done ? 'charcoal' : 'cream', 2),
        deco(circle(x1 - 8, z + 5, 3.4, 10), GLOW[(r + col * 3) % GLOW.length], 2),
      );
    }
  });
  const board = [
    card([[-170, 0], [-160, 0], [-160, 18], [160, 18], [160, 0], [170, 0], [170, 168], [22, 168], [22, 172], [-22, 172], [-22, 168], [-170, 168]], 'onyx'),
    card(circle(0, 186, 24, 28), 'onyx'),
    deco(rect(-170, 164, 170, 168), 'gold'),
    deco(rect(-170, 18, 170, 22), 'gold'),
    deco(rect(-160, 30, 160, 158), 'charcoal'),
    // the tabs: Today (on), Tomorrow, All
    deco(roundRect(-150, 146, -100, 155, 4), 'gold', 2),
    deco(roundRect(-94, 146, -44, 155, 4), 'gold', 2), deco(roundRect(-92, 148, -46, 153, 3), 'charcoal', 3),
    deco(roundRect(-38, 146, 12, 155, 4), 'gold', 2), deco(roundRect(-36, 148, 10, 153, 3), 'charcoal', 3),
    deco(rect(-1, 34, 1, 140), 'onyx', 2),
    ...rows,
    // the clock
    deco(circle(0, 186, 20, 28), 'gold'),
    deco(circle(0, 186, 17, 26), 'onyx', 2),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return deco(wedge(0, 186, 13, 16, a - 0.06, a + 0.06), 'gold', 3); }),
    deco([[-1, 185], [1, 187], [9, 192], [9, 191]], 'goldLight', 4),
    deco([[-1.2, 187], [1.2, 187], [0.8, 199], [-0.8, 199]], 'goldLight', 4),
    deco(circle(0, 186, 2, 8), 'gold', 5),
  ];

  // ---------- the console ----------
  const CON = { x0: -118, x1: 118, h: 52, d: 34 };
  const front = [
    deco(rect(-118, 0, 118, 5), 'gold'), deco(rect(-118, 47, 118, 52), 'gold'),
    // three small screens: a list, a calendar, the journal
    ...[-80, 0, 80].map((cx) => deco(roundRect(cx - 28, 14, cx + 28, 42, 4), 'charcoal')),
    ...[0, 1, 2, 3].map((i) => deco(rect(-102, 34 - i * 5.5, -102 + [40, 30, 44, 22][i], 36 - i * 5.5), 'goldLight', 2)),
    ...Array.from({ length: 12 }, (_, i) => deco(rect(-24 + (i % 4) * 12.5, 34 - Math.floor(i / 4) * 7, -15 + (i % 4) * 12.5, 39 - Math.floor(i / 4) * 7), i === 5 ? 'goldLight' : 'gold', 2)),
    ...[0, 1, 2, 3].map((i) => deco(rect(58, 34 - i * 5.5, 102, 36 - i * 5.5), i === 0 ? 'goldLight' : 'gold', 2)),
    ...[-100, -60, -20, 20, 60, 100].map((x, i) => deco(circle(x, 8.5, 2.4, 8), i % 3 === 0 ? 'goldLight' : 'gold', 2)),
  ];
  const tray = [
    card(rect(-100, 0, -24, 7), 'gold'),
    ...[0, 1, 2, 3].map((i) => card([[-96 + i * 18, 7], [-82 + i * 18, 7], [-82 + i * 18, 26 + (i % 2) * 3], [-96 + i * 18, 26 + (i % 2) * 3]], 'cream')),
    ...[0, 1, 2, 3].map((i) => deco(rect(-93 + i * 18, 18, -85 + i * 18, 20), 'gold')),
  ];
  const dial = [
    card([[52, 0], [100, 0], [92, 6], [60, 6]], 'onyx'),
    card(circle(76, 26, 22, 28), 'onyx'),
    ...Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 - (i / 10) * Math.PI * 2; return deco(wedge(76, 26, 13, 19, a - 0.25, a + 0.25), i < 7 ? 'goldLight' : 'charcoal'); }),
    deco(circle(76, 26, 9, 16), 'gold', 2),
  ];
  const console_ = {
    kind: 'box', y: 160, ...CON,
    ...boxParts({ ...CON, wall: 'onyx', topMat: 'onyx', front }),
    onTop: [{ y: 8, meshes: [...tray, ...dial], cls: 'acc' }],
  };

  // ---------- the agents: one round-headed, one square-headed, each with a card ----------
  const agent = (P, round, glow) => [
    card(P(rect(-16, 0, 16, 7)), 'charcoal'),
    ...[-10, 0, 10].map((x) => deco(P(circle(x, 3.5, 2.6, 8)), 'gold')),
    card(P(roundRect(-14, 7, 14, 38, 4)), 'onyx'),
    deco(P(roundRect(-9, 13, 9, 31, 3)), 'gold'),
    deco(P(circle(0, 22, 4, 12)), glow, 2),
    card(P(rect(-3, 38, 3, 42)), 'charcoal'),
    card(P(round ? [...Array.from({ length: 16 }, (_, i) => { const a = Math.PI + (i / 15) * Math.PI; return [Math.cos(a) * 13, 42 - Math.sin(a) * 12]; })] : roundRect(-12, 42, 12, 62, 3)), 'onyx'),
    deco(P(round ? rect(-8, 48, 8, 52) : rect(-8, 49, 8, 54)), 'goldLight'),
    card(P(rect(-1, round ? 54 : 62, 1, round ? 62 : 70)), 'gold'),
    deco(P(circle(0, round ? 63 : 71, 2.6, 8)), 'goldLight'),
    // an arm, and the card it carries
    card(P([[14, 26], [26, 30], [26, 33], [14, 30]]), 'gold'),
    card(P([[22, 22], [42, 26], [40, 48], [20, 44]]), 'cream'),
    deco(P([[25, 38], [37, 40], [37, 42], [25, 40]]), 'charcoal'),
    deco(P([[25, 32], [33, 33.5], [33, 35.5], [25, 34]]), 'charcoal'),
    deco(P([[25, 26.5], [29, 27.2], [29, 31], [25, 30.3]]), 'gold'),
  ];
  const mirror = (P) => (pts) => P(pts.map(([x, y]) => [-x, y]));

  return {
    groundZ: 5,
    ground,
    groundTop: floor,
    pieces: [
      flat(0, 240, board, 'k'),
      console_,
      flat(0, 104, agent(at(-150, 0, 1.4), true, 'goldLight'), 'acc'),
      flat(0, 104, agent(mirror(at(150, 0, 1.4)), false, 'gold'), 'acc'),
    ],
  };
}
