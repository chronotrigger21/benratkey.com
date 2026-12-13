// Dovecote (?): a six-sided tower on a pole, with little doors and a pointed roof.
export default {
  id: 'dovecote', name: 'Dovecote', group: 'Little buildings', mark: '?', order: 3,
  where: ['land'],
  options: [
    { id: 'roof', label: 'Roof', type: 'colour', values: ['oxblood', 'forest', 'cobalt', 'charcoal', 'mustard', 'rose'] },
    { id: 'walls', label: 'Walls', type: 'colour', values: ['cream', 'sky', 'kraft', 'meadow', 'rose'] },
  ],
  build(k, o) {
    const z = 5, m = [k.cyl(0, 0, 0, 0.5, z, 'kraftDark', 6)];
    m.push(k.cyl(0, 0, z, 2.6, 0.4, 'kraftDark', 6));
    const holes = [];
    m.push(k.cyl(0, 0, z + 4.2, 2.8, 0.35, 'kraftDark', 6));
    m.push(k.cone(0, 0, z + 4.55, 2.8, 3, o.roof, 6));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6, r = 2.2 * Math.cos(Math.PI / 6) + 0.03, c = Math.cos(a), s = Math.sin(a);
      const t = [-s, c];
      const P = (u, v) => [c * r + t[0] * u, s * r + t[1] * u, z + 1.4 + v];
      holes.push(k.card([P(-0.45, 0), P(0.45, 0), P(0.45, 1.1), P(0, 1.5), P(-0.45, 1.1)], 'loam'));
    }
    m.splice(2, 0, k.decal(k.cyl(0, 0, z + 0.4, 2.2, 3.8, o.walls, 6), holes)); // the walls, the doorways as decals
    return { meshes: m };
  },
};
