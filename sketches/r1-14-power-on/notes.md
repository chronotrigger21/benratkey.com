# r1-14 Power on

**Concept:** An original 3D handheld (the "Ratkey R1") floats in a dark void. Slide its power switch, the LED lights, a short boot plays, and the site is the console's home menu.

**Judge:**
- Does the console read as its own object (pebble silhouette with a waist, a purple gasket between the shells, a round rocker instead of a cross d-pad, A/B side by side, a nameplate) and not as a Game Boy knock-off?
- The console grey and purple palette in molded plastic, with a calm, dusk-violet backlit screen (no green LCD, no amber).
- Tactile feel: buttons sink, the rocker tips toward the pressed side, the switch slides, and synthesized clicks play.
- Is a menu on a small screen legible enough on a phone, or should the camera glide in toward the screen after boot?

**Try:** Tap the power switch (or the "press power" hint). Then use the rocker (up/down moves, left is back, right selects), A (select), B (back), HOME and SOUND, or tap menu rows on the screen directly (dragging on the screen scrolls). Tapping the "‹ parent" in the status bar goes back. Keys: P power, arrows, Enter = A, Esc = B, H home, M sound. Guestbook → "Sign the guestbook" adds a visitor entry (localStorage). `?on` skips straight to the menu.

**Shortcuts:**
- The screen is a 2D canvas texture, so copy slots are drawn as dashed boxes in the canvas rather than `.copy-slot` divs. A hidden nav mirrors the five sections for screen readers.
- Every leaf (project page, post, Friends, Colophon, contact links) shows a "placeholder: …" toast instead of a page.
- Project tags reuse the brief's short descriptors. All blurbs are copy slots.
- On a phone the screen text is small (about 11 px rows). It's readable but tight.
- Sound is off until the first tap or key, then on (preference saved). Mouse parallax only: on touch the console just sways gently.
- Reduced motion: no float or sway, instant boot, no screen slide transitions.

**Tech:** three.js r187 (vendored `lib/`), plus the RoomEnvironment addon for soft reflections. The body is an extruded custom shape with bevels, the buttons are lathe domes, and the labels are a printed canvas layer. The screen is a CanvasTexture. WebAudio synthesizes all the sounds.
