// Pumpkin (✓): ribbed, with a curly stem. Orange, cream or green.
export default {
  id: 'pumpkin', name: 'Pumpkin', group: 'Garden and growing', mark: '✓', order: 4,
  where: ['land'],
  options: [
    { id: 'colour', label: 'Colour', type: 'choice', values: [['pumpkin', 'Orange'], ['ivory', 'Cream'], ['moss', 'Green']] },
    { id: 'size', label: 'Size', type: 'choice', values: [['big', 'Big'], ['two', 'A pair']] },
  ],
  build(k, o) {
    const m = [];
    const one = (x, y, s) => {
      const c = o.colour, rib = { pumpkin: 'rust', ivory: 'pebble', moss: 'forest' }[c];
      // a squat ball whose faces alternate with a darker rib colour
      const rows = k.ball(x, y, 0, 3 * s, c, 10, 3).map((b) => k.scale(b, 1, 1, 0.72, [x, y, 0]));
      for (const r of rows) r.faces.forEach((f, i) => { if (i % 2 && i < 10) f.mat = rib; });
      m.push(...rows);
      m.push(k.rod([x, y, 4 * s], [x + 0.5 * s, y + 0.3 * s, 5.4 * s], 0.55 * s, 'forest'));
      m.push(k.card([[x, y, 4.2 * s], [x + 1.8 * s, y - 1 * s, 4.6 * s], [x + 0.9 * s, y - 1.6 * s, 4.1 * s]], 'moss'));
    };
    if (o.size === 'two') { one(-1.4, -1.2, 0.9); one(2, 1.8, 0.62); } else one(0, 0, 1.2);
    return { meshes: m };
  },
};
