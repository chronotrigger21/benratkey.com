// The automatic lighter tier, tuned after the real-device bench (docs/perf-spike.md): the two
// oldest devices (Pixel 1, ThinkPad X240) ran WebGL at ~30 fps in the flip and the glides, so
// r2-06 decides sooner and on less evidence than the shared harness (`_shared/bench/tier.js`).
//
// Order of precedence (same as the harness):
//   1. ?tier=lite | ?tier=full                       forced, never measured
//   2. prefers-reduced-motion: reduce                -> lite
//   3. a decision already made in this tab           (sessionStorage, so reloads don't flap)
//   4. MEASURE at rest: skip 250 ms after the first frame, then watch 1.5 s of frames
//      (the harness: 400 ms + 2.5 s). lite if more than 15 % of frames miss a 60 Hz deadline
//      (interval > 18.3 ms), or 2 or more frames take over 50 ms (the harness: 25 %, 3 hitches).
//   5. WATCHDOG: if the rest check passed, the first heavy moments still count. Each camera glide
//      and paper/dev flip is timed (main.js calls heavy.begin()/end()); a glide or flip of at
//      least 20 frames where more than 35 % miss 60 Hz switches to lite on the spot.
// One-way: once lite, the tab stays lite. Lite = no MSAA, pixel ratio capped at 1.25 (full: MSAA,
// cap 2), frozen ambient motion, no dev glow. See main.js setTier().
export const AUTO = { warmupMs: 250, windowMs: 1500, missShare: 0.15, hitchMs: 50, hitches: 2, heavyMiss: 0.35, heavyMin: 20 };
const DEADLINE = (1000 / 60) * 1.1; // 18.3 ms, as the harness
const KEY = 'r3-06:tier';

export function forcedTier() {
  const t = new URLSearchParams(location.search).get('tier');
  return t === 'lite' || t === 'full' ? t : null;
}
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Synchronous best guess, used to build the right tier from the start. */
export function initialTier() {
  const f = forcedTier();
  if (f) return f;
  if (reducedMotion()) return 'lite';
  try { const s = sessionStorage.getItem(KEY); if (s === 'lite' || s === 'full') return s; } catch (e) { /* ignore */ }
  return 'full';
}
const remember = (t) => { try { sessionStorage.setItem(KEY, t); } catch (e) { /* ignore */ } };

function frames(ms) {
  return new Promise((done) => {
    const out = []; let last = 0; const t0 = performance.now();
    const step = (now) => { if (last) out.push(now - last); last = now; if (now - t0 < ms) requestAnimationFrame(step); else done(out); };
    requestAnimationFrame(step);
  });
}
const judge = (d) => {
  const miss = d.filter((v) => v > DEADLINE).length / Math.max(1, d.length);
  return { miss, hitches: d.filter((v) => v > AUTO.hitchMs).length, n: d.length };
};

/**
 * Run the decision. onLite(reason) is called (once) if the tab should switch to lite.
 * Returns { heavy: { begin(kind), end() }, status() } for main.js's glides and flips.
 */
export function autoTier({ ready, onLite }) {
  let decided = initialTier() === 'lite', reason = decided ? (forcedTier() ? 'forced by ?tier' : reducedMotion() ? 'prefers-reduced-motion' : 'decided earlier in this tab') : 'measuring…';
  let watching = !forcedTier() && !decided, rec = null, last = 0, raf = 0;
  const lite = (why) => { if (decided) return; decided = true; watching = false; reason = why; remember('lite'); onLite(why); };
  if (watching) {
    try { if (sessionStorage.getItem(KEY) === 'full') reason = 'full (rest check passed earlier in this tab)'; } catch (e) { /* ignore */ }
    Promise.resolve(ready).then(async () => {
      if (document.hidden) return; // a background tab measures nothing useful; try again next load
      await frames(AUTO.warmupMs);
      const j = judge((await frames(AUTO.windowMs)).filter((v) => v < 250));
      if (j.miss > AUTO.missShare || j.hitches >= AUTO.hitches) lite(`at rest: ${Math.round(j.miss * 100)} % of frames missed 60 Hz, ${j.hitches} hitches`);
      else { remember('full'); reason = `full: at rest ${Math.round(j.miss * 100)} % missed; watching glides and flips`; }
    });
  }
  const tick = (now) => { if (!rec) return; if (last) rec.push(now - last); last = now; raf = requestAnimationFrame(tick); };
  const heavy = {
    begin(kind) {
      if (!watching || decided || rec) return;
      rec = []; rec.kind = kind; last = 0; raf = requestAnimationFrame(tick);
    },
    end() {
      if (!rec) return;
      cancelAnimationFrame(raf);
      const d = rec.filter((v) => v < 250), kind = rec.kind; rec = null;
      if (d.length < AUTO.heavyMin) return;
      const j = judge(d);
      if (j.miss > AUTO.heavyMiss) lite(`during a ${kind}: ${Math.round(j.miss * 100)} % of ${j.n} frames missed 60 Hz`);
    },
  };
  return { heavy, status: () => ({ tier: decided ? 'lite' : initialTier(), reason }) };
}

/** r2-08: the console's `tier lite|full` sets the tier by hand; this keeps it for the tab like a measured decision. */
export function rememberTier(t) { remember(t); }
