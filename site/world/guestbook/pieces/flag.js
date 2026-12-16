// Flag on a pole (★): two colours (the field and a band at the hoist) and three shapes. It flutters.
export default {
  id: 'flag', name: 'Flag on a pole', group: 'Travellers and the inn', mark: '★', order: 2,
  where: ['land', 'beach'],
  moves: 'flutters',
  options: [
    { id: 'field', label: 'Field', type: 'colour', values: ['oxblood', 'scarlet', 'rose', 'pumpkin', 'mustard', 'cream', 'moss', 'forest', 'sky', 'cobalt', 'violet', 'charcoal'] },
    { id: 'band', label: 'Band', type: 'colour', values: ['cream', 'mustard', 'oxblood', 'forest', 'cobalt', 'charcoal', 'rose', 'sky'] },
    { id: 'shape', label: 'Shape', type: 'choice', values: [['pennant', 'Pennant'], ['swallowtail', 'Swallowtail'], ['banner', 'Banner']] },
  ],
  build(k, o) {
    const m = [k.cyl(0, 0, 0, 1.4, 0.8, 'kraftDark', 6), k.cyl(0, 0, 0.8, 0.32, 9.2, 'kraftDark', 6), ...k.ball(0, 0, 9.9, 0.55, 'mustard', 6, 2)];
    const T = 9.6, B = 6.4, W = 5.2, H = T - B, mid = (T + B) / 2;
    const P = (y, z) => [0, y, z];
    let field, band;
    if (o.shape === 'pennant') {
      field = [P(0, T), P(W, mid), P(0, B)];
      const u = 1.5, dz = (H / 2) * (u / W);
      band = [P(0, T), P(u, T - dz), P(u, B + dz), P(0, B)];
    } else {
      field = o.shape === 'banner' ? [P(0, T), P(W - 0.6, T), P(W - 0.6, B), P(0, B)] : [P(0, T), P(W, T), P(W - 1.5, mid), P(W, B), P(0, B)];
      band = [P(0, T), P(1.5, T), P(1.5, B), P(0, B)];
    }
    const hinge = [0, 0, 0];
    m.push(k.flutter(k.card(field.map(([x, y, z]) => [x, y + 0.3, z]), o.field), hinge, 0.22, 0.5));
    m.push(k.bias(k.flutter(k.card(band.map(([x, y, z]) => [x, y + 0.3, z]), o.band), hinge, 0.22, 0.5), 0.5));
    return { meshes: m };
  },
};
