# r1-24 Illuminated manuscript

**Concept:** The home page is a single vellum leaf (f. 1r). It sets medieval page architecture (Van de Graaf margins, ruled text block, prickings, rubrics, gilded initials) against a modern grotesk: Space Grotesk throughout, no blackletter. The drolleries in the margins are the navigation.

**Judge:**
- Does burnished SVG gold (a Space Grotesk "B" in a framed square, with diaper ground and an interlaced vine) plus the slow specular sheen feel crafted rather than kitsch?
- Rubricated lists with line-fillers and alternating ¶ marks: charming, or too busy for a project list?
- Drolleries as nav (snail → Colophon, mushroom → Mosswick, cards → Hard 17, quill → the blog, manicule → Guestbook, pigeon → Contact, Pepper → About, garter snake → Friends): are they discoverable enough?
- Phone: the drolleries become inline ornaments between sections, with captions always shown. The manicule turns to point down at the Guestbook.

**Try:** Move the mouse around: the gold follows it like a lamp, with a slow, heavy lag. On a phone the sheen sweeps across each initial as you scroll (and follows device tilt where the browser allows it; over plain http it usually doesn't). On load the ivy border grows from the top-left corner (about 7 s). Hover or focus a drollery for its caption. Tap a project, post or drollery to get a tipped-in slip (placeholder panel; Esc or × closes it). The manicule or "Sign the book" opens a guestbook form; signatures are saved in localStorage.

**Shortcuts:** Slips are placeholders: no project or post pages behind them. The guestbook is local only. The drolleries are quick hand-placed paths: rough, especially the pigeon and the dachshund. The ruling only loosely matches the text baseline. On a phone, the ivy leaves can poke past the leaf edge. Reduced motion: no sheen tracking (one frozen highlight), no vine growth, no tail wag, tongue flick or snake slither.

**Tech:** Plain HTML/CSS/JS with SVG. No libraries. The vellum grain is painted once to a canvas and put on its own layer (SVG turbulence backgrounds made repaints crawl). The vine border is generated in JS from the leaf's size and drawn with stroke-dashoffset. The snake uses SMIL, paused under reduced motion.
