# Performance spike: what costs frames in r1-01 and r1-03

Track A, step 0 of `docs/sketch-round-2.md`. Written on 2026-12-08 from headless Chromium traces on masamune. **This is the brief for the three renderer builders** (`r2-bench-svg`, `r2-bench-canvas`, `r2-bench-webgl`). The harness they plug into is documented in `sketches/_shared/bench/README.md`; the reference implementation of the scene API is `sketches/r2-bench-baseline/` (r1-03 copied as-is).

## TL;DR

1. **r1-01/r1-03 are one big SVG, so any motion repaints and re-rasters the whole scene every frame.** Bobbing islands, the drifting paper waves (a pattern on a 12,000-unit sea rectangle), the boat (its markup is rebuilt every 30 ms), the lighthouse beam and the lamp loops each dirty the full layer on their own. Freezing any *one* of them changes nothing; freezing *all* of them gives a flat 60 fps even with every filter still in place.
2. **The live "effects" are what make each of those repaints expensive:** 174 `feGaussianBlur` shadows, a `clip-path` per tier, and `opacity` on individual paths. They turn the scene into hundreds of paint chunks: Chromium spends **~13 ms per frame (4× CPU) just re-layerizing them** (`PaintArtifactCompositor::Update`), then the raster threads re-blur everything. With filters, opacity and clip-paths removed (and all the motion left on), r1-01 runs at a flat 60 fps.
3. **r1-03's flip is the worst moment by far:** about 3,200 elements each run their own CSS transitions with a per-element delay, on properties that can't be composited (`stroke-dashoffset`, `fill-opacity`, `stroke-opacity`, plus an `ignite` stroke animation). Every frame of the ~2.4 s sweep restyles, repaints and re-rasters thousands of nodes: p95 is 150–200 ms, and the first flip has a **~1 s freeze** (a `getBBox()` on every element plus a full-tree style invalidation).
4. **Dev mode puts one glow filter over the whole wire layer**, so any change inside it (bob, the boat, a blinking edge, the camera) re-blurs the entire layer. The dev-mode glide is the worst steady state (p50 50 ms at 4× CPU).
5. **The camera moves by rewriting an SVG `transform` attribute**, which repaints and re-rasters everything at the new scale. Moving the same static scene with a CSS `transform` on a promoted layer is free (a flat 60 fps vs p95 33 ms).

**The renderer rule that follows:** per-frame work has to be **O(islands), not O(faces)**, nothing may be blurred live, and the moving parts must be separate layers or bitmaps, so motion never forces the static scene to be redrawn.

## Method

- Chromium headless shell (Playwright 1.63, Chromium 153) on masamune (i5-8400T, 6 cores, no GPU).
- Phone: 412×915 CSS px, DPR 2.625, touch (a Pixel-class viewport). Desktop: 1440×900, DPR 1.
- CPU slowed with CDP `Emulation.setCPUThrottlingRate` (4×, a few runs at 1× and 6×). This only slows the renderer's **main thread**: raster workers and the compositor run at full speed.
- Scenarios: 5 s idle at the overview (ambient motion), a glide to Writing then a landing on Projects (2 × 2.2 s), r1-03's flip to dev mode (3.5 s), 5 s idle in dev mode, the glide in dev mode, and the flip back.
- Frame times from `requestAnimationFrame` intervals. Main-thread and raster cost from a `devtools.timeline`/`cc`/`gpu` trace, as self time per event.
- **Ablations** isolate costs: CSS or a `setAttribute` shim injected into a copy of the page in memory (r1-01/r1-03 themselves were not edited), turning off one thing at a time: blur filters, all "effects" (`filter`, `opacity`, `clip-path`), the dev glow, the bob, the waves, the "extras" (boat, beam, lamp/blink loops), the grid pulse and the grain overlay.

