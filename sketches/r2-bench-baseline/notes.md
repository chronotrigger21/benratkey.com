# r2-bench-baseline Baseline (r1-03 as-is)

**Concept:** r1-03 (the dev-mode archipelago) copied unchanged and wired to the shared bench harness, so every renderer is measured against what Ben already saw. A measuring tool, not a design candidate: don't rate it.

**Judge:**
- Nothing to judge on looks: it should look and behave exactly like r1-03.
- Its numbers are the bar the three renderer pages (`r2-bench-svg`, `r2-bench-canvas`, `r2-bench-webgl`) have to beat.

**Try:** Everything from r1-03 still works. Add `?debug` for the frame meter, `?bench` to play the fixed script 3 times per tier (the page reloads between runs and shows a results table at the end), and `?tier=lite` or `?tier=full` to force a tier. To bench every page in one go, use `r2-bench-run/`.

**Shortcuts:**
- **Full tier** = r1-03 as-is: live `feGaussianBlur` shadows, the `#wire` glow filter, bobbing islands, drifting paper waves, the boat, the lighthouse beam, the grid pulse and the CSS lamp loops.
- **Lite tier** = only switches r1-03 already had: the glow filter off (its own `.lite` class) and ambient motion frozen the way its reduced-motion path does it (no bob, waves, boat motion, beam, grid pulse or lamp loops). Glides and the paper/dev transition are unchanged. Nothing was redesigned, so the lite tier is still heavy.
- r1-03's own "drop the glow after sustained slow frames" rule is switched off in bench mode, so each run keeps its tier.
- The bench always starts in paper mode and doesn't read or write the remembered mode. Outside the bench the mode is remembered under its own key (`r2-bench-baseline-mode`), so it doesn't share r1-03's.
- Edits to the copy: `js/main.js` (the harness import, a `still` flag for the lite tier, promises for glides and mode changes, and the scene API at the bottom), the boot script in `index.html` and three lines at the end of `style.css`.

**Tech:** Plain SVG + ES modules, no libraries (as r1-03). Imports the shared harness from `../_shared/bench/` (scene API, frame meter, auto lighter tier), so it is not fully self-contained on purpose: every bench page uses the same copy of the harness. Renderer label: `svg-baseline`.
