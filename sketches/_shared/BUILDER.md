# Sketch builder conventions (round 1)

You are building **one** rough home-page sketch for Ben's personal site. First read:
- `/home/ben/projects/benratkey.com/CLAUDE.md` (rules, especially the copy-slot rule)
- `/home/ben/projects/benratkey.com/docs/brief.md` (taste profile and content inventory)
- `/home/ben/projects/benratkey.com/docs/sketch-round-1.md` (round goals and sketch rules)

## Folder

Everything for your sketch lives in `sketches/r1-NN-slug/` (the exact folder is in your brief). Touch nothing outside that folder.
- `index.html` is the entry point. Plain HTML/CSS/JS, ES modules OK. No build step, no npm, and no CDN or network requests: everything loads from your own folder.
- `notes.md` follows the template below.
- Copy shared assets **into your folder** so it stays self-contained:
  - `sketches/_shared/tokens.css` → `tokens.css` (palettes, `--font`, `.copy-slot` style, motion easing). Use these colors; you may add shades.
  - `sketches/_shared/fonts/*.woff2` → `fonts/` (Space Grotesk variable, 300–700). tokens.css expects them at `fonts/`.
  - Only if you need real 3D: `sketches/_shared/three-0.187.0/three.module.js` and `three.core.js` → `lib/`, plus any addon you actually import from `_shared/three-0.187.0/addons/...` (keep its relative path under `lib/addons/` and check its imports resolve). Use an import map: `{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}`. three.js is **r187**. Prefer SVG/CSS/Canvas 2D when they do the job; use three.js only when the concept truly needs real 3D.
  - Other libraries: avoid. If one is essential, vendor a pinned exact version into `lib/` and record the version in notes.md.

## Content rules (non-negotiable)

- **Never write prose in Ben's voice.** Anywhere real copy goes (a bio, an intro, a project blurb, a post excerpt), put a copy slot: `<div class="copy-slot">One line: who you are</div>`. Keep prompts short and sparse. Taglines, subtitles and mottos under the site name count as copy too: use a slot, don't invent one. Labels, navigation words, project names, post titles and dates are fine to fill in.
- Use the **real** project names and post titles from brief.md (no lorem ipsum). Projects: Memex, Hard 17, Mosswick, Monoco, Lumiere, Flight award tracker, Personal AI agent, Time Travel, Unciv controller support. Site sections: Projects, Writing ("What Hath God Wrought"), Guestbook, About, Contact, Friends, Colophon.
- Links can go to `#` or show a placeholder panel: this is the home page only. But every place the concept says is reachable must be reachable and visibly respond.

## Quality bar

- **Rough is fine, broken is not.** About an hour of work. Spend effort on the concept's core feeling, not on edge polish.
- Must work on a **phone** (Ben uses a Pixel: touch, ~412×915 CSS px, no hover) and on **desktop**. Add `<meta name="viewport" content="width=device-width, initial-scale=1">`. Panning and zooming must work with touch (pointer events; `touch-action: none` on the canvas or map you pan).
- **Respect `prefers-reduced-motion`:** no ambient loops, and camera moves become instant or short fades. The sketch must still make sense.
- Motion is slow and physical: ambient float, slow sky shift, camera glide with easing, tactile press. Nothing frantic.
- Taste: Space Grotesk for everything (Archivo Expanded, Krona One and Dela Gothic One are liked as display faces but are not vendored: skip them). Avoid didone, blackletter, jewel tones, pure monochrome, pixel art, clay, watercolor, pea-green LCD and amber phosphor.
- Make it feel original and crafted, not like a template. Small delightful details count.

## Check your work

The always-on tailnet gallery server serves `sketches/` at `http://100.121.146.27:8472/` (do not start another one). Screenshot both sizes and look at them:

```
. ~/.local/share/ms-playwright/env.sh && node /home/ben/projects/benratkey.com/tools/shot.mjs http://100.121.146.27:8472/r1-NN-slug/ /tmp/claude-1000/-home-ben-projects-benratkey-com/6fd3c025-3aaf-5338-977a-5ed14bdcbfe3/scratchpad/r1-NN/shot --wait 3000
```

Other builders run at the same time: keep **all** your scratch files (screenshots, test scripts) inside your own `scratchpad/r1-NN/` subfolder, create it first, and never touch anything else in the scratchpad.

It prints console errors, failed requests and page errors; fix them all. Then view `...-desktop.png` and `...-phone.png` with the Read tool. WebGL runs via SwiftShader there (slow but correct). To test an interaction (a click, a toggle), write a small throwaway Playwright script in the scratchpad modeled on `tools/shot.mjs`. Delete your scratch PNGs when done. Don't leave any process running.

## notes.md template

