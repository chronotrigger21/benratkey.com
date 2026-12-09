# Bench harness

Shared by every `sketches/r2-bench-*` page. Plain ES modules, no libraries, no network apart from the same-origin `/results` calls to the bench server. Bench pages import it from `../_shared/bench/` instead of copying it, so a fix reaches every page at once.

Read `docs/perf-spike.md` first: it says what costs frames in r1-01/r1-03 and what each renderer should do about it.

| File | What it does |
|---|---|
| `bench.js` | Entry point: `registerScene()`, the `bench` object, the `?bench` runner and the results overlay |
| `script.js` | The fixed bench script (identical on every page) |
| `frames.js` | rAF recorder, statistics, refresh-rate estimate |
| `meter.js` | The on-screen frame meter |
| `tier.js` | The automatic lighter tier |
| `results.js` | Device label, POST to the bench server, results table, Copy |
| `queue.js` | The run-everything queue used by `r2-bench-run/` |
| `bench.css` | Styles for all of the above (classes are prefixed `bx-`) |

## URL switches

| URL | Effect |
|---|---|
| `?debug` | Frame meter on. The auto lighter tier runs as usual and the meter shows its decision. |
| `?bench` | Plays the bench script 6 times (full, lite, full, lite, full, lite: interleaved so heat hits both tiers alike), **reloading the page between runs**, then shows a results table with a Copy button. Each run is POSTed to the bench server when the page is served by it. |
| `?tier=lite` / `?tier=full` | Forces a tier (outside bench mode). |

The harness adds `&step=N&sid=…` (and `&q=1` inside a queue) while it runs; don't add them yourself. `sketches/r2-bench-run/` runs every bench page in sequence with one tap.

## The scene contract

A bench page builds its scene, then calls `registerScene()` once:

```js
import { registerScene, bench } from '../_shared/bench/bench.js';

// bench.tier is 'full' or 'lite': build that tier from the start if you can.
// bench.mode is 'bench', 'debug' or null.

registerScene({
  name: 'r2-bench-canvas',         // must equal the folder name (the queue navigates by it)
  renderer: 'canvas2d',            // short label: 'svg-baseline' | 'svg' | 'canvas2d' | 'webgl'
  ready,                           // Promise: resolves when the first full frame is on screen (fonts loaded)
  setTier(tier) {},                // 'full' | 'lite'; may be called at any time, more than once; may return a Promise
  setMode(mode, { instant }) {},   // 'paper' | 'dev' -> Promise resolved when the transition has fully finished
  glideTo(id, ms, { land }) {},    // camera glide to an island -> Promise resolved when the glide ends
  home(ms) {},                     // glide back to the overview (closing any panel) -> Promise
  reset() {},                      // optional: instantly paper mode, overview, nothing selected, panel closed
  autoTier: true,                  // optional: set false to opt out of the automatic lighter tier
});
```

How each call maps to r1-03 (`r2-bench-baseline/js/main.js` is the reference implementation, at the bottom of the file):

| Call | r1-03 behaviour to reproduce |
|---|---|
| `glideTo(id, ms)` | The camera glide when an island is focused: `glideTo(focusOn(groupBox(id)), ms)`: same framing (`focusOn`, the panel area), the same cubic ease-in-out, and the same zoom "dip" in the middle of long glides. |
| `glideTo(id, ms, { land: true })` | What tapping the island does: `select(id)`. The glide plus the panel card opening 750 ms in. Copy r1-03's panel HTML/CSS (it's renderer-independent) so every page pays the same cost; if a page has no panel, say so in its notes. |
| `home(ms)` | `back()` to the overview: closes the panel, glides to `overview()`. |
| `setMode('dev' \| 'paper')` | The switch flip without the click sound: r1-03's `setMode(on, false)`. Resolve when everything has settled (r1-03: `finish()`, about 2.45 s after the flip). |
| `setMode(m, { instant: true })` | Jump with no transition (used by `reset`). |
| `setTier('full')` | The page as designed. |
| `setTier('lite')` | The page's lighter tier: static waves, baked or no shadows, a simpler dev-mode glow, frozen ambient motion. Glides and the paper/dev transition must still play (shorter or simpler is fine). |

Island ids are the `group` ids from r1-03's `geometry.js` / `content.js`: `projects`, `writing`, `about`, `guestbook`, `contact`, `friends`, `colophon`. The script uses `writing` and `projects`.

Rules for bench pages:
- **Start in paper mode** in bench mode, whatever localStorage says, and don't write the remembered mode.
- **No adaptive quality inside a run.** In bench mode the tier is fixed by the harness; switch off any "drop the glow when slow" logic of your own.
- Don't play sounds from `setMode` (the bench calls it, not a person).
- Promises must settle even when `prefers-reduced-motion` turns a glide into a cut (resolve at once). Steps that don't settle within 10 s are abandoned and listed under `timedOut` in the results.
- Keep the page's own rAF loop: the harness runs its own rAF only to time frames.

## The bench script

`script.js`, version 1. About 14 s; every page plays exactly this:

| Phase | What happens |
|---|---|
| `idle` | Overview, ambient motion only, 1.5 s |
| `glide` | `glideTo('writing', 1400)`, hold 0.3 s |
| `land` | `glideTo('projects', 1450, { land: true })` (the panel opens), hold 1.2 s |
| `toDev` | `setMode('dev')`, wait for the transition, hold 0.5 s |
| `devGlide` | `home(1300)` in dev mode (the whole wireframe world comes into view), hold 0.3 s |
| `toPaper` | `setMode('paper')`, wait for the transition, hold 0.5 s |

