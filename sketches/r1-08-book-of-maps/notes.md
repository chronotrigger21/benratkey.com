# r1-08 Book of maps

**Concept:** The home page is an atlas bound in green cloth. The title page carries a key map of the whole realm with each plate's extent marked. Each spread pairs a full-page map plate with a gazetteer, and each of the three plates is drawn in a different cartographic style: Plate I The Projects (land relief), Plate II What Hath God Wrought (sea chart), Plate III The Town (Guestbook, About, Contact, Friends, Colophon).

**Judge:**
- The three map treatments, one per plate: hachures with layer tints (I), a bathymetric chart with soundings, rhumb lines and a compass rose (II), and a hatched town plan with named streets (III). Which ones feel like Ben?
- Gazetteer lookup: tapping "Mosswick … D5" lights up the D column and row 5 in the margins, tints the grid square, pings the symbol and opens a small card. Is that delight or homework?
- Atlas furniture as navigation: the contents page with locator thumbnails, the clickable plate outlines on the key map, a general index of every place, the fore-edge thumb tabs, and the "Plate II →" continuation notes at the map edges.
- Small cartographic jokes: Hard 17 is a summit marked 1,717; "Philadelphia and Vibecamp" (still to be recovered) is charted "PD", position doubtful.

**Try:** Desktop: click a fore-edge tab, a contents row, a plate outline on the key map, or an edge note on a map. Turn with ← → (PgUp/PgDn, Home for the contents). Click a gazetteer entry or a map symbol. Hovering an entry previews it on the map. Phone: tabs along the top; the map comes first with the gazetteer below; the bottom bar has ‹ ›, a Map/Gazetteer jump, and you can swipe left or right. `#plate-N` opens a plate directly.

**Shortcuts:** Maps are generated from seeded noise plus hand-placed features, so the land on the key map only roughly matches the plates. The page turn is a plain leaf that rotates over a crossfade (under reduced motion it's a short fade, and the ping becomes a static ring). Map labels are small on a phone, so the gazetteer is the main way in there. "Open →" buttons only show a placeholder toast. Grid references for streets are typed in by hand. Every plate intro, the subtitle, the reader's note and the one-line project blurbs are copy slots.

**Tech:** Plain HTML/CSS/JS (ES modules) with inline SVG built at load time: home-made value noise, marching-squares contours (even-odd filled for layer tints), hachures along the fall line, Catmull-Rom rivers and streets. No libraries.