```
# r1-NN Title

**Concept:** two lines.

**Judge:** what Ben should look at and decide (2–4 bullets).

**Try:** how to interact (tap, drag, keys).

**Shortcuts:** what's faked, rough or missing. Say so if the sketch is deliberately high-friction.

**Tech:** plain / Canvas / SVG / three.js r187, any vendored libs with versions.
```

## Report back

Reply in under 120 words: the folder, what you built, anything broken or faked, and anything you're unsure Ben will like.

---

# Round 2 additions

Round 2 builds **fuller prototypes**, not rough home pages. Everything above still applies, with these changes. Where they conflict, this section wins.

**Read first, in addition to the files above:** `/home/ben/projects/benratkey.com/docs/sketch-round-2.md` (the approved plan), `docs/sketch-round-1-results.md` (Ben's verdicts) and the `notes.md` of every round 1 sketch your brief names. Your brief is the final word on your prototype.

- **Folder:** `sketches/r2-NN-slug/` (exact name in your brief). Touch nothing outside it. You may read any round 1 folder and copy code from it into yours, but **never edit a round 1 folder.**
- **Several pages, all working.** A prototype can have several pages or views (separate HTML files, or routes in one page). Links between them work, the browser back button works, and each view has its own URL that survives a reload (hash or query routes are fine). Only things outside the prototype (other parts of the site, RSS) may be placeholders, and they must visibly respond (a toast or a panel).
- **Time:** spend what the prototype needs, roughly 2–3 hours of agent work. Still prefer a working whole over polished corners.
- **Display fonts:** `sketches/_shared/fonts-display/` now holds Archivo (variable, with a width axis: Archivo Expanded is `font-stretch: 125%`), Krona One and Dela Gothic One. Copy the folder into yours as `fonts-display/` and link its `display.css`. Use them only where your brief says.
- **Ambience:** where your brief asks for it, reuse r1-13's model (season, hour and a daily weather seed) by copying the code you need from `sketches/r1-13-ambience-showcase/js/`, plus a small debug control to scrub the time of day.
- **Placeholders that aren't copy:** invented dates, word counts and counts of things are fine when the brief allows them, but list them under **Shortcuts** in your notes.

**Check your work** with this session's scratchpad (not the round 1 path above):

```
. ~/.local/share/ms-playwright/env.sh && node /home/ben/projects/benratkey.com/tools/shot.mjs http://100.121.146.27:8472/r2-NN-slug/ /tmp/claude-1000/-home-ben-projects-benratkey-com/986b7765-d667-58af-9a87-22ec551171e7/scratchpad/r2-NN/shot --wait 3000
```

Keep all scratch files inside your own `scratchpad/r2-NN/` subfolder. Screenshot **every** view of your prototype at both sizes, not just the first, and click through its navigation with a small Playwright script (including the back button and a reload on a deep URL).

**notes.md:** same template, titled `# r2-NN Title`. Add a line `**Pages:**` listing each view and its URL, so the gallery can link to them.

**Report back** in under 150 words.

---

# Round 3 additions

Round 3 **combines round 2's winners**. Everything above still applies (round 1 rules and the round 2 additions); where they conflict, this section wins.

**Read first, in addition to the files above:** `/home/ben/projects/benratkey.com/docs/sketch-round-3.md` (the approved plan), `docs/sketch-round-2-results.md` (Ben's verdicts, **including his verbatim review at the bottom**: read it whole), `docs/perf-spike.md` (the WebGL rules), and the `notes.md` of every earlier folder your brief names. Your brief is the final word on your prototype.

- **Folder:** `sketches/r3-NN-slug/` (exact name in your brief). Touch nothing outside it. You may read any earlier folder and copy from it, but **never edit an earlier folder** (round 1, round 2, or another round 3 folder).
- **Forking:** when your brief says you fork a folder, start with a full copy of it (`cp -r sketches/<source>/. sketches/r3-NN-slug/`), then delete what you don't need (old `growth/` screenshots, stale notes) and rewrite `notes.md` from scratch for your prototype. Say in the notes what you changed from the source.
- **Everything round 2 required still holds:** several working pages, routes in the URL that survive a reload, a working back button. **World prototypes** also keep paper/dev mode (every visit opens in paper; the mode lasts for the tab; `?mode=dev`), the **lite tier** (auto, `?tier=lite|full`, and under `prefers-reduced-motion`), `?debug` (frame meter and debug panel) and `?bench`; the blog (r3-02) needs none of those but keeps `?debug` for its masthead toggle. Phone (Pixel, ~412×915, touch) and desktop.
- **Copy:** Ben writes every word. Every tab of a project folder, every project blurb, telegram, excerpt and post body is a copy slot. Labels, navigation words, project names and post titles are fine.
- **Screenshots of Ben's apps are placeholders, never captures of his real app data.** Draw a neutral placeholder card (a labelled frame, simple shapes) instead.
- **Mainland variants (r3-03, r3-04)** share these rules: Ben's 9 real projects, then generic ones for testing; debug **Fill to 12 / 18 / 24 / 30** plus **New seed**; `growth/` screenshots at 9, 18 and 30, desktop and phone, saved in your folder; the other islands keep clear of the mainland as it grows; every project stays findable and tappable, and labels never collide. No circle, no symmetry, no roads splitting the island into thirds, no visible chronology. An empty plot should feel intentional and charming, as in r2-12.
- **Project page variants (r3-05, r3-06, r3-07)** share these rules: real pages for **Monoco, Memex and Mosswick**; other projects can keep a "page coming" card. Fix the round 2 diorama's problems: smaller, screenshots readable (tap to enlarge), and copy slots in every folder tab. Back and reload work on every page.
- **Headless WebGL is slow** (SwiftShader). Give world screenshots `--wait 15000`.

**Check your work** with this session's scratchpad (not the round 1 or round 2 paths above):

```
. ~/.local/share/ms-playwright/env.sh && node /home/ben/projects/benratkey.com/tools/shot.mjs http://100.121.146.27:8472/r3-NN-slug/ /tmp/claude-1000/-home-ben-projects-benratkey-com/ebce3700-ab39-5af1-b3d2-b3b5b4e4fcac/scratchpad/r3-NN/shot --wait 15000
```

Keep all scratch files inside your own `scratchpad/r3-NN/` subfolder. Screenshot **every** view at both sizes, and click through the navigation with a small Playwright script (back button, reload on a deep URL, the paper/dev flip). Delete scratch PNGs when done; leave no process running.

**notes.md:** same template, titled `# r3-NN Title`, with `**Pages:**` listing each view and its URL (backticked relative URLs, as in round 2, so the gallery can link them).

**Report back** in under 150 words.

# Build phase: pop-up concepts

From build step 3 on, `sketches/r*` folders are frozen. Pop-up concepts are the one kind of sketch still being made (decision 8 of `docs/build-plan.md`): three per project per round, rated ★/✓/✗ by Ben, every one kept.

- **Folder:** `sketches/popups/<project>/<nn-name>/`, where `<project>` is the project's slug (its file in `content/projects/`) and `nn` continues that project's numbering (`00-r3-06-*` is the r3-06 stand-in, the starting point, not a concept). Two files:
  - `model.js`: `export default function model(k) { ... }` returning `{ ...k.ground(stock, seed, glued), pieces: [...] }`. **No imports:** everything comes in through `k`, the kit in `site/world/popup/parts.js` (outlines, cards, `flat`, `boxParts`, `ground`, the card stocks). Read `parts.js`, `rig.js` (how flats and parallel-fold boxes move) and the three `00-*` models first.
  - `notes.md`, titled `# <project>/<nn-name> · Title`, with **Concept**, **Judge**, **Try** and **Shortcuts** as in round 3. Say what the picture is meant to capture and which of Ben's notes it answers.
- **Touch nothing outside your folder.** Never edit another concept, and never edit the kit (`site/world/popup/`) from a concept brief: if the kit can't do something you need, say so in your report. The kit only ever grows, so old concepts keep rendering.
- **The kit's limits** (from r3-06): cards hinge on folds parallel to the spine; box pieces are parallel folds (front and back walls turn together and carry the top panel); the design size is 480 × 470 (x = 0 is the cover's middle, y = 0 its bottom edge, z is height off the card); colours are the world's card stocks, so dev mode's Night moss wireframe comes free. Back pieces rise first; give each flat a `y` so the rows read front to back.
- **It must work on a phone:** the phone's cover is cropped to 480 × 420, and the cards fold flat as you scroll. Check the tallest card lying flat still fits.
- **Content:** a pop-up is a picture, not a screenshot. No real app data, no text beyond short labels (a sign, a book's spine), and never prose in Ben's voice.
- **See it:** `npm run workbench` checks every concept, lists it in `sketches/popups/concepts.json` and rebuilds the workbench. Then open `http://100.121.146.27:8472/popups/workbench/?c=<project>/<nn-name>` (add `&t=0.5` for half open, `&dev=1` for dev mode). The frames are the site's real pop-up folder page at 1280 × 800 and 412 × 915.
- **Check your work:** screenshot the workbench open (`t=1`), half open (`t=0.5`) and in dev mode, and look at both frames. Keep scratch files in the scratchpad path your brief gives you, under `popups/<project>-<nn>/`; delete scratch PNGs when done; leave no process running.
- **Report back** in under 150 words.
