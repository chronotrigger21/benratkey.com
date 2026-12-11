# Memex: Ben's notes for its pop-up

Ben's notes for the Memex pop-up design loop (step 1 of the loop, `docs/build-plan.md` "Projects and pop-ups"), 2026-12-11, verbatim. Notes for Claude, never site copy.

> Memex is a solution to a problem I've had for a long time: tracking reading lists, to-watch lists, to-play lists, ratings, and consumption activity across all different kinds of media in one unified place. Check out the public landing page memex.benratkey.com. There are apps for tracking what books you read, and apps for rating movies you watch, and apps for organizing your video game library, but I wanted it all in one place. It hanldes books, TV, movies, and video games. I use it every day, building up history, analytics, and insights on my interests and consumption patterns. I track the books I want to read, what I want to watch, the games I'm interested in. It has extensive filtering abilities, as well as the ability to auto-populate details and cover art for new items via online databases. The name "memex" of course comes from the conceptual analog hyperlinked information machine. To me, Memex means information, archival, library, organization, techno-optimism, analog computing, classical futurism.

## What Claude took from the landing page (memex.benratkey.com)

- The pitch: "Track the books, movies, TV and games in your life. Check in once a day and Memex builds your history, streaks and stats."
- Its sections: every check-in adds up; a library that keeps itself up to date; ask Claude about your own history; cover art, found for you; eight accent colors.
- The app icon: a glowing green rounded square with a double strand twisting across a set of parallel ruled lines.

## Round 1 (2026-12-11)

Three concepts, `sketches/popups/memex/01-*` to `03-*`, each a different reading of the notes:

1. **The machine**: Vannevar Bush's memex desk itself, as a 1945 illustration might draw it.
2. **The place**: a world's-fair pavilion for all four media, classical columns and a streamlined dome.
3. **The system**: the card catalogue and its trails, the organizing and the analytics.

## Round 1 results (2026-12-11)

Ben's verdict, verbatim:

> One of these three is the best, but I think there may be some ideas to pull together from each concept as we refine further.
>
> memex/01-the-desk The desk: ? - I like the look and feel of the room/setting for this display, but the contents are difficult to parse/understand unless one is already familiar with the Vannevar Bush story. I'd like the symbols for books, TV, film, and games to be more prominent.
>
> memex/02-the-pavilion The pavilion: ? - I like the colonnaded rotunda building in the background; I can imagine that it houses a grand library or sprawling archival record hall. The "world's fair" theming (monorail, kiosks, pennants, pool, fountain) strays too far into conceptual space from what the Memex app actually is.
>
> memex/03-the-catalogue The catalogue: ✓ - this is the best of the three, but not quite perfect. I like the catalogue cabinet. I really love the four classical plinths holding up the four symbols of media types, though I wish these were even more prominent and closer to the foreground. The double strand + lines symbol takes up too much space without communicating anything meaningful; it's just a logo. The green rug (?) under the scene looks sort of like a putting green.

Summary:
- **Base: 03, the catalogue.** Keep the catalogue cabinet and the four plinths.
- **The four media are the heroes:** bigger, and on plinths moved to the front.
- **Drop:** the icon sign (just a logo), the green floor (a putting green), the Bush desk (needs the story to read), the world's-fair trappings (monorail, kiosks, pennants, pool, fountain).
- **Worth borrowing:** the desk's room (its look and feel) and the pavilion's colonnaded rotunda, read as a grand library or archive hall.

## Round 2 (2026-12-11): refining the catalogue

Two refinements of 03, which differ in where the catalogue stands. Both put the four plinths across the front at a larger size, each banded in its medium's drawer colour, and both drop the icon sign and the green floor.

4. **The reading room** (`04-the-reading-room`): 03 moved into 01's study. Floorboards and an oxblood rug, the arched window with its sunrise, bookshelves where the reel cabinets were. The cabinet in the middle, the gauge and the easel to either side of it.
5. **The archive hall** (`05-the-archive-hall`): 03 in front of 02's rotunda, now the library itself, on a stone floor. Shelves of records between its columns, no sunburst or world's fair.

## Round 2 results (2026-12-11)

Ben's verdict, verbatim (his round 1 lines repeated above them are left out):

> Good progress. We're close to the final version of the Memex pop-up display.
>
> memex/04-the-reading-room The reading room: ★ - This is the winner, with a few final refinements: keep rectangular rug with white stripe, but try making it green/moss instead of oxblood. Bring the four media forward/down so they stand apart from the catalogue cabinet, and make the plinths just slightly taller. Cut the globe and the gauge, and move the lamp to the left side where the gauge is now.
>
> memex/05-the-archive-hall The archive hall: ? - I prefer the reading room. But I do wonder if maybe the classical domed rotunda archival library could make an app on the Projects island as the building/structure that represents Memex? not 100% certain, but something to consider

Summary:
- **Winner: 04, the reading room.**
- **Final refinements:** a moss rug (keep the rectangle and the stripe); the media forward, apart from the cabinet, on slightly taller plinths; no globe or gauge; the lamp on the left.
- **An idea to consider later (Ben isn't sure):** 05's domed rotunda as Memex's building on the Projects island (the mainland), in place of its current landmark.

## Round 3 (2026-12-11): the final refinements

6. **The reading room, refined** (`06-the-reading-room-2`): 04 with the refinements above. The film and the TV were already as far forward as they can go (a piece's full height has to fit in front of its hinge when the folder closes), so the gap comes from moving the cabinet back and making it shallower, with the book and the controller coming forward.

## Approved (2026-12-11)

> I'm happy with this as the final version of the Memex pop-up display! Excellent work. Let's lock it in and proceed.

06, the reading room refined, is Memex's pop-up: `site/world/popup/models/memex.js` (copied from `sketches/popups/memex/06-the-reading-room-2/model.js`), named by `popup: memex` in `content/projects/memex.yaml`. It reached staging with this commit. The concept folders stay as they are.

Still open: the rotunda as Memex's building on the mainland (Round 2 results above), Ben's call later.
