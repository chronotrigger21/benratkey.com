// Mushroom (★): a nod to Mosswick. Cap colour, spots, and one to three in a cluster.
export default {
  id: 'mushroom', name: 'Mushroom', group: 'Garden and growing', mark: '★', order: 1,
  where: ['land'],
  options: [
    { id: 'cap', label: 'Cap', type: 'colour', values: ['scarlet', 'oxblood', 'pumpkin', 'mustard', 'kraft', 'cream', 'violet', 'sky', 'rose'] },
    { id: 'spots', label: 'Spots', type: 'choice', values: [['yes', 'Spotted'], ['no', 'Plain']] },
    { id: 'n', label: 'How many', type: 'choice', values: [['1', 'One'], ['2', 'Two'], ['3', 'Three']] },
  ],
  build(k, o) {
    const m = [];
    const one = (x, y, s) => {
      const h = 4.2 * s, r = 3.4 * s;
      m.push(k.frustum(x, y, 0, 1.1 * s, 0.85 * s, h, 'cream', 8));
      const capZ = h - 0.4 * s;
      m.push(k.frustum(x, y, capZ, r, r * 0.92, 0.8 * s, o.cap, 10, o.cap));
      m.push(k.frustum(x, y, capZ + 0.8 * s, r * 0.92, r * 0.5, 1.5 * s, o.cap, 10, o.cap));
      m.push(k.frustum(x, y, capZ + 2.3 * s, r * 0.5, 0.01, 0.7 * s, o.cap, 10, o.cap));
      if (o.spots === 'yes') {
        // spots on the cap's top band and shoulders, facing every way
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3, rr = r * 0.72, zz = capZ + 1.55 * s;
          const c = [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zz];
          const t = [-Math.sin(a), Math.cos(a), 0], up = [Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.9];
          const d = 0.42 * s;
          m.push(k.bias(k.card([0, 1, 2, 3, 4, 5].map((j) => { const b = (j / 6) * Math.PI * 2; return [c[0] + (t[0] * Math.cos(b) + up[0] * Math.sin(b)) * d + Math.cos(a) * 0.12, c[1] + (t[1] * Math.cos(b) + up[1] * Math.sin(b)) * d + Math.sin(a) * 0.12, c[2] + up[2] * Math.sin(b) * d]; }), 'ivory'), 0.4));
        }
        m.push(k.bias(k.flat(k.ngon(x, y, 0.6 * s, 6), capZ + 2.32 * s, 'ivory'), 0.6));
      }
    };
    const n = +o.n;
    if (n === 1) one(0, 0, 1.15);
    else if (n === 2) { one(-1.4, -1.2, 1); one(1.9, 1.6, 0.7); }
    else { one(-1.6, -1.6, 1); one(2.1, 0.2, 0.72); one(-0.4, 2.6, 0.55); }
    return { meshes: m };
  },
};
