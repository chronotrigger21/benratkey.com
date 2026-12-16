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
    // a spot lies flat on facet i of a frustum (n sides, radii r0 → r1 over height h from z):
    // a small disc in the facet's own plane, `along` its slope (0 bottom … 1 top)
    const spot = (x, y, z, r0, r1, h, n, i, along, d) => {
      const A = k.ngon(x, y, r0, n), B = k.ngon(x, y, r1, n), j = (i + 1) % n;
      const a = [(A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2, z], b = [(B[i][0] + B[j][0]) / 2, (B[i][1] + B[j][1]) / 2, z + h];
      const c = a.map((v, q) => v + (b[q] - v) * along);
      const nrm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
      const u = nrm([A[j][0] - A[i][0], A[j][1] - A[i][1], 0]), w = nrm(b.map((v, q) => v - a[q]));
      let out = nrm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]);
      if (out[0] * (c[0] - x) + out[1] * (c[1] - y) < 0) out = out.map((q) => -q);
      return k.card(Array.from({ length: 7 }, (_, t) => {
        const ang = (t / 7) * Math.PI * 2, cu = Math.cos(ang) * d, cw = Math.sin(ang) * d * 0.9;
        return [0, 1, 2].map((q) => c[q] + u[q] * cu + w[q] * cw + out[q] * 0.04);
      }), 'ivory');
    };
    const one = (x, y, s) => {
      const h = 4.2 * s, r = 3.4 * s, capZ = h - 0.4 * s;
      m.push(k.frustum(x, y, 0, 1.1 * s, 0.85 * s, h, 'cream', 8));
      m.push(k.frustum(x, y, capZ, r, r * 0.92, 0.8 * s, o.cap, 10, o.cap));
      const band = [x, y, capZ + 0.8 * s, r * 0.92, r * 0.5, 1.5 * s, 10], tip = [x, y, capZ + 2.3 * s, r * 0.5, 0.01, 0.7 * s, 10];
      if (o.spots === 'yes') {
        // spots on every other facet of the shoulder, staggered up and down, and three on the crown
        m.push(k.decal(k.frustum(band[0], band[1], band[2], band[3], band[4], band[5], o.cap, 10, o.cap),
          [0, 2, 4, 6, 8].map((i, q) => spot(...band, i, q % 2 ? 0.62 : 0.38, 0.44 * s))));
        m.push(k.decal(k.frustum(tip[0], tip[1], tip[2], tip[3], tip[4], tip[5], o.cap, 10, o.cap), [1, 4, 7].map((i) => spot(...tip, i, 0.28, 0.27 * s))));
      } else {
        m.push(k.frustum(band[0], band[1], band[2], band[3], band[4], band[5], o.cap, 10, o.cap));
        m.push(k.frustum(tip[0], tip[1], tip[2], tip[3], tip[4], tip[5], o.cap, 10, o.cap));
      }
    };
    const n = +o.n;
    if (n === 1) one(0, 0, 1.15);
    else if (n === 2) { one(-1.4, -1.2, 1); one(1.9, 1.6, 0.7); }
    else { one(-1.6, -1.6, 1); one(2.1, 0.2, 0.72); one(-0.4, 2.6, 0.55); }
    return { meshes: m };
  },
};
