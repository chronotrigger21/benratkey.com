// The coaching inn: a long two-storey front (the face is +x), a porch over the door, a hanging
// sign with an open book on it, a lantern, and the paper odometer by the door.
export default {
  id: '01-coaching', name: 'The coaching inn', kind: 'inn',
  // points a concept pins things to (the model's own space, front +x): the odometer's face, the door, the sign
  anchors: { odometer: [12.75, 2.3, 5.5], door: [12.6, -4, 4], sign: [16, -19.4, 12.4] },
  options: [
    { id: 'walls', label: 'Walls', type: 'colour', values: ['cream', 'parchment', 'rose', 'sky'] },
    { id: 'roof', label: 'Roof', type: 'colour', values: ['oxblood', 'slate', 'kraftDark', 'forest'] },
  ],
  build(k, o) {
    const D = 24, L = 42, H1 = 11, H2 = 21, fx = D / 2, m = [];
    const win = (x, y, z, w = 3, h = 4, nx = 1) => k.box(x + nx * 0.25, y, z, 0.5, w, h, 'lamp');
    const sideWin = (x, y, z) => k.box(x, y + 0.25, z, 3, 0.5, 4, 'lamp');
    // the walls, with the band between the storeys as a decal all along the front
    m.push(k.decal(k.box(0, 0, 0, D, L, H2, o.walls), k.card([[fx + 0.03, -L / 2, H1 - 0.4], [fx + 0.03, L / 2, H1 - 0.4], [fx + 0.03, L / 2, H1 + 0.4], [fx + 0.03, -L / 2, H1 + 0.4]], 'kraftDark')));
    m.push(k.gable(0, 0, H2, D + 3, L + 3, 13, o.roof, false, o.walls));
    // chimneys astride the ridge, their feet on the roof
    for (const y of [-L / 2 + 4, L / 2 - 4]) m.push(k.box(0, y, H2 + 13 * (1 - 1.6 / 13.5), 3.2, 3.2, 6.5, 'kraftDark'));
    // the front: windows on both floors, the door under its porch, the odometer, a lantern
    for (const y of [-16, -11, 5, 10.5, 16]) m.push(win(fx, y, 3.2));
    for (const y of [-16, -10, -4, 4, 10, 16]) m.push(win(fx, y, 13.6));
    m.push(k.box(fx + 0.3, -4, 0, 0.6, 4.4, 8, o.roof === 'kraftDark' ? 'oxblood' : o.roof));
    m.push(k.box(fx + 0.3, -4, 8.2, 0.6, 4.4, 1.2, 'lamp'));                                        // the fanlight
    for (const y of [-7.4, -0.6]) m.push(k.rod([fx + 5, y, 0], [fx + 5, y, 9.6], 0.6, 'kraftDark'));
    m.push(k.gable(fx + 2.6, -4, 9.6, 5.6, 9, 3, o.roof, true, o.walls));
    m.push(k.decal(k.box(fx + 0.35, 2.3, 4.6, 0.7, 4.2, 1.8, 'charcoal'), [0, 1, 2, 3].map((i) => k.card([[fx + 0.73, 0.75 + i * 1.02, 4.9], [fx + 0.73, 1.55 + i * 1.02, 4.9], [fx + 0.73, 1.55 + i * 1.02, 6.1], [fx + 0.73, 0.75 + i * 1.02, 6.1]], 'cream'))));
    m.push(k.box(fx + 0.9, -7.6, 5.6, 1.2, 1.2, 1.8, 'lamp'), k.box(fx + 0.9, -7.6, 7.4, 1.6, 1.6, 0.4, 'charcoal'));
    // the hanging sign at the far end of the front: a bracket, two chains, a board with a book
    const sy = -L / 2 + 1.6;
    m.push(k.rod([fx, sy, 17], [fx + 7, sy, 17], 0.5, 'charcoal'));
    for (const x of [fx + 2.2, fx + 5.8]) m.push(k.rod([x, sy, 17], [x, sy, 15.2], 0.18, 'charcoal'));
    const book = (y) => [
      k.card([[fx + 4, y, 10.4], [fx + 2.4, y, 11.2], [fx + 2.4, y, 13.6], [fx + 4, y, 12.8]], 'cream'),
      k.card([[fx + 4, y, 10.4], [fx + 5.6, y, 11.2], [fx + 5.6, y, 13.6], [fx + 4, y, 12.8]], 'parchment'),
    ];
    m.push(k.decal(k.box(fx + 4, sy, 9.6, 5, 0.5, 5.6, 'oxblood'), [...book(sy - 0.28), ...book(sy + 0.28)]));
    // a window or two down the visible side
    for (const x of [-6, 4]) m.push(sideWin(x, L / 2, 3.2), sideWin(x, L / 2, 13.6));
    return { meshes: m, lamps: [[fx + 0.9, -7.6, 6.5]] };
  },
};
