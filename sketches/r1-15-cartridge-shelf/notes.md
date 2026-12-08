# r1-15 Cartridge shelf

**Concept:** The portfolio is a shelf of nine boxed cartridges (BR-001 to BR-009) above a small original "CR-9" cartridge reader. Pull a box, open it, lift the cart out and slot it in; the reader's screen becomes the project's title card.

**Judge:**
- Do the box, cart and reader read as their own designs (notched-top cart, purple band, red insert arrow; "BR" sleeve series) and not as any real console?
- The handling sequence: box slides out and turns to face you, the lid swings open, the cart floats out, then flies down and latches into the slot with a click. Satisfying, or too many steps to reach a project?
- Flat two-ink box art per project: is it distinct enough to recognize a project at a glance?
- Is the title card on the reader screen a good "project home", or should inserting glide the camera into the screen?

**Try:** Tap a spine (swipe the shelf sideways on a phone). Tap the box (or "Open box"), then "Insert" (or tap the floating cart). Eject with the round purple button or by tapping the cart stub. Pulling a second box and inserting it swaps carts automatically. "Put back", tapping the dim area or Esc returns the box. Play / Visit, Project page and the nav links show placeholder toasts. "♪ sound" toggles sound (off until your first tap anyway).

**Shortcuts:**
- CSS 3D only (no WebGL): the boxes are real 6-sided cuboids with inner walls, but the cartridge itself is a flat molded-plastic drawing with no thickness.
- Genre labels on the boxes ("Media tracker" and so on) are short category labels taken from the brief; all blurbs are copy slots.
- Pulling the box whose cart is in the reader only shows a toast ("press eject"); it doesn't open an empty box.
- On a phone the open lid swings partly off the left edge.
- Reduced motion: no glides, bobbing or blinking; the box fades in and out and every state cuts.

**Tech:** Plain HTML/CSS/JS (ES modules), CSS 3D transforms + Web Animations API, inline SVG art, WebAudio synthesized clicks/latch/cardboard sounds. No libraries.
