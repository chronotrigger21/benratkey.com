// Frame timing: a rAF recorder, summary statistics and a display refresh estimate.
// Everything here is renderer-independent: it only watches requestAnimationFrame timestamps,
// which browsers align to the display's frame clock.

/** A frame "missed" a 60 Hz deadline when its interval exceeds 16.7 ms by more than 10 %
 *  (rAF timestamps jitter by a fraction of a millisecond). Same idea for 33.3 ms. */
export const BUDGET = { f60: 16.7, f30: 33.3, slack: 1.1 };

const r1 = (v) => Math.round(v * 10) / 10;

/** Percentile of an ascending-sorted array (nearest rank). */
export function pct(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))];
}

/** Summary of a list of frame intervals (ms). */
export function stats(intervals) {
  const d = intervals.filter((v) => v > 0);
  const s = d.slice().sort((a, b) => a - b);
  const sum = d.reduce((a, b) => a + b, 0);
  return {
    frames: d.length,
    durationMs: Math.round(sum),
    p50: r1(pct(s, 0.5)),
    p95: r1(pct(s, 0.95)),
    p99: r1(pct(s, 0.99)),
    mean: r1(d.length ? sum / d.length : 0),
    max: r1(s.length ? s[s.length - 1] : 0),
    over16: d.filter((v) => v > BUDGET.f60 * BUDGET.slack).length,
    over33: d.filter((v) => v > BUDGET.f30 * BUDGET.slack).length,
  };
}

/** Records every rAF interval while running. mark(name) starts a named phase; intervals are
 *  attributed to the phase that is current when the frame arrives. */
export function createRecorder() {
  let raf = 0, last = 0, phase = null;
  const all = [];
  const byPhase = {};
  const listeners = new Set();
  const tick = (t) => {
    if (last) {
      const dt = t - last;
      all.push(dt);
      if (phase) (byPhase[phase] ||= []).push(dt);
      for (const fn of listeners) fn(dt);
    }
    last = t;
    raf = requestAnimationFrame(tick);
  };
  return {
    start() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    mark(name) { phase = name; },
    reset() { all.length = 0; for (const k of Object.keys(byPhase)) delete byPhase[k]; last = 0; },
    onFrame(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    intervals: () => all.slice(),
    summary() {
      const phases = {};
      for (const [k, v] of Object.entries(byPhase)) phases[k] = stats(v);
      return { ...stats(all), phases };
    },
  };
}

/** Collect raw rAF intervals for `ms` milliseconds. */
export function sample(ms) {
  return new Promise((resolve) => {
    const out = [];
    let last = 0;
    const t0 = performance.now();
    const tick = (t) => {
      if (last) out.push(t - last);
      last = t;
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
      else resolve(out);
    };
    requestAnimationFrame(tick);
  });
}

/** The launcher measures the refresh rate on its own light page and stores it here, because a
 *  struggling bench page can't reveal the panel's rate (it never gets a frame at full speed). */
export const REFRESH_KEY = 'bench:refreshHz';
export function storedRefresh() {
  try { return +localStorage.getItem(REFRESH_KEY) || 0; } catch (e) { return 0; }
}

const RATES = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240];
/** Estimate the display refresh rate from idle intervals. Uses the 10th percentile interval
 *  (the fastest frames the page actually got), so a page that drops some frames still reports
 *  the panel's rate (one that drops nearly all of them can't: see storedRefresh), then snaps to
 *  the nearest common rate. Returns 0 if there is too little data. */
export function estimateRefresh(intervals) {
  const s = intervals.filter((v) => v > 2 && v < 100).sort((a, b) => a - b);
  if (s.length < 10) return 0;
  const hz = 1000 / pct(s, 0.1);
  return RATES.reduce((best, r) => (Math.abs(r - hz) < Math.abs(best - hz) ? r : best), RATES[0]);
}
