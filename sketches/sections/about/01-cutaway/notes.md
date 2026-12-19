# The cutaway study

**Concept:** The cottage rises off the About island and grows into a diorama on a kraft plinth; its forest roof and two parchment walls lift away to show the study. Drag to turn it all the way round: whichever walls come in front lift away too. The bio is a card beside it, and every tag on a thing has a name and a copy slot for your line (bio + captions).

**Judge:**
- Does the rise read as "the cottage opens into its room", and is turning the room fun or fiddly on your Pixel?
- The study's furniture and the pets at this size: cosy, readable, too busy?
- The zoomies (now and then, or "Zoomies now" in the Prototype panel): charming, or in the way?
- The locked drawer: wind the mantel clock back three times, then try it. Worth keeping?
- Claude as a paper spark on top of the shelves.

**Try:** Tap the About island, then the tag at the cottage door (or the cottage). Drag the diorama sideways to turn it; ⟲ Turn does a quarter turn; ← → keys too. Tap Pepper, Big Boy, the fire, the clock (three times), the drawer, the lamp, the computer (it opens the real console), the books, the breadboard, the handheld, the server, the mushroom on the sill, the window, the print over the mantel, the spark. Tap the floor near Big Boy: he pounces there. Read the card for a while: Bramble comes and sits on it until you tap her. The Konami code (↑↑↓↓←→←→BA) sends cranes past the window. `?in` opens the study straight away.

**Shortcuts:** The room is painted on a 2D canvas with the world's own face colours and projection (like the pets bench), not in the world's WebGL; the paper grain and baked shadows aren't there. The fire, window, clock and screens are drawn flat on their faces. The bio and every caption are copy slots. Sound only with the site's sound on.

**Tech:** The world (the real site code) with the About island taken over through `window.__world`; the study from `_shared/` (furniture.js, paint.js, room.js); pets from round 2 of the bench.
