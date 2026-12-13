// The inn with a wing: a two-storey house with a lower wing off its side, a bay window, a cupola
// with a weathervane that turns with the wind, and the sign on its own post by the path.
export default {
  id: '02-wing', name: 'The inn with a wing', kind: 'inn',
  // points a concept pins things to (the model's own space, front +x): the odometer's face, the door, the sign
  anchors: { odometer: [11.75, -8.2, 5.5], door: [11.6, -3, 4], sign: [20, -13, 11] },
  options: [
    { id: 'walls', label: 'Walls', type: 'colour', values: ['cream', 'parchment', 'rose', 'sky'] },
    { id: 'roof', label: 'Roof', type: 'colour', values: ['slate', 'oxblood', 'forest', 'kraftDark'] },
  ],
  build(k, o) {
    const D = 22, L = 30, H = 19, fx = D / 2, m = [];
    const win = (y, z) => k.box(fx + 0.25, y, z, 0.5, 3, 4, 'lamp');
    // the house
    m.push(k.box(0, 0, 0, D, L, H, o.walls));
    m.push(k.gable(0, 0, H, D + 3, L + 3, 11, o.roof, false, o.walls));
    m.push(k.box(0, -L / 2 + 3.5, H + 11 * (1 - 1.5 / 12.5), 3, 3, 6, 'kraftDark')); // astride the ridge
    for (const y of [-10, -3.5, 3.5, 10]) m.push(win(y, 12.6));
    m.push(win(-10, 3));
    // the door, and the bay window beside it
    m.push(k.box(fx + 0.3, -3.5, 0, 0.6, 4.2, 8, 'forest'), k.box(fx + 0.3, -3.5, 8.2, 0.6, 4.2, 1.1, 'lamp'));
    const bay = [[fx, 3], [fx + 2.6, 4.6], [fx + 2.6, 9.4], [fx, 11]];
    m.push(k.prism(bay, 0, 2.2, o.walls), k.prism(bay, 2.2, 5.6, 'lamp', 'lamp'), k.prism(bay.map(([x, y]) => [x + (x > fx ? 0.4 : 0), y]), 7.8, 0.8, o.roof));
    // the wing: lower, set back, off the visible side
    const wy = L / 2 + 9, wx = -3;
    m.push(k.box(wx, wy, 0, 16, 18, 10, o.walls));
    m.push(k.gable(wx, wy, 10, 18.5, 18.5, 7, o.roof, true, o.walls));
    for (const y of [wy - 4.5, wy + 4.5]) m.push(k.box(wx + 8.25, y, 3, 0.5, 3, 4, 'lamp'));
    // the cupola on the ridge, and its weathervane (it turns slowly)
    const cz = H + 11 * (1 - 2.5 / 12.5);
    m.push(k.box(0, 2, cz, 5, 5, 5.5, o.walls), k.box(0, 2, cz + 1.6, 5.3, 5.3, 2.4, 'lamp'));
    m.push(k.cone(0, 2, cz + 5.5, 4.2, 4, o.roof, 4, Math.PI / 4));
    m.push(k.rod([0, 2, cz + 9], [0, 2, cz + 12.5], 0.25, 'charcoal'));
    const vane = [k.card([[-2.5, 2, cz + 11.5], [1.9, 2, cz + 11.5], [1.9, 2, cz + 12.2], [-2.5, 2, cz + 12.2]], 'charcoal'),
      k.card([[1.9, 2, cz + 11], [3.1, 2, cz + 11.85], [1.9, 2, cz + 12.7]], 'charcoal'),
      k.card([[-2.5, 2, cz + 11.85], [-3.7, 2, cz + 11], [-3.7, 2, cz + 12.7]], 'charcoal')];
    m.push(k.spin(k.thin(...vane.flatMap((v) => v.faces)), 'z', [0, 2, 0], 0.04));
    // the sign on its post, out by the path at the front corner
    const px = fx + 9, py = -L / 2 - 2;
    m.push(k.rod([px, py, 0], [px, py, 16], 0.9, 'kraftDark'), k.rod([px, py, 15], [px, py + 6, 15], 0.5, 'kraftDark'));
    const book = (x) => [k.card([[x, py + 3, 9.2], [x, py + 1.4, 10], [x, py + 1.4, 12.4], [x, py + 3, 11.6]], 'cream'), k.card([[x, py + 3, 9.2], [x, py + 4.6, 10], [x, py + 4.6, 12.4], [x, py + 3, 11.6]], 'parchment')];
    for (const y of [py + 1, py + 5]) m.push(k.rod([px, y, 15], [px, y, 13.6], 0.15, 'charcoal'));
    m.push(k.decal(k.box(px, py + 3, 8.4, 0.5, 5, 5.2, 'oxblood'), [...book(px + 0.28), ...book(px - 0.28)]));
    // the odometer on the wall by the door
    m.push(k.decal(k.box(fx + 0.35, -8.2, 4.6, 0.7, 4.2, 1.8, 'charcoal'), [0, 1, 2, 3].map((i) => k.card([[fx + 0.73, -9.75 + i * 1.02, 4.9], [fx + 0.73, -8.95 + i * 1.02, 4.9], [fx + 0.73, -8.95 + i * 1.02, 6.1], [fx + 0.73, -9.75 + i * 1.02, 6.1]], 'cream'))));
    return { meshes: m, lamps: [[0, 2, cz + 2.8]] };
  },
};
