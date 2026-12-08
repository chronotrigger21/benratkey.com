# r1-02 Diorama on a table

**Concept:** One papercraft island built from stacked card, sitting on a cutting mat on a wooden table. Each building is a section of the site; tapping one glides the camera in and a paper card slides out with its contents.

**Judge:**
- Does the "model on your desk" framing (cutting mat, pencil, offcuts) feel like Ben's site, or is it too much craft-table?
- Building-to-section mapping: Workshop = Projects, Telegraph Office = Writing, Inn = Guestbook, Cottage = About (with Pepper outside), Post box = Contact, Lighthouse = Colophon.
- Camera glide speed and the close-up framing. Is the zoomed view worth it, or should the card do all the work?
- Labels: paper tags on desktop, section-only tags on phone, plus the bottom tab row as a plain index.

**Try:** Click or tap a building (or its tag, or a tab at the bottom). Drag to turn the table. Back button, Esc, or tap empty ground to glide out. Tap another building while zoomed to hop over. Desktop: move the mouse for a little parallax; hover lifts a building like a picked-up card.

**Shortcuts:** All links inside cards are placeholders (a toast says so). Friends is just a link in the Cottage card, with no building of its own. The guestbook has no form. The tag "string" is a simple line, and tags can overlap a bit on narrow phones. No day/night ambience. Under reduced motion the smoke, bird, flag and idle sway freeze and camera moves become a short fade. Hit areas are invisible boxes, so a tap near a building counts as a tap on it.

**Tech:** three.js r187 (vendored `lib/three.module.js` + `three.core.js`, no addons). Perspective camera at 30° FOV, Lambert flat-shaded materials with a canvas-generated paper-fibre texture, one directional "lamp" with PCF soft shadows (2048 map), DPR capped at 2. Table grain and cutting mat drawn to canvas textures. HTML overlays for tags and the card, Space Grotesk throughout.
