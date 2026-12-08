# r1-25 Stained glass

**Concept:** The home page is a leaded window: a landscape of hills, water, an island with a cypress, and a sun roundel whose rays cut the sky, with the seven sections as painted medallions and the nine projects as diamond quarries along the bottom. A slow light behind the glass follows the time of day. Colored pools fall on the floor strip below and shift as the light moves.

**Judge:**
- The palette: is it muted enough (sage, olive, kraft, parchment, translucent purple, with oxblood and lamp-orange only as accents)? Or does it still read as "churchy"?
- The light: the glass is multiplied over a moving light, so panes far from it go dim. Is that calm and alive, or too dark at the edges? Try `?hour=7`, `?hour=17.5` and `?hour=22` (night: lavender light, the sun becomes a moon).
- Navigation: medallions with painted labels plus a quarry lattice for projects. Is it legible enough on a phone (the lancet layout)?
- The pinned parchment notice as the "page" that opens. Does it fit the glass, or would a painted-glass label be better?

**Try:** Tap a medallion: it glows, the light swings behind it, the camera glides in, and a pinned notice opens (× / Esc / tap the glass to close). Tap a project quarry, or a project name inside the Projects notice. Tap the sun to scrub the hour. On desktop, moving the mouse nudges the light. On a phone, tilting nudges it (deviceorientation, no permission prompt on Android). The guestbook "Etch it" form saves names to localStorage.

**Shortcuts:** The window is generated from a fixed seed for the viewport's shape, so desktop and phone are two different compositions, and a big resize regenerates it. The floor pools are a faked projection (each pane re-drawn with a skew and a blur), not real light transport. Emblems are simple line marks. Links go to `#`. "Status: public" on three projects comes from brief.md.

**Tech:** Plain SVG (glass and leading, multiply-blended over a CSS radial-gradient light), a Canvas 2D glass texture baked once (seeds, streaks, uneven thickness, grain; overlay blend), and a Canvas 2D floor projection. No libraries.
