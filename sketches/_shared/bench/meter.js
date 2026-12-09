// A small on-screen frame-time meter: current fps, the last frame time and a rolling graph of
// the last ~150 frames with guide lines at 16.7 ms (60 fps) and 33.3 ms (30 fps).
// Cheap on purpose: one 2D canvas, one column drawn per frame, text updated 4x a second.
import { BUDGET } from './frames.js';

const W = 150, H = 44, MAXMS = 50;

/** mountMeter({ recorder, label }) -> { setInfo(text), el, destroy() }.
 *  recorder is a createRecorder() instance; the meter listens to its frames. */
export function mountMeter({ recorder, label = '' }) {
  const el = document.createElement('div');
  el.className = 'bx-meter';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="bx-meter-top"><b class="bx-fps">--</b><span class="bx-unit">fps</span><span class="bx-ms">-- ms</span></div><canvas width="${W}" height="${H}"></canvas><div class="bx-info"></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas');
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  const fpsEl = el.querySelector('.bx-fps'), msEl = el.querySelector('.bx-ms'), infoEl = el.querySelector('.bx-info');
  infoEl.textContent = label;

  const y = (ms) => H - (Math.min(ms, MAXMS) / MAXMS) * H;
  const guides = () => {
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(0, Math.round(y(BUDGET.f60)), W, 1);
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fillRect(0, Math.round(y(BUDGET.f30)), W, 1);
  };
  g.clearRect(0, 0, W, H); guides();

  let acc = 0, n = 0, lastText = performance.now(), lastDt = 0;
  const off = recorder.onFrame((dt) => {
    // scroll the graph one pixel left and draw the new column at the right edge
    g.globalCompositeOperation = 'copy';
    g.drawImage(cv, 1 * dpr, 0, (W - 1) * dpr, H * dpr, 0, 0, W - 1, H);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(W - 1, 0, 1, H);
    g.fillStyle = dt > BUDGET.f30 * BUDGET.slack ? '#ff6b5a' : dt > BUDGET.f60 * BUDGET.slack ? '#ffc451' : '#8fe0a0';
    g.fillRect(W - 1, y(dt), 1, H - y(dt));
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(W - 1, Math.round(y(BUDGET.f60)), 1, 1);
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fillRect(W - 1, Math.round(y(BUDGET.f30)), 1, 1);
    acc += dt; n++; lastDt = dt;
    const now = performance.now();
    if (now - lastText > 250) {
      fpsEl.textContent = Math.round((1000 * n) / acc);
      msEl.textContent = lastDt.toFixed(1) + ' ms';
      acc = 0; n = 0; lastText = now;
    }
  });
  return {
    el,
    setInfo(t) { infoEl.textContent = t; },
    destroy() { off(); el.remove(); },
  };
}
