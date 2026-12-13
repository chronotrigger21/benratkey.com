// Flower pot (✓): a terracotta-style pot with a tulip, daisies, or a sunflower.
export default {
  id: 'pot', name: 'Flower pot', group: 'Garden and growing', mark: '✓', order: 2,
  where: ['land'],
  options: [
    { id: 'flower', label: 'Flower', type: 'choice', values: [['tulip', 'Tulips'], ['daisy', 'Daisies'], ['sunflower', 'Sunflower']] },
    { id: 'petals', label: 'Petals', type: 'colour', values: ['scarlet', 'rose', 'mustard', 'ivory', 'violet', 'pumpkin', 'sky'] },
    { id: 'pot', label: 'Pot', type: 'colour', values: ['rust', 'apricot', 'cream', 'sky', 'forest', 'charcoal'] },
  ],
  build(k, o) {
    const m = [k.frustum(0, 0, 0, 1.9, 2.5, 3.2, o.pot, 8, 'loam'), k.cyl(0, 0, 3.2, 2.75, 0.7, o.pot, 8, 'loam')];
    const head = (x, y, z, kind, s = 1) => {
      if (kind === 'tulip') {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4, c = Math.cos(a), sn = Math.sin(a);
          m.push(k.card([[x + c * 0.4 * s, y + sn * 0.4 * s, z], [x + c * 1.1 * s - sn * 0.6 * s, y + sn * 1.1 * s + c * 0.6 * s, z + 1.6 * s], [x + c * 1.0 * s, y + sn * 1.0 * s, z + 2.3 * s], [x + c * 1.1 * s + sn * 0.6 * s, y + sn * 1.1 * s - c * 0.6 * s, z + 1.6 * s]], o.petals));
        }
        m.push(k.cyl(x, y, z, 0.75 * s, 1.5 * s, o.petals, 6));
      } else {
        const big = kind === 'sunflower', R = (big ? 2.3 : 1.25) * s, pc = big ? 'mustard' : o.petals;
        const n = big ? 12 : 8;
        const faces = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, b = a + Math.PI / n;
          faces.push({ p: [[x, y + Math.cos(a - 0.22) * R * 0.35, z + Math.sin(a - 0.22) * R * 0.35], [x, y + Math.cos(a) * R, z + Math.sin(a) * R], [x, y + Math.cos(a + 0.22) * R * 0.35, z + Math.sin(a + 0.22) * R * 0.35]], mat: pc });
          void b;
        }
        m.push(k.thin(...faces));
        m.push(k.bias(k.card(k.ngon(0, 0, R * 0.38, 8).map(([u, v]) => [x + 0.05, y + u, z + v]), big ? 'loam' : 'mustard'), 0.5));
      }
    };
    if (o.flower === 'sunflower') {
      m.push(k.cyl(0, 0, 3.6, 0.28, 6.6, 'forest', 5));
      m.push(k.card([[0, 0, 6.2], [0, 1.8, 7.2], [0, 0.4, 6.9]], 'moss'), k.card([[0, 0, 5.4], [0, -1.7, 6], [0, -0.4, 6]], 'moss'));
      head(0.2, 0, 10.6, 'sunflower');
    } else {
      const stems = o.flower === 'tulip' ? [[-0.7, -0.5, 7.2], [0.8, 0.2, 7.8], [-0.1, 0.9, 6.6]] : [[-0.9, -0.6, 6.4], [0.8, 0.1, 7.2], [-0.3, 1.0, 5.9], [0.5, -1.1, 5.6]];
      for (const [x, y, z] of stems) { m.push(k.rod([x * 0.5, y * 0.5, 3.6], [x, y, z], 0.25, 'forest')); head(x, y, z, o.flower, o.flower === 'tulip' ? 0.85 : 0.9); }
    }
    return { meshes: m };
  },
};
