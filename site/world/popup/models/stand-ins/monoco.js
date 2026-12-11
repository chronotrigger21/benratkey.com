// Monoco: the flag house, its task board, the inbox tray, the calendar mat and the flag.
// r3-06's stand-in, invented from the project's name and its landmark on the island (not from
// anything Ben specified), moved unchanged into the model format (parts.js). It's the framework's
// test model: the dev hook ?popups=stand-ins opens Monoco, Memex and Mosswick with these on staging.
export default function model(k) {
  const { ground, flat, card, deco, lay, disc, rect, circle, arch, dome, conifer, roundTree, boxParts } = k;

  const G = ground('meadow', 11, [
    // the calendar mat, glued flat: a slab with a grid of days, one circled
    lay(rect(-22, 22, 30, 54), 5, 1.6, 'cream'),
    ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => lay(rect(-18 + c * 12, 26 + r * 9.5, -10 + c * 12, 33 + r * 9.5), 6.6, 0.6, r === 1 && c === 2 ? 'oxblood' : 'parchment'))),
    // stepping stones from the door
    disc(-36, 118, 6, 5, 'slate'), disc(-28, 102, 5.5, 5, 'slate'), disc(-38, 86, 6, 5, 'slate'), disc(-30, 70, 5, 5, 'slate'),
  ]);
  const house = { x0: -66, x1: 56, h: 72, d: 40 };
  const hp = boxParts({ ...house, wall: 'parchment', front: [
    deco(arch(-48, 0, -24, 42), 'kraftDark'),
    deco(rect(-52, 0, -20, 4), 'slate', 2),
    deco(rect(-10, 28, 14, 52), 'cream'), deco(rect(-7, 31, 11, 49), 'lamp', 2), deco(rect(1, 31, 3, 49), 'charcoal', 3),
    deco(rect(26, 28, 50, 52), 'cream'), deco(rect(29, 31, 47, 49), 'lamp', 2), deco(rect(37, 31, 39, 49), 'charcoal', 3),
  ] });
  const roofW = house.x1 - house.x0 + 24, rcx = (house.x0 + house.x1) / 2;
  return {
    ...G,
    pieces: [
      // the back row: trees
      flat(0, 206, [card(conifer(-186, 0, 50, 122), 'forest')]),
      flat(0, 214, [card(roundTree(168, 0, 58, 98), 'moss')]),
      flat(0, 200, [card(conifer(204, 0, 36, 82), 'olive')]),
      // the flag: a tall charcoal pole with an oxblood pennant
      flat(0, 224, [
        card(rect(-104, 0, -99, 208), 'charcoal'), card(circle(-101.5, 210, 4, 8), 'charcoal'),
        deco([[-99, 201], [-99, 170], [-44, 188]], 'oxblood'),
        deco(rect(-114, 0, -89, 9), 'slate'),
      ], 'acc'),
      // the HQ: a parallel-fold box, its gable roof and chimney standing on the top panel
      { kind: 'box', y: 134, ...house, ...hp, cls: 'k', onTop: [
        { y: 26, meshes: [card(rect(22, 0, 34, 66), 'kraftDark'), deco(rect(20, 62, 36, 66), 'charcoal')] },
        { y: 5, meshes: [
          card([[house.x0 - 12, 0], [house.x1 + 12, 0], [rcx, 54]], 'olive'),
          deco([[house.x0 - 12, 0], [house.x1 + 12, 0], [house.x1 + 4, 5], [house.x0 - 4, 5]], 'forest'),
          deco(circle(rcx, 24, 8, 12), 'cream'), deco(circle(rcx, 24, 5.5, 12), 'lamp', 2),
        ] },
      ] },
      // the task board: two posts, a board, task slips (some ticked off)
      flat(0, 108, [
        card(rect(92, 0, 97, 90), 'kraftDark'), card(rect(163, 0, 168, 90), 'kraftDark'),
        card(rect(84, 36, 176, 92), 'kraft'),
        deco(rect(84, 86, 176, 92), 'oxblood'),
        ...[0, 1, 2].flatMap((r) => [0, 1].flatMap((c) => {
          const x = 90 + c * 44, z = 70 - r * 15, done = (r + c) % 3 !== 2;
          return [deco(rect(x, z, x + 38, z + 11), 'cream'), deco(rect(x + 3, z + 3, x + 8, z + 8), done ? 'oxblood' : 'slate', 2), deco(rect(x + 11, z + 5, x + 34, z + 6.4), 'charcoal', 2)];
        })),
      ]),
      // the inbox: a low tray (a box) with letters standing in it
      { kind: 'box', y: 50, x0: -172, x1: -108, h: 16, d: 28, ...boxParts({ x0: -172, x1: -108, h: 16, d: 28, wall: 'kraftDark', topMat: 'kraft', front: [deco(rect(-150, 5, -130, 11), 'cream')] }), onTop: [
        { y: 5, meshes: [card(rect(-164, 0, -132, 22), 'cream'), deco(rect(-160, 14, -146, 16), 'slate')] },
        { y: 14, meshes: [card(rect(-146, 0, -116, 28), 'parchment'), deco(rect(-126, 18, -119, 25), 'oxblood')] },
      ] },
      // the lamppost
      flat(0, 90, [card(rect(64, 0, 68, 62), 'charcoal'), card(rect(58, 62, 74, 75), 'lamp'), card([[56, 75], [76, 75], [66, 83]], 'charcoal'), deco(rect(60, 0, 72, 4), 'charcoal')], 'acc'),
    ],
  };
}
