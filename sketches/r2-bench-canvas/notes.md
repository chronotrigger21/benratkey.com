# r2-bench-canvas Canvas 2D

**Concept:** r1-03 (the papercraft archipelago and its paper-to-dev flip) redrawn with Canvas 2D: every island is baked into cached bitmaps (paper, wireframe, a white-hot "ignite" copy), so each frame is about 20 `drawImage` calls instead of thousands of SVG nodes. This is a measuring tool, not a design candidate: don't rate it as a sketch.

**Judge:**
- Does it still look like r1-03? Compare it with `r2-bench-baseline/` in paper mode, mid-flip and in dev mode, overview and zoomed in on an island.
- The flip: the wavefront, paper lift, dissolve and the hot edges cooling to sage are computed per island in bands behind the front, not per face. Does it read as the same transition?
- Its bench numbers against the baseline, `r2-bench-svg` and `r2-bench-webgl` (on the phones, not headless).

**Try:** As r1-03: drag or pinch to pan and zoom, tap an island or its label (or the chart) to glide there, tap a project in the panel to fly to its landmark, tap the sea, × or Escape to leave. Flip the switch (tap or drag the lever) or press **`**. `?debug` shows the frame meter, `?bench` plays the bench script (3 runs per tier), `?tier=lite|full` forces a tier. `r2-bench-run/` runs every bench page.

**Shortcuts** (every fidelity trade-off against r1-03):
- **The flip is per island, not per face.** r1-03 gives each of ~3,200 faces and edges its own delay. Here each island is drawn several times through ring-shaped clips behind the wavefront, each with its own alpha: the paper fades in 4 steps (outside, 250, 400, 520 to 620 ms behind the front), the edges appear in 2 steps, and a pre-baked white-hot copy of the wireframe fades in 3 steps (to 850 ms). So the dissolve is stepped bands, not face-by-face. The edges don't literally draw themselves on (no `stroke-dashoffset`), and the ignite is one white-hot look that fades, not white to peach to sage with a shrinking stroke width.
- **Zoom is bitmap-based.** Mid-glide, islands are cached bitmaps drawn scaled (soft when scaled up a lot) until the cache for the zoom the camera is heading to is ready. At rest the cache is redrawn at the exact zoom, so still frames are crisp. The first view after landing can be soft for a moment on a slow device.
- **Hidden-line only:** the X key (x-ray) isn't implemented.
- The dev glow is r1-03's blur + alpha x1.6 + merge, approximated by a downsample/upsample blur baked into each island's cache (no `ctx.filter`). It has no glow on the white-hot copy's colour shift. The wireframe boat gets a cheap wide-stroke glow instead.
- The paper boat's water shadow is unblurred (lower alpha). In r1-03 it stays visible until the flip ends; here it fades with the paper like everything else, and the wireframe boat appears with the edges.
- Labels are HTML, not SVG: same cards, sizes and colours, slightly different text metrics. The wavefront ring is drawn on the canvas, so it passes under the labels (in r1-03 it passes over them).
- Hovered/selected wireframe colours need a re-baked cache, which takes a frame or two to appear.
- **Lite tier:** canvas backing store capped at DPR 1.5 (full: 2), no dev glow, no bob, waves frozen, boat parked, no beam, no grid pulse, no blinking faces, and nothing is redrawn while nothing moves. Glides and the flip still play.
- Reduced motion: lite tier, and the flip is a 220 ms crossfade.

**Tech:** Canvas 2D + plain ES modules, no libraries. `geometry.js`, `iso.js`, `palette.js`, `content.js` and `sound.js` are r1-03's, copied unchanged. The chrome (name slip, chart, compass, switch plate, panel with its unfold and CRT swap) is r1-03's HTML/CSS, copied. Imports the shared harness from `../_shared/bench/` (renderer label `canvas2d`). What it does about each cost in `docs/perf-spike.md`:
- **One layer for everything** → five layers. The sea (colour + two wave tiles) and the dev grid floor are CSS background tiles on oversized divs moved only by compositor transforms (`js/tiles.js`); they re-raster only when the zoom crosses a ×1.25 bucket. Water bitmaps (foam rings, drop shadows) sit on their own canvas that redraws only when the camera or the flip moves. Islands, boat, beam, lamp glows and ripples are on the top canvas. Labels are HTML moved with `translate3d`.
- **Effects multiply each repaint** → nothing is blurred or clipped live. `js/scene.js` compiles the geometry into flat display lists once (same painter's order and the same per-face tint jitter sequence as r1-03, so the colours match exactly); `js/raster.js` bakes them into per-island bitmaps: paper, water, wireframe and the hot copy, per hover/selection variant and per zoom. Shadows use `shadowBlur` (feature-tested, hard shadows as a fallback), large blurs rendered at up to 1/8 resolution and scaled up. The glow is a downsample/upsample blur. No `ctx.filter`.
- **Bitmaps at the right zoom:** a glide queues the caches for its landing view as soon as it starts; caches are built by resumable generators in time slices after each frame's drawing (only the landing view's look while the camera moves, nothing during the flip, everything else at rest). Canvas 2D rasterises lazily, so each finished cache is forced to raster in its own slot with a 1-pixel readback. The overview caches are kept for the whole visit; at most two other scales are kept per island and look. One bitmap is capped at about 4.2 M pixels.
- **The flip** is driven by one number (ms since the switch). Per frame it's O(islands × bands) clipped `drawImage` calls; each band clip is pre-clipped to the island's rectangle so the anti-aliased ellipse mask stays small. The paper sea is cut with a CSS `mask-image` radial gradient on its layer. The island lift uses r1-03's cubic-béziers per island. The chrome blips and the panel's CRT swap are r1-03's code. No `getBBox`, no per-element styles.
- **Dev glow over the whole layer** → baked per island; the grid pulse is r1-03's CSS mask on its own layer.
- **Camera by attribute** → the camera is three numbers. Canvases redraw from cached bitmaps, the tile layers get one transform each, the labels one `translate3d` each.
- **Hit testing:** one convex hull per island, point-in-polygon in world coordinates.
- **Backing store:** DPR capped at 2 (full) / 1.5 (lite), canvas sized to the viewport.
- Feature detection: `OffscreenCanvas` with a 2D context (Safari 16.0–16.3 lacks it) else a detached `<canvas>`; `shadowBlur` tested by drawing.

**Headless numbers (rough):** see the table below. Phone viewport (412×915, DPR 2.625), CPU throttled 4× with CDP, `--disable-gpu` (software raster), 3 runs per tier, medians, through `?bench`. Canvas 2D rasterises on the renderer's main thread in this mode, which is exactly the thread the throttle slows down, so these numbers are pessimistic for this page compared with a phone's GPU canvas.

Run back to back with `r2-bench-baseline` on 2026-12-08, frame times in ms (medians of 3 runs). The load average was 3 to 5 because other builders were profiling on the same box, so treat these as rough. Earlier runs under heavier load (load 8) gave this page a full-tier p95 of 67 to 117 and a lite p95 of 50 to 83.

| | canvas full | baseline full | canvas lite | baseline lite |
|---|---|---|---|---|
| p50 | 16.7 | 33.4 | 16.7 | 16.7 |
| p95 | 66.6 | 133.3 | 33.4 | 99.9 |
| p99 | 83.4 | 250 | 50.1 | 183.2 |
| idle p95 | 16.7 | 66.7 | 16.7 | 16.8 |
| glide p95 | 50.1 | 50.1 | 50 | 50 |
| land p95 | 50.1 | 50.1 | 33.4 | 50 |
| to dev (flip) p95 | 66.7 | 250 | 50 | 183.3 |
| dev glide p95 | 33.4 | 66.7 | 16.8 | 50 |
| to paper (flip back) p95 | 66.6 | 166.6 | 33.4 | 133.3 |

Glides cost the same as the baseline's: mid-glide the frame is mostly scaled `drawImage` calls plus the HTML labels and tile layers, and the throttled software raster of a full-screen canvas sets the floor. The flip is where this page wins.

Notes for whoever reads these:
- In `?bench` mode every load logs one 404: the shared harness probes `/results`, which the gallery's static server doesn't have. The baseline logs the same error. It's harmless, and there's no other console output.
- `window.__canvasBench` exposes cache and job counts, per-frame phase timings (`prof`) and any synchronous cache builds (`sync`, empty in every bench run). I kept it for the phone runs: it costs nothing when unread.
- No harness bugs blocked this page; `_shared/bench/` is untouched.
