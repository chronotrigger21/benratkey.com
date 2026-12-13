// Stack of books (★): two to five books, a little askew (a Memex nod). Three sets of spine colours.
export default {
  id: 'books', name: 'Stack of books', group: 'Curios from a mantelpiece', mark: '★', order: 2,
  where: ['land'],
  options: [
    { id: 'n', label: 'Books', type: 'choice', values: [['3', 'Three'], ['2', 'Two'], ['4', 'Four'], ['5', 'Five']] },
    { id: 'set', label: 'Covers', type: 'choice', values: [['library', 'Library'], ['bright', 'Bright'], ['pastel', 'Pastel'], ['mono', 'Kraft']] },
  ],
  build(k, o) {
    const sets = { library: ['oxblood', 'forest', 'navy', 'mustard', 'kraftDark'], bright: ['scarlet', 'cobalt', 'mustard', 'emerald', 'violet'], pastel: ['rose', 'sky', 'meadow', 'peach', 'cream'], mono: ['kraft', 'kraftDark', 'sand', 'kraft', 'kraftDark'] }[o.set];
    const m = [];
    let z = 0;
    const n = +o.n;
    for (let i = 0; i < n; i++) {
      const W = 6.4 - (i % 3) * 0.7, D = 4.4 - (i % 2) * 0.5, H = 1.1 + ((i * 7) % 3) * 0.25, rot = [0.05, -0.18, 0.22, -0.06, 0.3][i];
      const c = sets[i % sets.length];
      m.push(k.box(0, 0, z, W, D, H, c, c, rot));
      // the page block shows on the front edge
      const ca = Math.cos(rot), sa = Math.sin(rot), off = D / 2 - 0.15;
      m.push(k.box(-sa * off, ca * off, z + 0.15, W - 0.6, 0.35, H - 0.3, 'cream', 'cream', rot));
      z += H;
    }
    return { meshes: m };
  },
};
