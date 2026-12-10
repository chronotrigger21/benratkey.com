# r2-14 Mainland: growth rings

**Concept:** Projects is the mainland, and it grows like a tree: one round landmass in concentric bands. The three oldest projects sit on a raised heart around a square; each later ring is a terrace step lower, toward the coast. A new project adds a crescent of new land along the coast (its sector of the current outer ring), tapering into the old coastline until its neighbours arrive. When a ring is full, the next one begins. Rings hold 3, 6, 9 and 12 projects, so today's 9 is exactly two full rings, 18 is three and 30 is four. Forked from r2-09; everything else is unchanged.

**Judge:** compare it with r2-09 (arms) and the other shape variants: r2-12 surveyed plots, r2-13 spiral and r2-15 terraced hill. Look at `growth/` first, then try it in `?debug`.
- **How new projects show up.** Each one is a crescent of land on the coast, not a new arm. Within a ring, new crescents go in threes (front, then 120° either side), so a half-built ring is a three-lobed or six-lobed island that rounds out as it fills (`growth/desktop-12.png`, `-24.png`). Is that better than a headland? Or is it too easy to miss, compared with r2-09's very visible arms?
- **Room for 30+.** At 30 the mainland is about 1.75 times as wide as at 9, still round, and every sign can be read on desktop. The other islands move straight out to make room. The 31st project starts a fifth ring the same way. Does it feel too big at 30, or about right?
- **The look today, at 9.** A round island the size of r2-09's core, with a raised heart and one ring of six wedges. Does the even, round shape beat r2-09's starburst, or is it too tidy?
- **Is time legible?** The terrace steps, the ring roads and the small ring markers on the walls (`II · 4–9`) are the record of time, and every sign carries its number. The newest project gets a red **newest** tab. Because rings fill in threes, numbers aren't in clockwise order around a ring. Is that OK? (A clockwise fill would make the order readable but the island lopsided mid-ring.)

**Try:**
- Tap Projects (chart, island or label), then a district: its sign, landmark or ground. On desktop you can tap a district straight from the overview.
- `?debug#/projects`: type a name and press **Add**: a crescent slides out from the coast and folds up (`&slow=6` slows it down). **Fill to 12 / 18 / 24 / 30** jumps there (adding "New N" workshops, or removing the newest). **Remove last** and **Reset** also work.
- On a phone with many projects, landing on Projects shows the signs as number chips only; the panel's list is numbered too. Zoom in (pinch) for the names.
- Flip the switch or press **`**: dev mode wires the whole mainland, ring markers included.
- Everything from r2-09 still works: the four page formats, ×/Escape/back, reloads on deep links, `?mode=dev`, `?tier=lite|full`, `?bench`.

**Pages:**
- `#/` overview
- `#/projects` the mainland and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards, which glide to the district close up: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants: `?mode=dev#/projects`, `?debug#/projects`, `?debug&slow=6#/projects`
- Growth screenshots (overview, then landed on Projects):
  - `growth/desktop-9.png`, `growth/desktop-18.png`, `growth/desktop-30.png`
  - `growth/phone-9.png`, `growth/phone-18.png`, `growth/phone-30.png`
  - `growth/desktop-12.png`, `growth/desktop-24.png` (half-built rings)
  - `growth/desktop-30-projects.png`, `growth/phone-30-projects.png` (landed; the phone shows number chips)

**Shortcuts:**
- **The order is r2-06's guess:** Flight award tracker, Personal AI agent and Monoco are on the heart, then Lumiere, Hard 17, Memex, Time Travel, Mosswick and Unciv in ring II. Fix the order in `js/projects.js` and the map follows.
- **Ring markers show project numbers, not years.** I don't know Ben's start dates, so a marker reads `III · 10–18`. With real dates these could become years (`2025–26`).
- **Fields, jetties, benches and the raised terraces are invented decoration,** seeded from each project's name. A jetty is buried when the next ring grows over it.
- **A neighbour's taper snaps away.** When a crescent is added next to an existing one, the older one loses its tapered tip at once (the two now meet edge to edge), so for a moment there's a notch of sea until the new one folds up.
- **The fold-up draws the new crescent's foam and sea shadow from the start** (as in r2-09). Fill and Reset rebuild without any animation.
- **Ring sizes are fixed** (coasts at 120, 220, 304 and 382 units; rings past 30 add 80 each), so the heart never grows, and the island only grows at its coast.
- **Phone:** the outer rings stretch up the screen (an ellipse in the world), so at 30 the mainland is roughly as tall as wide on a phone. Landed at 30 it sits below the sign zoom, hence the number chips.
- **Headless only:** SwiftShader. The real phones are the test.

**Tech:**
- three.js r187 (WebGL 2), as r2-09. What changed:
  - `js/grow.js` was rewritten (`growMainland`): a polar frame `P(r, s)`, the heart, one sector district per later project (`district()`), the ring fill order (`ringOrder()`: triads, spread out), the whole coast as one outline, and the ring markers.
  - `js/geometry.js` passes the new fields through (`foam`, `casts`, zone covers, `ringTags`) and gives other islands a wider berth.
  - `js/build.js`: the heart draws the whole mainland's foam and sea shadow (districts draw none, so seams never double up), and `casts` bakes the inner ring's wall shadow onto each sector's meadow.
  - `js/main.js`: tap zones ordered by ring (the land inside covers a zone's inner edge), ring markers, numbered signs and the newest tab, number chips, and a no-animation rebuild for Fill.
  - `js/projects.js` `fillTo(n)`, `js/debug.js` the Fill row, `style.css` the r2-14 block at the end.
- Storage keys are `r2-14:`.
- The mainland is 1 heart island plus 1 island per ring district, all in group `projects`, one merged mesh per district per look (each folds on its own). Per frame it's O(islands).
- `renderer.info`, headless, for the frame as rendered (paper mode, desktop unless noted):

| View | 9 projects (calls / tris) | 30 projects (calls / tris) |
|---|---|---|
| Overview, desktop | 23 / 12.2k | 44 / 27.5k |
| Overview, phone | 23 / 12.2k | 44 / 27.5k |
| `#/projects`, desktop | 17 / 11.0k | 43 / 27.4k |
| `#/projects`, phone | 21 / 11.3k | 43 / 27.3k |
| `#/projects` in dev mode, desktop | 27 / 23.9k | 79 / 62.5k |

  - For comparison, r2-09 at 9: 24 / 10.4k on the overview.
  - Islands: 17 at 9, 26 at 18, 38 at 30 (the heart, one per ring project, and the other islands; the limit is 64).
  - Paper triangles: 11.6k at 9, 18.9k at 18, 26.9k at 30. Each ring project costs about 1 draw call per look and about 700 paper triangles.
  - Shadow and water textures: 12.8 MB at 9, 20 MB at 30.
  - Fills don't animate; a single Add folds one district, at one matrix per mesh per frame.
