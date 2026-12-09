# r2-bench-webgl WebGL (three.js r187)

**Concept:** r1-03's papercraft archipelago and its paper-to-dev flip, redrawn with WebGL (three.js r187, orthographic isometric camera) to be as fast as possible while still looking like r1-03. **A measuring tool, not a design candidate:** judge it only on speed and on how faithful it looks.

**Judge:**
- On each phone, the bench numbers against `r2-bench-baseline`, `r2-bench-svg` and `r2-bench-canvas`.
- Fidelity: do the soft drop shadows, card thickness, lamination lines and crisp labels still feel like r1-01/r1-03? Is the hidden-line wireframe and its glow close enough?
- The flip: the wavefront ellipse, the paper lifting and dissolving face by face, edges drawing on white-hot and cooling to sage and cream.

**Try:** Drag or pinch to pan and zoom, tap an island or a label to glide there (the panel opens), tap the sea or × to leave, use the chart or compass, and flip the switch (or press **`**). Add `?debug` for the frame meter, `?bench` for the 6-run bench, or `?tier=lite` / `?tier=full` to force a tier. `window.__glInfo()` in the console returns draw calls and triangles for the current view.

**Pages:** one view, `index.html` (`?debug`, `?bench`, `?tier=lite|full`).

**Shortcuts:** every fidelity trade-off against r1-03:
- **Occlusion uses a depth buffer, not r1-03's painter's order.** It is more correct, so a few props look slightly different from r1-03: a tree on the Projects plateau that r1-03 half-hid now shows, the castle's crenellations show, and the Monoco flag is partly hidden behind its house.
- **Dev glow:** no blur of the rendered layer. Each edge is a screen-space capsule with a Gaussian halo (sigma 2.2 × zoom, like r1-03's filter). r1-03's blur also smeared the dark face fills, which dimmed the glow inside the islands, so I damped the halo to 0.55 of its theoretical strength. Halos next to a nearer face can be clipped by the depth test. The lite tier has no glow, just the lines.
- **Labels** are HTML cards (r1-03 drew SVG cards counter-scaled in the camera). Same fonts, sizes, colours and timings; the box metrics differ by a pixel or so.
- **Boat:** its drop shadow is a soft ellipse fitted to the shadow hull, not a blurred hull. The dev-mode boat has no dashed wake.
- **Lighthouse beam:** drawn without depth after all the islands, so the lighthouse's own roof doesn't cover it. Hidden in the lite tier (r1-03's lite tier kept a frozen beam).
- **Lamp glows** are drawn over everything rather than in painter's order, and they don't get hidden behind nearer islands.
- **Missing:** tap ripples on the sea, the X-ray look (**X** key), the dev-mode `.flicker` on lamp edges, and the 450 ms colour fade on hover and selection (it switches instantly).
- **Flip reversed halfway:** flipping back before a flip has finished jumps to the new transition instead of reversing smoothly from where it was.
- Lamination lines are 0.52 units tall, measured vertically (r1-03: a 0.45 stroke across a slanted line). Shadow textures are 1.5 texels per unit (water shadows 0.75), so the shadows are a touch softer when zoomed right in.
- Reduced motion: the lite tier, and the flip is a 220 ms crossfade outside bench mode. In bench mode the full flip plays, as in every bench page. During the crossfade, overlapping paper faces show through each other a little.
- **Headless timings are meaningless.** The pre-flight bench (`?bench`, 412×915 at DPR 2.625, SwiftShader software WebGL) completed all 6 runs in about 2 minutes, with no timeouts. Full p50 100–133 / p95 283–350 ms, lite p50 16.7 / p95 167–200 ms. That measures SwiftShader, not a phone GPU: only the phone runs count.

**Tech:** WebGL 2 through three.js r187. Vendored in `lib/`: `three.module.js`, `three.core.js` and `LICENSE`, unmodified from `_shared/three-0.187.0/`, with no addons (the wide lines are my own shader). Import map: `{"imports":{"three":"./lib/three.module.js"}}`. Copied from r1-03 unchanged: `geometry.js`, `iso.js`, `palette.js`, `content.js`, `sound.js` (used only for switch clicks by a person), the HTML chrome and its CSS. New: `build.js` (geometry → buffers), `gl.js` (three.js scene), `shaders.js` (GLSL), `main.js` (camera, panel and switch logic from r1-03, plus the scene API). It imports the shared harness from `../_shared/bench/` (renderer label `webgl`).

What I did about each cost in `docs/perf-spike.md`:
- **One layer for everything / static scene redrawn:** a single canvas redrawn from GPU buffers that never change. Per frame the JavaScript does O(islands) work: 11 mesh offsets for bob and lift, a handful of uniforms, the boat (about 30 faces rewritten) and the beam (3 vertices). In the lite tier at rest nothing is drawn at all (render on demand: 0 renders in 2 s idle).
- **Camera:** an `OrthographicCamera`. Vertices are pre-projected with `iso.js`'s `proj()` into (X, −Y, depth = x+y+z), which is exactly an orthographic view along −(1,1,1), written as an affine change of basis. So r1-03's camera maths carries over unchanged, and a glide only changes the camera's position and frustum.
- **Geometry:** one merged `BufferGeometry` per island, in r1-03's painter's order and per-face jitter sequence, so the colours are `faceFill()`'s exactly. Unlit `ShaderMaterial`s, colour management off, so the sRGB values blend as they do in the SVG. Non-convex tier tops are ear-clipped.
- **Shadows:** no shadow maps and no live blur. Each island bakes its tier and prop shadows once (canvas `shadowBlur`, not `ctx.filter`) into one or two RGBA `DataTexture`s in projected space, one channel per tier top. A top face samples only its own tier's channel, which reproduces r1-03's clip-to-the-tier-below for free. The island drop shadows and water-prop shadows are baked into one world texture. The foam rings are geometry, so they stay crisp.
- **Card details:** the light "cut" rim on each tier is a ribbon lying exactly on the top plane (depth = 2Y + 3z). The lamination lines are computed per fragment on the side walls (anti-aliased with `fwidth`), with no extra geometry.
- **Waves:** r1-03's two sliver tiles, drawn once into canvas textures and sampled by the sea shader with a time-driven UV offset. Static in the lite tier.
- **Hidden-line wireframe:** the paper geometry is reused (same GPU buffers) with a void-fill material that writes depth. The edges (de-duplicated, about 4,100 instances including the vertex dots) are instanced screen-space capsules with round caps and joins, depth-tested with a small bias toward the viewer. Line widths are r1-03's 0.9 / 0.75 / 0.7 CSS px at any zoom.
- **The flip:** about 10 shared uniforms (the switch origin, the sweep time, the camera at flip time, the time since the start). Each vertex computes r1-03's per-element delay from its face centre and evaluates r1-03's own CSS curves (cubic-bezier, solved in GLSL) for the face dissolve, the void fill, the stroke draw-on (a per-edge path parameter), the white-hot-to-sage ignite and the dot fade. The 16 px paper lift is per island in JavaScript (11 numbers). The paper sea is cut by the wavefront ellipse in the fragment shader, and the ring with its halos is one full-screen pass. Zero per-element JavaScript and no `getBBox`. All programs compile at build time, so the first flip doesn't stall.
- **Dev floor:** the isometric grid, its "+" marks and the 8 s sonar pulse, all procedural in one full-screen shader.
- **Resolution:** pixel ratio capped at 2 (full) and 1.5 (lite). `antialias: true` in both tiers: MSAA is cheap on mobile tile-based GPUs, and the thin lines need it.
- **Labels and the panel** stay HTML. Labels move with `transform: translate3d()` only when the camera moves. Hit testing uses one projected convex hull per island, with no raycasting.
- **Robustness:** WebGL context loss and restore are handled (tested with `WEBGL_lose_context` in both modes: the scene comes back). Without WebGL 2 the page shows a notice, and its `ready` rejects so the bench stops cleanly. Nothing optional is used (no extensions, no float textures).

Draw calls and triangles (`renderer.info`, overview, phone layout):

| View | Draw calls | Triangles |
|---|---|---|
| Paper, full | 18 | 4,588 |
| Paper, lite | 17 (no beam) | 4,587 |
| Dev, full | 27 | 11,640 (4,103 edge instances × 2, plus the faces) |
| Dev, lite | 26 | 11,639 |
| Mid-flip (both layers + ring) | 46 | 16,228 |
| Dev, zoomed on Projects | 23 (off-screen islands culled) | 10,986 |

Paper geometry: 4,292 triangles over 11 islands. GPU memory: 16 textures, about 10 MB of texture memory (measured with `__glInfo().textureMB`: per-island shadow textures, the world water texture, two mipmapped wave tiles), plus the drawing buffer (MSAA at the capped DPR).
