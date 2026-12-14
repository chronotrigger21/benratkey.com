// A printed map of the Guestbook island, for the book: the island as the visitor saw it from the
// sea (the world's isometric chart, flattened), engraved in ink on the page. Every guest is a dot;
// one guest's spot is ringed in red. (Concept 05 drew the first one; Ben kept the idea.)
//
//   drawMap(canvas, { polys, innFoot, dots, spot, kind, dev, pencil })
//     polys    the island's outlines, relative to its centre (refit().polys: sand, sheet, meadow)
//     innFoot  the inn's footprint (refit().innFoot)
//     dots     every placed piece's spot ([x, y] relative), drawn faint
//     spot     this guest's spot, ringed; kind 'water' draws it afloat
const C = 0.8660254;
const P = ([x, y]) => [(x - y) * C, (x + y) * 0.5];

/** Size a canvas to its layout box at the device's pixel ratio, then draw on it in CSS pixels. */
export function paint(c, fn) {
  const w = c.offsetWidth, h = c.offsetHeight;
  if (!w || !h) return false;
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  fn(g, w, h);
  return true;
}

export function drawMap(c, { polys, innFoot = null, dots = [], spot = null, kind = 'land', dev = false, pencil = false, pad = 6 } = {}) {
  return paint(c, (g, w, h) => {
    const sand = polys[0].map(P), meadow = polys[polys.length - 1].map(P);
    const xs = sand.map((p) => p[0]), ys = sand.map((p) => p[1]);
    // room for moorings: the sea around the island
    const x0 = Math.min(...xs) - 14, x1 = Math.max(...xs) + 14, y0 = Math.min(...ys) - 10, y1 = Math.max(...ys) + 12;
    const s = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (y1 - y0));
    const ox = (w - (x1 - x0) * s) / 2 - x0 * s, oy = (h - (y1 - y0) * s) / 2 - y0 * s;
    const T = ([x, y]) => [ox + x * s, oy + y * s];
    const path = (pts) => { g.beginPath(); pts.forEach((p, i) => { const [X, Y] = T(p); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
    const ink = dev ? '#8fa47e' : '#3b3528', red = dev ? '#f5a84e' : '#a2392f';

    // the sea: engraved lines
    g.strokeStyle = dev ? 'rgba(79, 100, 64, 0.5)' : 'rgba(59, 53, 40, 0.22)';
    g.lineWidth = 0.6;
    for (let y = 3; y < h; y += 3.2) { g.beginPath(); g.moveTo(2, y); g.lineTo(w - 2, y); g.stroke(); }
    // the land: sand, then the meadow, each outlined
    path(sand);
    g.fillStyle = dev ? '#0f1811' : '#efe3c1'; g.fill();
    g.lineWidth = 1; g.strokeStyle = ink; g.stroke();
    path(meadow);
    g.fillStyle = dev ? '#142017' : '#d9dcb8'; g.fill();
    g.lineWidth = 0.6; g.stroke();
    // the inn: a solid block
    if (innFoot) { path(innFoot); g.fillStyle = ink; g.fill(); }
    // every guest, faint
    g.fillStyle = dev ? 'rgba(143, 164, 126, 0.55)' : 'rgba(59, 53, 40, 0.38)';
    for (const d of dots) { const [X, Y] = T(P(d)); g.fillRect(X - 0.7, Y - 0.7, 1.4, 1.4); }
    // this guest: ringed
    if (spot) {
      const [X, Y] = T(P(spot));
      g.strokeStyle = pencil ? (dev ? '#cfe0c4' : '#4b4741') : red;
      g.fillStyle = g.strokeStyle;
      g.setLineDash(pencil ? [2, 2] : []);
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(X, Y, Math.max(3.5, Math.min(w, h) * 0.06), 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(X, Y, 1.4, 0, Math.PI * 2); g.fill();
      if (kind === 'water') { g.lineWidth = 0.7; g.beginPath(); g.moveTo(X - 5, Y + 3.5); g.quadraticCurveTo(X, Y + 1.5, X + 5, Y + 3.5); g.stroke(); }
    }
  });
}
