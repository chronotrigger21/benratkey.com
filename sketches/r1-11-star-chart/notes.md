# r1-11 Star chart

**Concept:** The home page as a die-cut cardboard planisphere. Projects are named stars, interests are constellations (Games, AI, Tools, Writing, Home), and you turn the star disc under a window to find them.

**Judge:**
- Does the printed-object feel land (paper grain, cream date band, hour scale on the holder, brass rivet, die-cut window with a cast shadow), or does it tip into sci-fi?
- Is a window that shows only half the sky charming, or too much hide-and-seek for a home page? The constellation list and the star catalogue under it are the plain way to reach everything.
- Magnitudes: projects are brighter the more public they are (Mosswick, Memex and Hard 17 brightest), posts are brighter the newer they are, and pages form a mid-bright "Home" asterism.
- The date/time conceit: it opens on tonight's sky ("Dec 7 · 9:30 PM"), and the readout follows the disc. Is it a nice detail or just noise?

**Try:** Drag anywhere on the disc to turn it (mouse or touch; it coasts and settles slowly). Use −1 h / +1 h / Now to step the time. Tap a star in the window to light it with a lamp-orange ring and open its card. Tap a constellation to glide it into the window, then use its star list to glide to a single star. Arrow keys turn the disc when the canvas has focus (Shift turns it faster).

**Shortcuts:** Star positions are hand-placed, not real astronomy. The hour/date scales do behave like a real planisphere: one month is about two hours. The background starfield, Milky Way and paper grain are seeded, so they're the same on every load. Only star labels that don't collide get drawn: on a phone, some faint posts stay unlabelled until you select them or use the list. "Open →" only shows a "page not built" stub. Text printed on the disc rotates with it, so month names read upside down at the top, like the real thing. Under reduced motion there's no twinkle, no pulse and no coasting, and glides are instant.

**Tech:** Canvas 2D (disc and holder pre-rendered to offscreen bitmaps, labels and stars drawn each frame), plain HTML/CSS for the card and legend. No libraries.