**Two rendering modes, and why only one is used below.** With the gallery's usual launch flags (`--use-angle=swiftshader`), raster and compositing go through SwiftShader, a software GPU. It is pathologically slow here: r1-01 idles at ~400 ms per frame, and even moving the static scene as a promoted layer stays at ~400 ms, because compositing the 1082×2402-pixel frame in SwiftShader is itself the bottleneck. Those numbers say nothing about a phone's GPU. With `--disable-gpu`, Chromium rasters on CPU worker threads and uses its software compositor. That is still not a phone, but the *relative* costs are sane, and every table below uses it. **Absolute numbers are rough, and only the comparisons count.**

## The scenes

| | r1-01 (paper) | r1-03 (paper + wire) |
|---|---|---|
| SVG elements | 2,238 (2,069 paths) | 3,601 (3,321 paths) |
| Paper faces (`#islands path`) | 1,988 | 1,988 |
| Wire edges (`#wire .e`, one path per face) | none | 1,239 |
| Elements with a live blur filter | 174 (`blurS` 1.3, `blurM` 2.6, `blurL` 7) | 174, plus a blur + merge glow over the whole `#wire` group |
| Per-tier `clip-path`s | one per tier (prop and tier shadows are clipped to the tier below) | same |
| Animated every frame | 9 island bob transforms, 2 wave `patternTransform`s, the boat (innerHTML rebuilt every 30 ms), the beam path | the same, plus the grid pulse (a CSS mask), the wire boat and blinking edges in dev mode |
| CSS animation loops | lamp `.glow` opacity, `.blink`, `.flicker` | the same, plus dev `.blink`, the caret and the status LED |

## Results (software raster, CPU 4×, phone unless noted)

rAF frame intervals in ms. "Main" is renderer main-thread busy time over the 5 s window; "raster" is the time summed over all raster worker threads.

| Scenario | p50 | p95 | mean | max | Main-thread hot spots (ms per 5 s) | Raster |
|---|---|---|---|---|---|---|
| r1-01 idle | 33.3 | 33.4 | 25.8 | 50 | Layerize (`PaintArtifactCompositor::Update`) 2,515 · Paint 705 · HitTest 189 | 8.8 s |
| r1-01 idle, desktop | 50 | 50 | 43.7 | 50 | waiting for commit 2,961 (raster-bound) | 14.1 s |
| r1-01 glide + land | 33.3 | 50 | 32.7 | 50 | Layerize 2,025 · Paint 569 · PrePaint 306 · Layout 210 | 7.2 s |
| r1-01 idle, **no blur filters** | 16.7 | 33.4 | 24.5 | 50 | Layerize 2,744 · Paint 664 | 6.3 s |
| r1-01 idle, **no filter / opacity / clip-path** | **16.7** | **16.8** | **16.7** | 16.8 | Layerize 749 · Paint 858 | 6.4 s |
| r1-01 idle, **all motion frozen** (filters on) | **16.7** | **16.7** | **16.7** | 16.8 | Paint 448 · Layerize 368 | 0 |
| r1-01 idle, no grain overlay | 33.3 | 33.4 | 26.0 | 50 | (same as idle) | 8.5 s |
| r1-03 idle (paper) | 33.3 | 33.4 | 27.5 | 50 | Layerize 2,365 · Paint 763 | 8.3 s |
| r1-03 **flip to dev** | 33.3 | **183** | 79.8 | **1,583** | Style recalc 1,209 · Animations 582 · Layerize 484 · Paint lifecycle 468 | 2.1 s |
| r1-03 idle in dev | 16.7 | 33.4 | 20.9 | 83 | Layerize 1,069 · Paint 680 · Style 367 | 5.7 s |
| r1-03 idle in dev, glow off | 16.7 | 33.3 | 17.9 | 100 | Paint 742 · Layerize 645 | 7.7 s |
| r1-03 **glide in dev** | **50** | 66.7 | 45.9 | 117 | Paint 648 · Layout 584 · Layerize 516 · PrePaint 364 | 2.9 s |
| r1-03 flip back to paper | 33.5 | 150 | 73.8 | 967 | Layerize 806 · Style 784 · Paint lifecycle 471 | 3.4 s |
| r1-03 flip, desktop | 50 | 283 | 133 | 1,633 | Style 1,139 · Animations 538 | 4.0 s |
| r1-03 idle in dev, desktop | 33.4 | 50 | 39.6 | 50 | Layerize 546 · Paint 353 | 8.7 s |

