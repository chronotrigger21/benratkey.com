# r1-07 Endpaper map

**Concept:** The home page is the fold-out map inside an adventure novel's cover: an engraved, invented land ("The Ratkey Lands") in ink on parchment, with oxblood roads and a title cartouche. Every place name on it is a link: regions are site sections, towns are projects, and small coastal features are blog posts.

**Judge:**
- Does the engraved line style (hatched hills, ripple coastlines, sea hatching, compass, checkered border) read as crafted and original rather than as a fantasy pastiche?
- Do the names land? Witty enough, or too cute? E.g. Guestbook Inn, Colophon Lighthouse, Wreck of the Courier (the 2023 site), Toolchain Range (/uses), Now Sound (/now), Award Flight Pass, here be garter snakes.
- Is it easy enough to find things? Projects sit in the middle, writing on the west coast, about/friends/contact around the edges. Could a first-time visitor find Contact?
- Phone: it starts zoomed in on the Projects Reach. Is the type size OK, and is "Whole map" enough of an overview?

**Try:** Drag to pan (it coasts a little after you let go). Pinch or scroll-wheel to zoom; +/− and **Whole map** buttons. Tap any label (or a town's glyph) to open its card; tap the empty map, × or Esc to close. Keyboard: Tab walks the labels in order (the map glides to keep the focused one in view), Enter or Space opens a card, arrows pan, +/− zoom, 0 shows the whole map.

**Shortcuts:**
- Cards' "Go there" links go nowhere (`#`). Every card has a copy slot for Ben's words; the "what it is" lines are plain descriptors from the brief.
- The cartouche's motto is a drawn SVG copy slot, not the shared `.copy-slot` div.
- Label positions are hand-placed for this content, so new projects or posts would need placing by hand (or a later "growing" version).
- The sheen is a slow CSS gradient sweep over the paper; the grain is a fixed overlay, so it doesn't pan with the map. Both are off or still under reduced motion (camera moves become instant).
- The desktop card floats beside its place and follows it while you pan; on phones it's a bottom sheet.

**Tech:** Plain SVG + JS, no libraries. Coastlines are hand-placed polygons roughened by seeded midpoint displacement. Ripples are alternating ink and paper strokes of the coast path. Sea hatching is a pattern masked to a band along the coast. Hills, mountains and trees are `<use>` symbols scattered with a seeded RNG that keeps them off labels and rivers, so the map is identical on every visit. Pan and zoom drive the `viewBox` through pointer events.
