# Forking r3-01-world

For the round 3 forks (r3-03 to r3-07). Copy the whole folder (`cp -r sketches/r3-01-world/. sketches/r3-NN-slug/`), rename the storage keys (`grep -rn "r3-01:" js index.html`) and `registerScene({ name })` in `main.js`. Everything below is in `js/`.

## The map

| File | What it owns |
|---|---|
| `main.js` | camera, input, island panel, chart, routes → state (`applyRoute`), the paper/dev flip, the frame loop, the console and debug hookups, the bench scene |
| `geometry.js` | island definitions (`ISLANDS`), props (`PROPS`), `buildWorld`, `buildIsland` |
| `grow.js` | the Projects island grown from the project list |
| `projects.js` | the project list (`PROJECTS`): name, slug, landmark, label, page format, url, stack |
| `content.js` | the other islands' panel content (`CONTENT`, `ORDER`) |
| `build.js` | one island → mesh arrays, label point, landmarks and hit hulls |
| `gl.js` / `shaders.js` | the three.js r187 renderer: uniforms `U`, scenes, draw order, all GLSL |
| `flip.js` | the transitions (peel, scan, wavefront) as pure functions of a timeline `p` |
| `ambience.js` / `ambctl.js` | r2-07's model (season, hour, weather) and its controller (look → uniforms, CSS vars, weather) |
| `devpal.js` | Night moss, the dev palette (`MOSS`), written to `U.uP*` once at boot |
| `console.js` / `eggs.js` | r2-08's dev console, Konami, the egg sprites |
| `pages/` | project page formats (`index.js` routes to them) |
| `tier.js` / `debug.js` | the auto lite tier, the `?debug` panel |

## The Projects island and its neighbours

- `grow.js` `growProjects(list)` turns `projectList()` into an island definition in `geometry.js`'s format: explicit tier polygons plus one prop per project. Plots sit on a seeded golden-angle spiral (`slotOf(i, name)`), oldest in the middle, newest on the coast. A landmark's footprint is `FOOTPRINT[landmark]`; tuning lives in `GROW`.
- Each project prop carries `label` and `slug`. `build.js` (around line 266) turns every labelled prop into a **landmark**: `{ label, slug, at, base, hull }`. `at` is the projected label point, `hull` the projected outline used for tapping.
- `main.js` `build()` makes the HTML labels with `mkLabel()`: one `.label` per island (paper card + dev readout) and one `.lm` per landmark. `lmEls[slug]` keeps the landmark's label, island entry and hull.
- **Hit areas:**
  - `hitIsland(sx, sy)` tests each island's `hitHull` (screen → world via `toWorld`, minus the island's bob).
  - `hitLandmark()` tests landmark hulls, and only once the Projects island is selected.
  - Labels are buttons too (`data-island`, `data-project`, handled in `tap()`).
- **Other islands:** `geometry.js` `ISLANDS`. Each has `at` (desktop) and `atP` (portrait phone): screen-ish positions converted with `fromScreen`. `buildWorld()` pushes every island outward from Projects by however much Projects outgrew `BASE_R`, so a bigger mainland never overlaps them. A mainland fork replaces `growProjects` (or the `generated` entry) and keeps returning `{ islands, projectsRadius }`.
- `?debug` → Projects → Add / Remove last calls `rebuildProjects()`, which rebuilds the whole world (normal frames never touch the list).

## Routes and pages

- `router.js`: `#/` overview, `#/<island>`, `#/projects/<slug>`. `go()`, `up()` (history.back or replace, so ×, Escape and the back button agree), `parse()`.
- `main.js` `applyRoute(route)`:
  - closes any page that isn't the destination
  - a project route → `openProject(p)`: select the Projects island, glide `pageCam(p)`, then `pages.open(p, { origin })`
  - an island route → `select()`
  - `/` → `back()`
- `pages/index.js` picks the format from the project's `page` field (`FORMATS`). **To add a format:**
  1. Write `pages/<name>.js` exporting `create({ host, world })` → `{ covers, open(p, opts), close(opts), setDev?(on) }`.
  2. Import it in `pages/index.js` and add it to `FORMATS`.
  3. Set `page: '<name>'` on those projects in `projects.js`, and add a tag to `PAGE_TAG` in `main.js` (the panel and `ls projects` show it).
  4. If it needs its own framing, add a branch to `pageCam(p)`.