Reference points: **unthrottled (1×)**, r1-01 idles at 16.7/16.8 but keeps 2.6 raster cores busy re-blurring; r1-03's flip is p95 50 ms (mean 26) and its dev glide 16.7/16.8. At **6×**, r1-01 idle is p95 50 and the flip p95 333 ms.

**Camera test** (r1-01, all ambient motion frozen, filters kept, a 4 s pan-and-zoom loop): through the SVG `transform` attribute as r1-01 does it, p50 16.8 / p95 33.5 (156 frames); through a CSS `transform` on the `<svg>` with `will-change: transform`, a flat 16.7 / 16.8 (240 frames). The compositor moves an already-rastered layer for free.

In SwiftShader mode (not used above) the ordering was the same: r1-03's flip managed 3–7 frames in 3.5 s, and freezing all motion was again the only thing that brought the GPU process to idle.

## What costs frames, in order

1. **One layer for everything.** The SVG is a single paint layer, so every animated attribute anywhere repaints it, and the drifting sea pattern makes the dirty area the whole screen. Each of the bob, the waves, the boat, the beam, the lamp loops (and in dev mode the pulse, the wire boat and the blinking edges) is enough on its own to keep the full scene re-rastering, which is why turning off any one of them measured no better.
2. **Effects multiply the cost of each repaint.** The 174 blur filters, the per-tier clip-paths and the per-path `opacity` attributes each create their own paint chunk and effect node. Layerizing them is the single biggest main-thread cost in paper mode (~13 ms per frame at 4×), and the blurs dominate raster. Removing only the blurs helps raster, but not the layerize step.
3. **The flip animates thousands of elements on the main thread.** Per-element `--dl` delays, transitions on `stroke-dashoffset`/`fill-opacity`/`stroke-opacity`, and an `ignite` keyframe on every edge: none of this can run on the compositor, so it restyles about 3,200 elements per frame. The ~1–1.6 s first-frame freeze is `cacheCentres()` calling `getBBox()` on every element, plus the body-class toggle invalidating style for the whole tree.
4. **A whole-layer glow filter in dev mode.** Any change under `#wire` re-filters the full layer. Glow off lowered dev-mode idle from 20.9 to 17.9 ms mean. The camera glide in dev mode is the worst steady case (p50 50 ms).
5. **Camera by attribute.** Rewriting `#cam`'s transform each frame re-records and re-rasters at the new scale. The labels' counter-scaling (`scale(1/z)` on about 25 label groups) adds a little style and layout work every zoom frame.
6. **Small but avoidable:** hit testing against 2,000 paths after each frame (~190 ms per 5 s at 4×), and `getComputedTextLength` in the label layout (only on build).
7. **Not a problem:** the HTML chrome (name slip, chart, compass, switch plate, panel), the grain overlay's `mix-blend-mode` (no measurable change when removed), the vignette, the CSS-tile grid floor (it only repaints when the camera moves), and the WebAudio click.

## Recommendations for every renderer

