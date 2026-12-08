# r1-18 Yearly almanac

**Concept:** The home page is the current edition of *The Ratkey Almanac, 2027*: one well-ordered almanac page (title block, contents, forecast, tables, a calendar of the year, then six numbered departments). Former editions stand on a shelf above it as cloth-bound spines: the version archive.

**Judge:**
- Does the almanac voice (oxblood double rules, leader dots, roman-numbered departments, "Red-Letter Days", a household census) feel original and modern in Space Grotesk, or too much like a reference book to browse?
- The shelf as the version archive: is pulling a spine and getting an edition card the right way into old designs? Should the shelf sit at the top (as now) or close the page?
- The live-ambience Forecast (season + your clock + computed sunrise/sunset → glyph and labels) and Table I (approximate sunrise, sunset, day length, moon phase): delightful, or clutter?
- Density: is it "dense but ordered", or tipping into the magazine-grid feel you dislike?

**Try:** Tap a spine on the shelf (tap again, "Shelve it", Esc or tap elsewhere to put it back). Tap a marked day on the calendar, or a Red-Letter Day in the list, to read it. On a phone, swipe the month strip sideways (it opens at the current month). Sign the Register. Tap "unconfirmed" in the census. Project, post, contact and archive links show a placeholder toast. Visit at different hours and seasons: the forecast sky, glyph and a faint page vignette change.

**Shortcuts:** Notable days are anniversaries of the real post dates; the only "work begun" date is Unciv controller support (Dec 4, 2026), since brief.md has no launch dates: add the rest. Edition years 2024–2026 have no names yet (copy slots); only 2023 is "the Courier site". Sun times are a NOAA-style approximation for lat. 45° N at the middle of the visitor's time zone (labelled approximate); full moons and solstices are approximate too. The 2023 spine and card use the system Courier New where available (falls back to monospace; the headless test browser has neither, so it shows Space Grotesk there). Register entries and the "consulted N times" counter are localStorage only. Reduced motion: spine pull, card, ink-in and forecast drift are instant/static.

**Tech:** Plain HTML/CSS/JS (one ES module), inline SVG for the ornaments, forecast glyph and moon. No libraries. Space Grotesk from _shared.
