// Frog on a lily pad (★): sits on a notched pad just off the shore, bobbing gently.
export default {
  id: 'frog', name: 'Frog on a lily pad', group: 'Creatures', mark: '★', order: 3,
  where: ['water'],
  moves: 'bobs on the water',
  options: [
    { id: 'frog', label: 'Frog', type: 'colour', values: ['emerald', 'moss', 'meadow', 'mustard', 'sky', 'scarlet'] },
    { id: 'flower', label: 'Flower', type: 'choice', values: [['no', 'No flower'], ['rose', 'Pink lily'], ['ivory', 'White lily']] },
  ],
  build(k, o) {
    const m = [];
    // the pad, with a wedge cut out
    const pad = [[0, 0]];
    for (let i = 0; i <= 16; i++) { const a = 0.45 + (i / 16) * (Math.PI * 2 - 0.9); pad.push([Math.cos(a) * 5.4 - 0.6, Math.sin(a) * 5.4]); }
    m.push(k.bias(k.flat(pad.map(([x, y]) => [x - 0.6, y]), 0.15, 'moss'), -2));
    const f = o.frog, belly = 'cream';
    m.push(...k.ball(-1, 0, 0.2, 1.8, f, 8, 3).map((b) => k.scale(b, 1.15, 1, 0.8, [-1, 0, 0])));
    m.push(...k.ball(0.6, 0, 1.6, 1.25, f, 8, 2));
    for (const y of [-0.7, 0.7]) { m.push(...k.ball(0.9, y, 2.8, 0.5, f, 6, 2)); m.push(k.bias(k.card(k.ngon(0, 0, 0.22, 5).map(([u, v]) => [1.38, y + u, 3.25 + v]), 'loam'), 0.6)); }
    m.push(k.bias(k.card([[1.75, -0.6, 1.9], [1.75, 0.6, 1.9], [1.75, 0.4, 2.05], [1.75, -0.4, 2.05]], 'loam'), 0.6));
    for (const y of [-1.6, 1.6]) m.push(k.box(0.4, y, 0.2, 1.4, 0.6, 0.7, f));
    m.push(k.bias(k.card([[1.85, -0.7, 0.7], [1.85, 0.7, 0.7], [1.85, 0.7, 1.4], [1.85, -0.7, 1.4]], belly), 0.3));
    if (o.flower !== 'no') {
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.push(k.card([[-3.4, 2.6, 0.4], [-3.4 + Math.cos(a - 0.35) * 1.4, 2.6 + Math.sin(a - 0.35) * 1.4, 1.2], [-3.4 + Math.cos(a) * 1.7, 2.6 + Math.sin(a) * 1.7, 1.6], [-3.4 + Math.cos(a + 0.35) * 1.4, 2.6 + Math.sin(a + 0.35) * 1.4, 1.2]], o.flower)); }
      m.push(k.cyl(-3.4, 2.6, 0.4, 0.45, 0.6, 'mustard', 6));
    }
    return { meshes: m.map((x) => k.bob(x, 0.25, 0.22)) };
  },
};
