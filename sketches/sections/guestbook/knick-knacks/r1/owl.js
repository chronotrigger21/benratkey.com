// Owl on a stump (✓): its eyes are lamp glass, so they glow after dark.
export default {
  id: 'owl', name: 'Owl on a stump', group: 'Creatures', mark: '✓', order: 5,
  where: ['land'],
  glows: true,
  options: [
    { id: 'plumage', label: 'Plumage', type: 'choice', values: [['kraft', 'Tawny'], ['pebble', 'Grey'], ['ivory', 'Snowy'], ['sienna', 'Barn']] },
  ],
  build(k, o) {
    const c = o.plumage, face = c === 'sienna' ? 'ivory' : 'cream', m = [];
    m.push(k.cyl(0, 0, 0, 2.7, 3, 'kraftDark', 9, 'sand'));
    m.push(k.flat(k.ngon(0, 0, 1.6, 9), 3.01, 'kraft'));
    m.push(k.frustum(0, 0, 3, 1.9, 2.1, 3.2, c, 8));
    m.push(k.frustum(0, 0, 6.2, 2.1, 1.7, 2.3, c, 8, c));
    for (const y of [-1, 1]) m.push(k.cone(0, y, 8.5, 0.55, 1.4, c, 4));                 // ear tufts
    m.push(k.bias(k.card([[2.02, -1.7, 6.3], [2.02, 1.7, 6.3], [1.95, 1.6, 8.3], [1.95, -1.6, 8.3]], face), 0.4));
    for (const y of [-0.8, 0.8]) {
      m.push(k.bias(k.rotY(k.cyl(2.0, y, 7.0, 0.55, 0.3, 'lamp', 6), Math.PI / 2, [2.0, y, 7.15]), 0.8));
      m.push(k.bias(k.card(k.ngon(0, 0, 0.24, 5).map(([u, v]) => [2.33, y + u, 7.15 + v]), 'loam'), 1));
    }
    m.push(k.bias(k.cone(2.1, 0, 6.2, 0.3, 0.9, 'mustard', 4), 0.8));
    for (const y of [-1.9, 1.9]) m.push(k.bias(k.card([[0.4, y * 1.05, 6.4], [-1.4, y * 1.05, 6.6], [-1.2, y * 1.05, 3.4], [0.6, y * 1.05, 3.6]], 'kraftDark'), 0.2)); // wings
    return { meshes: m, lamps: [[2, 0, 7.15]] };
  },
};