- **Per-frame work is O(islands), never O(faces).** About 16 movable things (islands, the boat, the beam, the wavefront) is fine; 2,000 is not.
- **No live blur anywhere:** no `feGaussianBlur`, CSS `filter: blur()`, `backdrop-filter`, or per-frame canvas `filter`/`shadowBlur`. Bake shadows and glows once, at build time or at a zoom bucket change.
- **The static scene must never be redrawn because something small moved.** Put moving parts on their own layers or bitmaps.
- **The flip is one cheap effect driven by a single number** (the wavefront radius), not thousands of staggered transitions. Make it look like r1-03's (the ellipse sweeping from the switch, the paper lifting off, the edges flashing hot then cooling to sage and cream), but compute it per island or in a shader.
- **The lite tier** freezes ambient motion (no bob, static waves, the boat parked, no beam, no pulse), uses the cheapest glow, and may lower the backing-store resolution (for example DPR capped at 1.5). Glides and the flip still play.
- **Render on demand:** when nothing moves (the lite tier at rest), draw nothing.
- **Keep r1-03's HTML chrome as it is:** the slip, chart, compass, switch plate and panel (with its unfold and CRT effects) are HTML and cheap. Copy them so every page pays the same cost. Labels belong in an HTML overlay, positioned with `transform: translate()` only.
- **Geometry is shared:** use r1-03's `geometry.js`, `iso.js` and `palette.js` (copy them into your folder). They are pure data and math, with no DOM. `faceFill()` gives the exact per-face paper tint, so the look matches without lighting.
- **Start in paper mode, no sounds from the bench, no adaptive quality inside a bench run** (see the harness README).

### Optimized SVG (`r2-bench-svg`)

- **Bake every shadow.** At build time, render each island's soft drop shadow and tier/prop shadows into a bitmap: an offscreen canvas with `shadowBlur`, then `createImageBitmap`, or `toDataURL` into an SVG `<image>`. The live DOM keeps **zero** `filter`, `clip-path` or `opacity` attributes. Use `fill-opacity` or rgba fills where you need translucency.
- **Split the scene into layers:** a camera `<div>` moved with CSS `transform` (`will-change: transform`), one `<svg>` per island inside it (each its own composited layer), the sea as a separate layer, and the boat and the beam as small layers of their own.
- **Bob with CSS transforms on each island's layer** (a CSS animation or WAAPI, which runs on the compositor), never by rewriting attributes inside the SVG.
- **Waves:** a tiled wave layer larger than the screen, translated with a CSS transform animation and wrapped modulo the tile size. No `patternTransform`.
- **The boat:** don't rebuild its markup. Build it once (or a few headings) and move or rotate its layer.
- **Zoom:** a CSS scale of rastered layers goes soft when zooming in. That's acceptable mid-glide; when the glide ends, re-raster at the final scale (toggle `will-change` off and on, or commit the scale into the SVG). Watch layer memory: one layer per island at DPR 2.6 and zoom 2.4 is large, so cap it, or drop `will-change` on islands that are off screen.
- **The flip:** build a paper `<svg>` and a wire `<svg>` per island. Sweep with one animated mask or clip on each whole layer (a radial-gradient `mask-image` whose size is a CSS variable is one paint of the mask, not of the content). Stagger the lift (`translateY(-16px)`) and fade **per island** (about 16 compositor animations, not 3,200). The "edges draw on" effect can be faked per island by a second, hot-tinted copy of the wire layer revealed through a thin ring mask just behind the front. Don't call `getBBox` at flip time: compute island centres from the geometry.
- **The wavefront ring:** one ellipse scaled with a CSS transform, not `rx`/`ry` rewritten every frame.
- **The dev glow:** no filter. Draw each edge twice, a wide low-alpha stroke under the thin bright one, or bake a glow bitmap per island.
- **Hit testing:** `pointer-events: none` on all faces; hit-test one invisible hull path per island.

### Canvas 2D (`r2-bench-canvas`)

