// Lantern (★): a hanging-style lantern on the ground or on a short post. Glass is lamp paper, so
// it's dull by day and lit at dusk, with a halo.
export default {
  id: 'lantern', name: 'Lantern', group: 'Travellers and the inn', mark: '★',
  where: ['land', 'beach'],
  glows: true,
  options: [
    { id: 'frame', label: 'Frame', type: 'colour', values: ['charcoal', 'oxblood', 'forest', 'cobalt', 'mustard', 'kraftDark'] },
    { id: 'stand', label: 'Stands', type: 'choice', values: [['ground', 'On the ground'], ['post', 'On a post']] },
    { id: 'roof', label: 'Top', type: 'choice', values: [['peak', 'Peaked'], ['dome', 'Domed']] },
  ],
  build(k, o) {
    const f = o.frame, z = o.stand === 'post' ? 5 : 0, m = [];
    if (o.stand === 'post') m.push(k.cyl(0, 0, 0, 1.6, 1, 'kraftDark', 6), k.cyl(0, 0, 1, 0.7, 4, 'kraftDark', 6));
    m.push(k.box(0, 0, z, 4.6, 4.6, 1, f));                    // foot
    m.push(k.box(0, 0, z + 1, 3.4, 3.4, 4.2, 'lamp'));         // the glass
    for (const [x, y] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) m.push(k.box(x, y, z + 1, 0.7, 0.7, 4.2, f));
    m.push(k.box(0, 0, z + 5.2, 4.6, 4.6, 0.7, f));            // cap
    if (o.roof === 'peak') m.push(k.cone(0, 0, z + 5.9, 3.1, 2.3, f, 4, Math.PI / 4));
    else m.push(k.ball(0, 0, z + 4.9, 2.1, f, 8, 3).slice(1));
    // the ring handle: a little loop of wire on top
    const ht = o.roof === 'peak' ? z + 8 : z + 7.2;
    m.push(k.box(-0.8, 0, ht, 0.35, 0.35, 1.3, f), k.box(0.8, 0, ht, 0.35, 0.35, 1.3, f), k.box(0, 0, ht + 1.2, 1.95, 0.35, 0.35, f));
    return { meshes: m, lamps: [[0, 0, z + 3]] };
  },
};
