// Duck (★): bobs on the water just off the shore. Mallard, white, or a rubber duck.
export default {
  id: 'duck', name: 'Duck', group: 'Creatures', mark: '★',
  where: ['water'],
  moves: 'bobs on the water',
  options: [
    { id: 'kind', label: 'Duck', type: 'choice', values: [['mallard', 'Mallard'], ['white', 'White'], ['rubber', 'Rubber']] },
  ],
  build(k, o) {
    const C = { mallard: ['pebble', 'emerald', 'mustard', 'kraftDark'], white: ['ivory', 'ivory', 'pumpkin', 'cream'], rubber: ['mustard', 'mustard', 'pumpkin', 'mustard'] }[o.kind];
    const [body, head, beak, tail] = C;
    const m = [];
    m.push(...k.ball(0, 0, -0.6, 2.6, body, 8, 3).map((b) => k.scale(b, 1.45, 1, 0.75, [0, 0, 0])));
    m.push(k.cone(-3.2, 0, 1.2, 1.1, 2.2, tail, 4, 0));
    m.push(...k.ball(2.4, 0, 2.6, 1.55, head, 8, 3));
    m.push(k.box(4.2, 0, 3.6, 1.6, 0.9, 0.55, beak));
    if (o.kind === 'mallard') m.push(k.cyl(2.4, 0, 2.4, 1.45, 0.4, 'ivory', 8));   // the white collar
    m.push(k.box(2.95, 0.95, 4.35, 0.5, 0.2, 0.5, 'charcoal'), k.box(2.95, -0.95, 4.35, 0.5, 0.2, 0.5, 'charcoal'));
    return { meshes: m.map((x) => k.bob(x, 0.45, 0.3)) };
  },
};
