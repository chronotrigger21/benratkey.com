# r1-22 Bayeux scroll and loom

**Concept:** The home page is one long embroidered linen band, read left to right from 2021 to now: stitched vignettes for each project, bordered by mushrooms, cards, books, Pepper and a garter snake, with posts as medallions in the lower border. Every project is a wool thread that starts at a tassel on its start date, loops under its scene, and runs on to a needle at the unfinished right-hand end.

**Judge:**
- The pull: drag any thread (or tap its tassel). It goes taut and lifts with a shadow, its running-stitch gaps close, the other threads slacken and fade, and a linen tag unfolds. When you let go it springs back with a small wobble. Does it feel physical?
- The embroidery look: satin hatching, laid-and-couched fills, stem-stitch outlines, linen weave and frayed edges, all in SVG. Does it read as stitched?
- Honesty versus emptiness: every project is in 2026, so 2021–2025 is a stitched landscape that holds only the post medallions. The year scale is non-linear (400 units a year before 2026, 3,600 for 2026), and the ruler shows that. Charming prologue, or dead space?
- Phone: the band takes most of the screen height (up to 650 px, so stitches render slightly larger than on desktop), you swipe to travel, and the tag is a bottom sheet.

**Try:** Scroll the wheel, drag the linen, or swipe to travel. Arrow keys, Home and End also work. Drag a thread in any direction, or tap a tassel, scene or thread. Tap a medallion for its post. Tap or drag the year ruler. Tap empty linen or press Esc to close the tag. The Writing nav item pulls the dark writing thread and lists every post; Projects glides to 2026; the other sections open placeholder tags. Threads are keyboard-focusable (Tab, then Enter).

**Shortcuts:** Project start dates are placeholders: first git commits on masamune (some clones are shallow), with guesses for Flight award tracker, Personal AI agent and Time Travel. Ben should correct them in `data.js`. Facts on the tags are labels taken from the brief and the repos. All prose is in copy slots. The thread "physics" is a spring on one displacement vector with a Gaussian falloff along the thread, not a real rope simulation. Scenes are simple and hand-drawn in code. Under reduced motion there is no spring, inertia, wheel smoothing or tag unfold: the highlight is instant and glides jump. `?x=<n>` opens the strip at a given position (it's a test hook).

**Tech:** Plain HTML/CSS/JS (ES modules) with one generated inline SVG, about 6,900×620 viewBox units, panned with a CSS transform. No libraries. Space Grotesk from _shared.
