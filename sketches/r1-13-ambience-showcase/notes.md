# r1-13 Ambience showcase

**Concept:** One papercraft diorama (a terraced hill with a cottage, trees, path, lamp post, dock and paper boat, floating in the void) under a live-ambience layer. Time of day and weather shift the light, shadows, sky, tint, window lights and paper weather, but the parchment/kraft/moss site stays recognizably the same.

**Judge:**
- Range: open the contact sheet (dev panel → "Contact sheet"). Do all six presets still feel like one site? Is any of them too far (dawn's peach, golden hour's amber) or too timid?
- Night: does it still read as papercraft (night-moss card, lamp-orange windows and lamp pool, cream card rims) rather than a different "dark mode" site?
- The UI shares the light: the title card's and nav tabs' drop shadows swing with the sun, and the paper warms slightly at night. Is that enough, or too subtle?
- Weather: paper-sliver rain and faint streaks, drifting translucent paper fog bands, a layered cloud deck for overcast. Calm enough?

**Try:** By default it follows your real local time plus a fixed "weather of the day" picked from the date (`weatherOfDay()` in `js/ambience.js`), easing imperceptibly. Tap the purple "dev · ambience" pill (bottom-right) for the debug panel: time slider (0–24 h), weather select, "Cycle demo" (sweeps dawn → noon → golden hour → overcast rain → lamplit night → fog in 30 s, then stops on dawn), "Live" (back to real time), the current preset name, and the contact sheet (tap a frame to load that preset; Escape closes). The nav tabs (Projects, Writing, Guestbook, About) open placeholder paper panels.

**Shortcuts:**
- The sun follows a fixed 6:00–18:00 arc (no latitude or season); the moon simply mirrors it. Shadow length is capped at 18° elevation, so dawn and dusk shadows are long but never cross the whole scene.
- Shadows are real projections: each prop's 3D points are projected along the light onto every terrace below and hulled, then clipped to that terrace. They're convex hulls, so the cottage's shadow ignores the roof's notch. Shadows that fall off a terrace edge land on the next one at the right height, with a small seam.
- The weather of the day stays the same all day (fog doesn't burn off by noon). The live state is re-read every frame (or every 30 s with reduced motion).
- The contact sheet renders six more full stages, scaled down, so it costs a moment the first time it opens.
- Reduced motion: no particle motion (static rain at low opacity), no smoke drift, fog drift, ripples or boat bob, and no auto-cycle (the button is disabled with a note). The slider and select still work and apply instantly.

**Tech:** Plain SVG + CSS + ES modules, no libraries. `js/ambience.js` maps the state `{hour, overcast, rain, fog}` to a "look" (light vector, ambient/direct colors, shadow vector/blur/opacity, sky gradient, multiply tint, window/lamp/star levels, UI paper and shadow vars). It has no DOM, so the real site or the r1-28 console (`ambience <preset>`) could reuse it. `js/scene.js` is a tiny isometric builder (extruded polygons with per-facet Lambert shading) wrapped in a `Stage` class that can be instantiated several times (main view and thumbnails). Layouts use container queries, so the thumbnails get the desktop layout.
