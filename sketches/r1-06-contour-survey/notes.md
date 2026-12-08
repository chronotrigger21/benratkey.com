# r1-06 Contour survey

**Concept:** The home page is a quiet topographic survey sheet in thin olive and forest ink on laid parchment. Every section of the site is a landform, and you navigate by gliding the camera into summits: as you go deeper, finer contours and labelled sub-peaks appear, ending in a field-note card.

**Judge:**
- Does the restraint work? At survey zoom it's a calm map with only seven names on it. Is that intriguing, or too withholding for a home page?
- Does zooming feel like navigation? Watch the contour interval in the legend go 20 m → 5 m → 1 m (dashed) and the scale bar shrink as you dive into Projects › Mosswick.
- Writing as a ridge: each post is a knoll on one long spine, newest at the north end. Does this read, or do the post titles feel crammed (especially on the phone)?
- Do the field-note card and the breadcrumb plus Zoom out bar keep it intuitive enough?

**Try:** Tap a summit name (or the hill itself) to glide in. Tap a sub-peak (project, post, Bio/Now/Uses, Sign/Read the register) to glide closer and open its field note. Small rises (Friends, Contact, Colophon) open their note directly. Pinch, scroll-wheel or +/− to zoom freely; drag to pan. The breadcrumb (Survey › Projects › Mosswick) and the **Zoom out** button (or Esc) step back up. **Index** opens a gazetteer list of the current level. Deep links for testing: `#projects`, `#projects/mosswick`, `#writing/post3`, `#contact`.

**Shortcuts:**
- The terrain is a deterministic sum of gaussian/super-gaussian peaks plus value noise. Fine contours are computed only around each section (5 m) and each item (1 m), so between sections the map stays coarse when you zoom in freely. The 1 m contours fade out in bands at the edge of each item's survey patch.
- Elevations, grid references (E/N in metres) and the scale are generated, not meaningful.
- Links in the field notes go to `#`. Guestbook has no real signing.
- Post labels on the Writing ridge are tight on a phone. Labels don't do collision avoidance.
- Ambient: only a very slow soft-light drift across the sheet (CSS), plus a one-time "inking" sweep of contours from low to high on load. Reduced motion: no drift and no sweep, and camera moves are instant.
- The Index list is there for accessibility and as a fallback. It slightly undercuts the "zoom, don't click links" idea.

**Tech:** Canvas 2D, no libraries. Marching squares with segment chaining into polylines, then quadratic smoothing into Path2D objects (`main.js`). LOD0 is built on load; the section and item LODs are built in idle slices, or on demand. Space Grotesk is from `fonts/`.
