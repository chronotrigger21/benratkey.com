// Picnic blanket and basket (✓): a cloth on the ground with a wicker basket.
export default {
  id: 'picnic', name: 'Picnic blanket and basket', group: 'Travellers and the inn', mark: '✓', order: 6,
  where: ['land', 'beach'],
  options: [
    { id: 'cloth', label: 'Cloth', type: 'colour', values: ['oxblood', 'scarlet', 'rose', 'mustard', 'forest', 'sky', 'cobalt', 'violet'] },
    { id: 'pattern', label: 'Pattern', type: 'choice', values: [['gingham', 'Gingham'], ['stripes', 'Stripes'], ['plain', 'Plain']] },
  ],
  build(k, o) {
    const W = 10, D = 8, rot = 0.18, m = [];
    const R = ([x, y]) => [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)];
    const quad = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(R);
    // the cloth, with its pattern as decals (drawn on it, never under it)
    const marks = [];
    if (o.pattern === 'gingham') {
      const nx = 5, ny = 4;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2 === 0) {
        const x0 = -W / 2 + (i * W) / nx, y0 = -D / 2 + (j * D) / ny;
        marks.push(k.flat(quad(x0, y0, x0 + W / nx, y0 + D / ny), 0.08, 'cream'));
      }
    } else if (o.pattern === 'stripes') {
      for (let i = 0; i < 4; i++) { const x0 = -W / 2 + 0.8 + i * 2.5; marks.push(k.flat(quad(x0, -D / 2, x0 + 1, D / 2), 0.08, 'cream')); }
    }
    m.push(k.bias(k.decal(k.flat(quad(-W / 2, -D / 2, W / 2, D / 2), 0.05, o.cloth), marks), -2));
    // the basket, its lid, and its handle
    const [bx, by] = R([-1.5, 1]);
    m.push(k.box(bx, by, 0, 3.6, 2.6, 2.2, 'kraft', 'kraft', rot));
    m.push(k.box(bx, by, 2.2, 3.8, 2.8, 0.5, 'kraftDark', 'kraftDark', rot));
    const hx = Math.cos(rot), hy = Math.sin(rot);
    const h = (u) => [bx + hx * u, by + hy * u];
    m.push(k.rod([...h(-1.3), 2.7], [...h(-0.9), 4.1], 0.35, 'kraftDark'), k.rod([...h(-0.9), 4.1], [...h(0.9), 4.1], 0.35, 'kraftDark'), k.rod([...h(0.9), 4.1], [...h(1.3), 2.7], 0.35, 'kraftDark'));
    return { meshes: m };
  },
};
