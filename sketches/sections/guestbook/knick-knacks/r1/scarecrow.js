// Scarecrow (✓): a post and crossbar, a shirt, a burlap head and a hat.
export default {
  id: 'scarecrow', name: 'Scarecrow', group: 'Garden and growing', mark: '✓', order: 6,
  where: ['land'],
  options: [
    { id: 'shirt', label: 'Shirt', type: 'colour', values: ['oxblood', 'scarlet', 'cobalt', 'sky', 'mustard', 'forest', 'violet'] },
    { id: 'hat', label: 'Hat', type: 'choice', values: [['straw', 'Straw hat'], ['pointed', 'Pointed hat'], ['none', 'No hat']] },
  ],
  build(k, o) {
    const m = [k.cyl(0, 0, 0, 0.35, 9.5, 'kraftDark', 5)];
    m.push(k.box(0, 0, 3.6, 1.6, 3, 3.4, o.shirt));                                 // body
    m.push(k.rod([0, -4.3, 6.3], [0, 4.3, 6.3], 0.7, o.shirt));                      // arms
    for (const y of [-4.6, 4.6]) m.push(k.cone(0, y, 5.6, 0.6, 1, 'mustard', 5));   // straw hands
    m.push(k.box(0, 0, 3.2, 1.7, 3.1, 0.5, 'kraftDark'));                            // a belt of rope
    m.push(...k.ball(0, 0, 7, 1.35, 'sand', 7, 3));
    m.push(k.bias(k.card([[1.3, -0.5, 8.2], [1.3, -0.15, 8.2], [1.3, -0.15, 8.55], [1.3, -0.5, 8.55]], 'loam'), 0.5));
    m.push(k.bias(k.card([[1.3, 0.2, 8.2], [1.3, 0.55, 8.2], [1.3, 0.55, 8.55], [1.3, 0.2, 8.55]], 'loam'), 0.5));
    if (o.hat === 'straw') m.push(k.cyl(0, 0, 9.2, 2.4, 0.3, 'mustard', 10), k.frustum(0, 0, 9.5, 1.3, 1.1, 1.1, 'mustard', 8, 'mustard'));
    if (o.hat === 'pointed') m.push(k.cyl(0, 0, 9.2, 2, 0.3, 'charcoal', 10), k.cone(0, 0, 9.5, 1.3, 2.6, 'charcoal', 8));
    return { meshes: m };
  },
};
