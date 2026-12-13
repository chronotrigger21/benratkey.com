// The dollhouse inn (concept 06): an inn whose roof lifts off and whose front comes away, with six
// guest rooms inside (four upstairs, two downstairs beside the lobby). A kit model, front +x, no
// imports. parts(k, o) gives each part separately so the concept can lift the roof in the overlay.
export const D = 34, L = 60, F1 = 14, H = 28, RISE = 16;
/** The rooms' floor spots, in the model's space: [x, y, z]. Downstairs ones sit near the open front
 *  so the upper floor doesn't hide them from the camera. */
export const ROOMS = [ // numbered left to right as you look in (the model's +y is on your left)
  [1, 22.5, F1 + 1], [1, 7.5, F1 + 1], [1, -7.5, F1 + 1], [1, -22.5, F1 + 1],
  [7, 22.5, 0], [7, 7.5, 0],
];
export const DESK = [7, -18, 0];

export function parts(k, o) {
  const fx = D / 2, body = [], front = [], roof = [];
  const wall = o.walls, paper = 'parchment';
  // the shell: back and side walls, the upper floor, the partitions
  body.push(k.box(-fx + 0.5, 0, 0, 1, L, H, wall));
  for (const y of [-L / 2 + 0.5, L / 2 - 0.5]) body.push(k.box(0, y, 0, D, 1, H, wall));
  body.push(k.box(0, 0, F1, D - 2, L - 2, 1, 'kraft'));
  for (const y of [-15, 0, 15]) body.push(k.box(-0.5, y, F1 + 1, D - 3, 0.6, H - F1 - 1, paper));
  for (const y of [0, 15]) body.push(k.box(-0.5, y, 0, D - 3, 0.6, F1, paper));
  // the lobby: the desk, a bell, the stairs up
  body.push(k.box(DESK[0], DESK[1], 0, 3, 10, 4.4, 'oxblood'), k.box(DESK[0], DESK[1] + 3, 4.4, 1.2, 1.2, 0.8, 'mustard'));
  for (let i = 0; i < 8; i++) body.push(k.box(-13 + i * 1.8, -27, i * (F1 / 8), 1.8, 4, F1 / 8, 'kraftDark'));
  // the front: two storeys of windows, the door, a band between them
  front.push(k.decal(k.box(fx - 0.5, 0, 0, 1, L, H, wall), k.card([[fx + 0.03, -L / 2, F1 - 0.4], [fx + 0.03, L / 2, F1 - 0.4], [fx + 0.03, L / 2, F1 + 0.4], [fx + 0.03, -L / 2, F1 + 0.4]], 'kraftDark')));
  for (const y of [-22.5, -7.5, 7.5, 22.5]) front.push(k.box(fx + 0.25, y, F1 + 4, 0.5, 4, 5.4, 'lamp'));
  for (const y of [-22, 7.5, 22.5]) front.push(k.box(fx + 0.25, y, 4, 0.5, 4, 5.4, 'lamp'));
  front.push(k.box(fx + 0.3, -10, 0, 0.6, 5, 10, o.roof === 'kraftDark' ? 'oxblood' : o.roof));
  // the roof and its chimney
  roof.push(k.gable(0, 0, H, D + 3, L + 3, RISE, o.roof, false, wall));
  roof.push(k.box(0, 16, H + RISE * (1 - 1.8 / 18.5), 3.8, 3.8, 7.5, 'kraftDark'));
  return { body, front, roof, lamps: [[DESK[0], DESK[1] - 3, 6]] };
}

export default {
  id: 'dollhouse', name: 'The dollhouse inn', kind: 'inn',
  anchors: { odometer: [D / 2 + 0.75, -4.5, 6], door: [D / 2 + 0.6, -10, 5] },
  options: [
    { id: 'walls', label: 'Walls', type: 'colour', values: ['cream', 'rose', 'sky'] },
    { id: 'roof', label: 'Roof', type: 'colour', values: ['oxblood', 'slate', 'forest'] },
    { id: 'open', label: 'Open', type: 'choice', values: [['no', 'Shut'], ['yes', 'Open']] },
  ],
  build(k, o) {
    const p = parts(k, o);
    return { meshes: o.open === 'yes' ? p.body : [...p.body, ...p.front, ...p.roof], lamps: p.lamps };
  },
};
