// Candle (?): in a brass dish. The flame flickers, and it lights up after dark.
export default {
  id: 'candle', name: 'Candle', group: 'Curios from a mantelpiece', mark: '?', order: 6,
  where: ['land'],
  glows: true,
  moves: 'the flame flickers',
  options: [
    { id: 'wax', label: 'Wax', type: 'colour', values: ['ivory', 'oxblood', 'sky', 'rose', 'mustard', 'forest'] },
    { id: 'n', label: 'Candles', type: 'choice', values: [['1', 'One'], ['3', 'Three']] },
  ],
  build(k, o) {
    const m = [k.cyl(0, 0, 0, 3, 0.5, 'mustard', 10, 'mustard'), k.rod([2.8, 0, 0.4], [4, 0, 0.8], 0.5, 'mustard')];
    const lamps = [];
    const one = (x, y, h) => {
      m.push(k.cyl(x, y, 0.5, 0.75, h, o.wax, 8));
      m.push(k.cyl(x, y, 0.5 + h, 0.08, 0.5, 'loam', 3));
      m.push(k.cls(k.cone(x, y, 0.85 + h, 0.42, 1.5, 'lamp', 5), 'flicker'));
      lamps.push([x, y, 1.6 + h]);
    };
    if (o.n === '3') { one(-0.9, -0.9, 5); one(1.1, -0.2, 3.6); one(-0.2, 1.2, 2.6); } else one(0, 0, 5.2);
    return { meshes: m, lamps };
  },
};
