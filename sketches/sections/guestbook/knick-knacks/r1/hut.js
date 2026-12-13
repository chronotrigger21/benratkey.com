// Beach hut (✓): a little striped hut on the sand.
export default {
  id: 'hut', name: 'Beach hut', group: 'Little buildings', mark: '✓', order: 1,
  where: ['beach', 'land'],
  options: [
    { id: 'stripe', label: 'Stripes', type: 'colour', values: ['sky', 'cobalt', 'rose', 'scarlet', 'mustard', 'forest', 'violet'] },
    { id: 'door', label: 'Door', type: 'colour', values: ['cream', 'mustard', 'oxblood', 'cobalt', 'forest', 'rose'] },
  ],
  build(k, o) {
    const W = 5.6, D = 5, H = 6.2, m = [k.box(0, 0, 0, W + 1, D + 1, 0.6, 'kraftDark')];
    m.push(k.box(0, 0, 0.6, W, D, H, 'cream'));
    m.push(k.gable(0, 0, 0.6 + H, W + 1.2, D + 0.8, 2.6, o.stripe, false, 'cream'));
    // vertical stripes on the front (+x) and the sides
    for (let i = 0; i < 3; i++) {
      const y0 = -D / 2 + 0.3 + i * 1.75;
      m.push(k.bias(k.card([[W / 2 + 0.02, y0, 0.6], [W / 2 + 0.02, y0 + 0.9, 0.6], [W / 2 + 0.02, y0 + 0.9, 0.6 + H], [W / 2 + 0.02, y0, 0.6 + H]], o.stripe), 0.3));
      for (const sy of [-1, 1]) { const x0 = -W / 2 + 0.3 + i * 1.95; m.push(k.bias(k.card([[x0, sy * (D / 2 + 0.02), 0.6], [x0 + 0.95, sy * (D / 2 + 0.02), 0.6], [x0 + 0.95, sy * (D / 2 + 0.02), 0.6 + H], [x0, sy * (D / 2 + 0.02), 0.6 + H]], o.stripe), 0.3)); }
    }
    m.push(k.box(W / 2 + 0.1, 0, 0.6, 0.3, 2.2, 4, o.door));
    return { meshes: m };
  },
};
