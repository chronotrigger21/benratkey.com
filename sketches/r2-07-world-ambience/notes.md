# r2-07 World + ambience

**Concept:** r2-06's WebGL world with r1-13's live ambience built in. The time of day, the day's weather and the season shift the light gently, in paper mode and in dev mode. The site stays the same parchment, kraft and moss world (or the same dark wireframe), with a different mood each visit.

**Judge:**
- **Is the variance too subtle or too strong?** Look at the presets in the scrubber (or the links below) on your phone. The most likely to be too strong are winter dawn and golden hour, where the sea turns sage and olive, and snow. The whole grade has one strength knob (`AMB.strength` in `js/ambience.js`, now 0.9), so "a bit less everywhere" is a one-number change.
- **Does dev mode's weather work?** Rain falls as short columns of glyphs (`| : 1 0 /`), snow as slow `* + ×`, and fog becomes a density field: dots at the grid intersections, sized by a drifting noise field, with the wire edges fading into it. The hour moves the floor's tone, the grid's colour and the wire's temperature: cool and dim at night, amber at golden hour.
- Night: do the lit windows, the lamp halos and the stronger lighthouse beam carry it? By day the windows are unlit glass and the halos almost disappear.
- The sun swings across the scene: shadows fall right in the morning and left in the afternoon, short at a summer noon and long in winter, and the side walls brighten on the sun's side. Is that noticeable enough to be worth it?
- Is the almanac line under your name ("Golden hour · winter", or in dev "amb 16:21 · sun 4° · clear · winter") a nice detail or clutter?

**Try:**
- Without parameters it follows your real local time and the day's weather. Today (9 Dec) that means winter: sunrise around 07:12, sunset around 16:48, and a low sun all day.
- Open `?debug` (or `?debug#/projects`) for the ambience scrubber in the debug panel:
  - an hour slider (0–24, the real clock hour)
  - weather and season selects ("live" follows the date)
  - presets: Dawn, Noon, Golden hour, Rain, Night, Fog, Snow
  - **24 h**: a 40-second sweep through the day
  - **Live**: back to the real clock
  - The header shows the current look.
- Changes ease in over about a second. With reduced motion they apply instantly.
- Shareable URLs (debug panel optional):
  - `?amb=dawn|noon|golden|rain|night|fog|snow`
  - or any of `?hour=17.5&weather=clear|overcast|rain|fog|snow&season=spring|summer|autumn|winter`
- Everything from r2-06 still works: islands, the four project pages, ×, Esc and back, the switch or **`**, `?mode=dev`, `?tier=lite|full` and `?bench`.

**Pages:**
- `#/` overview
- `#/projects` the Projects island and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- The scrubber: `?debug#/` (or `?debug#/projects`)
- Presets:
  - Paper: `?amb=dawn`, `?amb=golden`, `?amb=rain`, `?amb=night`, `?amb=fog`, `?amb=snow`
  - Dev: `?mode=dev&amb=night`, `?mode=dev&amb=rain`, `?mode=dev&amb=fog`

**What changes, and how:**
- **Model** (`js/ambience.js`, ported from r1-13):
  - the state: hour, overcast, rain, fog, snow, season
  - r1-13's sky and tint keyframes, now in "solar hours", so dawn and golden hour fall at the right clock time in each season (the sun times and noon height for each season are set for about 40° N)
  - **Weather changes during the day:** fog burns off by late morning and returns at night. Rain and snow fall in a 3–8 hour window seeded by the date, with overcast either side. Snow lies on the ground once it has started.
  - The day's weather comes from r1-13's date seed: clear 50 %, overcast 20 %, rain 15 %, fog 15 %. In winter, 60 % of the rain days turn to snow.
