// Cairn (✓): a pile of flat stones. Ben: "maybe visitor can select from a few different
// structures/shapes/layouts", so three builds and a stone count.
export default {
  id: 'cairn', name: 'Cairn', group: 'Travellers and the inn', mark: '✓', order: 5,
  where: ['land', 'beach'],
  options: [
    { id: 'build', label: 'Build', type: 'choice', values: [['tower', 'Tower'], ['leaning', 'Leaning'], ['pair', 'A pair'], ['arch', 'Balanced']] },
    { id: 'n', label: 'Stones', type: 'choice', values: [['4', 'Four'], ['3', 'Three'], ['5', 'Five']] },
    { id: 'tone', label: 'Stone', type: 'choice', values: [['mixed', 'Mixed'], ['slate', 'Slate'], ['pebble', 'Pebble'], ['sand', 'Sandstone']] },
  ],
  build(k, o) {
    const tones = o.tone === 'mixed' ? ['pebble', 'slate', 'sand', 'kraft', 'slate'] : [o.tone];
    const stone = (x, y, z, r, h, i, rot) => {
      const mat = tones[i % tones.length];
      return [k.frustum(x, y, z, r * 0.72, r, h * 0.45, mat, 7, mat, rot), k.frustum(x, y, z + h * 0.45, r, r * 0.6, h * 0.55, mat, 7, mat, rot)];
    };
    const n = +o.n, m = [];
    const stack = (x0, y0, n, r0, lean) => {
      let z = 0;
      for (let i = 0; i < n; i++) {
        const r = r0 * (1 - i * 0.15), h = 1.7 - i * 0.12;
        m.push(...stone(x0 + lean * i * 0.55, y0 + lean * i * 0.25, z, r, h, i + (x0 > 0 ? 2 : 0), i * 1.3));
        z += h * 0.92;
      }
    };
    if (o.build === 'pair') { stack(-1.2, -2.2, n, 2.6, 0); stack(1, 2.4, Math.max(2, n - 1), 2.1, 0); }
    else if (o.build === 'arch') {
      // two short stacks with a long flat stone bridged across their tops
      stack(0, -2.4, Math.max(2, n - 2), 1.9, 0); stack(0, 2.4, Math.max(2, n - 2), 1.9, 0);
      const zt = Math.max(2, n - 2) * 1.5;
      m.push(k.scale(k.frustum(0, 0, zt, 2.2, 1.8, 1.1, tones[1 % tones.length], 7, tones[1 % tones.length], 0.4), 0.8, 2.6, 1, [0, 0, zt]));
      if (n >= 4) m.push(...stone(0, 0, zt + 1.05, 1.3, 1.3, 3, 0.7));
    }
    else stack(0, 0, n + 1, 3, o.build === 'leaning' ? 1 : 0);
    return { meshes: m };
  },
};
