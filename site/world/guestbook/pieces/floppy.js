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
    // the shutter, labels and hub are decals on the disk's face, in layers
    const at = (n) => T / 2 + 0.03 * n;
    const card = (y0, y1, z0, z1, mat, n = 1) => k.card([[at(n), y0, z0], [at(n), y1, z0], [at(n), y1, z1], [at(n), y0, z1]], mat);
    const ring = (r, sides, mat, n) => k.card(k.ngon(0, 0, r, sides).map(([u, v]) => [at(n), u, S / 2 + v]), mat);
    let disk;
    if (big) {
      disk = k.decal(k.box(0, 0, 0, T, S, S, c, c),
        [card(-S / 2 + 0.5, 1.2, S - 2.2, S - 0.4, 'cream'), ring(1.2, 10, 'kraftDark', 1), card(-0.55, 0.55, 0.5, 2.6, 'loam')], // label, hub ring, read slot
        [ring(0.6, 8, 'loam', 2)]);
    } else {
      disk = k.decal(k.box(0, 0, 0, T, S, S, c, c),
        [card(-1.9, 1.5, S - 2.4, S, 'slate'), card(-S / 2 + 0.6, S / 2 - 0.6, 0.6, S - 3, 'cream')],                   // the shutter, the label
        [card(0.3, 1, S - 2, S - 0.4, 'loam', 2), ...[0, 1, 2].map((i) => card(-S / 2 + 1.1, S / 2 - 1.1, 1.4 + i * 1.1, 1.55 + i * 1.1, 'pebble', 2))]);
    }
    m.push(k.rotY(disk, -0.22, [0, 0, 0]));
    m.push(k.box(-0.9, 0, 0, 1.6, S * 0.7, 0.5, 'kraftDark'));                                   // a little wedge holds it up
    return { meshes: m };
  },
};
