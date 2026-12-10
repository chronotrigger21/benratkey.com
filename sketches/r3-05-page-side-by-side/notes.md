# r3-05 Page: side by side

**Concept:** Ben's own sketch, built faithfully. Tapping Monoco, Memex or Mosswick brings up two things together: the project's diorama (a papercraft model of how it's built) and the kraft folder (its content). On desktop they sit side by side. On a phone the diorama floats above the folder. When you scroll into the folder, the diorama lifts, tilts back and flies off the top of the screen.

**Pages:**
- Project pages:
  - `#/projects/monoco`, `#/projects/memex`, `#/projects/mosswick`
  - Tab URLs: `#/projects/memex/screenshots`, `#/projects/monoco/built`, `#/projects/mosswick/notes`
- "Page coming" cards: `#/projects/hard-17`, `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- World:
  - `#/` overview
  - `#/projects`
  - `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants:
  - `?mode=dev#/projects/memex`
  - `?debug#/projects`
  - `?tier=lite#/projects/mosswick`

**Judge:**
- Do the model and the folder feel like one page? On desktop, is a model about a third of the width small enough? On a phone, does the fly-off feel physical?
- The three dioramas:
  - **Monoco:** r2-06's flag house, task board, inbox tray and calendar, plus a filing cabinet.
  - **Memex:** a domed library with a giant book stack, a shelf, a card catalogue, a film reel, a TV, an arcade cabinet and an activity heatmap mat.
  - **Mosswick:** the mushroom cottage, the 5 × 6 forage patch, the sorting table and crates, a fairy ring, a log and a lantern.
  Tap **Parts** to label them.
- Does the folder now feel full? There are four tabs (Story, Screenshots, How it's built, Notes), every one made of copy slots. Can you read the enlarged screenshots?

**Try:**
- On the Projects island, tap one of the three projects.
- Switch tabs by clicking them, or with ← → on a focused tab. The URL keeps the tab, so a reload lands on it.
- Tap a screenshot to enlarge it. Then use ← →, a swipe, or the arrows to move between them. Close it with ×, Escape, Back or a tap on the dark area: each closes only the screenshot.
- On desktop, hover the model and it tilts slightly toward the pointer.
- Leave the page with ×, Escape, Back, or (on desktop) a click on the bare desk.
- In dev mode the model is Night moss wireframe in a gridded viewport. Its tag reads `~/projects/<slug>/model` with real face and edge counts.

**What changed from r3-01:**
- The page format is new: `pages/combo.js` (styles at the end of `pages.css`).
- The models are new: `models.js` holds them as island definitions, and `modelgl.js` draws them.
  - The diorama is its own small three.js canvas, built with the world's pipeline and materials (gl.js helpers, now exported).
  - The card stock, baked shadows, live sunlight, lit windows at night, seasonal snow and Night moss come for free.
  - It renders on demand only. The float, tilt and fly-off are CSS transforms.
- `router.js` accepts an optional tab segment. Tab changes use replaceState, so Back still leaves the page in one step.
- The lightbox pushes one history entry of its own.
- `projects.js`:
  - The three projects use `page: 'combo'`.
  - The other six use the "page coming" card, and so do projects added in `?debug`.
  - The r3-01 folder (`folder.js`) is kept, unused.
- Storage keys are `r3-05:*`. FORKING.md was removed.

**Shortcuts:**
- **Invented labels to check:**
  - Model names: "the flag house", "the library", "the mushroom house"
  - Part names: Flag, Task board, Projects, Inbox, Today, Reading room, Books, Catalogue, Games, TV, Films, Heatmap, Cottage, Fairy ring, Sorting table, Forage patch
  - Field labels: "At a glance" (Status, Started, Lives at), "Changelog", "file no. NN" (the project's position in the list)
- **The models are my reading of each repo's structure,** and none of their details are real data. The heatmap's shades are random.
- **Screenshots are placeholder frames:** two phone frames and two desktop frames per project, each a neutral skeleton.
- **Snow:** it's winter in the live ambience, so the meadow tops carry patchy snow, on the island and on the models alike.
- **The page wash** tints the model in paper mode, in place of the world's colour grade, so the model isn't graded twice.
- **The desktop cover** swings open and then fades out, because the diorama sits where it would land.
- **The world under the page** is the landmark zoomed in, so behind the scrim it reads as flat ground.
- **Tested headless only** (SwiftShader):
  - A Playwright click-through on desktop and phone of: open, tabs and their URLs, enlarging a screenshot (with Escape and Back), Escape, Back and Forward, ×, a reload on a tab URL, a deep-link ×, Parts, the phone's fly-off at several scroll depths, and a "page coming" card.
  - Dev mode, reduced motion and the lightbox.
  - No console errors.

**Tech:** three.js r187 (WebGL 2, vendored in `lib/`). The world and the model each have their own canvas and share uniforms. The page is HTML/CSS, animated with transform and opacity only, with no live blur.
