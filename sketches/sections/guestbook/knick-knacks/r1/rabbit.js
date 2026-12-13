// Rabbit (?): sitting up, ears up or floppy.
export default {
  id: 'rabbit', name: 'Rabbit', group: 'Creatures', mark: '?', order: 4,
  where: ['land'],
  options: [
    { id: 'coat', label: 'Coat', type: 'choice', values: [['kraft', 'Brown'], ['ivory', 'White'], ['pebble', 'Grey'], ['charcoal', 'Black']] },
    { id: 'ears', label: 'Ears', type: 'choice', values: [['up', 'Up'], ['lop', 'Floppy']] },
  ],
  build(k, o) {
    const c = o.coat, inner = c === 'charcoal' ? 'rose' : 'rose', m = [];
    m.push(...k.ball(-0.6, 0, 0, 2.3, c, 8, 3).map((b) => k.scale(b, 1.15, 1, 1, [-0.6, 0, 0])));
    m.push(...k.ball(-2.9, 0, 1, 0.8, 'ivory', 6, 2));
    m.push(...k.ball(1.2, 0, 3, 1.5, c, 8, 3));
    for (const y of [-0.55, 0.55]) {
      const base = [0.9, y, 5.6];
      const tip = o.ears === 'up' ? [0.6, y * 1.6, 9] : [0.3, y * 4.4, 3.8];
      const w = 0.55;
      m.push(k.card([[base[0], base[1] - w, base[2] - 0.3], [base[0], base[1] + w, base[2] - 0.3], [tip[0], tip[1] + w * 0.6, tip[2]], [tip[0], tip[1] - w * 0.6, tip[2]]], c));
      m.push(k.bias(k.card([[base[0] + 0.05, base[1] - w * 0.5, base[2]], [base[0] + 0.05, base[1] + w * 0.5, base[2]], [tip[0] + 0.05, tip[1] + w * 0.3, tip[2] - 0.3], [tip[0] + 0.05, tip[1] - w * 0.3, tip[2] - 0.3]], inner), 0.4));
    }
    for (const y of [-0.6, 0.6]) m.push(k.bias(k.card(k.ngon(0, 0, 0.22, 5).map(([u, v]) => [2.62, y + u, 3.6 + v]), 'loam'), 0.6));
    m.push(k.bias(k.card(k.ngon(0, 0, 0.25, 4).map(([u, v]) => [2.72, u, 3 + v]), 'rose'), 0.6));
    for (const y of [-1.2, 1.2]) m.push(k.box(1.4, y, 0, 1.6, 0.8, 0.8, c));
    return { meshes: m };
  },
};
