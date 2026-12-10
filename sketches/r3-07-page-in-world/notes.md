# r3-07 Page in the world

**Concept:** A project page that never leaves the world. The camera glides down to the project's landmark, and the landmark unfolds in place into a bigger, more detailed diorama. It's lit by the live ambience and turns into Night moss wireframe in dev mode. The kraft folder slides in over the sea beside it: on desktop the diorama takes the left of the screen and the folder the right. On a phone the folder is a bottom sheet with the diorama above it. Leaving runs it all backwards. Forked from r3-01 (everything else is unchanged).

**Judge:**
- Does the unfold read as "the building grows into its page", or just as a model swapping in? Watch Monoco from `#/projects`, and try going straight from one project to another.
- Are the dioramas small enough now, and do they say "task manager", "library" and "mushroom game" at a glance?
- On a phone, is the peek height right? Can you see the whole diorama, and does the sheet feel natural to drag up and tap?
- Is the enlarged screenshot readable enough to replace a real screenshot page?

**Try:**
- Tap Monoco on the Projects island (or in the panel), then try each tab. Tap a paper-clipped screenshot to enlarge it, use ← → or swipe, and press Escape.
- On a phone, drag the sheet by its grip, or tap the peeked sheet to raise it. Dragging it well below the peek closes the page.
- Throw the switch while a page is open: the diorama and the folder both go under.

**Pages:**
- Project pages (diorama + folder):
  - `#/projects/monoco` (flag house, task board, inbox tray)
  - `#/projects/memex` (a library around its book stack)
  - `#/projects/mosswick` (the mushroom house and its garden)
- Folder tabs: `#/projects/memex/shots`, `#/projects/mosswick/built`, `#/projects/memex/notes`
- An enlarged screenshot: `#/projects/monoco/shots/2`, `#/projects/mosswick/shots/3`
- "Page coming" cards: `#/projects/hard-17`, `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- `#/` overview, `#/projects` the Projects island
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants:
  - `?mode=dev#/projects/monoco`
  - `?tier=lite#/projects/memex`
  - `?debug#/projects`

**What changed from r3-01:**
- **The project page:**
  - r3-01's full-screen folder (`pages/folder.js`) is gone. Its replacement is `pages/world.js`, the in-world folder plus a lightbox.
  - Monoco, Memex and Mosswick use it. The other six show r2-06's "page coming" card, and the panel tags each project "diorama + folder" or "page coming".
- **The dioramas** (`dioramas.js`) are ordinary island defs on a rounded kraft plinth, built by the same `buildIsland` and drawn with the world's paper, void and line shaders. `gl.js` patches those shaders with a `dioRise()` step:
  - Everything above the plinth lies flat, then stands up in a ring that spreads out from the landmark, with a small overshoot.
  - The whole model grows from landmark size to full size and fades in over the real landmark.
  - The rest of the world dims slightly behind it.
  - It rides the island's bob, rebuilds when the ambience rebakes, and is freed once the page closes.
- **The folder:** four tabs (Story, Screenshots, How it's built, Notes), each holding copy slots.
  - Story has an "At a glance" card (Started, Status, For) and the link or private line.
  - Screenshots shows four paper-clipped placeholder frames (desktop and phone shapes), each with a caption slot.
  - How it's built has the Stack card from `projects.js` and slots for a paragraph, a diagram and the hardest part.
  - On desktop the folder slides in from the right and its cover swings open. On a phone it rises as a sheet to the peek height. A tab or screenshot URL opens it at full height.
- **The lightbox:** it grows from the thumbnail (FLIP) and shrinks back into it, with prev/next, arrow keys, swipe, Escape and ×.
- **Routes:**
  - `/projects/<slug>/<tab>` and `/projects/<slug>/shots/<n>`. Tabs replace the history entry and the lightbox pushes one, so Back closes an enlarged screenshot but doesn't step through tabs.
  - Escape works one layer at a time: lightbox, then page.
  - Tab URLs on a "page coming" project fall back to the plain project URL.
- **Storage keys** are `r3-07:*`, and the bench scene is `r3-07-page-in-world`.

**Shortcuts:**
- **The diorama props are my invention:** the board, inbox tray, calendar and mailbox (Monoco), the bookcases, ladder, card catalogue and reading table (Memex), and the garden bed, fence, watering can and signpost (Mosswick). Swap freely.
- **Every screenshot is a neutral placeholder frame**, never a capture of the real apps.
- **The "At a glance" labels** (Started, Status, For) and the tab names are my guesses at structure, not copy.
- **Lite tier and reduced motion:**
  - Lite adds nothing per frame at rest: the loop still sleeps once the unfold and the glide finish.
  - Under reduced motion the camera jumps, the diorama fades in already standing, and the folder fades rather than slides.
- **On desktop the folder's cover swings open and then fades away** instead of staying hinged beside the folder: there's no room for it.
- **On a phone at full height the masthead slip hides,** so it doesn't poke out beside the folder tab. It returns at peek.
- **Tested only headless** (SwiftShader):
  - Screenshots of all three pages at both sizes, paper and dev, the phone sheet at peek and at full height, the lightbox, unfold frames held at 25%, 45% and 70%, reduced motion and `?debug`.
  - Playwright click-throughs on both sizes: tabs, the lightbox (open, arrows, Escape), the sheet (tap, grip, drag), Monoco to Memex and back, a reload on `#/projects/mosswick/shots/3`, Escape twice, the dev flip, and the "page coming" fallback. No console errors.
  - Dev mode at the full tier runs at 1–3 s a frame in SwiftShader (r3-01 does too), so the dev screenshots used `?tier=lite`. On a real GPU it should be fine, but that's untested.
- **Test hook:** `window.__dioHold(p)` pins every open diorama at unfold progress `p` (pass `null` to let it run on).

**Tech:**
- three.js r187 (WebGL 2, vendored in `lib/`). The dioramas reuse the world's shaders, patched by string replacement in `gl.js` (`DIO_*`). They're drawn after the world's paper pass with their own depth clears, so the peel and scan flips cover them for free.
- HTML/CSS for the folder, the sheet and the lightbox, animated with WAAPI. No network requests beyond `../_shared/bench/`.
- `FORKING.md` is still r3-01's map. In this copy, `pages/folder.js` is replaced by `pages/world.js`, and the dioramas live in `dioramas.js` and `main.js` (DIORAMAS section).
