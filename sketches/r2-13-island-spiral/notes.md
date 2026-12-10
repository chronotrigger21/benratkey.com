# r2-13 Mainland: spiral

**Concept:** The Projects mainland is a coil, like an ammonite: the timeline is the shape. The oldest project crowns a round knoll at the centre, and every later project is the next plot along a spiral that winds clockwise out from it. One road runs the whole coil, crossing a little plank bridge between plots, so walking from the knoll to the tip is the history in order. A new project folds up out of the sea at the tip, and a dashed outline on the water shows where the next one will go. Forked from r2-09; everything else is unchanged.

**Judge:** compare it with r2-09 (`../r2-09-world-island/`) and the other shape variants: r2-12 surveyed plots, r2-14 growth rings and r2-15 terraced hill. Look at the phone and desktop.
- **How new projects show up.** Each new plot rises at the tip of the coil, and nothing that's already there moves. The newest sign is oxblood and says "new". Is a timeline you can trace with your finger delightful and intuitive, or does it read as just a round island?
- **Room for 30+.** Every plot is the same size, and the coil gets about one turn wider for every ~12 projects. At 9 it's 1.1 turns, at 18 it's 1.9, and at 30 it's 2.6 turns and still round. There's never unused ground: the land *is* the list. The cost is that each addition needs new land. Compare `growth/desktop-30.png` with r2-09's `../_shots/r2-09-growth-27.png`.
- **The look at today's 9.** It's a "G" or "@" shape around a lagoon, with a dashed ghost plot at the tip. Does it feel unfinished, or like a story still being written?
- **Numbers.** Every sign carries its place on the coil (1 is the oldest). Where names would collide, a sign shrinks to just its number (the newest names win), and the panel lists the same numbers. Do the numbers help you find things, or are they noise?

**Try:**
- Tap Projects, then tap a plot (its landmark, sign or ground) or a number.
- `?debug#/projects`:
  - Add folds up one plot at the tip.
  - **Fill to 12 / 18 / 24 / 30** adds generic projects, and the new plots fold up one after another, winding outward.
  - Remove last and Reset also work.
  - Add `&slow=6` to slow the fold-up.
- Flip the switch or press **`**. Everything from r2-09 still works: the four page formats, ×/Escape/back, reloads on deep links, `?mode=dev`, `?tier=lite|full`, `?bench`.

**Pages:**
- `#/` overview
- `#/projects` the mainland and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants: `?mode=dev#/projects`, `?debug#/projects`, `?debug&slow=6#/projects`
- Growth screenshots: `growth/desktop-9.png`, `growth/desktop-18.png`, `growth/desktop-30.png`, `growth/phone-9.png`, `growth/phone-18.png`, `growth/phone-30.png`

**Shortcuts:**
- **The growth order is r2-06's guess.** It decides each project's number and plot: Flight award tracker is on the knoll, then the AI agent, Monoco, Lumiere, Hard 17, Memex, Time Travel, Mosswick and Unciv. Fix the order in `js/projects.js`.
- **The knoll, the lagoon, the bridges and the ghost plot are my inventions.** So are a plot's raised terrace and its trees, which are seeded from its name.
- **Heights:** newer plots sit a little lower, so the coil is a gentle spiral hill. The steps flatten out after about 20 plots.
- **Fill names are generic** ("Project 10" and so on), and they all use the generic workshop landmark.
- **Other islands move only when the coil or its signs reach them.**
  - On desktop an island is pushed straight back from the mainland.
  - On a phone the islands above or below move up or down as a column, so they keep their order.
  - I pulled them all closer than in r2-09, because the coil is smaller than r2-09's mainland at 9.
- **The phone is an oval coil:** the spiral winds round a short spine that runs up the screen, with the same width and channel.
- **The guide asked for 1.5 turns at 9 and 3 to 4 at 30. I didn't follow it.** With plots of equal size, the turn count grows like √n, so 9 is 1.1 turns and 30 is 2.6. Shrinking the plots enough to reach 3.5 turns would leave no room for a landmark.
- Remove last just drops the plot, with no reverse animation. A batch Fill folds the new plots up in sequence; reduced motion skips folds.
- **Headless only:** SwiftShader.

**Tech:**
- three.js r187 (WebGL 2), as r2-09. What changed:
  - `js/grow.js` is new. It samples the coil's centreline once (an Archimedean spiral, or a stadium spiral on a phone), and a plot is a rounded strip in (along, across) coordinates mapped onto it. Tunables are in `GROW`.
  - `js/build.js` and `js/gl.js`: a concave plot casts its shadows as one hull per short piece, filled as one path. It brings its own foam outlines. Roads can ramp (`zs`) and dash.
  - `js/geometry.js`: re-placing the other islands in screen space.
  - `js/main.js`:
    - numbered signs and `cullLabels()`, which reruns only when the zoom changes by more than 3.5 %
    - front-most plot wins a tap
    - staggered folds
  - `js/debug.js`: the Fill buttons.
  - `style.css`: the r2-13 block at the end.
- Storage keys are `r2-13:`.
- The mainland is 1 knoll + 1 island per plot (each its own merged mesh, so it can fold on its own). They share one bob. Per-frame work is O(islands).
- `renderer.info`, headless, paper mode, the overview:

| Projects | Islands | Draw calls | Triangles | Textures |
|---|---|---|---|---|
| 9 | 19 | 26 | 13.7k | 10.6 MB |
| 30 | 40 | 47 | 38.8k | 15.2 MB |

r2-09 had 24 calls and 10.4k triangles at 9. Each plot costs one draw call and about 1.2k paper triangles.
