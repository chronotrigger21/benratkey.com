// Painted egg (✓, seasonal: on the tray in spring). Two colours and a pattern, in a little nest.
export default {
  id: 'egg', name: 'Painted egg', group: 'Seasonal and secret', mark: '✓', order: 3,
  where: ['land'],
  season: 'Mar–May',
  options: [
    { id: 'a', label: 'Colour', type: 'colour', values: ['sky', 'rose', 'mustard', 'meadow', 'violet', 'peach', 'cobalt'] },
    { id: 'b', label: 'Second colour', type: 'colour', values: ['ivory', 'mustard', 'rose', 'cobalt', 'scarlet', 'forest'] },
    { id: 'pattern', label: 'Pattern', type: 'choice', values: [['bands', 'Bands'], ['harlequin', 'Harlequin'], ['dots', 'Dots']] },
  ],
  build(k, o) {
    const m = [k.frustum(0, 0, 0, 2.4, 3.1, 1.1, 'kraft', 10, 'kraftDark')];
    const rows = k.ball(0, 0, 0, 2.2, o.a, 10, 5).map((b) => k.move(k.scale(b, 1, 1, 1.38, [0, 0, 0]), 0, 0, 0.5));
    rows.forEach((r, i) => r.faces.forEach((f, j) => {
      if (o.pattern === 'bands' && i % 2 === 1) f.mat = o.b;
      if (o.pattern === 'harlequin' && (i + j) % 2 === 1 && j < 10) f.mat = o.b;
    }));
    m.push(...rows);
    if (o.pattern === 'dots') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, zz = 0.5 + 2.2 * 1.38 + (i % 2 ? 0.9 : -0.6), r = 2.15;
        const c = [Math.cos(a) * r, Math.sin(a) * r, zz], t = [-Math.sin(a), Math.cos(a), 0];
        m.push(k.bias(k.card([0, 1, 2, 3, 4, 5].map((j) => { const b = (j / 6) * Math.PI * 2; return [c[0] + t[0] * Math.cos(b) * 0.45 + Math.cos(a) * 0.08, c[1] + t[1] * Math.cos(b) * 0.45 + Math.sin(a) * 0.08, c[2] + Math.sin(b) * 0.45]; }), o.b), 0.5));
      }
    }
    m.push(k.bias(k.cyl(0, 0, 0.8, 2.8, 0.35, 'kraftDark', 10), 1.5));
    return { meshes: m };
  },
};
