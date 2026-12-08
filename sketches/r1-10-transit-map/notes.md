# r1-10 Transit map

**Concept:** The home page is a schematic network map printed on a parchment sheet. Lines are threads of interest (Games, AI, Tools, Writing, plus a thin Life line), stations are projects and posts, interchanges sit where interests cross, and the site's sections are the destination termini.

**Judge:**
- Does the line assignment feel true to you? Unciv and Hard 17 share a Games+Tools trunk; Memex is where Tools meets Writing (via books); each weekly round up is a change with its topic line (#01 Life, #02 Games, #03 AI); Life is a U that runs from About through Philadelphia and Vibecamp and #01 to Contact. Mosswick, Flight award tracker and Personal AI agent are project termini.
- Is a transit map intuitive as a home page, or does it read as a diagram you have to study? On a phone you only see part of it at first.
- Small transit details: the card's "Change here for…", per-line ‹ previous / next › stations so you can "ride" the network, slow train dots that dwell at stations, the river, the compass.
- Colours: Games olive, AI muted purple, Tools oxblood, Writing forest, Life sage. Olive, forest and sage are all greens; are they distinct enough?

**Try:** Tap a station or its label to open its card. In the card, tap a neighbouring station to ride along the line. Tap a line in the legend to highlight it (the others dim and the camera glides to it); tap it again or press Esc to clear. Drag to pan, pinch or scroll-wheel to zoom, and use + / − / Whole map. Deep link: `#hard17`, `#wr03`, etc.

**Shortcuts:**
- Layout is hand-placed coordinates, not an automatic schematic layout. Adding a station means editing `STATIONS` and, if needed, a line's points in `main.js`.
- Post labels on the map are split into two or three lines; the card shows the full title.
- "Alight here" links go to `#id` and only show a "not built" note. Every blurb is a copy slot.
- The phone opens at a mid zoom over the centre of the network rather than the whole map (labels would be about 4 px). "Whole map" shows it all.
- Label placement has no collision avoidance; it was tuned by eye at desktop size.
- Reduced motion: no trains, no pulsing halo, camera moves are instant.
- The panel on desktop sits over the sheet's empty bottom-left corner. That only lines up at the "whole map" view.

**Tech:** Plain SVG + pointer events, no libraries. Rounded 45°/90° bends are generated from polylines (`roundedPath`), and trains use `getPointAtLength` with station positions found by sampling each path.
