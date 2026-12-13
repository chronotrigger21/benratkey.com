// Birdhouse on a post (✓): roof and wall colours, and a bird on the perch (or not).
export default {
  id: 'birdhouse', name: 'Birdhouse on a post', group: 'Garden and growing', mark: '✓', order: 5,
  where: ['land'],
  options: [
    { id: 'roof', label: 'Roof', type: 'colour', values: ['oxblood', 'forest', 'cobalt', 'mustard', 'charcoal', 'rose'] },
    { id: 'walls', label: 'Walls', type: 'colour', values: ['cream', 'sky', 'mustard', 'rose', 'meadow', 'kraft'] },
    { id: 'bird', label: 'Bird', type: 'choice', values: [['yes', 'A bird'], ['no', 'No bird']] },
  ],
  build(k, o) {
    const z = 6, m = [k.cyl(0, 0, 0, 0.5, z, 'kraftDark', 5)];
    // the box with its hole as a decal on the front
    m.push(k.decal(k.box(0, 0, z, 3.2, 3.4, 3.4, o.walls), k.card(k.ngon(0, 0, 0.7, 8).map(([u, v]) => [1.63, u, z + 2 + v]), 'loam')));
    m.push(k.gable(0, 0, z + 3.4, 4, 4.2, 2.2, o.roof, false, o.walls));
    m.push(k.rod([1.6, 0, z + 0.9], [2.6, 0, z + 0.9], 0.25, 'kraftDark'));                              // the perch
    if (o.bird === 'yes') {
      m.push(...k.ball(2.7, 0, z + 1.05, 0.75, 'oxblood', 7, 2), ...k.ball(3.1, 0, z + 2.2, 0.5, 'oxblood', 6, 2));
      m.push(k.cone(3.55, 0, z + 2.35, 0.18, 0.5, 'mustard', 4));
    }
    return { meshes: m };
  },
};
