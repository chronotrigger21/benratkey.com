# r3-06 Pop-up folder

**Concept:** r3-01's world with one change: a project opens a kraft folder whose inside cover holds a papercraft pop-up model of the project. The model rises off the cover as the folder opens and folds flat again as it closes, using r1-05's mechanic with real folds and shadows. The tabs (Story / Screenshots / How it's built / Notes) sit on the facing page. On a phone the folder opens upward, and the pop-up folds flat as you scroll into the content.

**Judge:**
- Does the rise read as paper popping up? Watch the cover swing and the cards stand, back row first. Then close it (× or Escape) and watch them fold back down.
- Is the pop-up small enough now? On desktop it shares the spread with the tabs. On a phone it's a band at the top that folds away as you scroll.
- The phone fold: does tying it to scroll feel natural, or would you rather it just stay up?
- The three models (Monoco's flag house, task board and inbox tray; Memex's library with its book stack; Mosswick's mushroom house and garden): do the stand-ins feel like the projects?

**Try:**
- Open Monoco, Memex or Mosswick from the Projects island (or a link below). Switch tabs: the URL follows.
- In Screenshots, tap a paper-clipped figure to enlarge it. ← → step through the figures, and Escape, ×, a tap on the backdrop or Back closes it.
- On a phone, scroll the sheet up: the pop-up folds flat. Scroll back and it stands again.
- Throw the paper/dev switch with the folder open: the model becomes a Night moss wireframe, still hinged.

**Pages:**
- Pop-up folders: `#/projects/monoco`, `#/projects/memex`, `#/projects/mosswick`
- Tabs: `#/projects/monoco/screenshots`, `#/projects/monoco/built`, `#/projects/memex/notes`, `#/projects/mosswick/built`
- Enlarged screenshot: `#/projects/mosswick/screenshots/2`
- "Page coming" cards: `#/projects/hard-17`, `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- The world: `#/`, `#/projects`, `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants:
  - `?mode=dev#/projects/monoco`
  - `?mode=dev#/projects/memex/screenshots/1`
  - `?debug#/projects`
  - `?tier=lite#/projects/mosswick`

**What changed from r3-01:**
- **Project pages:** Monoco, Memex and Mosswick use the new `popup` format (`js/pages/popup.js`, plus `js/popup/`). The other six projects, and any project added in `?debug`, show the "page coming" card. r2-06's folder (`folder.js`) is still registered but no project uses it.
- **The pop-up** is drawn by a second three.js renderer on its own fixed canvas over the page. It's a planometric view: the page plane maps 1:1 to the screen, so the WebGL cover lines up with the HTML folder pixel for pixel, and height rises up the screen.
  - Cards are hinged on folds parallel to the spine. Box pieces (the house, the book stack, the inbox tray, the mushroom stem) are parallel folds: front and back walls turn together and carry the top panel, so the linkage stays rigid.
  - Flat, the cards lie forward and face down. Back pieces start rising first, and each one comes to rest at an angle that clears the cards in front of it.
  - Shading uses the world's face ramp (light, mid and shadow tones from the same palette). Shadows are real shadow maps falling on the cover and on the ground card.
  - In dev mode it switches to Night moss fills with edge lines, and shadows are off.
- **Opening:** the closed cover (an HTML copy of the same canvas art) flies out of the landmark with r3-01's glide. WebGL then takes over, swings the cover open (desktop: about the spine; phone: up from the fold) and raises the model. The whole open takes 1.75 s and the close 1.1 s. Under reduced motion, or with no WebGL, it opens straight to standing.
- **Phone:** the folder stacks vertically. The sheets scroll under a 50 px top band, the tabs stick to the top, and the pop-up's stand is `min(the open timeline, the scroll)`. It's fully flat after 80% of the pop-up's height.
- **Fixing round 2's diorama:**
  - It's compact. On desktop it gets half the spread, about 590 × 680 px, and the model has a design size of 480 × 470.
  - Screenshots are paper-clipped placeholder figures (desktop and phone shapes, never real app data). Each opens in a lightbox with its own caption slot.
  - Every tab holds copy slots. Story has three plus the link (or "private, single user" for Monoco). Screenshots has an intro slot and four figures. How it's built has three slots and the Stack card. Notes has three dated-note slots and a "what you learned" slot.
- **Routes:**
  - `#/projects/<slug>/<tab>` and `#/projects/<slug>/screenshots/<n>`. Tab changes replace the URL. The lightbox pushes an entry, so Back closes it. Reloading a tab or a figure URL opens straight to it.
  - × and Escape close the page to `#/projects`. A tab URL's parent is `#/projects`, so Back leaves the page rather than walking back through the tabs.
- **Storage keys** are `r3-06:*`. `FORKING.md` is r3-01's, unchanged: it still describes the shared world, and nothing forks this folder.

**Shortcuts:**
- **The models are my stand-ins**, invented from each project's name and nature (a flag house and task board, a library, a mushroom house), not from anything Ben specified.
- **No pull-tabs or straps:** the cover angle (or, on a phone, the scroll) drives the pop-up directly. Box side walls are left open. In this view they're edge-on, so nothing shows, but a real pop-up would have them.
- **Cards fold through the desk while the cover closes.** A clip plane at the page surface hides anything below it, the way real paper would be squashed flat.
- **Labels I invented:** "POP-UP MODEL", "PROJECTS · FILE", "Fig. N", the `____-__-__` date stamps, the "OPEN" stamp, and the dev captions (`// monoco/popup.mesh · 8 cards · hinged`). They're labels, not copy, but check them.
- **On a phone, Monoco's flag stands in front of the printed caption.** It's physically right, but it hides part of the caption.
- **The closed cover on a phone covers only the top of the sheet,** briefly, while it flies in.
- **Tested only headless** (SwiftShader, which always drops to lite), so I couldn't watch the real-time motion. Mid-swing and mid-rise were checked by holding the timeline (`window.__popHold(t)`, `__popRelease()`).
  - Screenshots, all at both sizes: the three pages in paper and dev, mid-swing, mid-rise, mid-scroll on a phone, the closed HTML and WebGL covers (identical), the lightbox in paper and dev, lite, and reduced motion.
  - A Playwright click-through at both sizes:
    - tabs, a figure, ← →, Escape, and Back to the island, then forward
    - × and Escape closing the page
    - reload on `memex/notes` and on `mosswick/screenshots/4`
    - the lightbox × with no history behind it
    - the hero figure followed by Back
    - the paper/dev flip with the folder open
    - a placeholder project, and a bad tab (redirects to `#/`)
  - No console errors.

**Tech:**
- three.js r187 (vendored in `lib/`), as a second renderer: `js/popup/` holds `kit.js` (card outlines, faces, shaders, materials), `rig.js` (the fold kinematics), `models.js` (the three pop-ups), `art.js` (the cover's canvas art) and `stage.js` (scene, camera, cover, shadows).
- I chose three.js over CSS 3D for four reasons:
  - It reuses the world's primitives and palette ramp.
  - It gives real shadow maps and card thickness.
  - Dev mode's wireframe comes free from edge geometry.
  - The planometric camera keeps the page plane true, so the GL cover meets the HTML folder exactly.
- Lite tier: no antialias, DPR capped at 1.25, a 1024 shadow map.
- HTML and CSS for the folder's back, the tabs, the sheets and the lightbox (`pages.css`, the `.pf` section). No network requests.
