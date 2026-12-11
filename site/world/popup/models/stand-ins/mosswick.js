// Mosswick: the mushroom house and its garden.
// r3-06's stand-in, invented from the project's name and its landmark on the island (not from
// anything Ben specified), moved unchanged into the model format (parts.js). It's the framework's
// test model: the dev hook ?popups=stand-ins opens Monoco, Memex and Mosswick with these on staging.
function mushroomCap(k, cx, z0, w, h, mat, spots) {
  const { card, deco, dome, rect, circle } = k;
  return [card(dome(cx, z0, w, h), mat), deco(rect(cx - w * 0.4, z0, cx + w * 0.4, z0 + h * 0.08), 'cream'),
    ...spots.map(([dx, dz, r]) => deco(circle(cx + dx, z0 + dz, r, 12), 'cream'))];
}

export default function model(k) {
  const { ground, flat, card, deco, lay, disc, rect, circle, arch, dome, conifer, roundTree, boxParts } = k;

  const G = ground('meadow', 37, [
    lay(rect(-132, 14, -24, 54), 5, 1.4, 'kraftDark'),                // the garden bed
    lay([[-16, 150], [4, 150], [16, 20], [-8, 20]], 5, 0.8, 'sand'),  // the path to the door
    disc(80, 168, 7, 5, 'slate'), disc(-160, 176, 9, 5, 'slate'),
  ]);
  const stem = { x0: -40, x1: 30, h: 64, d: 38 };
  const hp = boxParts({ ...stem, wall: 'cream', front: [
    deco(arch(-24, 0, 0, 34), 'kraftDark'), deco(circle(-4, 15, 1.8, 8), 'lamp', 2),
    deco(circle(16, 42, 10, 16), 'parchment'), deco(circle(16, 42, 7.5, 16), 'lamp', 2), deco(rect(15.2, 34.5, 16.8, 49.5), 'charcoal', 3),
    deco(rect(-28, 0, 4, 4), 'slate', 2),
  ] });
  const shroom = (x, y, sw, sh, cw, ch, mat) => flat(0, y, [card(rect(x - sw / 2, 0, x + sw / 2, sh + 2), 'cream'),
    ...mushroomCap(k, x, sh, cw, ch, mat, [[-cw * 0.22, ch * 0.5, cw * 0.07], [cw * 0.18, ch * 0.62, cw * 0.06]])], 'k');
  const sprouts = (x0, x1, h, mat) => {
    const pts = [[x0, 0], [x1, 0]];
    for (let x = x1; x > x0; x -= 9) pts.push([x - 2, h * (0.7 + 0.3 * Math.sin(x))], [x - 4.5, h * 0.45]);
    return card(pts, mat);
  };
  return {
    ...G,
    pieces: [
      flat(0, 214, [card(conifer(-196, 0, 40, 88), 'forest')]),
      flat(0, 208, [card(roundTree(192, 0, 60, 102), 'moss')]),
      flat(0, 196, [card(conifer(150, 0, 30, 64), 'olive')]),
      // the mushroom house: a stem box, the cap standing on its top panel
      { kind: 'box', y: 152, ...stem, ...hp, cls: 'k', onTop: [
        { y: 4, meshes: mushroomCap(k, -5, 0, 172, 80, 'oxblood', [[-50, 30, 9], [-8, 52, 11], [40, 34, 8], [62, 16, 6], [-72, 12, 5]]) },
      ] },
      // the little mushrooms of the garden
      shroom(-128, 104, 8, 20, 40, 18, 'kraft'),
      shroom(96, 92, 9, 24, 36, 18, 'oxblood'),
      shroom(130, 74, 6, 14, 24, 12, 'oxblood'),
      // the lantern on its hooked pole
      flat(0, 96, [card(rect(-168, 0, -164, 84), 'charcoal'), card(rect(-168, 80, -144, 84), 'charcoal'),
        card(rect(-152, 56, -140, 74), 'lamp'), card([[-154, 74], [-138, 74], [-146, 80]], 'charcoal'), card(rect(-147, 74, -145, 80), 'charcoal')], 'acc'),
      // the fence
      flat(0, 46, [...Array.from({ length: 10 }, (_, i) => { const x = 34 + i * 14; return card([[x, 0], [x + 8, 0], [x + 8, 22], [x + 4, 27], [x, 22]], 'kraft'); }),
        deco(rect(30, 7, 172, 11), 'kraftDark'), deco(rect(30, 16, 172, 20), 'kraftDark')]),
      // two rows of sprouts in the garden bed
      flat(0, 42, [sprouts(-128, -30, 16, 'moss')]),
      flat(0, 26, [sprouts(-124, -34, 13, 'forest')]),
    ],
  };
}
