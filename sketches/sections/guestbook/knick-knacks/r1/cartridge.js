// Game cartridge (✓): a handheld game cartridge standing up, its corner notched, with a label and
// grip ridges (the handheld console thread from the brief).
export default {
  id: 'cartridge', name: 'Game cartridge', group: 'Digital and nods to the site', mark: '✓', order: 2,
  where: ['land'],
  options: [
    { id: 'shell', label: 'Shell', type: 'colour', values: ['slate', 'charcoal', 'violet', 'scarlet', 'mustard', 'sky', 'emerald'] },
    { id: 'label', label: 'Label', type: 'colour', values: ['cream', 'mustard', 'sky', 'rose', 'scarlet', 'cobalt'] },
  ],
  build(k, o) {
    const T = 1.4, W = 6, H = 7.2, c = o.shell;
    // the outline in (y, z), extruded through x, then stood up
    const poly = [[-W / 2, 0], [W / 2, 0], [W / 2, H - 0.9], [W / 2 - 0.9, H], [-W / 2, H]];
    const shell = k.map(k.prism(poly, 0, T, c), ([a, b, z]) => [z - T / 2, a, b]);
    const fx = T / 2 + 0.03;
    const card = (y0, y1, z0, z1, mat, b = 0.5) => k.bias(k.card([[fx, y0, z0], [fx, y1, z0], [fx, y1, z1], [fx, y0, z1]], mat), b);
    const m = [shell, card(-W / 2 + 0.6, W / 2 - 0.6, 1.6, H - 1.4, o.label), card(-W / 2 + 1, W / 2 - 1, 2.4, 3.1, c, 0.7)];
    for (let i = 0; i < 4; i++) m.push(card(-W / 2 + 0.8 + i * 0.5, -W / 2 + 1.05 + i * 0.5, 0.3, 1.1, 'loam', 0.6));
    m.push(k.box(0, 0, 0, T + 0.2, W - 2.4, 0.25, 'loam'));
    return { meshes: m };
  },
};
