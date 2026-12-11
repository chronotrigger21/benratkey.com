// memex/02-the-pavilion: Memex as a world's-fair pavilion, the techno-optimist future of 1939
// drawn in classical stone. A rotunda with a patina-copper dome and a beacon on its spire stands
// before a sunburst; two stepped pylons fly banners; a monorail glides past at the front. Four
// streamlined kiosks, one for each kind of thing it keeps (books, film, television, games), face a
// reflecting pool with a fountain: one fair for all of them.
export default function model(k) {
  const { flat, card, deco, lay, disc, rect, circle, arch, blob, inset, boxParts } = k;

  const roundRect = (x0, z0, x1, z1, r, n = 5) => {
    const pts = [];
    const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
    corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI);
    return pts;
  };
  const wedge = (cx, cz, r0, r1, a0, a1) => [[cx + Math.cos(a0) * r0, cz + Math.sin(a0) * r0], [cx + Math.cos(a0) * r1, cz + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, cz + Math.sin(a1) * r1], [cx + Math.cos(a1) * r0, cz + Math.sin(a1) * r0]];

  // ---------- the fairground: a larger island, a plaza, the pool ----------
  const b = blob(0, 140, 230, 122, 64);
  const t = inset(b, 0, 140, 0.958);
  const ground = [
    lay(b, 0, 3, 'kraftDark'),
    lay(t, 3, 2, 'meadow'),
    lay(inset(blob(0, 150, 150, 96, 9), 0, 150, 1), 5, 0.8, 'sand'),          // the plaza
    lay(rect(-20, 20, 20, 226), 5.8, 0.6, 'parchment'),                         // the promenade
    lay(roundRect(-74, 26, 74, 82, 14), 6.4, 0.8, 'cream'),                     // the pool's rim
    lay(roundRect(-66, 32, 66, 76, 10), 7.2, 0.6, 'slate'),                     // the water
    disc(-196, 70, 9, 5, 'forest', 6), disc(-180, 96, 7, 5, 'moss', 6), disc(194, 82, 9, 5, 'forest', 6), disc(178, 58, 6, 5, 'moss', 6),
  ];

  // ---------- the sunburst behind it all ----------
  const RAYS = 16;
  const sun = [
    card([[-176, 0], [176, 0], ...Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.cos(a) * 176, Math.sin(a) * 176]; })], 'cream'),
    ...Array.from({ length: RAYS }, (_, i) => i % 2 ? null : deco(wedge(0, 0, 40, 172, (i / RAYS) * Math.PI, ((i + 1) / RAYS) * Math.PI), 'lamp')).filter(Boolean),
  ];

  // ---------- the rotunda: colonnade, drum, a copper dome, the spire and its beacon ----------
  const COL_H = 88, DRUM = 10, DOME_W = 150, DOME_H = 70, SPIRE = 40;
  const z0 = COL_H + DRUM;
  const domePts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI, x = Math.cos(a) * DOME_W / 2, z = z0 + DOME_H * Math.pow(Math.sin(a), 0.8);
    if (i === 12) domePts.push([3, z], [3, z + SPIRE], [-3, z + SPIRE], [-3, z]); else domePts.push([x, z]);
  }
  const columns = Array.from({ length: 8 }, (_, i) => {
    const x = -98 + i * 28;
    return Math.abs(x) < 20 ? [] : [deco(rect(x - 5, 10, x + 5, 76), 'cream'), deco(rect(x - 7, 74, x + 7, 79), 'kraft', 2), deco(rect(x - 7, 8, x + 7, 12), 'kraft', 2)];
  }).flat();
  const ribs = [-0.62, -0.31, 0, 0.31, 0.62].map((f) => {
    const x = f * DOME_W / 2, top = z0 + DOME_H * Math.pow(Math.max(0, 1 - f * f), 0.4);
    return deco(rect(x - 1.2, z0 + 2, x + 1.2, top - 3), 'cream');
  });
  const rotunda = [
    card([[-112, 0], [112, 0], [112, COL_H], [DOME_W / 2 + 4, COL_H], [DOME_W / 2 + 4, z0], ...domePts, [-DOME_W / 2 - 4, z0], [-DOME_W / 2 - 4, COL_H], [-112, COL_H]], 'parchment'),
    deco([[-DOME_W / 2, z0], [DOME_W / 2, z0], ...domePts.slice(1, -1).filter(([x]) => Math.abs(x) < DOME_W / 2)], 'meadow'),
    ...ribs,
    deco(rect(-112, 78, 112, 88), 'kraft'), deco(rect(-78, 88, 78, z0), 'cream'),
    ...columns,
    deco(rect(-104, 0, 104, 4), 'slate'), deco(rect(-94, 4, 94, 8), 'slate', 2),
    deco(arch(-18, 8, 18, 66, 10), 'charcoal'), deco(arch(-13, 8, 13, 61, 10), 'lamp', 2),
    ...[0, 1, 2, 3, 4].map((i) => deco(wedge(0, 66, 14, 24, Math.PI * (0.12 + i * 0.19), Math.PI * (0.2 + i * 0.19)), 'oxblood', 2)),
    deco(rect(-3, z0 + DOME_H - 1, 3, z0 + DOME_H + SPIRE), 'charcoal', 2),
    deco(circle(0, z0 + DOME_H + SPIRE, 6, 14), 'lamp', 3),
    deco(rect(-6, z0 + DOME_H - 2, 6, z0 + DOME_H + 3), 'charcoal'),
  ];

  // ---------- the pylons, with banners ----------
  const pylon = (x, banner) => [
    card([[x - 18, 0], [x + 18, 0], [x + 18, 104], [x + 13, 104], [x + 13, 132], [x + 8, 132], [x + 8, 160], [x - 8, 160], [x - 8, 132], [x - 13, 132], [x - 13, 104], [x - 18, 104]], 'cream'),
    ...[-10, -3, 4, 11].map((dx) => deco(rect(x + dx - 1, 6, x + dx + 1, 100), 'parchment')),
    deco(rect(x - 12, 46, x + 12, 96), banner, 2), deco([[x - 12, 46], [x + 12, 46], [x, 34]], banner, 2),
    deco(circle(x, 71, 6, 12), 'cream', 3),
    deco(rect(x - 3, 160, x + 3, 168), 'charcoal'), deco(circle(x, 170, 4, 10), 'lamp'),
  ];

  // ---------- the monorail ----------
  const monorail = [
    card(rect(-214, 40, 214, 46), 'slate'),
    ...[-170, -56, 56, 170].map((x) => card([[x - 8, 0], [x + 8, 0], [x + 4, 8], [x + 4, 40], [x - 4, 40], [x - 4, 8]], 'cream')),
    card([[74, 46], [196, 46], [212, 52], [208, 60], [186, 70], [74, 70], [66, 58]], 'oxblood'),
    deco(rect(80, 57, 186, 63), 'cream'), ...[0, 1, 2, 3, 4, 5].map((i) => deco(rect(86 + i * 16, 58, 96 + i * 16, 62), 'lamp', 2)),
    deco(rect(74, 48, 200, 50), 'lamp'),
  ];

  // ---------- the four kiosks, one per medium ----------
  const icon = {
    books: (cx) => [deco([[cx - 11, 13], [cx - 1, 15], [cx - 1, 27], [cx - 11, 25]], 'oxblood', 2), deco([[cx + 1, 15], [cx + 11, 13], [cx + 11, 25], [cx + 1, 27]], 'oxblood', 2)],
    film: (cx) => [deco(circle(cx, 20, 9, 16), 'charcoal', 2), ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return deco(circle(cx + Math.cos(a) * 5, 20 + Math.sin(a) * 5, 1.8, 6), 'cream', 3); })],
    tv: (cx) => [deco(roundRect(cx - 10, 12, cx + 10, 27, 3), 'charcoal', 2), deco(roundRect(cx - 7, 15, cx + 5, 24, 2), 'slate', 3), deco([[cx - 2, 27], [cx, 27], [cx - 7, 34], [cx - 8, 33]], 'charcoal', 2), deco([[cx, 27], [cx + 2, 27], [cx + 8, 33], [cx + 7, 34]], 'charcoal', 2)],
    games: (cx) => [deco(roundRect(cx - 12, 14, cx + 12, 26, 6), 'charcoal', 2), deco(rect(cx - 8, 19, cx - 2, 21), 'slate', 3), deco(rect(cx - 6, 17, cx - 4, 23), 'slate', 3), deco(circle(cx + 6, 20, 1.8, 6), 'lamp', 3)],
  };
  const kiosk = (x0, x1, mat, kind, y) => {
    const cx = (x0 + x1) / 2, box = { x0, x1, h: 44, d: 26 };
    const parts = boxParts({ ...box, wall: 'cream', topMat: 'parchment', front: [
      deco(rect(x0, 36, x1, 44), mat), deco(rect(x0, 0, x1, 4), 'slate'),
      deco(circle(cx, 20, 14, 18), 'parchment'), ...icon[kind](cx),
      deco(rect(x0 + 4, 6, x0 + 8, 34), mat), deco(rect(x1 - 8, 6, x1 - 4, 34), mat),
    ] });
    return { kind: 'box', y, ...box, ...parts, onTop: [{ y: 13, meshes: [card(rect(cx - 1.2, 0, cx + 1.2, 38), 'charcoal'), deco([[cx + 1.2, 37], [cx + 1.2, 25], [cx + 22, 31]], mat)], cls: 'acc' }] };
  };

  // ---------- the fountain and the lamps ----------
  const fountain = [
    card(rect(-12, 0, 12, 6), 'cream'),
    ...[[-30, 14], [-18, 22], [-6, 30], [6, 30], [18, 22], [30, 14]].map(([x, h]) => card([[x - 1.5, 6], [x + 1.5, 6], [x + 0.8, 6 + h], [x - 0.8, 6 + h]], 'cream')),
    card(rect(-2, 6, 2, 40), 'cream'), deco(circle(0, 41, 3, 10), 'cream'),
  ];
  const lamp = (x) => [card(rect(x - 1.5, 0, x + 1.5, 46), 'charcoal'), card(rect(x - 5, 0, x + 5, 3), 'charcoal'), deco(circle(x, 50, 5.5, 14), 'lamp')];

  return {
    groundZ: 5,
    ground,
    groundTop: t,
    pieces: [
      flat(0, 244, sun, 'acc'),
      flat(0, 224, rotunda, 'k'),
      flat(0, 200, pylon(-150, 'oxblood')),
      flat(0, 200, pylon(150, 'forest')),
      flat(0, 170, monorail),
      kiosk(-204, -138, 'oxblood', 'books', 104),
      kiosk(-112, -46, 'forest', 'film', 112),
      kiosk(46, 112, 'slate', 'tv', 112),
      kiosk(138, 204, 'ginger', 'games', 104),
      flat(0, 92, [...lamp(-34), ...lamp(34)], 'acc'),
      flat(0, 56, fountain),
    ],
  };
}
