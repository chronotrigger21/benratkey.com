// Little CRT (★): a tiny monitor whose screen shows a glyph the visitor picks. The glyph is
// sage on black (never pea green or amber), and the screen throws a little light after dark.
export default {
  id: 'crt', name: 'Little CRT', group: 'Digital and nods to the site', mark: '★', order: 3,
  where: ['land'],
  glows: true,
  options: [
    { id: 'glyph', label: 'On screen', type: 'choice', values: [['smile', ':)'], ['heart', '<3'], ['prompt', '>_'], ['note', '♪']] },
    { id: 'case', label: 'Case', type: 'colour', values: ['cream', 'pebble', 'charcoal', 'sky', 'rose', 'mustard'] },
  ],
  build(k, o) {
    const c = o.case, m = [k.box(-0.4, 0, 0, 3, 3, 0.9, c)];
    m.push(k.box(-0.5, 0, 0.9, 5, 6.4, 5.2, c));                  // the case: front face at x = 2
    m.push(k.box(-3.6, 0, 1.6, 2.4, 4.2, 3.6, c));                // the tube's back
    const fx = 2.03, Z0 = 1.6, Z1 = 5.5, Y = 2.5;
    m.push(k.bias(k.card([[fx, -Y, Z0], [fx, Y - 0.4, Z0], [fx, Y - 0.4, Z1], [fx, -Y, Z1]], 'onyx'), 0.5));
    const g = 'meadow', zc = (Z0 + Z1) / 2, yc = -0.2, gx = fx + 0.02;
    const poly = (pts, b = 0.8) => m.push(k.bias(k.card(pts.map(([u, v]) => [gx, yc + u, zc + v]), g), b));
    const rect = (u0, v0, u1, v1) => poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    if (o.glyph === 'smile') {
      rect(-0.9, 0.4, -0.5, 0.9); rect(0.5, 0.4, 0.9, 0.9);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.15 + (i / 6) * 0.7), r = 1.2; poly(k.ngon(Math.cos(a) * r, Math.sin(a) * r + 0.1, 0.22, 4, Math.PI / 4)); }
    } else if (o.glyph === 'heart') {
      const pts = [];
      for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push([0.075 * 16 * Math.sin(t) ** 3, 0.075 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.15]); }
      poly(pts);
    } else if (o.glyph === 'prompt') {
      poly([[-1.5, 1], [-0.9, 1], [0, 0.15], [-0.9, -0.7], [-1.5, -0.7], [-0.6, 0.15]]);
      rect(0.2, -0.8, 1.6, -0.45);
    } else {
      poly(k.ngon(-0.4, -0.75, 0.55, 8).map(([u, v]) => [u * 1.25 - (v + 0.75) * 0.2, v]));
      rect(0.2, -0.75, 0.45, 1.2); poly([[0.2, 1.2], [1.2, 0.7], [1.2, 0.2], [0.45, 0.65]]);
    }
    m.push(k.box(2.1, 2.55, 1.3, 0.3, 0.5, 0.5, 'scarlet'), k.box(2.1, 2.55, 2.2, 0.3, 0.5, 0.5, 'charcoal'));
    return { meshes: m, lamps: [[2.6, 0, 3.6]] };
  },
};
