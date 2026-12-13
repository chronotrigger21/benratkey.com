// Snail (★): a soft body and a coiled shell, the swirl turning either way.
export default {
  id: 'snail', name: 'Snail', group: 'Creatures', mark: '★', order: 1,
  where: ['land'],
  options: [
    { id: 'shell', label: 'Shell', type: 'colour', values: ['mustard', 'pumpkin', 'rose', 'kraft', 'sky', 'violet', 'oxblood', 'meadow'] },
    { id: 'swirl', label: 'Swirl', type: 'choice', values: [['right', 'Turns right'], ['left', 'Turns left']] },
  ],
  build(k, o) {
    const m = [];
    // the body: a low slug from tail (-y) to head (+y)
    m.push(k.rod([0, -4, 0.55], [0, 3.2, 0.7], 1.5, 'sand'));
    m.push(...k.ball(0, 3.6, 0.2, 1.1, 'sand', 7, 2));
    m.push(k.rod([0.35, 3.9, 1.8], [0.7, 4.6, 3.6], 0.22, 'sand'), k.rod([-0.35, 3.9, 1.8], [-0.7, 4.6, 3.6], 0.22, 'sand'));
    m.push(...k.ball(0.7, 4.6, 3.4, 0.32, 'loam', 5, 2), ...k.ball(-0.7, 4.6, 3.4, 0.32, 'loam', 5, 2));
    // the shell: a thick disc standing on the body, with a spiral of a darker band on each face
    const sc = [0, -0.8, 3.6], R = 3.1;
    m.push(k.rotY(k.cyl(sc[0], sc[1], sc[2] - 1.1, R, 2.2, o.shell, 12), Math.PI / 2, sc));
    const dark = { mustard: 'kraftDark', pumpkin: 'rust', rose: 'oxblood', kraft: 'kraftDark', sky: 'harbor', violet: 'night', oxblood: 'loam', meadow: 'forest' }[o.shell];
    const dir = o.swirl === 'right' ? 1 : -1;
    for (const x of [1.13, -1.13]) {
      const pts = [];
      for (let i = 0; i <= 26; i++) { const a = dir * i * 0.42, r = R * 0.92 * (1 - i / 30); pts.push([x, sc[1] + Math.cos(a) * r, sc[2] + Math.sin(a) * r]); }
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]], w = 0.24;
        const na = [0, a[1] - sc[1], a[2] - sc[2]], la = Math.hypot(na[1], na[2]) || 1, nb = [0, b[1] - sc[1], b[2] - sc[2]], lb = Math.hypot(nb[1], nb[2]) || 1;
        m.push(k.bias(k.card([[x, a[1] - (na[1] / la) * w, a[2] - (na[2] / la) * w], [x, b[1] - (nb[1] / lb) * w, b[2] - (nb[2] / lb) * w], [x, b[1] + (nb[1] / lb) * w, b[2] + (nb[2] / lb) * w], [x, a[1] + (na[1] / la) * w, a[2] + (na[2] / la) * w]], dark), x > 0 ? 0.5 : -0.5));
      }
    }
    return { meshes: m };
  },
};
