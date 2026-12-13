// Pinwheel (✓): four curled vanes on a stick, spinning.
export default {
  id: 'pinwheel', name: 'Pinwheel', group: 'Curios from a mantelpiece', mark: '✓', order: 5,
  where: ['land', 'beach'],
  moves: 'spins',
  options: [
    { id: 'a', label: 'Vanes', type: 'colour', values: ['scarlet', 'cobalt', 'mustard', 'rose', 'emerald', 'violet', 'sky'] },
    { id: 'b', label: 'Backs', type: 'colour', values: ['mustard', 'ivory', 'sky', 'scarlet', 'cobalt', 'rose'] },
  ],
  build(k, o) {
    const hub = [0.6, 0, 8.4], m = [k.cyl(0, 0, 0, 0.25, 8.6, 'kraft', 4)];
    const vanes = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const P = (r, w, x = 0) => [hub[0] + x, hub[1] + c * r - s * w, hub[2] + s * r + c * w];
      vanes.push({ p: [P(0.3, 0), P(3.6, 0), P(3.6, 2.6, 0.9)], mat: i % 2 ? o.b : o.a });
      vanes.push({ p: [P(0.3, 0), P(3.6, 2.6, 0.9), P(0.3, 1.2, 0.4)], mat: i % 2 ? o.a : o.b });
    }
    m.push(k.bias(k.spin(k.thin(...vanes), 'x', hub, 0.6), 2));
    m.push(k.bias(k.box(hub[0] + 0.5, 0, hub[2] - 0.35, 0.6, 0.7, 0.7, 'mustard'), 3));
    return { meshes: m };
  },
};
