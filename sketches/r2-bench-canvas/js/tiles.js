// The sea and the dev-mode grid floor live outside the canvas, as CSS background tiles on
// oversized divs that are only ever moved with a compositor transform (translate + a scale
// within a zoom bucket). The tiles re-raster only when the zoom crosses a bucket (x1.25 steps),
// so drifting waves and camera pans cost no paint at all.
import { WATER } from './palette.js';

const svgURL = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;

/** r1-01's two drifting paper-wave patterns (render-paper.js paperDefs), as tiles. */
const sliver = (x, y, w, h) => `M${x} ${y}q${w / 2} ${-h} ${w} 0q${-w / 2} ${-h * 0.4} ${-w} 0Z`;
const waveTile = (w, h, list, fill) => svgURL(w, h, list.map(([x, y, sw, sh]) =>
  `<path d="${sliver(x + 0.8, y + 1.7, sw, sh)}" fill="${WATER.edge}" fill-opacity=".7"/><path d="${sliver(x, y, sw, sh)}" fill="${fill}"/>`).join(''));
export const WAVES = [
  { w: 240, h: 140, img: waveTile(240, 140, [[20, 30, 46, 5], [130, 82, 38, 4.5], [176, 22, 30, 4], [58, 112, 52, 5.5]], WATER.light), drift: [5.2, 3] },
  { w: 330, h: 190, img: waveTile(330, 190, [[40, 60, 28, 3.5], [200, 146, 34, 4], [262, 40, 22, 3], [120, 170, 18, 2.6]], WATER.lighter), drift: [-3.4, 1.4] },
];

/** r1-03's isometric grid floor tile (render-wire.js gridTile). hot = the pulse colours. */
export const GRID = { g: 40 };
GRID.w = 2 * GRID.g * 0.8660254 * 5;
GRID.h = GRID.g * 5;
export function gridTile(hot = false) {
  const w = GRID.w / 5, h = GRID.h / 5, Wd = GRID.w, H = GRID.h;
  let minor = '';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) minor += `M${i * w} ${j * h}L${(i + 1) * w} ${(j + 1) * h}M${(i + 1) * w} ${j * h}L${i * w} ${(j + 1) * h}`;
  const [mc, mo, Mc, Mo] = hot ? ['#efe6cf', 0.4, '#ee9a42', 0.75] : ['#a4b48e', 0.09, '#a4b48e', 0.2];
  return svgURL(Wd, H,
    `<path d="${minor}" stroke="${mc}" stroke-opacity="${mo}" stroke-width="0.7" fill="none"/>` +
    `<path d="M0 0L${Wd} ${H}M${Wd} 0L0 ${H}" stroke="${Mc}" stroke-opacity="${Mo}" stroke-width="${hot ? 1.3 : 0.9}" fill="none"/>` +
    (hot ? '' : `<path d="M${Wd / 2 - 3} ${H / 2}h6M${Wd / 2} ${H / 2 - 3}v6" stroke="#efe6cf" stroke-opacity=".35" stroke-width=".9"/>`));
}
const BUCKET = 1.25;
const SMIN = 1 / Math.sqrt(BUCKET);

/** One tiled layer. Tile size and drift (world units per second) are in world units. */
export class TileLayer {
  constructor(el, img, tw, th, drift = [0, 0]) {
    Object.assign(this, { el, tw, th, drift, zb: 0, key: '' });
    el.style.backgroundImage = img;
    el.style.backgroundRepeat = 'repeat';
    el.style.transformOrigin = '0 0';
    el.style.willChange = 'transform';
  }
  /** cam {x,y,z}, viewport vw/vh (CSS px), t seconds of drift. Writes one transform. */
  update(cam, vw, vh, t = 0) {
    const zb = Math.pow(BUCKET, Math.round(Math.log(cam.z) / Math.log(BUCKET)));
    if (zb !== this.zb || this.vw !== vw || this.vh !== vh) {
      this.zb = zb; this.vw = vw; this.vh = vh;
      const st = this.el.style;
      st.backgroundSize = `${(this.tw * zb).toFixed(3)}px ${(this.th * zb).toFixed(3)}px`;
      st.width = Math.ceil(vw / SMIN + 2 * this.tw * zb) + 'px';
      st.height = Math.ceil(vh / SMIN + 2 * this.th * zb) + 'px';
    }
    const z = cam.z, s = z / zb;
    const pw = this.tw * z, ph = this.th * z;
    const dx = (this.drift[0] * t) % this.tw, dy = (this.drift[1] * t) % this.th;
    const X = (dx - cam.x) * z + vw / 2, Y = (dy - cam.y) * z + vh / 2;
    const ox = (((X % pw) + pw) % pw) - pw, oy = (((Y % ph) + ph) % ph) - ph;
    const key = `translate3d(${ox.toFixed(2)}px,${oy.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
    if (key !== this.key) { this.key = key; this.el.style.transform = key; }
  }
}
