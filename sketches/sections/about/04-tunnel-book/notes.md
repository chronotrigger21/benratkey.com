# The tunnel book

**Concept:** The study as a tunnel book: a kraft cover with the cottage's shape cut out of it, and behind it layer on layer of cut paper, the room seen straight on. At the back, the wall with the fire, the window (the world's sky in it) and the bookcase; then the desk with Pepper asleep on the hearth; then the armchair with Bramble on it and the empty chair, under a paper beam; at the front, a plant and Big Boy, under a valance. Move the pointer over the book (on a phone: tilt it, or drag) and the layers shift against each other. The book comes out of the cottage closed and opens out like a concertina.

**Judge:**
- The parallax: does looking into the layers feel like a paper object, and is it worth the flat front-on view (no turning round)?
- Words: the bio only, on a card beside the book. Nothing in the room has a tag except the books (their title, author and stars, from the 2023 list). Tap things and they answer: the fire crackles, Pepper's eye opens and her tail thumps, the clock spins, the lamp lights, the breadboard counts, the handheld wakes, Big Boy pounces where you tap the floor. Is it enough without names?
- Claude: a line in the console when the computer opens it (a copy slot: Claude's hello).
- Depth: the panel's Depth row has a shallow book (default) and a deep one.

**Try:** Tap the About island, then "Open the tunnel book" at the cottage door (or the cottage). Move the pointer around the book. Tap the fire, the clock, the computer (dev mode and the console, with Claude's line), the lamp, the window, the mushroom, the books, Pepper, Bramble and Big Boy; tap the floor near Big Boy. Stay on the bio a while and Bramble comes to sit on it. `?in` opens it straight away; `?depth=2` for the deep book.

**Shortcuts:** Each layer is the same 2D painter as the other concepts, with a straight-on camera, one canvas per layer; the parallax is CSS perspective. Tilt needs the phone's motion sensor, which browsers only give a secure page (staging, not the tailnet gallery): dragging works everywhere. No zoomies, no drawer, no tags but the books'.

**Tech:** The world with the About island taken over through `window.__world`; `tunnel.js` cuts the room into four slabs by depth (`slab(k, id)`), and `concept.js` gives each its own room controller (`_shared/room.js`), asking them front to back what's under a tap (`room.hitAt`).
