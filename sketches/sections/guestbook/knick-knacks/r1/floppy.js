// Floppy disk (★): standing on its edge, leaning back a little. 3½″ with its metal shutter, or
// a floppier 5¼″ with its hub and read slot.
export default {
  id: 'floppy', name: 'Floppy disk', group: 'Digital and nods to the site', mark: '★', order: 1,
  where: ['land'],
  options: [
    { id: 'format', label: 'Format', type: 'choice', values: [['35', '3½″'], ['525', '5¼″']] },
    { id: 'colour', label: 'Disk', type: 'colour', values: ['charcoal', 'cobalt', 'scarlet', 'mustard', 'ivory', 'violet', 'sky', 'emerald'] },
  ],
  build(k, o) {
    const big = o.format === '525', S = big ? 8.4 : 7.2, T = big ? 0.3 : 0.6, c = o.colour, m = [];
    const fx = T / 2 + 0.03;
    const card = (y0, y1, z0, z1, mat, b = 0.5) => k.bias(k.card([[fx, y0, z0], [fx, y1, z0], [fx, y1, z1], [fx, y0, z1]], mat), b);
    const parts = [k.box(0, 0, 0, T, S, S, c, c)];
    if (big) {
      parts.push(card(-S / 2 + 0.5, 1.2, S - 2.2, S - 0.4, 'cream'));                         // label
      parts.push(k.bias(k.card(k.ngon(0, 0, 1.2, 10).map(([u, v]) => [fx, u, S / 2 + v]), 'kraftDark'), 0.5)); // the hub ring
      parts.push(k.bias(k.card(k.ngon(0, 0, 0.6, 8).map(([u, v]) => [fx + 0.01, u, S / 2 + v]), 'loam'), 0.6));
      parts.push(card(-0.55, 0.55, 0.5, 2.6, 'loam'));                                           // the read slot
    } else {
      parts.push(card(-1.9, 1.5, S - 2.4, S, 'slate'));                                          // the shutter
      parts.push(card(0.3, 1, S - 2, S - 0.4, 'loam', 0.7));
      parts.push(card(-S / 2 + 0.6, S / 2 - 0.6, 0.6, S - 3, 'cream'));                          // label
      for (let i = 0; i < 3; i++) parts.push(card(-S / 2 + 1.1, S / 2 - 1.1, 1.4 + i * 1.1, 1.55 + i * 1.1, 'pebble', 0.7));
    }
    for (const p of parts) m.push(k.rotY(p, -0.22, [0, 0, 0]));
    m.push(k.box(-0.9, 0, 0, 1.6, S * 0.7, 0.5, 'kraftDark'));                                   // a little wedge holds it up
    return { meshes: m };
  },
};
