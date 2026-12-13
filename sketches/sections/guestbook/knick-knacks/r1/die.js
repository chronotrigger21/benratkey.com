// Die (✓): a big six-sided die, with whichever face up the visitor rolls.
export default {
  id: 'die', name: 'Die', group: 'Digital and nods to the site', mark: '✓', order: 4,
  where: ['land', 'beach'],
  options: [
    { id: 'up', label: 'Face up', type: 'choice', values: [['6', '6'], ['5', '5'], ['4', '4'], ['3', '3'], ['2', '2'], ['1', '1']] },
    { id: 'colour', label: 'Colour', type: 'choice', values: [['ivory', 'White'], ['scarlet', 'Red'], ['charcoal', 'Black'], ['cobalt', 'Blue'], ['mustard', 'Gold'], ['rose', 'Pink']] },
  ],
  build(k, o) {
    const S = 4.6, h = S / 2, c = o.colour, pip = c === 'ivory' || c === 'mustard' ? 'charcoal' : 'ivory';
    const v = +o.up, front = [1, 2, 3, 4, 5, 6].find((x) => x !== v && x !== 7 - v);
    const right = [1, 2, 3, 4, 5, 6].find((x) => ![v, 7 - v, front, 7 - front].includes(x));
    const L = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
    const m = [k.box(0, 0, 0, S, S, S, c, c)];
    const face = (n, P) => { for (const [a, b] of L[n]) m.push(k.bias(k.card(k.ngon(a * 1.15, b * 1.15, 0.42, 8).map(([u, w]) => P(u, w)), pip), 0.5)); };
    const e = 0.03;
    face(v, (u, w) => [u, w, S + e]);
    face(front, (u, w) => [h + e, u, h + w]);
    face(7 - front, (u, w) => [-h - e, u, h + w]);
    face(right, (u, w) => [u, h + e, h + w]);
    face(7 - right, (u, w) => [u, -h - e, h + w]);
    return { meshes: m };
  },
};
