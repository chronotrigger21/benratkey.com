// Memex: a library round its book stack: the stack, a card catalogue, a reading lamp, a ladder.
// r3-06's stand-in, invented from the project's name and its landmark on the island (not from
// anything Ben specified), moved unchanged into the model format (parts.js). It's the framework's
// test model: the dev hook ?popups=stand-ins opens Monoco, Memex and Mosswick with these on staging.
export default function model(k) {
  const { ground, flat, card, deco, lay, disc, rect, circle, arch, dome, conifer, roundTree, boxParts } = k;

  const G = ground('sand', 23, [
    lay(rect(-18, 22, 18, 196), 5, 1, 'parchment'),                   // the path to the door
  ]);
  const stack = { x0: -44, x1: 44, h: 72, d: 26 };
  const books = [[0, 11, -4, 3, 'oxblood'], [11, 21, 3, -2, 'forest'], [21, 33, -6, -5, 'kraft'], [33, 42, 4, 6, 'olive'], [42, 53, -2, -7, 'slate'], [53, 62, 5, 2, 'charcoal'], [62, 72, -3, -4, 'oxblood']];
  const sp = boxParts({ ...stack, wall: 'cream', topMat: 'oxblood', front: books.flatMap(([z0, z1, a, b, m], i) => [
    deco(rect(stack.x0 + a, z0 + 0.6, stack.x1 + b, z1 - 0.6), m),
    deco(rect(-12 + (i % 3) * 6, (z0 + z1) / 2 - 1.6, 10 + (i % 3) * 6, (z0 + z1) / 2 + 1.6), 'cream', 2),
  ]) });
  const cat = { x0: 72, x1: 152, h: 54, d: 30 };
  const cp = boxParts({ ...cat, wall: 'kraft', topMat: 'kraftDark', front: [0, 1, 2].flatMap((r) => [0, 1].flatMap((c) => {
    const x = 77 + c * 38, z = 38 - r * 17;
    return [deco(rect(x, z, x + 33, z + 13), 'cream'), deco(rect(x + 12, z + 3, x + 21, z + 6), 'charcoal', 2), deco(rect(x + 10, z + 8, x + 23, z + 10.5), 'oxblood', 2)];
  })) });
  const facade = [[-150, 0], [150, 0], [150, 116], [162, 116], [0, 162], [-162, 116], [-150, 116]];
  return {
    ...G,
    pieces: [
      flat(0, 220, [card(conifer(-204, 0, 42, 100), 'forest')]),
      flat(0, 218, [card(roundTree(206, 0, 50, 90), 'moss')]),
      // the library's front: a facade with columns, a pediment and a door
      flat(0, 198, [
        card(facade, 'parchment'),
        deco(rect(-150, 108, 150, 116), 'kraft'),
        deco([[-146, 118], [146, 118], [0, 156]], 'cream'),
        deco(circle(0, 132, 10, 14), 'lamp', 2),
        ...[-122, -84, -46, 46, 84, 122].flatMap((x) => [deco(rect(x - 6, 12, x + 6, 104), 'cream'), deco(rect(x - 9, 100, x + 9, 107), 'kraft', 2), deco(rect(x - 9, 12, x + 9, 17), 'kraft', 2)]),
        deco(arch(-22, 0, 22, 72, 10), 'kraftDark'),
        deco(rect(-132, 0, 132, 6), 'slate'), deco(rect(-112, 0, 112, 11), 'slate', 2),
      ], 'k'),
      // the rolling ladder
      flat(0, 178, [card(rect(-198, 0, -193, 140), 'kraftDark'), card(rect(-171, 0, -166, 140), 'kraftDark'),
        ...[14, 34, 54, 74, 94, 114].map((z) => card(rect(-193, z, -171, z + 3.5), 'kraftDark'))]),
      // the book stack (Memex's landmark): a parallel-fold box, spines on the front, an open book on top
      { kind: 'box', y: 116, ...stack, ...sp, cls: 'k', onTop: [
        { y: 12, meshes: [card([[-30, 0], [30, 0], [30, 12], [0, 7], [-30, 12]], 'cream'), deco([[-28, 2], [-2, 2], [-2, 6], [-28, 10]], 'parchment'), deco([[2, 2], [28, 2], [28, 10], [2, 6]], 'parchment')] },
      ] },
      // the card catalogue: drawers on the front, an index card standing on top
      { kind: 'box', y: 84, ...cat, ...cp, onTop: [
        { y: 9, meshes: [card(rect(94, 0, 130, 24), 'cream'), deco(rect(97, 18, 127, 19.5), 'oxblood'), deco(rect(97, 12, 124, 13), 'slate'), deco(rect(97, 7, 118, 8), 'slate')] },
      ] },
      // the reading lamp
      flat(0, 124, [card(rect(-112, 0, -108, 82), 'charcoal'), card(rect(-126, 0, -94, 5), 'charcoal'),
        card([[-130, 80], [-90, 80], [-99, 100], [-121, 100]], 'forest'), deco(rect(-116, 74, -104, 80), 'lamp')], 'acc'),
      // a pile of books on the floor
      flat(0, 38, [card(rect(-48, 0, 6, 8), 'oxblood'), card(rect(-44, 8, 2, 14), 'olive'), card(rect(-50, 14, -4, 21), 'kraft'),
        deco(rect(-40, 3, -20, 5), 'cream'), deco(rect(-36, 16, -16, 18), 'cream')]),
    ],
  };
}