- **Cache each island as a bitmap in both looks** (paper and wire, at the current zoom × DPR) in an `OffscreenCanvas`, or a canvas turned into an `ImageBitmap`. Bake the shadows and the wire glow into the cache with `shadowBlur`/`shadowColor`: it is supported everywhere, whereas `ctx.filter` is missing or slow in older Safari. Each frame is then about 20 `drawImage` calls.
- **Zoom buckets:** re-render the caches when the zoom settles in a new bucket (for example ×1.4 steps), not during a glide. Mid-glide, draw the cached bitmaps scaled. Better still, pre-render the glide's target zoom in idle slices before or while it starts.
- **The sea stays out of the main canvas:** a CSS layer behind it (a tiled background moved with a transform), or one `createPattern` fill with a translated pattern matrix. Never redraw the waves path by path.
- **The flip, per island per frame:** draw the wire bitmap; draw the paper bitmap (lifted by up to 16 px) clipped to outside the wavefront ellipse (an even-odd clip); then draw a pre-tinted "hot" wire bitmap clipped to a ring just behind the front, for the white-hot draw-on. That's O(islands) per frame.
- **Backing store:** cap the canvas DPR at 2 in full (a 2.625-DPR phone then rasters 42 % fewer pixels) and at about 1.5 in lite. Size the canvas to the viewport, not the world.
- **Redraw only what changed:** at rest in lite, draw nothing. In full, the bob moves every island, so a full redraw of about 20 bitmaps is fine.
- **Hit testing:** `isPointInPath` against one `Path2D` hull per island, in world coordinates.
- **Labels:** an HTML overlay positioned with transforms, kept crisp.

### WebGL / three.js r187 (`r2-bench-webgl`)

- **Camera:** an `OrthographicCamera` looking along −(1,1,1) (true isometric, z up as in `iso.js`). A glide changes only the camera position and zoom, so it's nearly free.
- **Geometry:** one merged `BufferGeometry` per island and look (`BufferGeometryUtils.mergeGeometries`), giving about 20–40 draw calls in total. Bake each face's `faceFill()` colour into vertex colours and use `MeshBasicMaterial` (unlit), so it matches the SVG exactly and pays nothing for lighting.
- **Shadows:** **no shadow maps** (soft shadow maps are expensive and blurrier than the SVG). Bake each island's projected shadow hulls into a soft alpha texture once (a canvas with `shadowBlur`, then `CanvasTexture`) on a ground quad, or use a feathered hull mesh with a falloff in a tiny shader.
- **Wireframe:** edge lists from the same faces as `LineSegments`. WebGL ignores `linewidth`, so lines are 1 device pixel (thin at DPR 2.6). If that's too faint, use `LineSegments2`/`LineMaterial` from `addons/lines` and test their cost.
- **Glow:** a second, wider, low-alpha additive line pass. **No full-screen bloom** (no `EffectComposer`/`UnrealBloomPass`).
- **Hidden-line:** near-black island faces with `polygonOffset`, then the lines on top with the depth test on.
- **The flip:** one uniform (the wavefront origin and radius on the ground plane). The vertex or fragment shader (`onBeforeCompile` on the basic materials, or a small `ShaderMaterial`) decides per fragment whether it's paper, a hot edge or wire, and applies the 16 px lift per island from the distance of its centre. That is zero per-element JavaScript per frame.
- **The sea:** one large plane with a cheap wave shader, or a tiled texture with a UV-offset uniform.
- **Resolution and rendering:** `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` in full and about 1.25–1.5 in lite. Weigh `antialias: true` against DPR on phones. Skip `renderer.render()` when nothing changed.
- **Labels and the panel** stay HTML, positioned each frame from projected points (about 25 translates).
- **Headless pre-flight numbers will be meaningless for WebGL** (SwiftShader). Only the phones count; say so in the notes.

## The baseline harness numbers (headless, rough)

`r2-bench-baseline` (r1-03 as-is) through the full bench (`?bench`, 3 runs per tier), driven from `r2-bench-run/` against a local copy of the bench server, phone viewport, CPU 4×, software raster. Medians of 3 runs, in ms:

| Tier | p50 | p95 | p99 | mean | max (worst run) | Frames > 16.7 / > 33.3 (of ~300–450) |
|---|---|---|---|---|---|---|
| full | 33.4 | 133.3 | 183.4 | 49.4 | 983 | 246 / 117 |
| lite | 16.7 | 99.9 | 166.7 | 32.7 | 800 | 179 / 55 |

p95 by phase (median of runs):

| Tier | idle | glide | land | toDev | devGlide | toPaper |
|---|---|---|---|---|---|---|
| full | 33.4 | 50.1 | 50.1 | 183.4 | 66.6 | 133.4 |
| lite | 16.7 | 33.4 | 33.4 | 183.3 | 50 | 133.4 |

