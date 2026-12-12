# Hard 17: Ben's notes for its pop-up

Ben's notes for the Hard 17 pop-up design loop (step 1 of the loop, `docs/build-plan.md` "Projects and pop-ups"), 2026-12-11, verbatim. Notes for Claude, never site copy.

> For Hard 17, take a look at the repo firsthand to understand the project for yourself. It's a web app for training blackjack basic strategy using spaced repetition to study challenging hands. No betting, no full blackjack gameplay, just drilling basic strategy for memorization. Like Mosswick, I expect the pop-up display to be relatively straightforward for this one because there isn't anything too abstract about it. Here's a messy brain-dump of associations, ideas, words, concepts to draw from: blackjack table, green felt, deck of cards, memorization, basic strategy chart, practice, casino, poker chips.

## Round 1 (2026-12-11)

Claude read the repo (`CLAUDE.md`, the strategy chart, the client's components and colours) and ran the client locally against a mocked API with demo data (the drill, a wrong answer's feedback, the progress screens) before drawing. The kit gained eight stocks for this loop, from the app's own colours (`site/world/palette.js`): `felt`, `feltDark` (its #0d2818 shell), `ivory` (card white), `navy` (the card back), `scarlet`, and the action buttons `cobalt` (hit), `emerald` (double) and `violet` (split); stand uses the existing `pumpkin`. Add-only, so nothing earlier changes.

Three concepts, `sketches/popups/hard-17/01-*` to `03-*`:

1. **The table** (`01-the-table`): the casino. A blackjack table from the player's seat, with the betting spots left empty, the dealer's ace against the player's hard 17, a strategy card at the corner, and the H17 sign on the card room's wall.
2. **The chart** (`02-the-chart`): the knowledge. The app's whole chart (all 280 hands) as a board, the cell for hard 17 against an ace ringed in gold, the drill dealing that hand in front, and the five answers as chips, the right one stepped forward.
3. **The card file** (`03-the-card-file`): the memorising. A desk at night with a card file sorted by the app's four statuses, the due hand pulled out as a flash card, the chart, progress and a spaced-out calendar on the wall, and the phone on the drill.

## Ben's verdict on round 1 (2026-12-12, verbatim)

> hard-17/01-the-table The table: ★ - I want to go with this concept, but stripped down and simplified considerably to just its core elements: remove the strategy chart, remove the patterned oxblood carpet, remove the warm sconces, move the hanging lamps a bit farther apart, center "H17" more precisely in its frame, remove everything from the tabletop except the four playing cards, make all four cards 2-3x larger, ensure the bottoms of the cards do not intersect with the top of the green felt table.
> hard-17/02-the-chart The chart: ✗
> hard-17/03-the-card-file The card file: ✗

## Round 2 (2026-12-12)

One concept, `04-the-table-2`: 01 with every change Ben listed. The table is the ground itself (a custom ground: the felt's top is `groundZ`, so the cards stand on it), the carpet, sconces, strategy card and everything else on the tabletop are gone, the lamps hang further apart (±138, from ±86), and the H17 letters are centred in the frame by their measured bounds. The cards are a little over twice 01's size: much larger, and either the player's cards hide the dealer's or they fold past the page's front edge when the folder closes.

## Ben's verdict on round 2 (2026-12-12, verbatim)

> hard-17/04-the-table-2 The table, stripped down: ★ - Excellent work. Only one final adjustment: shift the "H17" frame downward just a tiny bit so that it doesn't bump against the thin gold trim bordering the dark backdrop. With that change, we should have the final version of this pop-up display.

## Round 3 and approval (2026-12-12)

One concept, `05-the-table-3`: 04 with the sign 8 units lower, its frame now clear of the trim. Ben said that change would make it final, so it went straight in: 05 is Hard 17's pop-up, `site/world/popup/models/hard-17.js` (copied from `sketches/popups/hard-17/05-the-table-3/model.js`), named by `popup: hard-17` in `content/projects/hard-17.yaml`. It reached staging with this commit. The concept folders stay as they are. Of the round 1 stocks, the final model uses `felt`, `feltDark`, `ivory`, `navy`, `scarlet` and `emerald`; `cobalt` and `violet` were for 02's and 03's charts, and stay in `site/world/palette.js` with the rest.
