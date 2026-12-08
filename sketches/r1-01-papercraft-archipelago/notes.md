# r1-01 Papercraft archipelago

**Concept:** The home page is a slowly drifting sea of cut-card isometric islands, one per part of the site. Tap an island and the camera glides over to it, then a paper card unfolds with what lives there.

**Judge:**
- Does it read as *cut card stock*? Look at the stacked layers with visible board thickness and lamination lines, the thin coloured sheet on each layer's top edge, the light cut edge, and each tier's shadow falling on the one below.
- Are the landmarks charming or too small at overview zoom? Projects has one per project (book stack = Memex, playing cards = Hard 17, mushroom house = Mosswick, castle = Unciv, clock tower = Time Travel, airstrip + paper plane = Flight awards, server hut = AI agent, lamp post = Lumiere, flag house = Monoco). Writing is a telegraph office (What Hath God Wrought) and About has a lighthouse.
- Is a map-like home page intuitive enough? You can reach places by tapping islands, by their labels, or from the "Chart of the islands" legend.
- The sea colour: a muted grey-green paper, kept away from blue so it stays in the moss family.

**Try:** Drag to pan (mouse or one finger). Use the wheel or pinch to zoom. Tap an island or its label (or use the chart) to glide there. On Projects, tap a project name to fly to its landmark. To get back out: ×, "Back to the sea", tap the open sea, or Escape. The compass recenters the whole chart. Arrow keys pan and +/- zoom. Tapping the sea also leaves a ripple. Small things to find: a paper boat circling the main island, the lighthouse beam, a blinking server light, the campfire, and Pepper (a very small dachshund) on About.

**Shortcuts:**
- Every "page" link is a placeholder and shows a status line instead.
- Painter's-order sorting is heuristic. A prop can sometimes overlap a tier edge it should sit behind.
- Phones (portrait) get a taller second layout of the same islands (`atP` in geometry.js), rebuilt when the orientation flips.
- About 2,200 SVG nodes with blur filters are repainted every frame while the islands bob. That ran at 60 fps headless; I haven't tested it on a real Pixel.
- Reduced motion turns off bobbing, water drift, the boat, the beam and blinking, and the camera cuts instead of gliding (with a short fade). The panel appears without unfolding.

**Tech:** Plain SVG + ES modules, with a tiny hand-rolled isometric "engine". No libraries.
- Why SVG and not three.js: papercraft wants crisp flat facets, exact per-facet tints and soft blurred drop shadows. SVG paths + `feGaussianBlur` give that directly, stay sharp at any zoom and are light on phones. A WebGL shadow map would look blurrier and cost more for the same effect.
- **How the geometry is organized (for r1-03 dev mode):**
  - `js/iso.js` holds the projection (true isometric, z up), light direction, Newell normals, hull and shadow projection.
  - `js/geometry.js` is pure data, no DOM. `ISLANDS` declares each island as a seeded outline, a list of tiers (`T(scale, height, sideStock, topStock, offset)` plus thin `Sh` sheets) and props (`{type, tier, at}`). `buildWorld(portrait)` turns that into world-space `tiers` (extruded polygons) and `props`, each a list of meshes. Every mesh is `{faces:[{p:[[x,y,z]...], mat}]}`, built from a few primitives (`prism`, `box`, `cyl`, `frustum`, `cone`, `gable`, `thin`), so a wireframe renderer can stroke the same faces.
  - `js/palette.js` maps card stocks to colours and is the only place colours come from.
  - `js/render-paper.js` turns the data into SVG: painter's order, shading, shadows, lamination lines.
  - `js/main.js` handles the camera, input, panel and ambient motion.
  - `js/content.js` holds the panel text.
  - For dev mode, add a `render-wire.js` that walks the same `world.islands[].tiers/props[].meshes` and swaps it in.