Before each run the harness waits for `ready`, calls `setTier(tier)` and `reset()` (or `setMode('paper', { instant: true })` plus `home(0)`), then lets the page settle for 1.2 s while it estimates the refresh rate. That settling time isn't recorded. If the screen goes dark or the tab is switched during a run, the run is retried once.

## Results

One JSON object per run (also POSTed to `/results` when served by the bench server, which adds `server_ts` and `client_ip`):

```
v, script, sid                     format version, script version, session id
page, renderer, tier, run          run is 1..3 within each tier
device                             the name Ben typed (asked once, kept in localStorage)
ua, screen {w,h}, viewport {w,h}, dpr, reducedMotion, ts
refreshHz                          best estimate: the launcher's measurement on its light page, or this page's own
refreshHzPage                      this page's own estimate (10th-percentile idle interval)
frames, durationMs, wallMs         rAF intervals recorded, their sum, wall-clock length of the script
p50, p95, p99, mean, max           frame interval in ms
over16, over33                     intervals over 16.7 ms and 33.3 ms (each with 10 % slack, so >18.4 and >36.7 ms)
phases {idle, glide, ...}          the same statistics for each phase of the script
interrupted, timedOut              visibility lost during the run; phases that didn't settle
```

The target is **p95 ≤ 16.7 ms on the Pixel 10a** over the whole script (the median of 3 runs per tier, marked ✓ in the tables).

Frame times come from `requestAnimationFrame` timestamps, which browsers align to the display's frame clock, so they measure how often the page gets to produce a frame. Every bench page drives its camera and the transition from JavaScript each frame, so that cadence is what the user sees. (Caveats: a CSS animation running purely on the compositor can stay smooth while rAF is slow, and rAF can tick on time while the GPU drops a frame. Neither changes the comparison between pages much.)

## The automatic lighter tier

`registerScene` runs it outside bench mode (pass `autoTier: false` to opt out). Pages that want to build the right tier from the start read `bench.tier` (or `initialTier()`) before building.

1. `?tier=lite|full` wins.
2. `prefers-reduced-motion: reduce` gives `lite`.
3. A decision measured earlier in the same tab (sessionStorage) is reused, so reloads don't flap.
4. Otherwise it waits for `ready`, skips 400 ms, then watches 2.5 s of real frames. **`lite` if more than 25 % of frames miss a 60 Hz deadline (interval > 18.4 ms), or if 3 or more frames take over 50 ms.** Then it calls `setTier('lite')`.

Idle with ambient motion is the lightest thing the page does, and glides and the flip cost more, so a device that can't hold 60 fps while idle will stutter badly later: hence the strict rule. It runs once per tab; it doesn't switch back up.

You can also call it yourself: `autoTier({ key, ready })` resolves to `{ tier, reason }`.

## The meter

`mountMeter({ recorder, label })` (shown automatically with `?debug` and `?bench`): current fps, the last frame time, and a rolling graph of the last 150 frames with guide lines at 16.7 and 33.3 ms (green: on time, amber: missed 60 Hz, red: over 33 ms). It costs one small 2D canvas column per frame.

## Minimal example

```html
<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<canvas id="c"></canvas>
<script type="module">
  import { registerScene, bench } from '../_shared/bench/bench.js';
  let tier = bench.tier, mode = 'paper', cam = { x: 0, z: 1 }, glide = null;
  const ISL = { writing: { x: -300, z: 1.6 }, projects: { x: 0, z: 1.4 } };

  function frame(now) {
    if (glide) {
      const p = Math.min(1, (now - glide.t0) / glide.ms), e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      cam.x = glide.from.x + (glide.to.x - glide.from.x) * e;
      cam.z = glide.from.z + (glide.to.z - glide.from.z) * e;
      if (p === 1) { glide.done(); glide = null; }
    }
    draw(now); // your renderer
    requestAnimationFrame(frame);
  }
  const glideTo = (to, ms) => new Promise((done) => {
    if (ms <= 0) { Object.assign(cam, to); return done(); }
    glide = { from: { ...cam }, to, ms, t0: performance.now(), done };
  });
  requestAnimationFrame(frame);

  registerScene({
    name: 'r2-bench-example', renderer: 'canvas2d',
    ready: document.fonts.ready,
    setTier: (t) => { tier = t; },
    setMode: (m, { instant } = {}) => { mode = m; return new Promise((r) => setTimeout(r, instant ? 0 : 2400)); },
    glideTo: (id, ms) => glideTo(ISL[id] || { x: 0, z: 1 }, ms),
    home: (ms) => glideTo({ x: 0, z: 1 }, ms),
  });
</script>
```

## The bench server

`tools/bench-server.py` serves only `sketches/r2-bench-*/` and `sketches/_shared/` on the home LAN and appends each POSTed run to `bench-results/results.jsonl`. Ben starts it by hand for one session (see the header of the script) and stops it afterwards. Notes for the session:

- Phones open `http://192.168.0.132:8473/`, which redirects to the launcher.
- **Screen timeout:** Wake Lock only works in a secure context (https or localhost), and the bench server is plain http, so set each phone's screen timeout to 10 minutes first. (Android Chrome can also be told to treat the address as secure under `chrome://flags/#unsafely-treat-insecure-origin-as-secure`.) The launcher and the bench pill say whether the screen is being kept on.
- Copy works over plain http too (it falls back to `execCommand('copy')`).
- The gallery server (`:8472`, tailnet) also serves the bench pages, but its `/results` is a 404, so runs there show "not sent" and stay on screen.
