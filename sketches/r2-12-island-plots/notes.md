# r2-12 Mainland: surveyed plots

**Concept:** The land exists in advance. The Projects mainland is sized up front for 30 projects and laid out like a small town plan: a green in the middle, three ring roads, four avenues that jog a little at each ring, and 30 numbered lots between them. Each project builds on the next lot (oldest at the green, newest furthest out), so the silhouette never changes and growth is infill. Past 30, a whole new quarter of 8 lots is reclaimed from the sea in one step. Forked from r2-09.

**Judge:** compare against r2-09 (headlands) and the other shape variants: r2-13 spiral, r2-14 growth rings, r2-15 terraced hill.
- **How new projects show up.** In `?debug#/projects`, press Add (blank name is fine). The plot folds up on the next lot, where the crane stood, and the crane moves on. Does infill read as growth, or does it feel like nothing changed because the island didn't grow?
- **Room for 30+.** Use Fill to 12 / 18 / 24 / 30, then Add once more: at 31 a quarter rises out of the sea at the end of the east avenue, then the 31st plot folds up on it. At 28 to 30 its outline is already piled out in the sea, with the crane waiting on the coast. Is a jump of 8 lots at once better than land that grows a project at a time?
- **The look at today's 9.** 21 of 30 lots are empty. They're never bare: the next lot is cleared and staked with a crane over it (with a paper crane on the jib); the three after it are staked with string lines and a "reserved" board; the rest are surveyed (a painted peg at each corner) and used for now as allotments with a shed, wildflower meadows with saplings and beehives, hay meadows, or little orchards. Does a big island with mostly empty lots look inviting, or unfinished?
- **Lot numbers.** Every sign carries its lot number. When signs would collide, they shrink to just the number, or hide (the plot still answers a tap, and the panel lists every project with its lot). Up close, empty lots show "Lot 14" tags, and tapping one says what's planned there. Do the numbers help you find things, or are they clutter?

**Try:**
- Tap Projects, then a plot (its building, sign or ground). Tap an empty lot for a note about it.
- `?debug#/projects`: Add, Remove last, Reset, Fill to 12 / 18 / 24 / 30. Add `&slow=4` to watch the fold-up slowly.
- Flip the switch or press **`**: the plots, stakes and crane all go to wireframe.
- Everything from r2-06/r2-09 still works: the four page formats, ×/Escape/back, reloads on deep links, `?mode=dev`, `?tier=lite|full`, `?bench`, the phone sheet.

**Pages:**
- `#/` overview
- `#/projects` the mainland and its panel (projects newest first, with lot numbers)
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards, which glide to the plot close up: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants: `?mode=dev#/projects`, `?debug#/projects`, `?debug&slow=4#/projects`
- Growth screenshots (overview): `growth/desktop-9.png`, `growth/desktop-18.png`, `growth/desktop-30.png`, `growth/desktop-31.png`, `growth/phone-9.png`, `growth/phone-18.png`, `growth/phone-30.png`, `growth/phone-31.png`, plus the phone landed on Projects: `growth/phone-projects-9.png`, `growth/phone-projects-30.png`

**Shortcuts:**
- **The order is still r2-06's guess** (oldest first: Flight award tracker, Personal AI agent, Monoco, Lumiere, Hard 17, Memex, Time Travel, Mosswick, Unciv). Lot 1 is at 12 o'clock on the green's ring and lots count clockwise, ring by ring. Fix the order in `js/projects.js` and the town follows.
- **Everything on an empty lot is invented decoration:** stakes, strings, boards, crane, card piles, allotments, sheds, beehives, hay, orchards. Which use an open lot gets is seeded by its number, so it never changes.
- **Projects past 9 are generic** ("Project 10" and so on, with r2-06's workshop landmark).
- **Removing a project just clears its lot** (no reverse animation). The fold-up only plays for an addition, and not under reduced motion (the plot just appears).
- **Quarters:** each holds 8 lots, at the end of an avenue: east first, then west, south and north. Only the first (31 to 38) has been looked at closely; the later ones are untested.
- **No shadows between pieces:** the newest plot (its own island) neither casts onto nor receives shadows from the land around it, and plot pads share one shadow layer, so a tall building's shadow can stop at its pad's edge.
- On a phone the core is a long oval (as in r2-09), so the lots at its narrow sides are shallower.
- **Headless only:** SwiftShader, which always drops to the lite tier. The real phones are the test.

**Tech:**
- three.js r187 (WebGL 2), as r2-06/r2-09. What changed:
  - `js/grow.js` was rewritten: `surveyCore` lays out the lots and roads from the coast's shape alone (an (s, rho) map: share of the coast's length, share of its radius); `surveyQuarter` does the same for a reclaimed lobe; `dressEmpty`/`dressBuilt` dress each lot; `growMainland` assembles the islands.
  - `js/geometry.js`: new props (`stake`, `peg`, `string`, `reserved`, `crane`, `bunting`, `sapling`, `flowers`, `beehive`, `haybale`, `shed`, `pile`); `buildIsland` supports a tier lifted onto the land (`zb`), a shared shadow channel (`ch`) and on-land islands.
  - `js/build.js`: tiers can share a shadow channel (all 30 pads use one, so the 8-channel limit holds); on-land islands skip foam and sea shadows; a prop can cast several small shadows (`shadowParts`, the crane); sea piles don't count toward framing.
  - `js/main.js`: lot labels and taps, sign decluttering by zoom, quarter-then-plot fold-up, panel text, `window.__look()` for tests.
  - `js/debug.js` + `projects.js`: Fill to N (`fillTo`).
- Storage keys are `r2-12:`.
- **Merged per piece of land:** the core is one island holding every built plot (pad, landmark, trees, path) and every empty lot's dressing; each quarter is one more; only the newest project's plot is split out (so it can fold up). So draw calls stay flat as the town fills. The fold is one matrix per mesh per frame, as in r2-09; sign decluttering runs only when the zoom changes by more than about 3.5 %.
- `renderer.info`, headless, the frame as rendered (paper mode):

| View (desktop unless noted) | r2-09 calls / tris | r2-12 calls / tris |
|---|---|---|
| Overview, 9 projects | 24 / 10.4k | 18–19 / 13.0k |
| Overview, phone, 9 | 23 / 10.2k | 19 / 12.6k |
| `#/projects`, 9 | 23 / 10.3k | 17 / 11.7k |
| Overview, 18 | (not measured) | 19 / 13.2k |
| Overview, 30 | (not measured) | 19 / 14.5k |
| Overview, phone, 30 | (not measured) | 19 / 14.1k |
| Overview, 31 (a quarter reclaimed) | | 19–20 / 15.8k |
| `#/projects` in dev mode, 9 | 37 / 24.5k | 27 / 36.4k |
| `#/projects` in dev mode, 30 | | 26 / 35.5k |

(18 vs 19 calls is the lite tier hiding the lighthouse beam.)

  - Islands: 12 at 9 to 30 projects (core + newest plot + 10 others), 13 with a quarter.
  - At 9 the triangle count is already higher than r2-09's, because the 21 empty lots are dressed. Going from 9 to 30 projects adds about 1.5k triangles (a built plot costs a little more than the dressing it replaces) and no draw calls. A quarter adds one draw call per look.
  - Dev mode costs more triangles than r2-09 (all the stakes, strings and flowers are wire edges), still in fewer draw calls.
