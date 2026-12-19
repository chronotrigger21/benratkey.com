# The pop-up study

**Concept:** The study as a pop-up, the way the projects open: a kraft folder flies out of the cottage, its cover swings over, and the study folds up off the page piece by piece, back to front (the walls, the shelves and the fire, the sill, the desk, the chair, the armchair, a plant), each card on a crease along its front edge, with a little overshoot as it lands. Then the pop-up book's tricks, which the project pop-ups don't use:
- **lift-the-flaps:** the blind over the window lifts like an awning, the note against the monitor falls open on the desk, the fire screen folds down onto the hearth. Under each, a paper slip with a part of the bio. One flap at a time (their slips would cover each other); the window's own tap lifts the blind first.
- **a pull-tab** at the page's edge: pull it and Big Boy creeps along a slot cut in the floor toward you (the way the tab goes), tail going; let go and he slides back. (A tap gives it a little tug.)
- **a volvelle** on the facing page: a paper wheel with the four seasons under a cover with a window cut in it. Turn it and the room changes season: the mantel's touches and the fire.

**Judge:**
- The fold-up: does it feel like the projects' pop-ups (same family), and like paper?
- The bio split across the flaps (who you are under the blind, what you do in the note, off the clock behind the fire screen), with the name and one line on the facing page. Does hunting for the words make it a game, or hide them?
- Tags carry names only, as in 03.
- Claude as a postcard on the mantel.
- The volvelle: fun, or a gimmick? It overrides the live season (the panel's Season row sets the world's).

**Try:** Tap the About island, then "Open the folder" at the cottage door (or the cottage). Lift the blind, the note and the fire screen (tap a slip to fold its flap back). Drag the "Pull" tab. Turn the wheel. Tap the clock, the fire, the window, the books, the mushroom, Claude's postcard, the computer (the console), the lamp, the handheld, the pets; tap the floor near Big Boy. Stay on the facing page a while and Bramble comes to sit on it. The panel can fold the study down and up again. `?in` opens it straight away.

**Shortcuts:** Drawn with the same 2D painter as the other concepts, not the project pop-ups' WebGL kit (`site/world/popup/`): the kit's pieces are flats and boxes standing on one page, and this study is a whole room of furniture, so it folds the room's own pieces instead. If Ben picks it, the real one could be built with the kit (it would need hinged pieces that face two ways, the walls). The folder is HTML; no tabs or sheets, the facing page is the bio.

**Tech:** The world with the About island taken over through `window.__world`; `popup.js` cuts the study into pieces with creases (`pieces`, `fold`, `angleAt`), the flaps (`blind`, `note`, `screen`) and the ground card with Big Boy's slot; `concept.js` drives the opening and the flaps through the room's `dyn` meshes, and the room's new `adjust` hook takes the volvelle's season.
