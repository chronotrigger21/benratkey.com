# r1-26 The Gazette

**Concept:** The "What Hath God Wrought" blog index as a broadsheet front page, reached from inside the main site. A Broadsheet / Wire toggle turns the same posts into telegram forms that print onto paper tape, STOP by STOP.

**Judge:**
- Does the broadsheet hold up as the blog's own room: a heavy, tightly tracked Space Grotesk masthead stretched with scaleX, with a Morse rule of the blog name under it, and a calm column rhythm with fewer, bigger items?
- Is the Wire mode charming enough to keep, or should it shrink to a detail (like the small "As wired" slip under the lead story)?
- Do the recurring "Weekly round up" column header and the "Worldview interviews" series grouping work?
- Does the oxblood on newsprint palette suit it, and the desk-green background in Wire mode?

**Try:** The Broadsheet / Wire switch (top right), or the "Also on the Wire" ear. In Wire mode, slips arrive one at a time and their tape types out slowly; "Receive all" finishes them at once. Tap any headline, slip or "Read in full" to see a placeholder toast. "← back to benratkey.com" also shows a placeholder. `#wire` in the URL opens Wire mode directly.

**Shortcuts:** Word counts are made-up placeholders until the Ghost export exists. The weather label is a stub of the ambience layer (season + hour + a daily seed). Vol. = years since 2021; No. = post count. Photos are halftone placeholders. All excerpts, the standfirst and the masthead tagline are copy slots. Under reduced motion, the tape prints instantly and the stamps don't animate. Wire mode on a phone is a long scroll of nine forms.

**Tech:** Plain HTML/CSS/JS (ES module), no libraries. The paper texture is inline SVG feTurbulence, the halftone is CSS radial gradients, and the Morse rule is generated SVG.