The lite tier (r1-03's own switches: glow off, ambient frozen) fixes idle and helps the glides, but **the flip dominates p95 in both tiers**. Only a different flip implementation can fix that, which is the renderer pages' job.

The same bench with the gallery's SwiftShader flags (a standalone `?bench`, phone, CPU 4×) gives full p50 ~350 / p95 ~720 ms (about 40 frames in 14.5 s) and lite p50 16.7 / p95 ~450 ms. The lite tier is smooth at rest even there, because nothing gets re-rastered once the motion stops, but every glide and flip collapses. That only confirms raster as the bottleneck: don't compare these numbers with anything.

## Caveats

- No GPU here. The software rasteriser stands in for the phone's GPU, so raster-heavy costs (blurs, big dirty areas) are probably overstated, and the per-frame main-thread costs (layerize, style, paint) are the more trustworthy signal.
- CPU throttling slows only the main thread. How 4× compares with a Pixel 10a's main thread is not calibrated: treat it as pessimistic for the Pixel and closer to the older phones. The real verdict comes from the phones in Ben's session.
- Each figure comes from one 5 s trace per scenario (the bench numbers from 3 runs). Run-to-run noise was about ±1 frame bucket (16.7 ms) on p95.

## Real-device results (2026-12-09)

Ben ran "Run every bench" on six devices over the temporary home-network bench server. The raw results (146 runs) are in `bench-results/results.jsonl` (client IPs removed). Below: p95 frame time in ms (median of 3 runs; lower is better; 16.7 = a smooth 60 fps). Every device measured a 60 Hz display.

| Device (browser) | Baseline full / lite | Optimized SVG full / lite | Canvas 2D full / lite | WebGL full / lite |
|---|---|---|---|---|
| Pixel 10a (Chrome 158) | 133 / 133 | 16.8 / 16.8 | 16.7 / 16.8 | 16.7 / 16.8 |
| Pixel 10a, Smooth Display on | 142 / 158 | 16.8 / 16.8 | 16.8 / 16.8 | 16.8 / 16.8 |
| iPhone 15 (Safari, iOS 18.7) | 231 / 100 | 41 / 36 (1 run; crashed mid-bench) | 33 / 26 | **17 / 17** |
| iPhone SE 2nd gen (Safari) | 151 / 74 | 84 / 62 | 24 / 19 | **17 / 17** |
| Pixel 1 (Android 13, WebView-based browser, Chromium 120) | 2,885 / 402 | 50 / 50 | 67 / 67 | **34 / 34** |
| ThinkPad X240 (Chrome 158, Linux, 1× DPR) | 150 / 83 | 50 / 50 | 50 / 33 | **33 / 33** |

**Findings**
- **r1-03 as built doesn't work on any of them:** 4–7 fps during glides and the flip even on the Pixel 10a, and multi-second freezes on the Pixel 1.
- **On the Pixel 10a all three renderers hit the 60 fps ceiling**, so it can't separate them. Smooth Display didn't help: Chrome still delivered 60 Hz frames.
- **WebGL is the best or tied on every device**, and the only renderer that holds 60 fps on both iPhones. It also has the smallest hitches (worst frames). Its remaining misses are on the two oldest devices (the Pixel 1 and the X240): about 30 fps during the flip and glides, which is usable.
- **Optimized SVG is the weakest under Safari:** the flip runs at 12–20 fps on the iPhone SE, and the iPhone 15 crashed during the SVG bench in two of three attempts. That's most likely layer memory: one composited layer per island at 3× DPR, which this doc warned about.
- **Canvas 2D is in the middle:** it misses the target on both iPhones (24–33 ms) and is the slowest on the Pixel 1.

**Recommendation:** WebGL (three.js r187), subject to Ben's judgement of its look (see `sketches/r2-bench-webgl/notes.md` for its trade-offs). Tuning left for the old devices: drop MSAA (edge smoothing) and lower the pixel ratio further in the lite tier, and let the auto-tier helper switch to lite sooner.
