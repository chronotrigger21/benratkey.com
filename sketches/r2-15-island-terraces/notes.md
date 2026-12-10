# r2-15 Mainland: terraced hill

**Concept:** Projects is a hill town that faces you. Its terraces are stacked card steps, deep on the camera side and only a sliver at the back, with a switchback road climbing from a harbour at the foot. The oldest project sits on the lowest terrace by the harbour. Each new project takes the next lot up the road, so the newest is always the highest building in town. Above the town is a wild, wooded hilltop: three layers of uncut green card. When a terrace is full, a new one rises underneath the wild hilltop and lifts it, so the hill gains a tier and gets taller. The footprint never changes, and nothing that was already built moves. Forked from r2-09.

**Judge:** compare it with r2-09 (`../r2-09-world-island/`) and the other shape variants: r2-12 surveyed plots, r2-13 spiral and r2-14 growth rings. Use `growth/` below or the Fill buttons in `?debug`.
- **How new projects show up.** A new project folds up on the next lot along the road. Every few projects a whole terrace rises and lifts the wild hilltop. Does "the town climbs the hill" read as growth, or does it read as a cake gaining a layer? Try Add in `?debug` (add `&slow=4` to watch it slowly). With 12 projects, Add raises a new terrace.
- **Room for 30+.** The hill is 31 lots and never gets wider. At 30 it's a stepped cone nearly to the crown, the same size it was at 9, and no other island moves. Is that compact enough? Is it too tall, too regular, or too much like a ziggurat at 30?
- **The look at today's 9.** Three terraces of town at the foot of a big wooded hill. Does it look like a mainland you want to explore, or is the empty hill too much of the picture?
- **Order.** Walking up the road reads the list in order: left to right on terrace I, then up the steps and back right to left on terrace II, and so on. Each label shows its number in the list, and the newest has an oxblood tab. The panel lists each project's terrace. Is a hill whose top is always the newest work the right story, or would you rather the oldest sat at the summit?

**Try:**
- Tap Projects, then a building, its plot or a name in the panel. On desktop the labels show from the overview, and tapping one opens its page straight away.
- `?debug#/projects`: Add (a workshop folds up on the next lot), Remove last, Reset and **Fill to 12 / 18 / 24 / 30**. The Fill buttons jump without animation. Add `&slow=4` to slow the growth.
- Everything from r2-09 still works: the four page formats, ×/Escape/back, reloads on deep links, the switch or **`** for dev mode, `?mode=dev`, `?tier=lite|full`, `?bench`.

**Pages:**
- `#/` overview
- `#/projects` the hill and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards, which glide to the lot's street: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants: `?mode=dev#/projects`, `?debug#/projects`, `?debug&slow=4#/projects`
- Growth screenshots (overview, generic "New n" projects):
  - `growth/desktop-9.png`, `growth/desktop-18.png`, `growth/desktop-30.png`
  - `growth/phone-9.png`, `growth/phone-18.png`, `growth/phone-30.png`

**Shortcuts:**
- **The order is r2-06's guess** (Flight award tracker first, Unciv last). Fix it in `js/projects.js` and the town follows.
- **Capacity is 31,** set in `CAP` in `js/grow.js`: terraces I to V hold 4 lots each, VI to VIII hold 3 and IX holds 2. At 9 projects there are 3 terraces, at 18 there are 5 and at 30 there are 9. Add stops at 31 with a message. Past that you'd need a wider base, a second hill, or a second row of lots on the deep lower terraces.
- **Why the newest is at the top:** it's the only order where growth is vertical. Oldest-at-the-summit would mean adding terraces at the foot, so the hill would get wider (that's r2-14's territory). Here the footprint is fixed from day one.
- **The wild hilltop is decoration.** It stands for the land future terraces are cut from. Its shape and trees are redrawn each time a terrace is added, so they pop a little as the new terrace rises. The summit cairn and flag are invented.
- **Invented details:** the harbour (pier, jetty, boat, crates), the crane and card stack that mark the next lot, the steps, and the trees on the terraces' ends.
- **Crowded labels:** a label that would overlap another moves up on a taller stem. If there's still no room, it hides until you zoom in or hover it. The newest labels get first pick. At the landing zoom all 30 fit on desktop and the phone. On the phone overview the hill shows no labels at all, which is unchanged from r2-09.
- **Shadows between parts are approximate.** Each terrace gets the shadows of the terraces and hilltop above it. The newest lot is its own mesh, so its landmark's shadow stays on its own plot.
- **Remove last just drops a project,** with no reverse animation. Fill jumps without one too.
- **Headless only:** tested in SwiftShader, which often drops to the lite tier. The real phones are the test.

**Tech:**
- three.js r187 (WebGL 2), as r2-09. Storage keys are `r2-15:`. What changed from r2-09:
  - `js/grow.js` was rewritten (`growHill`). Each level is an ellipse, smaller and further back than the one below. Lots are spaced along an arc of the camera-facing side of each terrace. Rows are staggered by half a lot, so no building stands straight behind the one below it.
  - `js/geometry.js`: `buildWorld` with the hill's parts, explicit tier heights (`z0`), a prop `dz`, cast shadows, and the `plot`, `stairs`, `crane`, `summit`, `bollard` and `crates` props.
  - `js/build.js`: cast shadows between parts, and no foam rings for parts that stand on the base.
  - `js/main.js`: `riseMatrix` (a lot pushes up, stands, then unfolds along its street; a terrace scales up from its base while the hilltop is lifted), label numbers, the newest tab, label crowding (`cullLabels`) and terrace names in the panel.
  - `js/projects.js` has `setCount`, and `js/debug.js` has the Fill buttons.
- The mainland is a set of islands in group `projects`, all sharing one bob:
  - the base: beach, harbour and terrace I
  - one island per built terrace (each one merged mesh)
  - the wild hilltop
  - the newest project's lot (its own mesh, so it can fold up alone)

  That's K + 3 parts, so 5 at 9 projects and 11 at 30. Per frame it's O(islands): a growing part costs one matrix per mesh.
- `renderer.info`, headless, for the overview as drawn on desktop. Paper triangles are for the whole world.

| Count | Paper: calls / tris | Dev mode: calls / tris | Islands |
|---|---|---|---|
| 9 | 21 / 9.9k | 35 / 24.5k | 15 |
| 18 | 23 / 12.1k | – | 17 |
| 30 | 28 / 13.7k | 46 / 33.9k | 21 |

  - r2-09 at 9 for comparison: 24 / 10.4k in paper.
  - Each added terrace costs about 1 draw call per look. A lot costs no draw calls (about 250 triangles), except the newest lot, which is a separate mesh.
  - Lite tier: the same geometry, with no MSAA, a lower pixel ratio and frozen ambience.
