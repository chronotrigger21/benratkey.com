// Gramophone (✓): a wooden box, a record, and a big flared horn.
export default {
  id: 'gramophone', name: 'Gramophone', group: 'Curios from a mantelpiece', mark: '✓', order: 3,
  where: ['land'],
  moves: 'the record turns',
  options: [
    { id: 'horn', label: 'Horn', type: 'colour', values: ['mustard', 'oxblood', 'forest', 'cobalt', 'rose', 'charcoal'] },
    { id: 'box', label: 'Box', type: 'choice', values: [['kraftDark', 'Walnut'], ['kraft', 'Oak'], ['charcoal', 'Black']] },
  ],
  build(k, o) {
    const m = [k.box(0, 0, 0, 5.2, 5.2, 2.6, o.box, o.box)];
    m.push(k.spin(k.cyl(0, 0, 2.6, 2.2, 0.25, 'charcoal', 12), 'z', [0, 0, 0], 0.5));
    m.push(k.bias(k.flat(k.ngon(0, 0, 0.6, 6), 2.87, 'scarlet'), 0.5));
    // the horn: a flared frustum, tipped up and back, on an arm from the corner
    m.push(k.rod([-2, -2, 2.6], [-2, -2, 4.6], 0.45, o.horn));
    m.push(k.rod([-2, -2, 4.6], [-0.6, -0.6, 5.6], 0.45, o.horn));
    // it points off to the side (+y), so its flare reads; the mouth is the horn's own colour
    const horn = [k.frustum(0, 0, 0, 0.5, 1.6, 2.6, o.horn, 10, o.horn), k.frustum(0, 0, 2.6, 1.6, 3.7, 1.7, o.horn, 10, o.horn)];
    for (const h of horn) m.push(k.move(k.rotX(h, -1.05, [0, 0, 0]), -0.6, -0.6, 5.4));
    return { meshes: m };
  },
};
