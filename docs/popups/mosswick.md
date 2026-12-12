# Mosswick: Ben's notes for its pop-up

Ben's notes for the Mosswick pop-up design loop (step 1 of the loop, `docs/build-plan.md` "Projects and pop-ups"), 2026-12-11, verbatim. Notes for Claude, never site copy.

> Re: Mosswick pop-up display: this one is more straightforward than either Memex or Monoco, because it's less abstract/symbolic/representational. Mosswick is a simple cozy no-pressure browser game about foraging for mushrooms and then returning to your cottage in the woods to sort them. I'd actually recommend looking at the repo yourself, and maybe opening Mosswick in a mobile browser and playing it for a few minutes to get a feel for the vibe. It's just a game, and the pop-up display should essentially reflect the theming/content of the game.

## Round 1 (2026-12-11)

Claude read the repo (`docs/DESIGN.md`) and played the game on a Pixel 7 profile (home, the map, Sunny Glade's forage grid, the sorting table, the almanac) before drawing. The kit gained seven stocks for this loop, taken from the game's autumn palette (`site/world/palette.js`): `loam` (its dark soil brown, used here for the ink outlines), `pumpkin`, `mustard`, `rust`, `peach`, `apricot` and `sienna`. Add-only, so nothing earlier changes.

Three concepts, `sketches/popups/mosswick/01-*` to `03-*`, one for each part of Ben's line ("foraging for mushrooms and then returning to your cottage in the woods to sort them"):

1. **The forest floor** (`01-the-forest-floor`): foraging. Sunny Glade as the game draws it, with the forage grid laid on the ground (some tiles turned over to show what grew there), rows of the game's mushrooms (the Sleepy Sunbonnet among them), the basket and a snail.
2. **The walk home** (`02-the-walk-home`): returning. The cottage in its clearing at dusk, with the round window lit, a mossy roof with fly agarics, the lantern, a stepping-stone path past mushroom patches, the full basket, Hoot on the gate post and Hazel by the path.
3. **The sorting table** (`03-the-sorting-table`): sorting. The cottage inside: the round window, the neighbours' keepsakes, bunting, and the table with three containers sorted by cap colour, the almanac, the rug and sleepy cat, the basket and the mushroom lamp.

## Ben's verdict on round 1 (2026-12-11, verbatim)

> mosswick/01-the-forest-floor The forest floor: ✗
> mosswick/02-the-walk-home The walk home: ★ - This is already nearly perfect. We will go with this design. Minor refinements: add 2-3 additional trees. place them slightly closer to the front to increase the sense of depth in the pop-up display. Give me two more prototypes to choose from, and I'll lock in one of them as the final design.
> mosswick/03-the-sorting-table 03-the-sorting-table: ✗

## Round 2 (2026-12-11)

Two prototypes of 02, each with three more trees nearer the front. Everything else is 02 unchanged.

4. **The walk home, with firs** (`04-the-walk-home-firs`): a tall fir and a young one in the front-left corner, and a fir in front of the owl's fence. The palette stays as it is.
5. **The walk home, with autumn trees** (`05-the-walk-home-autumn`): two of the game's round autumn trees (pumpkin, rust and mustard crowns) at the front left and front right, and a third birch rising behind the owl's fence. Warmer.

## Ben's verdict on round 2 (2026-12-11, verbatim)

> mosswick/04-the-walk-home-firs The walk home, with firs: ★ - We'll go with the firs. Let's lock this in; confirmed as the final design for the Mosswick pop-up display.
> mosswick/05-the-walk-home-autumn The walk home, with autumn trees: ✗

## Approved (2026-12-11)

04, the walk home with firs, is Mosswick's pop-up: `site/world/popup/models/mosswick.js` (copied from `sketches/popups/mosswick/04-the-walk-home-firs/model.js`), named by `popup: mosswick` in `content/projects/mosswick.yaml`. It reached staging with this commit. The concept folders stay as they are. The palette stocks added in round 1 (`loam`, `pumpkin`, `mustard`, `rust`, `peach`, `apricot`, `sienna`) stay in `site/world/palette.js`; the final model uses `loam`, `pumpkin`, `mustard`, `rust`, `peach`, `apricot` and `sienna`.
