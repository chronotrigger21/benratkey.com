# r3-04 Mainland: swell

**Concept:** r3-01's world, but the Projects mainland grows like real land. It starts as an elongated, lopsided island with 12 plots: Ben's 9 projects plus 3 empty ones. When fewer than 3 plots are free, the whole shoreline swells unevenly. New ground rises out of the sea by different amounts in different directions, opening bays and points, and a batch of 5 to 7 new plots appears on it. Nothing already built ever moves.

**Judge:**
- **Start with `growth/`.** It has desktop and phone at 9, 18 and 30 projects for seed 7, plus desktop at 9, 18 and 30 for seed 4242. Is the shape believable and still lopsided at every size? Does it feel random rather than ordered?
- `growth/swell-1-start.png`, `swell-2-mid.png` and `swell-3-end.png` show one swell in progress: the old coast, the new land coming up through the water, and the new plots. Is the motion calm enough?
- The empty plots: a crane on the next lot, a sand patch, stakes and string, a reserved board, a paper stack, and open meadow, allotment, orchard or hay. Do they feel intentional?
- Labels at 30 (especially on the phone): signs where they fit, pins where they don't. Calm, or too many pins?

**Try:**
- Open `?debug#/projects`:
  - **Fill to** 12, 18, 24 or 30.
  - **Add** with the name blank adds "Project N" and sets off a swell once fewer than 3 plots are free (after the first add at 9 projects).
  - **Remove last**, **Reset**, and **New seed**. The seed shows in the panel, sits in the URL as `?seed=N` and survives a reload.
- On the island:
  - Tap a building, a sign or a pin to open that project.
  - Tap an empty plot: a toast says what it's for.
  - Pinch or scroll in, and pins unfold into signs as room appears.
- Everything from r3-01 still works: the switch or `` ` `` to peel under, the console, ambience, eggs.

**Pages:**
- `#/` overview
- `#/projects` the mainland and its panel
- Project folders: `#/projects/memex`, `#/projects/monoco`, `#/projects/mosswick`, `#/projects/hard-17`, `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Growth testing:
  - `?debug#/projects`
  - `?debug&seed=4242#/projects`
  - `?debug&seed=31#/projects`
- Variants:
  - `?mode=dev#/projects`
  - `?mode=dev&console`
  - `?tier=lite#/projects`
  - `?amb=noon#/projects`

**What changed from r3-01:**
- **The mainland is new** (`js/grow.js`, called from `buildWorld` in `js/geometry.js`).
  - **The coast** is a seeded, star-shaped outline of 168 samples. It starts elongated (aspect 1.5 to 1.85, with one bay), and multi-octave noise adds points, coves and bays. It's scaled until 12 plots fit.
  - **Each swell** adds a fresh 6-octave noise to the coast, sharpened and stretched along the long axis, so some stretches of shore barely move while others push far out. It also fills part of a bay. The swell grows until a batch of 5 to 7 plots fits on the new ground. Stats for seed 7: 12 plots at 9 projects, 24 plots after 2 swells at 18, and 36 plots after 4 swells at 30.
  - **The terraces** (beach, moss, meadow, upland, summit) follow the same noise around a fixed high point. Plots bend their edges rather than straddle them.
  - **Plots** are placed by best-candidate sampling. Each has a seeded rank. A project takes the free plot with the highest rank, so where a project sits says nothing about when it was made. The crane always sits on the next plot to be built.
  - **On a landscape screen** the island's long axis runs across the screen; on portrait it runs up it. Each is tilted a little by the seed.
- **The other islands keep clear of the mainland.** Each keeps its distance from the coast in its own direction, then the islands relax apart in pairs. Small rocks get a minimum clearance too.
- **The swell animation.** The old land stays on top as a "ghost" while the new land rises from below the sea, cut off at the waterline, over about 3.4 s. Props on the new plots rise after it. A crane that moved on sinks away. Whatever both versions share stays put. Under reduced motion the swell is instant.
- **Labels: signs, then pins.** Each project sign tries a 12, 30, then 50 px leader line. If all three collide, it folds to a small pin on its building, and hovering it shows the name. Ben's real projects are placed first, then front to back. Signs never cover each other or another project's pin. The layout re-runs whenever the zoom changes by more than 3%.
- **The panel** lists projects A to Z (the island hides chronology, so the list does too). The subtitle reads "N projects · F of P plots free".
- **Plots answer taps** on `#/projects`: a built plot opens its project, and an empty one shows a toast.
- **New props, from r2-12 plus two of mine:** stakes, pegs, string, a reserved board, the crane (with its own shadow), bunting, saplings, hay bales, a shed, flowers, beehives and a paper stack, plus furrows and a trig point on the summit.
- **Shaders** gained a sink uniform per island (land and props), a discard below the waterline, and a shadow fade while land rises. Shadow textures now share channels by tier.
- **`?seed=N`**, debug **Fill to**, **New seed**, and a stats line in the debug panel.
- **Storage keys** are `r3-04:*`, and the scene is registered as `r3-04-mainland-swell`.
- Hooks for tests: `window.__swellHold(p)` freezes a swell at progress `p` (0 to 1; `null` releases it). `window.__r304` reports plots, signs, stats and whether a swell is running.

**Shortcuts:**
- **The land is a pure function of the seed and the project list.** "Remove last" and "Reset" shrink the island back, which real growth never would. That's a debug convenience.
- **Pins dominate on a phone at 18+:** the island is small under the bottom sheet, so most signs fold to pins (13 signs and 17 pins on desktop at 30, but 1 sign and 29 pins on the phone). Every project is still tappable, and the panel lists them all.
- **Fill to 30 takes about 1 s** of main-thread work to simulate the swells (50–180 ms at 9 projects). That's fine for debug, but a real site would cache the land.
- **The swell only animates the last batch.** Fill jumps straight to the result.
- **Placeholder data and invented decoration:** "Project N" names for the generic projects; the empty-plot states and kinds, toasts' wording (labels, not Ben's voice), the trig point and the furrows are mine.
- **Seed 7 is the default** and was picked for no reason. Try a few seeds, because some coasts are better than others.
- **`FORKING.md` is r3-01's,** inherited unchanged. The mainland map for forkers is in this file and in `js/grow.js`'s header.
- **Tested only headless** (SwiftShader, lite tier on dev shots):
  - Screenshots at both sizes of: overview, `#/projects`, a folder, dev, dev Projects, the console, `?debug`, lite and a reduced-motion Add.
  - A Playwright click-through on both sizes:
    - chart to Projects, a tap on an empty plot, a tap on a built plot, back
    - a panel item, Escape, and a reload on `#/projects/mosswick`
    - Fill 18 and 30, checking that signs don't overlap and no sign covers a pin
    - a pin tap, Reset, New seed (which survives a reload), and the `` ` `` flip both ways
  - No console errors.

**Tech:** three.js r187 (vendored in `lib/`), as in r3-01. The coast, terraces and plots are plain JS (`js/grow.js`, seeded value noise, no libraries). No network requests beyond `../_shared/bench/`.
