# r3-01 World

**Concept:** Round 2's winners combined into one world. It has r2-06's archipelago, r2-07's live light and weather, r2-08's console inside dev mode, r2-10's peel as the only transition and r2-11's Night moss as the only dev palette. Every project opens r2-06's kraft folder as a placeholder. Every later world prototype forks this one (see `FORKING.md`).

**Judge:**
- Do the pieces sit together as one place? Check the peel in a golden or rainy light, Night moss under weather, and the moss glyph rain.
- Is `flip scan` (a console egg) a fun find, or should scan stay out?

**Try:**
- Throw the switch (or press `` ` ``) to peel under. In dev mode press `~` or `/`, or tap **>_ console**, then try:
  - `help` and `ls -a`
  - `ambience golden`, then `ambience live`
  - `flip`, `flip scan`, `flip peel`
  - `pet pepper`, `cat .garter-snake`, `stats`
- Konami (↑↑↓↓←→←→BA) works in either mode. On a phone, tap the compass rose.

**Pages:**
- `#/` overview
- `#/projects` the Projects island and its panel
- Project folders: `#/projects/memex`, `#/projects/monoco`, `#/projects/mosswick`, `#/projects/hard-17`, `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants:
  - `?mode=dev#/projects`
  - `?mode=dev&console`
  - `?debug#/projects`
  - `?tier=lite`
  - `?amb=golden`, `?amb=rain`, `?amb=night`, `?amb=fog`, `?amb=snow`

**What changed from the sources:**
- **r2-06 (the base):**
  - The Manual (`pages/hard-17/`), the Mosswick sheet, the Monoco diorama and the "Page coming" cards are gone. All 9 projects open the folder.
  - The diorama's WebGL code and shaders were deleted. `placeholder.js` stays registered, unused, for the page forks.
  - The folder is now generic. Every divider holds copy slots, and a Stack card appears only where `projects.js` has one.
- **r2-07:** the whole model is unchanged. Its dev-mode look (ground, grid, wire tint, lamp glow, fog) and the glyph rain were re-tuned from r2-07's own dev palette into Night moss. Its scrubber sits in the merged `?debug` panel.
- **r2-08:**
  - r2-08's stand-in ambience (six flat presets and a CSS rain layer) is gone. `ambience` now drives r2-07's model: the presets dawn, noon, golden, rain, night, fog and snow, plus `live` (`auto` still works). The readout shows both the paper words and the dev numbers.
  - New hidden command `flip` (listed in `ls -a` as `.flip`).
- **r2-10:**
  - The peel is the default. The chooser is only in `?debug` (with the speed slider and a Flip button).
  - `flip scan` / `flip wave` change the transition for the rest of the tab (sessionStorage) and never touch the URL. `?flip=scan` is still read, as a hidden test hook.
- **r2-11:** Night moss is fixed. The switcher and the other three palettes are gone.
- **Storage keys** are `r3-01:*`. History, hits and the tier start fresh.

**Shortcuts:**
- **Inherited and still open:**
  - the guessed growth order and labels to check (r2-06)
  - the hourly shadow buckets, the lack of a sky, and the 40° N sun (r2-07)
  - Pepper's and the cats' colours, and my console one-liners (r2-08)
  - the peel's screen-space flap (r2-10)
  - Night moss's weakest contrast is small red text (r2-11)
- **Interactions found while merging:**
  - The console closes when you surface and reopens after a page it opened.
  - Rain and snow fall over a mid-flip scan on both sides of the line: paper rain on the paper side, moss glyphs on the dev side.
  - Eggs (Pepper, the cats) take the ambience tint but aren't relit by the sun direction.
- **Lite tier and reduced motion:**
  - Weather freezes in place, there is no glow, and the frame loop stops once still. Everything in the scene is static.
  - Under reduced motion every flip style is the 320 ms crossfade.
- **The panel still tags every project "kraft folder"**, so the forks can show their own formats.
- **The `?debug` panel is tall on a phone:** it scrolls inside itself and covers part of the bottom sheet. That's debug only.
- **Swatches in `ambience` are fixed chips**, one colour per preset, not sampled from the live look.
- **Tested only headless** (SwiftShader, which always drops to lite).
  - Screenshots at both sizes of: the overview, Projects, a folder, dev, the console, a held scan flip, `?debug`, lite and reduced motion.
  - A Playwright click-through of: back and forward, reload on `#/projects/memex`, `?mode=dev`, `?debug` with Add and Reset, and `?tier=lite`.
  - No console errors.

**Tech:**
- three.js r187 (WebGL 2, vendored in `lib/`) for the world. HTML/CSS for the pages, the console and the chrome. No network requests beyond `../_shared/bench/`.
- `FORKING.md` is the map for forkers: the Projects island builder, routes and page formats, the camera glide, the folder, and how mode, tier and ambience reach new geometry.
