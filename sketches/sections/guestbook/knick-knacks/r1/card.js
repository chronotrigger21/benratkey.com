// Playing card on its edge (✓): a big card in a little wooden stand (a Hard 17 nod). The suit
// shows large on the face; the back is in the visitor's colour. Ranks aren't drawn yet: letters and
// numbers need a type kit the world doesn't have.
export default {
  id: 'card', name: 'Playing card on its edge', group: 'Digital and nods to the site', mark: '✓', order: 5,
  where: ['land'],
  options: [
    { id: 'suit', label: 'Suit', type: 'choice', values: [['spade', '♠'], ['heart', '♥'], ['diamond', '♦'], ['club', '♣']] },
    { id: 'back', label: 'Back', type: 'colour', values: ['navy', 'scarlet', 'forest', 'oxblood', 'felt', 'violet'] },
  ],
  build(k, o) {
    const W = 5, H = 7, T = 0.25, z0 = 0.9, m = [k.box(0, 0, 0, 2, 4.2, 1, 'kraftDark')];
    m.push(k.box(0, 0, z0 - 0.2, T, W, H, 'ivory', 'ivory'));
    const fx = T / 2 + 0.03, bx = -fx;
    m.push(k.bias(k.card([[bx, -W / 2 + 0.35, z0 + 0.15], [bx, W / 2 - 0.35, z0 + 0.15], [bx, W / 2 - 0.35, z0 + H - 0.55], [bx, -W / 2 + 0.35, z0 + H - 0.55]], o.back), -0.5));
    const red = o.suit === 'heart' || o.suit === 'diamond', col = red ? 'scarlet' : 'charcoal';
    const heart = (s, flip = 1) => { const p = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; p.push([s * 0.06 * 16 * Math.sin(t) ** 3, flip * s * 0.06 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return p; };
    const symbol = (cy, cz, s) => {
      const P = (pts) => k.bias(k.card(pts.map(([u, v]) => [fx, cy + u, cz + v]), col), 0.6);
      if (o.suit === 'heart') m.push(P(heart(s)));
      else if (o.suit === 'diamond') m.push(P([[0, 1.3 * s], [0.9 * s, 0], [0, -1.3 * s], [-0.9 * s, 0]]));
      else if (o.suit === 'spade') { m.push(P(heart(s, -1).map(([u, v]) => [u, v + 0.2 * s]))); m.push(P([[-0.15 * s, -0.4 * s], [0.15 * s, -0.4 * s], [0.5 * s, -1.2 * s], [-0.5 * s, -1.2 * s]])); }
      else { for (const [u, v] of [[0, 0.55], [-0.55, -0.1], [0.55, -0.1]]) m.push(P(k.ngon(u * s, v * s, 0.48 * s, 8))); m.push(P([[-0.15 * s, -0.1 * s], [0.15 * s, -0.1 * s], [0.5 * s, -1.2 * s], [-0.5 * s, -1.2 * s]])); }
    };
    symbol(0, z0 + H / 2, 1.3);
    symbol(-W / 2 + 0.75, z0 + H - 1.1, 0.35);
    symbol(W / 2 - 0.75, z0 + 0.7, 0.35);
    return { meshes: m };
  },
};