- `covers: true` means it fills the screen: once open, `world.setCovered(true)` stops rendering (and lets the ambience rebake its shadows unseen). `world` also offers `up`, `go`, `toast`, `isDev`, `reduced`.
- `placeholder.js` ("Page coming") is still registered but unused. Point a project at `page: 'placeholder'` to use it.

## The folder page (`pages/folder.js`)

- `render(p)` writes the whole folder from the project: back flap with a name tab, three `.mx-sheet` dividers (`TABS`: Story, Screenshots, How it's built), a cover with its contents index, and a Close button.
- Every divider's content is `.copy-slot`s. Filled in are only labels and the facts in `projects.js`: `url` (an "Open" link), `private`, `stack`.
- Screenshots are `shot()` placeholder frames from `pages/index.js` (never real app data), paper-clipped (`CLIP`).
- **Open:** fade the scrim, `fly()` the folder from the landmark's screen point, then add `.opened` (CSS swings the cover).
- **Close:** reverse, flying back to the same point.
- **Under reduced motion:** a fade, with `.snap`.
- Tabs: click, or ← → on a focused tab (`setTab`).
- Styles: `pages.css` `.mx-*`. The dev variant is `#pages.dv .mx-*` (Night moss vars).

## Camera glide

- The camera is `cam = { x, y, z }` in projected units (`iso.js` `proj()`). `applyCam()` pushes it to the renderer and labels.
- Targets:
  - `overview()` fits the whole world `W`
  - `focusOn(bbox, fill, zmax, area)` frames a box inside an area: `panelArea()` leaves room for the island panel (right on desktop, bottom sheet on phone, under the console when it's open), `fullArea()` uses the whole screen
  - `groupBox(group)` is an island group's projected bounds
- `glideTo(target, ms)` eases with an S-curve plus a small zoom-out dip on long moves (`stepAnim`). Under reduced motion it cuts. `glideDone()` resolves when it lands. `restCam()` is where the camera rests for the current state (used after a resize or rebuild).

## Paper/dev, lite tier and ambience on new geometry

- **New geometry goes through `build.js` → `gl.js`.** Anything built like an island (a `paperGeometry` mesh with `PAPER_VS/FS` plus its void faces and `LINE_VS/FS` wire edges) then gets for free:
  - the paper/dev split (paper in `sPaper`, wire in `sWire`)
  - every transition (`FRONT_FS` `paperGone()` / `wireGone()` discards for peel and scan, `waveFlip()` for wavefront)
  - Night moss (`U.uP*`)
  - the ambience: `uGrade` tint, fog, and relighting through the `aNrm` attribute (side normal + 1; zeros = tint only)
  - For a one-off dynamic mesh, copy `makeSprite()` / `setSprite()` in `gl.js` (the eggs use them).
- **Lite tier** (`tier.js`: `?tier=lite|full`, auto on slow devices, always under reduced motion):
  - no MSAA, DPR ≤ 1.25, `U.uGlow = 0`
  - `still` freezes `uTime`, so bobbing, waves, weather and glyph rain stop
  - `liteTier` is passed to the flip (`ctx.lite`) and to `gl.render`
  - New per-frame motion should check `still`; new expensive passes should check `liteTier`.
- **Ambience:** `amb` in `main.js` (`ambctl.js`). It writes uniforms, CSS vars (`--amb-*`, used by the cards and the full-page wash), the weather, and the shadow direction (`setShadow` + `gl.rebakeShadows`). A new shader that should follow the light declares the AMB uniforms (`shaders.js` `AMB` chunk) and multiplies by `uGrade` (paper) or uses `uDevBase`/`uDevGrid`/`uWireTint` (dev). `amb.readout(dev)` gives the almanac line.
- **Reduced motion:** the flip is a 320 ms crossfade (`setMode`, `.quick`), glides cut, and ambient loops stop (`still`).

## Hooks for testing

- `?mode=dev`, `?debug`, `?bench`, `?tier=lite|full`
- `?amb=<preset>` or `?hour=17.5&weather=rain&season=autumn`
- `?console` (with `?mode=dev`) opens the console
- `?flip=scan` (hidden; the console's `flip` is the real way in), `?slow=4`
- `window.__flipHold(p)` / `__flipRelease()` / `__flipState()`, `__glInfo()`, `__r208` (eggs, console, ambience, flip)
