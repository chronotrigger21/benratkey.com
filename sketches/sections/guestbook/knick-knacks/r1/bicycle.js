// Bicycle (✓): parked side-on so its two wheels read. Ben: "cute as long as the visual detail is
// readable", so the frame is chunky and the wheels have pale rims.
export default {
  id: 'bicycle', name: 'Bicycle', group: 'Travellers and the inn', mark: '✓', order: 3,
  where: ['land'],
  options: [
    { id: 'frame', label: 'Frame', type: 'colour', values: ['oxblood', 'scarlet', 'mustard', 'forest', 'sky', 'cobalt', 'rose', 'cream', 'charcoal'] },
    { id: 'basket', label: 'Basket', type: 'choice', values: [['yes', 'Basket'], ['no', 'No basket']] },
  ],
  build(k, o) {
    const m = [], R = 2.5, zc = R, f = o.frame;
    const wheel = (y) => {
      const tyre = k.rotY(k.cyl(0, y, zc - 0.3, R, 0.6, 'charcoal', 14), Math.PI / 2, [0, y, zc]);
      const rim = (x) => k.bias(k.card(k.ngon(0, 0, R * 0.68, 12).map(([a, b]) => [x, y + a, zc + b]), 'pebble'), x > 0 ? 0.6 : -0.6);
      const hub = (x) => k.bias(k.card(k.ngon(0, 0, 0.45, 6).map(([a, b]) => [x, y + a, zc + b]), 'charcoal'), x > 0 ? 0.8 : -0.8);
      return [rim(-0.32), hub(-0.33), tyre, rim(0.32), hub(0.33)];
    };
    m.push(...wheel(-3.9), ...wheel(3.9));
    const rear = [0, -3.9, zc], bb = [0, -0.6, zc - 0.3], seat = [0, -1.6, 5.8], head = [0, 2.7, 5.9], front = [0, 3.9, zc];
    for (const [a, b] of [[rear, bb], [rear, seat], [bb, seat], [bb, head], [seat, head], [head, front]]) m.push(k.rod(a, b, 0.55, f));
    m.push(k.box(0, -1.75, 5.9, 1.1, 2, 0.6, 'charcoal'));                         // saddle
    m.push(k.rod([0, 2.7, 5.9], [0, 2.5, 7], 0.45, f), k.rod([-1.6, 2.4, 7], [1.6, 2.4, 7], 0.42, 'charcoal'));
    if (o.basket === 'yes') m.push(k.box(0, 3.9, 5.5, 2.4, 1.8, 1.7, 'kraft', 'kraftDark'));
    return { meshes: m };
  },
};
