// The tall timber inn: three storeys, each jettied out over the one below, black timbers on
// limewash, two dormers in a steep roof and a tall chimney. The sign hangs from the first floor.
export default {
  id: '03-timber', name: 'The tall timber inn', kind: 'inn',
  // points a concept pins things to (the model's own space, front +x): the odometer's face, the door, the sign
  anchors: { odometer: [11.1, 2.6, 5.3], door: [10.6, -2.5, 3.7], sign: [14.5, -12.8, 12] },
  options: [
    { id: 'walls', label: 'Limewash', type: 'colour', values: ['cream', 'parchment', 'rose', 'mustard'] },
    { id: 'roof', label: 'Roof', type: 'colour', values: ['slate', 'oxblood', 'kraftDark', 'forest'] },
  ],
  build(k, o) {
    const m = [], T = 'charcoal';
    // storeys: [half depth (x), half length (y), z0, height]; each one sticks out past the last
    const S = [[10, 13, 0, 9], [11.2, 14.2, 9, 8], [12.4, 15.4, 17, 7.5]];
    S.forEach(([hx, hy, z0, h], i) => {
      const fx = hx + 0.03, timber = [];
      const post = (y, w = 0.6) => k.card([[fx, y - w / 2, z0], [fx, y + w / 2, z0], [fx, y + w / 2, z0 + h], [fx, y - w / 2, z0 + h]], T);
      const rail = (z, w = 0.6) => k.card([[fx, -hy, z - w / 2], [fx, hy, z - w / 2], [fx, hy, z + w / 2], [fx, -hy, z + w / 2]], T);
      const brace = (y0, y1) => k.card([[fx, y0, z0 + 0.3], [fx, y0 + 0.9, z0 + 0.3], [fx, y1, z0 + h - 0.3], [fx, y1 - 0.9, z0 + h - 0.3]], T);
      if (i === 0) {
        m.push(k.box(0, 0, z0, hx * 2, hy * 2, h, 'pebble'));
      } else {
        for (let y = -hy + 0.3; y <= hy; y += 4.6) timber.push(post(y));
        timber.push(rail(z0 + 0.3), rail(z0 + h - 0.3), brace(-hy + 0.6, -hy + 4.2), brace(hy - 0.6, hy - 4.2));
        // the visible side gets its timbers too
        const sy = hy + 0.03;
        for (let x = -hx + 0.3; x <= hx; x += 4.6) timber.push(k.card([[x - 0.3, sy, z0], [x + 0.3, sy, z0], [x + 0.3, sy, z0 + h], [x - 0.3, sy, z0 + h]], T));
        m.push(k.decal(k.box(0, 0, z0, hx * 2, hy * 2, h, o.walls), timber));
      }
      // windows: lamp-glass casements between the posts
      const ys = i === 0 ? [-9, 7, 11] : i === 1 ? [-11.5, -6.9, 2.3, 6.9, 11.5] : [-9, -4.4, 4.4, 9];
      for (const y of ys) m.push(k.box(hx + 0.25, y, z0 + (i === 0 ? 2.6 : 2.2), 0.5, 2.6, i === 0 ? 4.4 : 3.6, 'lamp'));
      m.push(k.box(-3, hy + 0.25, z0 + 2.4, 2.6, 0.5, 3.6, 'lamp'));
    });
    // the door, the odometer beside it
    m.push(k.box(10.3, -2.5, 0, 0.6, 4.4, 7.4, 'kraftDark'), k.box(10.3, -2.5, 7.4, 0.6, 4.4, 1, 'lamp'));
    m.push(k.decal(k.box(10.35, 2.6, 4.4, 0.7, 4.2, 1.8, 'charcoal'), [0, 1, 2, 3].map((i) => k.card([[10.73, 1.05 + i * 1.02, 4.7], [10.73, 1.85 + i * 1.02, 4.7], [10.73, 1.85 + i * 1.02, 5.9], [10.73, 1.05 + i * 1.02, 5.9]], 'cream'))));
    // the steep roof, two dormers on its front slope, the tall chimney
    m.push(k.gable(0, 0, 24.5, 27.5, 33.5, 16, o.roof, false, o.walls));
    // dormers: wedges whose floor follows the roof (z = 24.5 + 16 (1 - x / 13.75)), so nothing sinks
    // into it; each has a little gable and a casement
    const roofZ = (x) => 24.5 + 16 * (1 - x / 13.75), dx = 10.4, top = roofZ(dx) + 4, back = 13.75 * (1 - (top - 24.5) / 16);
    for (const y of [-7, 7]) {
      m.push(k.map(k.prism([[dx, roofZ(dx)], [dx, top], [back, top]], y - 2.5, 5, o.walls), ([u, v, w]) => [u, w, v]));
      m.push(k.box(dx + 0.25, y, roofZ(dx) + 0.8, 0.5, 2.6, 2.8, 'lamp'));
      m.push(k.gable((dx + back) / 2 + 0.3, y, top, dx - back + 1.2, 6, 2.4, o.roof, true, o.walls));
    }
    m.push(k.box(0, 9, roofZ(1.8), 3.6, 3.6, 9, 'kraftDark'), k.box(0, 9, roofZ(1.8) + 9, 4.4, 4.4, 1, 'charcoal')); // the chimney, astride the ridge
    // the sign, hung from an iron bracket off the first floor
    const sy = -14.2 + 1.4;
    m.push(k.rod([11.2, sy, 15], [18, sy, 15], 0.5, T));
    for (const x of [13.4, 16.6]) m.push(k.rod([x, sy, 15], [x, sy, 13.4], 0.18, T));
    const book = (y) => [k.card([[15, y, 8.6], [13.4, y, 9.4], [13.4, y, 11.8], [15, y, 11]], 'cream'), k.card([[15, y, 8.6], [16.6, y, 9.4], [16.6, y, 11.8], [15, y, 11]], 'parchment')];
    m.push(k.decal(k.box(15, sy, 7.8, 5, 0.5, 5.6, 'forest'), [...book(sy - 0.28), ...book(sy + 0.28)]));
    return { meshes: m, lamps: [[11.5, -6, 6]] };
  },
};
