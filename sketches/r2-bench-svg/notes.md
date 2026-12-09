# r2-bench-svg Optimized SVG

**Concept:** r1-03's archipelago (paper look, dev look and the flip between them) rebuilt to follow the optimized-SVG plan in `docs/perf-spike.md`: still SVG and DOM, but every shadow and glow baked into a bitmap, one composited layer per island, and all ambient motion and the flip running on the compositor. A measuring tool, not a design candidate: don't rate it.

**Judge:**
- Does it look close enough to r1-03 (and `r2-bench-baseline`) that its numbers are a fair comparison? Check the paper look, the dev look and the flip on a phone.
- Its `?bench` numbers on Ben's Pixel, next to the baseline's and the canvas and WebGL pages'.

**Try:** Works like r1-03: drag or pinch to pan and zoom, tap an island to glide to it and open its panel, tap the sea to close it, flip with the switch or the backtick key, open the chart. Add `?debug` for the frame meter, `?bench` to play the fixed script 3 times per tier (it reloads between runs and shows a results table at the end), and `?tier=lite` or `?tier=full` to force a tier. To bench every page in one go, use `r2-bench-run/`. With reduced motion it picks the lite tier, and the flip becomes a short crossfade (outside bench mode).

**Shortcuts** (every fidelity trade-off versus r1-03):
- **Shadows are baked bitmaps** (a canvas blur at 2.5 px per world unit), not live `feGaussianBlur`. Tier shadows are clipped by filling the tier top with a pattern of the bitmap, so their clip edge stays vector-sharp, but the soft part is a bitmap, which can look a little smoother or blockier than r1-03's when zoomed right in.
- **The dev glow is one baked bitmap per island** (1.25 px per world unit), not a live filter. It doesn't change colour when an island is selected or hovered (the thin lines still recolour), and it is slightly softer when zoomed in. The lite tier hides it.
- **The draw-on and dissolve are masks, not per-edge or per-face work.** r1-03 draws each edge on with `stroke-dashoffset` and fades each face; here the wavefront is a soft radial-gradient mask on whole layers (sea, wire, paper), so the paper dissolves and the wire appears as one band following the ellipse, rather than edge by edge.
- **"Edges flash hot, then cool" happens per island, not per edge:** a white-hot copy of each island's wireframe (one path plus a wide halo) fades out over about 1 s, starting when the front reaches that island. The paper lift is per island too, with the same staggered timing as r1-03.
- **Wire stroke width scales with the camera mid-glide** (layers are scaled rasters), then snaps back to its fixed width and re-rasters crisply when the glide ends. During a zoom glide lines can look a touch soft or thick for a moment.
- **The boat turns in 48 heading steps** (prebuilt sprites swapped as it turns) and follows its orbit as a 64-keyframe compositor animation, so its path is a polyline through r1-03's curve rather than exact.
- **The dev grid pulse** is one screen-space ring mask over a pre-drawn hot grid, not a per-frame redraw of the floor.
- **No x-ray look:** r1-03's **X** key (hidden-line vs see-through) is dropped; only hidden-line, r1-03's default, is built. Selected and hovered islands still recolour.
- **Reduced motion** gives a short crossfade between looks instead of r1-03's instant swap (as the brief asks).
- **The lite tier** = the baseline's lite rules (no bob, waves, boat motion, beam, grid pulse or lamp loops) plus the glow bitmap hidden. It can't lower the backing-store resolution: SVG and DOM always raster at the device's DPR.
- Labels are HTML (crisp at every zoom), positioned with `translate()` only; they fade per island with the flip like r1-03's.
- The mode is remembered under its own key (`r2-bench-svg-mode`), and mute under `r2-bench-svg-muted`.

**Tech:** Plain SVG + DOM + ES modules, no libraries. `geometry.js`, `iso.js`, `palette.js`, `content.js` and `sound.js` are copied from r1-03; the chrome (slip, chart, compass, switch plate, panel) is r1-03's HTML and CSS. Imports the shared harness from `../_shared/bench/` (scene API, frame meter, auto tier). Renderer label: `svg`. No harness bugs found. What I did about each cost in `docs/perf-spike.md`:
1. **One layer for everything:** split into layers. Five camera planes (`floor`, `pulse`, `sea`, `wire`, `paper`), each a `<div>` moved with a CSS `matrix()` transform (`will-change: transform`); inside them one `<svg>` per island per look, each island wrapped in its own bob layer. Waves are two big tiled planes translated by CSS animations. The bob, waves, beam spin, lamp glows and blinks are CSS animations and the boat orbit is WAAPI, so they all run on the compositor and never repaint the scene. In paper mode at rest the main thread does almost nothing per frame.
2. **Effects multiply repaint cost:** the live DOM has zero `filter`, `clip-path` or `opacity` attributes (`fill-opacity` / rgba where translucency is needed). 27 baked shadow patterns plus 11 water-shadow and 11 glow images replace the 174 blurs.
3. **The flip on thousands of elements:** it's driven by one number, the wavefront radius. Each frame sets three CSS variables per mask (three screen-space radial-gradient masks) and two attributes on the ring ellipses; per island, the paper lift and the hot fade are compositor transitions started once, with a delay (`--dl`, `--hd`) computed from geometry, not `getBBox`. No per-face transitions, no body-class restyle of the whole tree mid-flip.
4. **The whole-layer dev glow filter:** replaced by the baked glow bitmaps under the thin lines.
5. **Camera by attribute:** the camera is a compositor transform on the five planes and a `translate()` on the label layer (no counter-scaling). When a glide ends with a zoom change over 1.25×, `will-change` is dropped for two frames so the layers re-raster crisply at the new scale.
6. **Hit testing against 2,000 paths:** all faces are `pointer-events: none`; taps are hit-tested in JS against one convex hull per island in world coordinates, only on tap.
7. **Not a problem:** chrome, grain, vignette and the click are kept as they are.

About 3,650 DOM elements in total (1,851 paper paths, 1,250 wire paths, 22 hot paths). The remaining cost is the flip: the software compositor blends the three full-screen masks each frame. That may be much cheaper on a real phone GPU, which is what the phone runs will show.

**Headless numbers (rough):** `--disable-gpu` (software raster), CPU throttled 4×, phone viewport 412×915 at DPR 2.625, the median of several `?bench` passes. Frame times in ms; the bench meter is quantized to 60 Hz ticks, so 16.7 means "every frame", 33.4 "one dropped frame". Machine load moved these by one tick between passes.

| | p50 | p95 | p99 | mean |
|---|---|---|---|---|
| **svg full** | 16.7 | 33.4 | 50–67 | 20–21 |
| svg lite | 16.7 | 33.4 | 50 | ~19 |
| baseline full | 33.4 | 133.3 | 183.4 | 49.4 |
| baseline lite | 16.7 | 99.9 | 166.7 | 32.7 |

Per-phase p95, full tier (baseline in brackets): idle 16.7 (33.4), glide 16.7 (50.1), land 16.8 (50.1), to dev ~50 (183.4), dev glide 16.8 (66.6), to paper 33–50 (133.4). The first run of each pass sometimes shows a dev-glide p95 of 66.6, likely the first re-raster of the wire layers. Lite tier: idle, glide and land 16.7, to dev 33–50, dev glide 16.8, to paper 33.4.
