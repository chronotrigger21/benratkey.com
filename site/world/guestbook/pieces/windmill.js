// Windmill (★): a tower mill. The sails turn slowly on the bench (and, later, in the world).
export default {
  id: 'windmill', name: 'Windmill', group: 'Little buildings', mark: '★',
  where: ['land'],
  moves: 'the sails turn',
  options: [
    { id: 'body', label: 'Tower', type: 'colour', values: ['cream', 'kraft', 'oxblood', 'sky', 'rose', 'charcoal'] },
    { id: 'sails', label: 'Sails', type: 'colour', values: ['cream', 'oxblood', 'mustard', 'forest', 'cobalt'] },
    { id: 'n', label: 'Sails', type: 'choice', values: [['4', 'Four'], ['6', 'Six']] },
  ],
  build(k, o) {
    const m = [];
    m.push(k.frustum(0, 0, 0, 3.6, 2.5, 9, o.body, 8, o.body, Math.PI / 8));
    m.push(k.cone(0, 0, 9, 3, 2.6, 'charcoal', 8, Math.PI / 8));
    m.push(k.box(2.7, 0, 0, 0.4, 1.6, 2.6, 'kraftDark'));            // the door, on the front (+x) face
    // the sails, in the y-z plane in front of the cap, turning about x through the hub
    const hub = [3.4, 0, 8.6], n = +o.n, L = 8.6;
    const sails = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const pt = (r, w) => [hub[0], hub[1] + c * r - s * w, hub[2] + s * r + c * w];
      sails.push({ p: [pt(1.2, 0), pt(L, 0), pt(L, 2.4), pt(2.2, 2.4)], mat: o.sails });
      sails.push({ p: [pt(0, -0.25), pt(L, -0.25), pt(L, 0.25), pt(0, 0.25)], mat: 'kraftDark' });
    }
    m.push(k.bias(k.spin(k.thin(...sails), 'x', hub, 0.18), 3));
    m.push(k.box(3.1, 0, 8.1, 0.8, 1, 1, 'charcoal'));               // the hub
    return { meshes: m };
  },
};
