# r1-17 The bound book

**Concept:** The home page is a cloth-bound book lying on a sheet of sage laid paper: cover, endpaper with bookplate, title page, imprint, Contents, then chapter openings for Projects, Writing, Guestbook and About, a Colophon and an Index. Pages turn as physical 3D leaves.

**Judge:**
- Does the turning leaf (a shadow sweeps across, the page darkens as it lifts, and several leaves riffle when you jump from the Contents) feel physical and calm, or too slow?
- Typographic craft: running heads (chapter left, benratkey.com right), oxblood folios and rubrics, footnotes marked * and † that light up their note, sidenotes in the outer margin.
- Is the book a good home page, or does opening on the cover add a step too many? (The Contents button and the red ribbon jump straight there.)
- Phone: one page at a time, swipe to turn, margin notes collapse to tappable "note" chips (post dates stay inline).

**Try:** Tap the cover. Desktop: hover a bottom page corner to see it lift, then drag it across (or click the page's outer edge, or press ← → / PgUp PgDn / Home End). Phone: swipe left or right on the page, or tap its outer edge. Tap a Contents or Index entry to riffle to that page. Pull the red ribbon (or the Contents button) to return to the Contents. Tap a footnote mark, then ↩. Sign the guestbook on p. 7 and your entry appears in the register on p. 8. `#page-N` in the URL opens at page index N.

**Shortcuts:** Leaves are flat (no paper curl); the 3D tilt is rotateY with perspective, plus gradient shading and a projected cast shadow. Project, post and edition links show a "would open" toast. Guestbook entries live in localStorage only. Under reduced motion, a turn becomes a 0.28 s crossfade from a cloned snapshot, and a drag becomes a plain swipe. A resize during a turn is ignored until the turn ends. Facts in footnotes and margin notes come from the brief; every piece of real prose is a copy slot.

**Tech:** Plain HTML/CSS/JS (ES modules); CSS 3D transforms driven by a small rAF tween. No libraries. Space Grotesk from _shared.
