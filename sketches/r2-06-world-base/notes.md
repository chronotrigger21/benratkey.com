# r2-06 World base

**Concept:** The WebGL archipelago (r2-bench-webgl) grown into a real site. The Projects island is now built from the project list: each project adds a ring and a landmark, like tree rings. The site has hash routes, a paper/dev mode that lasts for the tab, and four project page formats to compare inside the world. r2-07 to r2-11 fork from this one.

**Judge:**
- **Compare the four project page formats side by side.** Open each one from the island and say which to keep, combine or drop:
  - Hard 17 · the manual (r1-16's booklet)
  - Mosswick · an unfolding paper sheet
  - Monoco · a diorama: the flag house grows in the scene
  - Memex · a kraft folder with tabs
- The grown Projects island. Does it read as the biggest and busiest island? In `?debug`, does adding a project feel like growth rather than a reshuffle?
- Navigation. Do ×, Escape and the back button always do what you expect? Does landing straight on a deep link (for example from a shared URL) feel right?
- Paper/dev mode. Every visit starts in paper, and the mode lasts until the tab closes. Is that the right rule?

**Try:**
- Tap Projects (chart, island or label), then a project in the panel or a landmark on the island.
- Leave a page with ×, Escape, the back button or (on Memex/Mosswick) a tap outside the page.
- In the booklet, the arrows, a swipe or a tap turns pages; "← Projects" and × both leave.
- In the folder, the tabs switch sections; the arrow keys move between tabs.
- Reload on any route. Flip the switch or press **`**.
- `?mode=dev` opens straight in dev mode.
- `?debug` adds the frame meter and a panel: type a name and Add (a generic workshop landmark lands on the coast), Remove last, Reset. It also shows the live tier.
- `?bench` runs the shared bench; `?tier=lite|full` forces a tier.

**Pages:**
- `#/` overview
- `#/projects` the Projects island and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants: `?mode=dev#/projects`, `?debug#/projects`, and `pages/hard-17/index.html` (the booklet on its own)

**Shortcuts:**
- **Growth order and dates are guesses.** The island grows in the order of `PROJECTS` in `js/projects.js` (oldest first): Flight award tracker, Personal AI agent, Monoco, Lumiere, Hard 17, Memex, Time Travel, Mosswick, Unciv. Please correct the order: it decides where each landmark lands.
- **Short labels read from the repos** (read-only):
  - Monoco: FastAPI, SQLite, React, Vite, MCP server
  - Memex: Express 5, Prisma, PostgreSQL, React, Vite, Tailwind CSS v4, TanStack Query, PWA, MCP server
  - Mosswick: Preact, Vite, TypeScript, Node API, SQLite, PWA
- **Invented labels to check:**
  - Mosswick: "Browser game", "Installs as an app", "the mushroom house"
  - Monoco: "monoco.benratkey.com · private, single user"
  - The rest are captions: "Fig. 1–4", "Contents", "Page coming", and the Monoco and Mosswick kickers
  - The booklet keeps r1-16's text: its steps, rules, credits and sample chart.
- **Links:** "Play now" goes to hard17 and mosswick, "Open Memex" goes to memex.benratkey.com, all in a new tab. Monoco has no link (it's private).
- **Screenshots are placeholder frames** labelled "screenshot". No real app data was captured; Monoco and Memex hold private data.
- **The Monoco diorama's props are symbolic stand-ins I invented:** a task board, an inbox tray, a calendar mat, three screenshot cards on legs, trees and a lamp. In dev mode the cards draw as plain wire panels, with no texture.
- **The booklet runs in an iframe.** r1-16's global CSS clashes with the world's class names. Its desk is see-through over the frozen world. The first open loads it (a brief "opening the booklet…"); after that it opens straight away.
- **Five projects have no page yet:** they get the "Page coming" card. Projects added in `?debug` get a generic workshop landmark and the same card. Additions last for the tab.
- **Rebuilds:**
  - Adding or removing a project rebuilds every island's GPU geometry.
  - The other islands are pushed outward when Projects outgrows its original footprint.
  - Normal frames never touch the list.
- **Tier readout:** in `?debug` the harness meter's "tier full" label is the harness's; r2-06 runs its own auto tier. The debug panel shows the real tier and its reason.
- **On desktop the open Memex folder cover hides the chart.** It's a full-screen page, so this is deliberate.
- Writing's "Visit" shows a toast: the blog is its own prototype (r2-01 to r2-05).
- **Tested only headless** (SwiftShader, which always drops to lite). The new tier thresholds still need the real devices.

**Tech:**
- three.js r187 (WebGL 2, vendored in `lib/`) for the world. HTML/CSS for every page: transform and opacity animation only, no live blur. No network requests beyond `../_shared/bench/`.

Modules (`js/`), for forkers:
- **World**
  - `main.js` holds the camera, panel, chart, mode flip, frame loop, page and diorama hookup, `applyRoute()` and the bench scene.
  - `gl.js` is the renderer, including `buildDiorama`/`setDiorama`.
  - `shaders.js`, `build.js` (island to meshes, position-hashed face jitter), `geometry.js` (island defs, props, `buildWorld`, `buildIsland`), `iso.js`, `palette.js`, `sound.js`.
- **Growth**
  - `projects.js` is the project list, the single source for the island, the panel and the routes. It also holds the debug add/remove.
  - `grow.js` grows the island from the list:
    - FNV-1a + mulberry32 seeds per project name
    - a Vogel spiral of landmark slots
    - an outline made as the envelope of one disc per landmark
    - plateaus chosen by seed
    - tunables in `GROW`
- **Navigation and state**
  - `router.js`: `parse/go/up/start`. History entries record where they came from, so × is `history.back()` when that's the parent and a replace otherwise.
  - `mode.js`: sessionStorage `r2-06:mode`, `?mode=`. `index.html` repeats the check before first paint.
  - `tier.js`: the auto tier.
    - At rest: 250 ms warm-up, then a 1.5 s window. It goes lite if more than 15 % of frames miss 18.3 ms or 2 or more take over 50 ms (the harness uses 25 % and 3).
    - A watchdog then times each glide and flip: a run of at least 20 frames with more than 35 % misses switches to lite.
    - Lite means no MSAA (a fresh canvas and context), pixel ratio capped at 1.25 (full: 2), frozen ambience and no glow. The decision is one-way and kept for the tab.
- **Pages**
  - `pages/index.js` is the page manager plus shared `fly/fade/shot` helpers. Each format exports `create()` → `{covers, open, close}`. A covering page stops the world's frame loop once it's open.
  - One module per format: `manual.js` (iframe host for `pages/hard-17/`), `sheet.js`, `diorama.js` (the HTML card; the model is `js/diorama.js`), `folder.js`, `placeholder.js`.
- **Debug**
  - `debug.js` is the `?debug` panel.
- **CSS**
  - `style.css` is the world. `pages.css` holds the pages and the debug panel.
