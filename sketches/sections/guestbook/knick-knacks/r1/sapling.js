// Sapling (✓): a young tree that grows a little each year it stands (worked out at build time from
// the entry's date; here, a choice so you can see the ages).
export default {
  id: 'sapling', name: 'Sapling', group: 'Garden and growing', mark: '✓', order: 3,
  where: ['land'],
  grows: 'a little each year',
  options: [
    { id: 'kind', label: 'Tree', type: 'choice', values: [['fir', 'Fir'], ['round', 'Round'], ['blossom', 'Blossom']] },
    { id: 'age', label: 'Age (grows by itself)', type: 'choice', values: [['1', 'First year'], ['2', 'Second'], ['3', 'Third'], ['5', 'Fifth+']] },
  ],
  build(k, o) {
    const s = { 1: 0.55, 2: 0.72, 3: 0.86, 5: 1 }[o.age];
    const m = [k.cyl(0, 0, 0, 1.6, 0.5, 'kraftDark', 7, 'loam')];             // the dug earth
    const trunk = 4 * s;
    m.push(k.cyl(0, 0, 0.5, 0.45 * s + 0.15, trunk, 'kraftDark', 5));
    if (+o.age === 1) m.push(k.rod([0, 0, 0.5], [0, 0, 3], 0.2, 'kraftDark'), k.cyl(0, 0, 0, 0.12, 3.5, 'kraft', 4)); // a stake
    if (o.kind === 'fir') {
      for (let i = 0; i < 3; i++) m.push(k.cone(0, 0, trunk * 0.6 + i * 2.6 * s, (3.6 - i * 0.9) * s, 3.4 * s, i % 2 ? 'moss' : 'forest', 7, i));
    } else {
      const mat = o.kind === 'blossom' ? 'rose' : 'moss';
      m.push(...k.ball(0, 0, trunk * 0.7, 3.2 * s, mat, 8, 3));
      if (o.kind === 'blossom') m.push(...k.ball(1.2 * s, 0.6 * s, trunk * 0.7 + 2.8 * s, 1.7 * s, 'cream', 7, 2));
      else m.push(...k.ball(-1.2 * s, -0.6 * s, trunk * 0.7 + 3.2 * s, 1.9 * s, 'meadow', 7, 2));
    }
    return { meshes: m };
  },
};
