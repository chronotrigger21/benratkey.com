// Paper crane (✓): an origami crane, folded flat planes. Plain paper or two-tone (wings in a
// second colour).
export default {
  id: 'crane', name: 'Paper crane', group: 'Curios from a mantelpiece', mark: '✓', order: 1,
  where: ['land'],
  options: [
    { id: 'paper', label: 'Paper', type: 'colour', values: ['ivory', 'scarlet', 'rose', 'mustard', 'sky', 'cobalt', 'violet', 'forest'] },
    { id: 'wings', label: 'Wings', type: 'choice', values: [['same', 'Same paper'], ['cream', 'Cream'], ['mustard', 'Gold'], ['oxblood', 'Oxblood'], ['cobalt', 'Blue']] },
  ],
  build(k, o) {
    const p = o.paper, w = o.wings === 'same' ? p : o.wings;
    // body: a folded diamond along y (tail -y, head +y), peaked at the middle
    const body = [
      { p: [[0, -2.6, 2.2], [0, 0, 1.4], [1.2, 0, 3]], mat: p }, { p: [[0, 2.6, 2.2], [0, 0, 1.4], [1.2, 0, 3]], mat: p },
      { p: [[0, -2.6, 2.2], [0, 0, 1.4], [-1.2, 0, 3]], mat: p }, { p: [[0, 2.6, 2.2], [0, 0, 1.4], [-1.2, 0, 3]], mat: p },
    ];
    const neck = { p: [[0, 1.6, 2.4], [0, 2.4, 2.2], [0, 4.2, 6.4]], mat: p };
    const head = { p: [[0, 4.2, 6.4], [0, 3.8, 6.2], [0, 5.4, 5.6]], mat: p };
    const tail = { p: [[0, -1.6, 2.4], [0, -2.4, 2.2], [0, -4.6, 6]], mat: p };
    const wingL = { p: [[0.2, -1.2, 2.8], [0.2, 1.4, 2.8], [4.6, -0.6, 5.8]], mat: w };
    const wingR = { p: [[-0.2, -1.2, 2.8], [-0.2, 1.4, 2.8], [-4.6, -0.6, 5.8]], mat: w };
    return { meshes: [k.thin(...body), k.card(neck.p, p), k.card(head.p, p), k.card(tail.p, p), k.card(wingL.p, w), k.card(wingR.p, w)] };
  },
};
