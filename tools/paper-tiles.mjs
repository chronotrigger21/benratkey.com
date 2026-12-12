// The Gazette's paper texture as bitmap tiles: site/styles/paper/noise.png and fibers.png.
//
// r3-02 drew the grain and the fibers with SVG feTurbulence filters as data: URLs. They look right,
// but a browser re-runs the filter whenever it rasterizes the paper again, and that's slow: over the
// world's live canvas (the hand-off sheet, site/world/handoff.js) it stalled the frames entirely in
// headless Chromium. The same SVGs rendered once to PNG are pixel-for-pixel what Chrome draws (checked
// on 2026-12-12: equal means and spreads in every channel over the paper colour), at about 47 KB
// for both, and cheap to paint.
//
// Run it after changing either SVG: node tools/paper-tiles.mjs

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const TILES = {
  noise: `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .25  0 0 0 0 .2  0 0 0 0 .12  0 0 0 .11 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  fibers: `<svg xmlns='http://www.w3.org/2000/svg' width='420' height='420'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.012 .3' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .3  0 0 0 0 .24  0 0 0 0 .14  0 0 0 .06 0'/></filter><rect width='100%' height='100%' filter='url(#f)'/></svg>`,
};

const dir = join(import.meta.dirname, '..', 'site', 'styles', 'paper');
mkdirSync(dir, { recursive: true });
for (const [name, svg] of Object.entries(TILES)) {
  const file = join(dir, `${name}.png`);
  const info = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(file);
  console.log(`${file}: ${info.width}×${info.height}, ${info.size} bytes`);
}
