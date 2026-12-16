// Crab (✓): a little shore crab on the sand, claws up.
export default {
  id: 'crab', name: 'Crab', group: 'Creatures', mark: '✓', order: 6,
  where: ['beach'],
  options: [
    { id: 'shell', label: 'Shell', type: 'colour', values: ['scarlet', 'pumpkin', 'rose', 'oxblood', 'violet', 'sky'] },
  ],
  build(k, o) {
    const c = o.shell, m = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = -1.2 + i * 1.1;
      m.push(k.rod([x, s * 1.8, 1.2], [x - 0.3, s * 3.6, 1.4], 0.4, c), k.rod([x - 0.3, s * 3.6, 1.4], [x - 0.5, s * 4.2, 0], 0.35, c));
    }
    m.push(...k.ball(0, 0, 0.5, 2.4, c, 9, 2).map((b) => k.scale(b, 0.85, 1.15, 0.55, [0, 0, 0.5])));
    for (const s of [-1, 1]) {
      m.push(k.rod([1.4, s * 1.6, 1.4], [2.6, s * 2.4, 2.6], 0.45, c));
      m.push(k.box(3, s * 2.6, 2.6, 1.7, 1.1, 1.3, c));
      m.push(k.box(3.9, s * 2.6 + s * 0.25, 3.4, 0.9, 0.5, 0.9, c));
      m.push(k.rod([1.7, s * 0.55, 1.9], [2.1, s * 0.6, 3], 0.18, c));
      m.push(...k.ball(2.1, s * 0.6, 2.8, 0.32, 'loam', 5, 2));
    }
    return { meshes: m };
  },
};
