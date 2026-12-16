// Beach umbrella (✓): stuck in the sand at a slant. Stripes alternate with cream.
export default {
  id: 'umbrella', name: 'Beach umbrella', group: 'Travellers and the inn', mark: '✓', order: 7,
  where: ['beach', 'land'],
  options: [
    { id: 'colour', label: 'Canopy', type: 'colour', values: ['oxblood', 'scarlet', 'rose', 'pumpkin', 'mustard', 'forest', 'sky', 'cobalt', 'violet'] },
    { id: 'stripes', label: 'Stripes', type: 'choice', values: [['yes', 'Striped'], ['no', 'Plain']] },
  ],
  build(k, o) {
    const n = 8, r = 5.2, zr = 7.4, apex = [0, 0, 9.2], tilt = 0.22;
    const faces = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const mat = o.stripes === 'yes' && i % 2 ? 'cream' : o.colour;
      faces.push({ p: [[Math.cos(a0) * r, Math.sin(a0) * r, zr], [Math.cos(a1) * r, Math.sin(a1) * r, zr], apex], mat });
    }
    const canopy = k.rotY({ faces }, tilt, [0, 0, 0]);
    const pole = k.rotY(k.cyl(0, 0, -0.5, 0.3, 10.2, 'cream', 6), tilt, [0, 0, 0]);
    const tip = k.rotY(k.cyl(0, 0, 9.2, 0.45, 0.7, o.colour, 6), tilt, [0, 0, 0]);
    return { meshes: [pole, canopy, tip] };
  },
};
