// memex/01-the-desk: Vannevar Bush's memex, the machine itself, as a 1945 magazine illustration
// might have drawn it: a desk with two viewing screens, a keyboard and banks of levers, in a study
// whose back wall is microfilm archive cabinets either side of an arched window with the sun coming
// up. Arching over the desk, the app icon's double strand: the trail. In front, on the floor, the
// four things it keeps: books, a TV set, a film reel, a game controller.
export default function model(k) {
  const { flat, card, deco, lay, rect, circle, arch, boxParts } = k;

  /** A rectangle with rounded corners (radius r), as an outline. */
  const roundRect = (x0, z0, x1, z1, r, n = 5) => {
    const pts = [];
    const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI);
    return pts;
  };
  /** One strand of the trail: a band `w` wide along an arch from x0 to x1, `h` high, twisting `turns` times. */
  const strand = (x0, x1, h, amp, turns, sign, w = 5, n = 64) => {
    const top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t;
      const zc = h * Math.sin(Math.PI * t) + sign * amp * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * turns * t);
      top.push([x, zc + w / 2]); bot.push([x, Math.max(0, zc - w / 2)]);
    }
    return [...bot, ...top.reverse()];
  };

  // ---------- the floor: a study, boards and a rug ----------
  const floor = rect(-222, 15, 222, 245);
  const boards = Array.from({ length: 9 }, (_, i) => lay(rect(-222, 38 + i * 24, 222, 38.8 + i * 24), 5, 0.3, 'kraftDark'));
  const ground = [
    lay(rect(-226, 11, 226, 249), 0, 3, 'kraftDark'),
    lay(floor, 3, 2, 'kraft'),
    ...boards,
    lay(rect(-150, 64, 150, 178), 5.3, 1, 'oxblood'),     // the rug
    lay(rect(-140, 72, 140, 170), 6.3, 0.5, 'cream'),
    lay(rect(-134, 77, 134, 165), 6.8, 0.5, 'oxblood'),
  ];

  // ---------- the back wall ----------
  const REELS = ['oxblood', 'forest', 'ginger', 'slate', 'cream'];
  const cabinet = (x0, x1) => [
    card(rect(x0, 0, x1, 160), 'slate'),
    deco(rect(x0 - 3, 154, x1 + 3, 162), 'charcoal'),
    deco(rect(x0 - 2, 0, x1 + 2, 5), 'charcoal'),
    ...REELS.flatMap((mat, r) => {
      const z = 10 + r * 29;
      return [
        deco(rect(x0 + 5, z, x1 - 5, z + 25), 'charcoal'),
        ...[0, 1, 2, 3].flatMap((c) => {
          const x = x0 + 17 + c * ((x1 - x0 - 34) / 3);
          return [deco(circle(x, z + 12.5, 9.5, 14), mat, 2), deco(circle(x, z + 12.5, 3, 8), 'charcoal', 3)];
        }),
      ];
    }),
  ];
  // the arched window: pilasters, a sunrise, its rays
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.1 + 0.8 * (i / 8)), r0 = 32, r1 = 96, s = 0.07;
    return deco([[Math.cos(a - s) * r0, 70 + Math.sin(a - s) * r0], [Math.cos(a + s) * r0, 70 + Math.sin(a + s) * r0], [Math.cos(a) * r1, 70 + Math.sin(a) * r1]], 'lamp', 3);
  });
  const windowWall = [
    card(arch(-92, 0, 92, 206, 14), 'parchment'),
    deco(arch(-62, 30, 62, 188, 12), 'charcoal'),
    deco(arch(-56, 36, 56, 182, 12), 'cream', 2),
    ...rays,
    deco(circle(0, 70, 26, 18), 'lamp', 3),
    deco([[-56, 36], [56, 36], [56, 62], [30, 72], [4, 64], [-24, 74], [-56, 60]], 'meadow', 4), // the far hills, over the sun's lower half
    deco(rect(-1.5, 36, 1.5, 182), 'charcoal', 5), deco(rect(-56, 108, 56, 111), 'charcoal', 5),
    deco(rect(-86, 0, -70, 190), 'cream'), deco(rect(70, 0, 86, 190), 'cream'),
    deco(rect(-90, 184, -66, 192), 'kraft', 2), deco(rect(66, 184, 90, 192), 'kraft', 2),
    deco(rect(-90, 0, -66, 8), 'kraft', 2), deco(rect(66, 0, 90, 8), 'kraft', 2),
  ];

  // ---------- the desk ----------
  const desk = { x0: -118, x1: 118, h: 60, d: 46 };
  const keys = [0, 1, 2].flatMap((r) => Array.from({ length: 8 }, (_, c) => deco(rect(-40 + c * 10.2, 27 + r * 6.4, -32.5 + c * 10.2, 31.6 + r * 6.4), 'cream', 2)));
  const levers = [0, 1, 2, 3, 4].flatMap((i) => {
    const x = -101 + i * 10.5, up = i % 2 ? 40 : 34;
    return [deco(rect(x, 18, x + 3, up), 'slate', 2), deco(circle(x + 1.5, up + 2, 3.2, 8), i === 2 ? 'lamp' : 'oxblood', 3)];
  });
  const buttons = [0, 1].flatMap((r) => [0, 1, 2, 3].map((c) => deco(circle(62 + c * 12, 38 - r * 12, 3.6, 10), ['lamp', 'cream', 'oxblood', 'cream'][(c + r) % 4], 2)));
  const dp = boxParts({ ...desk, wall: 'kraftDark', topMat: 'kraft', top: [lay(rect(-96, 4, 96, 26), 1.6, 0.6, 'forest'), lay(rect(-90, 8, -40, 22), 2.2, 0.4, 'cream')], front: [
    deco(rect(desk.x0, 54, desk.x1, 60), 'kraft'),
    deco(rect(-108, 12, -50, 47), 'charcoal'), ...levers,
    deco(rect(-44, 23, 44, 48), 'charcoal'), ...keys,
    deco(rect(50, 12, 108, 47), 'charcoal'), ...buttons,
    deco(rect(-40, 4, 40, 18), 'kraft'), deco(rect(-9, 10, 9, 12.5), 'lamp', 2),
  ] });
  // the two screens: a page of a book on the left, a frame of film on the right
  const pageLines = (x0, x1) => Array.from({ length: 8 }, (_, i) => deco(rect(x0, 16 + i * 7, x1 - ((i * 7) % 13), 17.6 + i * 7), 'slate', 2));
  const sprockets = Array.from({ length: 8 }, (_, i) => [deco(rect(26 + i * 8.6, 9, 30 + i * 8.6, 12), 'cream', 3), deco(rect(26 + i * 8.6, 68, 30 + i * 8.6, 71), 'cream', 3)]).flat();
  const screens = [
    card(rect(-104, 0, -10, 82), 'charcoal'),
    deco(rect(-98, 6, -16, 76), 'cream'),
    deco(rect(-57.6, 6, -56.4, 76), 'slate', 2),
    ...pageLines(-93, -61), ...pageLines(-53, -21),
    card(rect(10, 0, 104, 82), 'charcoal'),
    deco(rect(16, 6, 98, 76), 'lamp'),
    deco(rect(22, 6, 92, 76), 'charcoal', 2), ...sprockets,
    deco(rect(26, 15, 88, 65), 'cream', 3),
    deco([[26, 15], [88, 15], [88, 30], [62, 46], [48, 34], [26, 44]], 'moss', 4),
    deco(circle(72, 52, 6, 12), 'lamp', 4),
  ];

  // ---------- the trail: the icon's double strand, arching over the desk ----------
  const trail = [
    card(strand(-166, 166, 150, 18, 2, 1, 9), 'oxblood'),
    deco(strand(-166, 166, 150, 18, 2, -1, 9), 'lamp'),
  ];

  // ---------- the four media, on the floor ----------
  const books = [
    card(rect(-204, 0, -152, 10), 'oxblood'), card(rect(-200, 10, -156, 19), 'forest'),
    card(rect(-206, 19, -158, 27), 'slate'), card(rect(-199, 27, -154, 37), 'ginger'),
    deco(rect(-196, 3.5, -170, 5.5), 'cream'), deco(rect(-190, 13, -166, 15), 'cream'),
    deco(rect(-196, 22, -176, 24), 'cream'), deco(rect(-188, 31, -166, 33), 'cream'),
  ];
  const tv = [
    card([[-118, 0], [-114, 0], [-112, 10], [-70, 10], [-68, 0], [-64, 0], [-64, 12], [-66, 54], [-116, 54], [-118, 12]], 'pup'),
    deco(roundRect(-111, 16, -81, 47, 5), 'charcoal'), deco(roundRect(-108, 19, -84, 44, 4), 'slate', 2),
    deco(circle(-73, 40, 3, 8), 'cream'), deco(circle(-73, 30, 3, 8), 'cream'), deco(rect(-77, 16, -69, 20), 'charcoal'),
    deco([[-92, 54], [-89, 54], [-104, 76], [-106, 75]], 'charcoal'), deco([[-89, 54], [-86, 54], [-70, 74], [-73, 76]], 'charcoal'),
  ];
  const reelHoles = [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return deco(circle(92 + Math.cos(a) * 14, 28 + Math.sin(a) * 14, 6, 12), 'kraftDark'); });
  const reel = [card(circle(92, 28, 28, 28), 'charcoal'), deco(circle(92, 28, 24, 24), 'slate'), ...reelHoles, deco(circle(92, 28, 4, 10), 'cream', 2)];
  const pad = [
    card(roundRect(150, 0, 204, 30, 12), 'charcoal'),
    deco(rect(160, 13, 172, 17), 'slate'), deco(rect(164, 9, 168, 21), 'slate'),
    deco(circle(186, 18, 3.6, 10), 'oxblood'), deco(circle(194, 12, 3.6, 10), 'lamp'),
    deco(rect(174, 5, 180, 7), 'slate'),
  ];

  return {
    groundZ: 5,
    ground,
    groundTop: floor,
    pieces: [
      flat(0, 238, windowWall, 'k'),
      flat(0, 226, cabinet(-216, -112)),
      flat(0, 226, cabinet(112, 216)),
      flat(0, 190, trail, 'acc'),
      { kind: 'box', y: 116, ...desk, ...dp, cls: 'k', onTop: [{ y: 32, meshes: screens }] },
      flat(0, 80, tv),
      flat(0, 66, reel),
      flat(0, 52, books),
      flat(0, 48, pad, 'acc'),
    ],
  };
}
