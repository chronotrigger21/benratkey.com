// Jack-o'-lantern (★, seasonal: on the tray in October). The carved face is lamp glass: dark by
// day, lit from inside after dusk.
export default {
  id: 'jack', name: 'Jack-o’-lantern', group: 'Seasonal and secret', mark: '★', order: 2,
  where: ['land'],
  season: 'October',
  glows: true,
  options: [
    { id: 'face', label: 'Face', type: 'choice', values: [['grin', 'Grin'], ['spooky', 'Spooky'], ['surprised', 'Surprised']] },
    { id: 'colour', label: 'Pumpkin', type: 'choice', values: [['pumpkin', 'Orange'], ['ivory', 'Ghost white']] },
  ],
  build(k, o) {
    const c = o.colour, rib = c === 'pumpkin' ? 'rust' : 'pebble', R = 3.6, sz = 0.75, m = [];
    const rows = k.ball(0, 0, 0, R, c, 10, 3).map((b) => k.scale(b, 1, 1, sz, [0, 0, 0]));
    for (const r of rows) r.faces.forEach((f, i) => { if (i % 2 && i < 10) f.mat = rib; });
    m.push(...rows);
    m.push(k.rod([0, 0, 2 * R * sz - 0.2], [0.4, 0.3, 2 * R * sz + 1.1], 0.6, 'forest'));
    // the face: shallow prisms of lamp glass, drawn flat in (y, z) and wrapped round the ball's
    // middle row (apothem a) so they sit just proud of the skin instead of floating off it
    const zc = R * sz, a = R * sz * 1.1, f = 0.8;
    const wrap = ([y, z, d]) => { const r = a - 0.15 + d, t = (y * f) / a; return [r * Math.cos(t), r * Math.sin(t), zc + z * f]; };
    const cut = (pts) => m.push(k.bias(k.map(k.prism(pts, 0, 0.4, 'lamp'), wrap), 1));
    const tri = (cy, cz, s, up = 1) => cut([[cy - s, cz - up * s * 0.6], [cy + s, cz - up * s * 0.6], [cy, cz + up * s * 0.8]]);
    if (o.face === 'grin') {
      tri(-1.2, 0.8, 0.7); tri(1.2, 0.8, 0.7); tri(0, 0.05, 0.35);
      cut([[-2, -0.4], [-1.2, -0.75], [-0.6, -0.45], [0, -0.8], [0.6, -0.45], [1.2, -0.75], [2, -0.4], [1.4, -1.4], [0, -1.7], [-1.4, -1.4]]);
    } else if (o.face === 'spooky') {
      tri(-1.2, 0.8, 0.75, -1); tri(1.2, 0.8, 0.75, -1);
      cut([[-1.8, -0.5], [-1.1, -0.9], [-0.5, -0.5], [0, -1], [0.5, -0.5], [1.1, -0.9], [1.8, -0.5], [1.2, -1.6], [0.6, -1.2], [0, -1.7], [-0.6, -1.2], [-1.2, -1.6]]);
    } else {
      cut(k.ngon(-1.15, 0.8, 0.6, 7)); cut(k.ngon(1.15, 0.8, 0.6, 7)); cut(k.ngon(0, -0.9, 0.75, 8));
    }
    return { meshes: m, lamps: [[0, 0, zc]] };
  },
};
