// Snowman (★, seasonal: on the tray December to February). A scarf in the visitor's colour.
export default {
  id: 'snowman', name: 'Snowman', group: 'Seasonal and secret', mark: '★', order: 1,
  where: ['land', 'beach'],
  season: 'Dec–Feb',
  options: [
    { id: 'scarf', label: 'Scarf', type: 'colour', values: ['scarlet', 'oxblood', 'cobalt', 'forest', 'mustard', 'rose', 'violet'] },
    { id: 'hat', label: 'Hat', type: 'choice', values: [['top', 'Top hat'], ['beanie', 'Bobble hat'], ['none', 'No hat']] },
  ],
  build(k, o) {
    const m = [...k.ball(0, 0, 0, 2.9, 'ivory', 10, 3), ...k.ball(0, 0, 4.6, 2.1, 'ivory', 9, 3), ...k.ball(0, 0, 8, 1.55, 'ivory', 9, 3)];
    m.push(k.cyl(0, 0, 7.6, 1.75, 0.7, o.scarf, 9));
    m.push(k.bias(k.box(1.3, 0.9, 5.4, 0.6, 1, 2.3, o.scarf), 0.4));
    m.push(k.bias(k.move(k.rotY(k.cone(0, 0, 0, 0.32, 1.8, 'pumpkin', 5), Math.PI / 2, [0, 0, 0]), 1.4, 0, 9.6), 0.6)); // the carrot
    for (const y of [-0.55, 0.55]) m.push(k.bias(k.card(k.ngon(0, 0, 0.18, 5).map(([u, v]) => [1.45, y + u, 10.1 + v]), 'loam'), 0.6));
    for (const z of [3.4, 4.6, 5.8]) m.push(k.bias(k.card(k.ngon(0, 0, 0.22, 5).map(([u, v]) => [2.05 - Math.abs(z - 4.6) * 0.3, u, z + v]), 'loam'), 0.6));
    for (const s of [-1, 1]) m.push(k.rod([0, s * 1.8, 6.2], [0.3, s * 4, 7.8], 0.28, 'kraftDark'));
    if (o.hat === 'top') m.push(k.cyl(0, 0, 10.8, 1.9, 0.25, 'charcoal', 10), k.cyl(0, 0, 11, 1.2, 2, 'charcoal', 10));
    if (o.hat === 'beanie') m.push(k.frustum(0, 0, 10.6, 1.45, 1.1, 1.3, o.scarf, 9), ...k.ball(0, 0, 11.8, 0.55, 'ivory', 6, 2));
    return { meshes: m };
  },
};
