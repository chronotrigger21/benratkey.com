# r1-09 Fog-of-war archipelago

**Concept:** A hand-inked chart of an archipelago, one island per section (projects as landmarks on Projects Isle). It starts as blank parchment with only Home Harbor inked, and a cartographer's nib inks each place in as you visit it, remembered in localStorage.

**Judge:**
- This is **deliberately a test of a slightly high-friction idea** (Ben doubts it). Does "the map fills in as you explore" feel rewarding, or like a chore between you and the content?
- Is the first-visit state (blank parchment, compass roses, rhumb lines, dotted ghost coasts) attractive enough on its own?
- Do the mitigations keep it fair: is everything obviously reachable from the first second?
- The inking moment itself: nib drawing the coast, hatching and labels fading in, neighbors getting pencil sketches.

**Try:** Tap any island or landmark (even uncharted ones), or any entry in the Ship's log. Drag to pan, pinch or scroll-wheel to zoom, +/−/all buttons. Reload: the chart stays inked. "Reset chart" (bottom of the log) brings back the first-visit state; "Reveal all" inks everything in a staggered burst. Chart all 16 for a small reward in the far eastern sea. On phone the log is a bottom sheet: tap its header.

**Shortcuts:** Friction mitigations: the log lists all 16 places plus the harbor from the start, uncharted ones are tappable everywhere, every uncharted place shows its real name and a dotted ghost outline on the map (not hidden), neighbors of charted islands get pencil sketches, progress ticks ("4 of 16 places charted") reward visiting, and Reveal all / Reset are always one tap away. Place panels are placeholders with copy slots; links go to `#`. Island shapes are seeded noise, so they look hand-drawn but aren't hand-designed. The parchment texture is generated on a canvas at load (slightly soft when zoomed in). No back-button/URL handling. Phone first view shows the middle of the chart; you drag to see the west and east islands.

**Tech:** Plain SVG + Canvas 2D (for the parchment texture), ES module, no libraries. Inking is stroke-dashoffset on `pathLength="1"` paths driven by rAF, with the nib following `getPointAtLength`. Reduced motion: no ship bob, instant camera, inking becomes a quick fade.
