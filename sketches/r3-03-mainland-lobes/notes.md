# r3-03 Mainland: lobes

**Concept:** r3-01's world with a new Projects mainland. It starts as an irregular island of 12 plots (the 9 real projects plus 3 empty ones). Whenever fewer than 3 plots are empty, a seeded **lobe** of 5 to 7 new plots grows somewhere on the coast: a peninsula, a broad bulge, or a hooked arm that closes a cove. New land rises out of the sea, and existing plots never move.

**Judge:**
- **Start with `growth/`:** `desktop-09/18/30.png` and `phone-09/18/30.png` (seed 7), then `seed42-desktop-09/18/30.png` for a second seed. Does it read as one believable island that grew, rather than a blob or a circle? Is it too lumpy or not lumpy enough?
- The empty plots (staked out with string, allotments, a hay meadow, an orchard, a wildflower meadow, one crane on site). Do they feel intentional?
- Labels: at 30 projects some fold into pins (see Shortcuts). Is that calm, or do you want every name visible?
- Watch a lobe arrive: `?debug#/projects`, Fill to 12, then Add one project at a time. Is the rise gentle enough?

**Try:**
- Land on Projects. Tap a building or its label to open its folder. Tap an empty plot for a small note about it. On a phone, tap a pin.
- `?debug`: **Fill to 12 / 18 / 24 / 30**, **New seed** (a fresh island for the same projects; the seed shows next to it), Add, Remove last, Reset.
- Zoom in and labels unfold out of their pins. Drag or zoom and they re-place once you stop.

**Pages:**
- `#/` overview
- `#/projects` the Projects island and its panel
- Project folders: `#/projects/memex`, `#/projects/monoco`, `#/projects/mosswick`, `#/projects/hard-17`, `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Growth:
  - `?n=18#/projects`, `?n=30#/projects` (start the tab with that many projects)
  - `?seed=42&n=30#/projects`, `?seed=1234#/projects`
  - `?debug#/projects`
- Variants:
  - `?mode=dev#/projects`
  - `?mode=dev&console`
  - `?tier=lite`
  - `?amb=night#/projects`

**What changed from r3-01:**
- **`grow.js` rewritten.** The mainland is a field on a fixed grid: seeded ellipses and capsules joined by a smooth union, plus a little noise on the coast. Beach, sheet and meadow are level sets of that field, so a lobe merges with no seam and the cliffs run continuously. Coast outlines are simplified between fixed anchor points, so old coast stays put when land is added.
- **Growth rules:**
  - Lobes attach where the coast is convex and near the centre. Lobes prefer the screen's long axis: across on desktop, up and down on a phone.
  - A lobe is rejected if it would leave a lagoon, a pinched tier or a thin crack of sea.
  - Projects pick an empty plot by a hash of their name, not by date. Nothing is numbered and the oldest isn't in the middle.
  - Footpaths join plots to near neighbours. Jetties sit at some lobe tips.
- **Labels (`declutter()` in `main.js`):**
  - Each label tries a few spots: above its landmark, then beside it or a step higher on a short leader line. It avoids other labels, the islands' names, the cards, the panel and the screen edge. If no spot is free, it folds into a small paper pin that opens on hover.
  - Real projects claim space first.
  - Labels re-place only when a zoom or drag settles, never every frame.
- **Rise and build:** new land carries a rise weight, and the shaders lower it under the sea and lift it over about 2.6 s. A single newly added project's pad pops up out of the meadow. Both are instant under reduced motion.
- **The rest:**
  - **The other islands keep clear on screen.** Each island group slides straight out from the mainland, nearest first. It stops once its footprint (the hull of its tiers, raised by its props) and its name box are at least 20 units clear of everything already placed. That means the real lobed coast (at sea level and at meadow height), the PROJECTS name, and the islands placed before it. Name boxes are sized in pixels at a typical overview zoom (0.5 on desktop, 0.36 on a phone).
  - While you're landed somewhere, an island name that a card or the panel half covers fades out until you leave.
  - Desktop framing avoids the left cards when the island would reach under them.
  - The boat sails an offset of the coast.
  - The panel and `ls projects` list projects A–Z ("N projects · N empty plots · A–Z").
  - Storage keys are `r3-03:*`.
- `FORKING.md` was dropped. It's still in `r3-01-world/`.

**Shortcuts:**
- **Phone and desktop grow different lobes** after the first island, because growth follows the screen's long axis. Same seed, different shape per device.
- **On a phone, most labels are pins at the landed zoom.** The island is small above the bottom sheet. Zoom in or use the list.
- **Growing cold to 30 projects takes about 1 to 2 s** of main-thread work in headless Chrome, once per seed and tab (it's cached). It's slower again at 40 or more. New seed at 30 pauses briefly.
- **During the rise:**
  - Foam rings and the shoal outline show before the land has fully risen.
  - Dev-mode tufts and dots don't animate; they just appear.
  - Props on new land (a crane, a sapling) can poke out of the sea at the very start.
- **Labels are stale mid-glide** for a moment (they re-place when the camera stops).
- **Inherited from r3-01:** the debug panel covers part of the island on desktop, and the console card covers the top of the world.
- **Tested headless** (SwiftShader, lite tier):
  - Screenshots of every view at both sizes, plus reduced motion and `?bench`.
  - A Playwright click-through of: the chart, a panel row and back, an empty plot tap, a built plot tap, a pin tap on a phone, Fill 18 and 30, Add (the rise and build animations run), New seed (the URL keeps it through a reload), Reset, the dev flip and back, and reload on `#/projects/unciv`.
  - Mid-rise frames checked. No console errors.

**Tech:** three.js r187 (WebGL 2, vendored in `lib/`). The mainland is grown in `js/grow.js` (field, marching squares, Douglas–Peucker, earcut). Rise and build displacement happen in the vertex shaders (`js/shaders.js`). HTML/CSS for labels, pages and chrome. No network requests.