- **Paper:**
  - a colour grade (multiply)
  - the sea keeps its own hue but takes some of the sky's colour
  - side faces relit toward the live sun direction
  - shadow strength and softness (softness is a mip bias on the baked shadow textures, no blur)
  - a haze in fog
  - windows and lamp glass: unlit by day, lit from dusk; lamp halos and the beam scale with them
  - the season nudges the foliage: fresher in spring, deeper in summer, patchy ochre in autumn, faded in winter
  - snow settles on the tops in patches
  - rain as pale slanted slivers, snow as small paper flakes, fog as 7 torn paper strips drifting across the world
- **Dev:** the floor's tone, the grid's colour and strength, the wire's tint, and the glow's colour and strength, plus the glyph rain and snow and the fog density field.
- **Chrome and pages:**
  - `--parchment` warms a little in the evening.
  - The slip, the chart, the panel and the page cards cast shadows that swing with the sun.
  - Full-screen pages get a faint multiply wash: warm paper at night, a touch grey under cloud.

**Shortcuts:**
- **The shadow direction moves in hourly buckets, not continuously.** A new direction means redrawing the baked shadow textures (no geometry). In live mode that waits until nobody is looking: a full-screen page open, the tab hidden, or 20 minutes passed. It can still pop once. While scrubbing, the shadows rebake up to about 3 times a second. Strength and softness move smoothly.
- **The relighting is approximate:** a ratio on the baked colours, not real lighting. Tops never change with direction, only with the overall grade.
- **The world has no sky**, so dawn and dusk read through the sea, the grade and the lights. There are no stars, moon or sun discs.
- **Seasons switch at month boundaries** (northern hemisphere) and don't blend. Sun times and noon heights are rough guesses for about 40° N.
- **The Hard 17 booklet (an iframe) only gets the wash**, not its own tint. The small cards (the Monoco diorama card and "Page coming") take the warmer `--parchment` and the swinging shadow, but no wash. The wash appears only once a page covers the world, so it can jump slightly when the page starts closing.
- **`?bench` runs with the rain preset** (the busiest look), so runs compare with each other but not exactly with r2-06's.
- **Lite tier and reduced motion:** the weather freezes in place at lower opacity (static rain, flakes and fog strips). The colour grade, lights and shadows still follow the clock.
- **Tested only headless** (SwiftShader, so the timings mean nothing). The real cost to check on the Pixel and the iPhones is the precipitation draw (90–260 small quads) and the fog strips' overdraw.

**Tech:**
- Forked from r2-06; everything listed in its notes still applies. three.js r187 (WebGL 2, vendored in `lib/`). Storage keys are renamed `r2-07:`.
- New modules:
  - `js/ambience.js`: the model. Pure data with no DOM; it produces a "look".
  - `js/ambctl.js`: the controller, covering:
    - the live clock and day's weather, or the scrubber's or URL's choice
    - easing: the look is flattened into ~53 numbers and eased together
    - writing uniforms, clear colours, the weather draws and CSS variables
    - shadow-bucket rebakes
- Per-frame cost:
  - **Live mode:** the target is recomputed every 5 s and settles in about a second, so almost every frame does nothing. In the lite tier the frame loop still sleeps at rest.
  - **While a change eases in:** about 40 uniform floats per frame.
  - **Weather:** at most 2 extra draws (one instanced precipitation draw and one 7-quad fog-strip mesh). Positions come from `uTime` in the vertex shader, with no per-frame JavaScript. Precipitation is drawn in screen space, and the fog strips in world space.
  - No post-processing pass and no blur anywhere.
- Changed files:
  - `shaders.js`: an `AMB` uniform chunk plus edits to the paper, sea, water, blob, card, glow, beam, line and floor shaders, and new `WX_*` and `BAND_*` shaders
  - `build.js`: a per-vertex normal (`aNrm`), "light" faces (anim 3), and `islandShadows()` split out
  - `gl.js`: the new uniforms, mipmapped shadow textures, `rebakeShadows()`, `bakeWaterShadows()`, the weather meshes and a glyph atlas
  - `iso.js`: `setShadow()`
  - `debug.js`: the scrubber
  - `main.js`: a few hooks, all marked r2-07
