// Paper boat (★): the world's own paper boat, smaller, moored just off the shore. It bobs.
export default {
  id: 'boat', name: 'Paper boat', group: 'Travellers and the inn', mark: '★', order: 4,
  where: ['water'],
  moves: 'bobs at its mooring',
  options: [
    { id: 'paper', label: 'Paper', type: 'colour', values: ['parchment', 'sky', 'rose', 'mustard', 'meadow', 'kraft', 'pebble'] },
    { id: 'sail', label: 'Sail', type: 'colour', values: ['cream', 'oxblood', 'cobalt', 'mustard', 'forest', 'rose'] },
  ],
  build(k, o) {
    const s = 0.62, P = (u, v, w) => [v * s, u * s, w * s]; // length along y: side-on to the front
    const p = o.paper;
    const hull = { faces: [
      { p: [P(-9, -3.4, 3.4), P(9, -3.4, 3.4), P(6, -1.5, 0), P(-6, -1.5, 0)], mat: p },
      { p: [P(-9, 3.4, 3.4), P(9, 3.4, 3.4), P(6, 1.5, 0), P(-6, 1.5, 0)], mat: p },
      { p: [P(9, -3.4, 3.4), P(9, 3.4, 3.4), P(6, 1.5, 0), P(6, -1.5, 0)], mat: p },
      { p: [P(-9, -3.4, 3.4), P(-9, 3.4, 3.4), P(-6, 1.5, 0), P(-6, -1.5, 0)], mat: p },
      { p: [P(-9, -3.4, 3.4), P(9, -3.4, 3.4), P(9, 3.4, 3.4), P(-9, 3.4, 3.4)], mat: 'cream' },
    ] };
    const sail = k.card([P(-6.5, 0, 3.4), P(6.5, 0, 3.4), P(0, 0, 14)], o.sail);
    return { meshes: [k.bob(hull, 0.35, 0.28), k.bias(k.bob(sail, 0.35, 0.28), 1)] };
  },
};
