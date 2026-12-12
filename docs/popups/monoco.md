# Monoco: Ben's notes for its pop-up

Ben's notes for the Monoco pop-up design loop (step 1 of the loop, `docs/build-plan.md` "Projects and pop-ups"), 2026-12-12, verbatim. Notes for Claude, never site copy.

> Re: Monoco - This was my first substantial project I tackled with the help of Claude Code. From the start, it was intended as a single-user task and project management solution that was custom-built in every way to my own specific needs. It began as essentially a todo list app with some UI/UX choices and filtering capabilities specific to what I wanted. Then I continued iteratively developing it over the months, with help from increasingly capable Claude models and newer versions of Claude Code. Feel free to look through the repo to get an idea of the feature set and the history. It gradually gained more and more features and enhancements, tuned in every way for precisely my own personal use cases. Now, I use it daily (close to hourly) as the single source of truth and central dashboard for running essentially everything in my life. It also has an MCP server, so I have multiple AI agents which are hooked in to Monoco to help me manage tasks and projects and stay on top of things. Monoco has pretty distinct, consistent theming of gold/yellow on black. To me, Monoco means customized personal solutions that meet my needs rather than one-size-fits all software, independence, autonomy, self-hosting, customizability, flexibility, growth and evolution, reliable trustworthy source of truth, organizational hub for everything in my life, peace, sanity, confidence, competence, executive function

## What Claude took from the repo

- 317 commits from 2026-02-03 ("Initial commit: Monoco MVP") to December: a burst in February and March, a quiet spring and summer, then steady growth again from September.
- What it grew: tasks with due dates, subtasks, notes and a dated log; Today / Tomorrow / All lists; recurring tasks; projects with sections and notes; an inbox; a journal of every change with undo; a guide for AI agents; calendar sync; a remote MCP server with its own OAuth, and two agents (Claude and Muse) whose changes are attributed and undoable.
- The look: gold `#c9a84c` on near-black `#1a1917`, cream text, project colours as glowing dots. The icon: a gold geometric emblem of mirrored triangles in a glowing frame, with gold specks around it.

## Round 1 (2026-12-12)

The kit gained three stocks for this loop (`site/world/palette.js`): `onyx` (the app's black), `gold` (its gold) and `goldLight` (gold that glows like the lamps). Add-only, so nothing earlier changes.

Three concepts, `sketches/popups/monoco/01-*` to `03-*`, each a different reading of the notes:

1. **The control room** (`01-the-control-room`): the hub. A gold-on-black room run from one place: a wall board of today's tasks, a console, and the AI agents carrying cards in.
2. **The lighthouse** (`02-the-lighthouse`): independence and a light you can trust. A keeper's island at night, its own light, its own garden, its own boat.
3. **The bonsai** (`03-the-bonsai`): customization and growth. One tree shaped by hand over months, gold leaf on black lacquer, with the stages of its growth in a row in front.

## Ben's verdict on round 1 (2026-12-12, verbatim)

> monoco/01-the-control-room The control room: ? - This is a strong concept, but I just love the look and feel of the lighthouse so much that I have to choose that design direction over the control room.
> monoco/02-the-lighthouse The lighthouse: ★ - Absolutely love this. It conveys important things about Monoco in a subtle way, and it's a truly beautiful pop-up display. This is the design to go with. Just a few relatively minor refinements and clean-up: moon overlaps with the gold arch at the top, moving the moon down slightly would solve this. twinkle star on the upper right edge also overlaps the gold arch, moving it just a bit to the right would fix. The lampposts by the dock don't read clearly; they disappear into the darkness. Overall there is a lot of the black/onyx, which is fitting to allow the lighthouse to "shine", but it does make the whole display appear a little flat and monotone. Can we experiment with adding more color(s) without overdoing it? Not looking for a rainbow or an explosion of colors, just a little more variety to ensure the pop-up elements read clearly to the viewer and contrast sufficiently against the dark backdrop. There are some gold dots above the building's chimney that could be chimney smoke or could be stars; let's clarify this one way or the other. Move boat slightly so the top of the mast and its pennant do not intersect with the shoreline; adjust placement of wave/water ripples as needed to accomodate.
> monoco/03-the-bonsai The bonsai: ✗ - This is a lovely concept, however: It conveys the highly-customized and gradually-built nature of Monoco but not the other concepts. Strike this one.

## Round 2 (2026-12-12)

The lighthouse, refined. Both concepts take every clean-up (the moon, the arch star, the lamps, the chimney: made smoke, the boat and its waves) and try more colour two ways, so Ben can pick a direction or a mix. The colours sit in one `PAL` list at the top of each model. The kit gained two stocks: `harbor` (a deep blue-green sea) and `night` (a night-blue sky).

1. **Warm accents** (`04-the-lighthouse-2`): the black sky and land stay; a blue-green sea with cream foam, an oxblood roof, a green door, flower boxes, an olive lawn, moss, an oxblood hull.
2. **Night blue** (`05-the-lighthouse-3`): a night-blue sky, olive land, a whitewashed cottage with a charcoal roof and an oxblood door, grey smoke.

## Ben's verdict on round 2 (2026-12-12, verbatim)

> monoco/04-the-lighthouse-2 The lighthouse, warm accents: ✗
> monoco/05-the-lighthouse-3 The lighthouse, night blue: ★ - Let's take this variant to the finish line, with a few last refinements. Use the deep night blue color for the water as well as the sky. Check the position of the waves to ensure they are spaced appropriately and not cramped or overlapping. Slightly adjust the position of the windows on the lighthouse tower so they line up better with the lighthouse stripes. Check the position of stars to ensure all star types are distributed evenly and not clustered too closely.

## Round 3 (2026-12-12)

One concept, `06-the-lighthouse-4`: 05 with the night-blue sea, waves on an even staggered layout, the tower's windows inside its black bands, and the stars placed by best candidate per kind, kept off the parts of the sky the tower and the beam cover.

## Approved (2026-12-12)

> You got it perfect. This is the final version of the Monoco project's pop-up display. Let's lock it in and proceed.

06, the lighthouse in night blue, is Monoco's pop-up: `site/world/popup/models/monoco.js` (copied from `sketches/popups/monoco/06-the-lighthouse-4/model.js`), named by `popup: monoco` in `content/projects/monoco.yaml`. It reached staging with this commit. The concept folders stay as they are. The palette stocks it uses (`onyx`, `gold`, `goldLight`, `night`; `harbor` was 04's and 05's sea) stay in `site/world/palette.js`.
