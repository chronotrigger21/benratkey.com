# r2-11 Wireframe palette variant

**Concept:** r2-06's world, with three new palettes for dev mode (the wireframe world underneath) next to the original. Each palette restyles the whole dev layer together: ground and grid, edges and glow, the hidden-line face fill, selection and hover, the flip's ignite and wavefront ring, labels, the inspector and the dev chrome. Paper mode is unchanged.

**Judge:**
- **Please rank the four palettes**, best first, and say what you'd steal from the losers:
  1. **Blueprint** (the default here): drafting ink with a faint 8-unit drafting grid, cream linework, a "redline" red accent for selection and lamps, pale blueprint-blue hover, and very little glow. Technical drawings under the paper.
  2. **Console**: from "console grey and purple". A lifted charcoal-violet ground (charcoal rather than black), lavender rims, warm console-grey props and hover, a red accent. It sits next to the molded-plastic switch plate.
  3. **Night moss**: the original's family, but greener and warmer. Forest black, sage, cream, a lamp-orange accent, and a stronger glow tinted toward lamplight.
  4. **Original**: r2-06's palette, unchanged, for reference.
- Compare them **landed on Projects** as well as at the overview. Selection turns the island the accent colour, so Blueprint and Console look more alike there than at the overview.
- Watch a **flip** in each palette. The edges ignite white-hot, then cool into the palette's colours.
- Is Blueprint's navy ink too blue? I kept it desaturated so it doesn't read as a jewel tone.

**Try:**
- Open `?mode=dev` to go straight under, or flip the switch (or press **`**).
- Switch palettes with `?palette=blueprint|console|moss|original` (`night-moss` works too), or with the **dev palette** buttons in the `?debug` panel. The switch is instant, even mid-flip or with a page open.
- The choice lasts for the tab (sessionStorage `r2-11:palette`), like the mode, so reloads and deep links keep it.
- Everything else works as in r2-06: tap Projects, open the four project pages, ×/Escape/back, `?debug` add/remove, `?bench`, `?tier=lite|full`.

**Pages:**
- `#/` overview
- `#/projects` the Projects island and its panel
- Project pages: `#/projects/hard-17` (the manual), `#/projects/mosswick` (the sheet), `#/projects/monoco` (the diorama), `#/projects/memex` (the folder)
- "Page coming" cards: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Palettes in dev mode:
  - `?mode=dev&palette=blueprint#/projects`
  - `?mode=dev&palette=console#/projects`
  - `?mode=dev&palette=moss#/projects`
  - `?mode=dev&palette=original#/projects`
- Switcher: `?mode=dev&debug#/`

**Shortcuts:**
- Everything in r2-06's Shortcuts still applies: guessed growth order, invented labels, placeholder screenshots and the booklet in an iframe.
- **The Hard 17 booklet has no dev variant** (it didn't in r2-06 either), so it looks the same in every palette.
- **Not palette-aware:** the debug panel and the frame meter (harness chrome), the paper-mode switch plate (it's molded plastic in every mode, but its lit LED and "Under" engraving follow the accent), and the world dim behind the Monoco diorama (plain black).
- **Contrast** (WCAG ratio on each panel ground): primary text 12:1 or more; secondary text 6.4:1 (Console) to 9.4:1 (Night moss); the red accents only just pass AA (4.5:1 on Blueprint, 4.8:1 on Console), so small red text is the weakest spot.
- **Tested only headless** (SwiftShader). Its timing is slow, so the mid-flip screenshots catch the ring, not the ignite. Check the ignite on a real device.

**Tech:**
- Forked from r2-06; three.js r187 (WebGL 2, vendored in `lib/`). r2-06's module map still holds. Storage keys are renamed `r2-11:mode`, `r2-11:tier`, `r2-11:extra-projects` and `r2-11:palette`.
- **`js/devpal.js`** holds the four palettes' WebGL colours (roles are listed at the top of the file), `initialPalette()` and `applyPalette(name, U)`. Applying a palette writes shared uniforms (`U.uP*` in `gl.js`) and sets `html[data-pal]`. Nothing rebuilds and nothing runs per frame.
- **Shaders** (`shaders.js`) read every dev colour from those uniforms: the floor (plus an optional fine drafting grid that fades out when it gets too dense), the void fill, edges by class (the baked per-edge `iCol` is no longer read), selection, hover, blink, ignite, glow strength and tint, lamp halos, the beam and the wavefront ring. The clear colour comes from the palette too.
- **CSS:** every dev colour in `style.css` and `pages.css` is now a variable (`--void*`, `--w-*-rgb` triplets for alphas, `--w-led`, `--w-eng`, `--w-scan`, `--w-tex`). Each palette is one `html[data-pal="…"]` block in `style.css`. `index.html` sets `data-pal` before first paint.
