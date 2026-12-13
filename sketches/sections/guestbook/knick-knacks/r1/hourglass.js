// Hourglass (✓): wooden caps, three posts, and two cones of glass holding coloured sand.
export default {
  id: 'hourglass', name: 'Hourglass', group: 'Curios from a mantelpiece', mark: '✓', order: 4,
  where: ['land'],
  options: [
    { id: 'sand', label: 'Sand', type: 'colour', values: ['sand', 'mustard', 'rose', 'sky', 'ivory', 'scarlet'] },
    { id: 'wood', label: 'Wood', type: 'choice', values: [['kraftDark', 'Walnut'], ['kraft', 'Oak'], ['charcoal', 'Ebony']] },
  ],
  build(k, o) {
    const w = o.wood, m = [k.cyl(0, 0, 0, 2.8, 0.8, w, 6)];
    // glass: a pale cone pair; sand fills the bottom and a little of the top
    m.push(k.frustum(0, 0, 0.8, 2, 0.35, 3.6, 'pebble', 8, 'pebble'), k.frustum(0, 0, 4.4, 0.35, 2, 3.6, 'pebble', 8, 'pebble'));
    m.push(k.bias(k.frustum(0, 0, 0.82, 1.9, 1, 1.7, o.sand, 8, o.sand), 0.3));
    m.push(k.bias(k.frustum(0, 0, 4.6, 0.6, 1.1, 1.0, o.sand, 8, o.sand), 0.3));
    m.push(k.cyl(0, 0, 8, 2.8, 0.8, w, 6));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; m.push(k.cyl(Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0.8, 0.28, 7.2, w, 5)); }
    return { meshes: m };
  },
};
