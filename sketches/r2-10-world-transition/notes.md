# r2-10 Transition variant

**Concept:** r2-06's world with three paper-to-dev transitions to compare in place. **Peel** (the default) lifts the whole paper map off from the switch's corner like a sticker, showing its back as it curls and the wireframe world underneath. **Scan** is a quick, crisp line that converts the world as it passes. **Wavefront** is r1-03's ellipse, a little faster.

**Judge:**
- **Which style feels most like "lifting the paper to see the digital world underneath"?** Flip each one a few times, both ways (going under and surfacing), on the phone as well as the desktop.
- **Speed and busyness.** Is each one too long, too short or too busy? Use the `?debug` speed slider to find the speed that feels right, and tell me the number.
  - Peel: 1.25 s going under, 1.1 s laying back down.
  - Scan: 0.8 s for the line, plus 0.24 s for the trail to cool.
  - Wavefront: about 2.0 s, down from r2-06's 2.45 s.
- **Peel details.** The back of the sheet is plain card with a faint isometric grid printed on it (a hint of the world below). Does that read as paper, or does it want to be blank, or kraft brown?
- **Throwing the switch back mid-flip.** It now rewinds smoothly in every style, instead of jumping. Does that feel physical?

**Try:**
- Flip the switch (tap, or drag the lever) or press **`**, from any route.
- Change style with `?flip=peel`, `?flip=scan` or `?flip=wavefront`. The choice lasts until the tab closes.
- `?debug` adds a **Transition** row with the three styles, a **speed** slider (0.25–2×, 1× is the default timing, kept for the tab) and a **Flip** button. The rest of r2-06's debug panel is unchanged.
- Throw the switch twice in quick succession to see the rewind.
- Everything else is as in r2-06: open a project page, change mode inside it, `?mode=dev`, `?bench`, `?tier=lite|full`.

**Pages:** (all as in r2-06; add `?flip=<style>` to any of them, e.g. `?flip=scan#/projects`)
- `#/` overview
- `#/projects` the Projects island and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Styles: `?flip=peel`, `?flip=scan`, `?flip=wavefront`, and `?debug&flip=peel` for the picker
- Variants: `?mode=dev#/projects`, `?debug#/projects`, and `pages/hard-17/index.html` (the booklet on its own)

**Shortcuts:**
- **The peel is a screen-space effect.** The whole screen is one sheet that peels away from the top-right corner (the switch's) towards the opposite corner. The islands don't curl with it: the paper is cut cleanly at the fold, and the curling flap shows only the sheet's back. When you look straight down, you would only ever see the back of a peeled sticker anyway. The UI cards (header, chart, compass, switch) stay on top and change style as the fold reaches them.
- **The flap's shadow is a hard offset**, in the papercraft style of the labels' shadows, not a blur.
- **Scan always runs top to bottom going under** (the way the switch throws) and bottom to top surfacing.
- **Wavefront timing:** r2-06's timeline unchanged, played 1.2× faster (sweep 1.35 → 1.13 s; everything 2.45 → 2.04 s). Speed 0.83× in `?debug` gives r2-06's timing back.
- **Rewinding mid-flip (fixed for all three).** Throwing the switch back now plays the same transition backwards, from wherever it was, instead of restarting it (r2-06 jumped). The playback speed eases through zero over about 0.1 s, so it never snaps. The labels and the chrome follow the same timeline, so they rewind too.
- **Labels now follow the transition frame by frame** (r2-06 used CSS delays). Under the peel, the paper labels hide while the flap lies over them.
- **Reduced motion:** all three styles become r2-06's short crossfade.
- **Lite tier:** the peel drops its shadow pass, the scan line's glow band is narrower, and the wavefront is r2-06's lite. Each style keeps its character.
- From r2-06, unchanged: the growth order, the dates and labels to check, placeholder screenshots, the symbolic Monoco diorama, the booklet's iframe, the "Page coming" cards, and the Writing toast. See `../r2-06-world-base/notes.md`.
- **Tested only headless** (SwiftShader). It captured frozen frames of each style (via `window.__flipHold(p)`), not real-time motion, so the speed calls need a real phone.

**Tech:**
- three.js r187 (WebGL 2, vendored in `lib/`), forked from r2-06. Only the transition changed.
- **`js/flip.js`** holds the three styles. Each one is a pure function of a timeline p (0..1): `start` fixes the geometry, `apply(p)` sets a few uniforms, `side(x, y)` says whether a screen point shows paper, dev or the peel's flap, and `cover` drives the page background.
- **`main.js`** plays the timeline (`setMode`, `stepFlip`). It runs it forwards, or backwards to rewind, with eased playback velocity. It also syncs the labels (O(labels) per frame), the chrome blips, and the panel's CRT flick from `side()`.
- **`shaders.js`:**
  - A shared `uStyle`, plus a straight front for the peel and the scan (`uFront`: origin and direction; `uFront2`: position, curl radius and heat).
  - Every paper fragment discards once the front has passed it, and every wire fragment until then: one dot product per fragment, so the cut is exact.
  - Wire edges just behind the front swell and burn white-hot, then cool to warm. Scan overexposes the paper just ahead of the line. Peel shades the ground under the curl.
  - Wavefront code paths are r2-06's, gated by `waveFlip()`.
- **`gl.js`:**
  - **Peel:** one strip mesh (240 quads along the peel direction, 2 vertices across). The vertex shader wraps it round a cylinder (the classic page curl), and it's drawn twice: a hard offset shadow, then the sheet's back with depth.
  - **Scan:** a quad around the line (a band, not a full-screen pass).
  - No blur and no post passes. Per frame it's O(islands) of JavaScript, as in r2-06.
- `debug.js` adds the Transition row. Storage keys: `r2-10:mode`, `r2-10:tier`, `r2-10:extra-projects`, `r2-10:flip`, `r2-10:flip-speed`.
- Everything else (routes, pages, the diorama, tiers, `?bench`) is r2-06's: see its notes.
