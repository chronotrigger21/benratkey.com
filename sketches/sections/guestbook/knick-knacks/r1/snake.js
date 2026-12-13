// The garter snake (★, secret: unlocked by the Konami code or a console command). The brief's hidden
// snake: an S of dark body with a stripe down its back, its head raised, tongue out.
export default {
  id: 'snake', name: 'The garter snake', group: 'Seasonal and secret', mark: '★', order: 4,
  where: ['land', 'beach'],
  secret: 'the Konami code, or a console command',
  options: [
    { id: 'kind', label: 'Snake', type: 'choice', values: [['common', 'Common'], ['red', 'Red-sided'], ['blue', 'Blue-striped']] },
  ],
  build(k, o) {
    const body = { common: 'forest', red: 'charcoal', blue: 'charcoal' }[o.kind], stripe = { common: 'mustard', red: 'scarlet', blue: 'sky' }[o.kind];
    const m = [], w = 0.95;
    const pts = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([Math.sin(t * Math.PI * 2.2) * 2.6 - 0.5, -5 + t * 9.5, w / 2]); }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], ww = w * (i < 3 ? 0.6 + i * 0.13 : 1);
      m.push(k.rod(a, b, ww, body));
      const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), n = [-d[1] / L * 0.17, d[0] / L * 0.17], z = a[2] + ww / 2 + 0.02;
      m.push(k.bias(k.card([[a[0] + n[0], a[1] + n[1], z], [b[0] + n[0], b[1] + n[1], z], [b[0] - n[0], b[1] - n[1], z], [a[0] - n[0], a[1] - n[1], z]], stripe), 0.4));
    }
    // the raised neck and head
    const e = pts.at(-1), neck = [e[0] + 0.3, e[1] + 1.2, 2.2];
    m.push(k.rod(e, neck, w, body));
    m.push(k.box(neck[0] + 0.2, neck[1] + 0.7, 1.75, 1.3, 1.9, 0.95, body, body, -0.15));
    m.push(k.card([[neck[0] + 0.3, neck[1] + 1.65, 2], [neck[0] + 0.3, neck[1] + 2.7, 2.1], [neck[0] + 0.6, neck[1] + 3, 2.1], [neck[0] + 0.3, neck[1] + 2.75, 2.05], [neck[0], neck[1] + 3, 2.1]], 'scarlet'));
    for (const s of [-1, 1]) m.push(k.bias(k.card(k.ngon(0, 0, 0.15, 4).map(([u, v]) => [neck[0] + 0.2 + s * 0.68, neck[1] + 1.2 + u, 2.3 + v]), 'mustard'), 0.6));
    return { meshes: m };
  },
};
