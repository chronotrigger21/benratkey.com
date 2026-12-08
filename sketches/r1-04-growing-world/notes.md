# r1-04 Growing world

**Concept:** The island is generated from the content list. Each project is a paper town, each post a terraced hill with a landmark. Every shape is seeded from a hash of the item's name, and its position comes from its date rank: the oldest writing sits in the north-west, and the newest projects reach out toward the south-east coast.

**Judge:**
- Does replaying the timeline (▶ or ‹ ›) and watching land fold up out of the sea feel like *your* history growing?
- Is the readable shape enough: an inland writing ridge, a coast of project towns, year stakes in the sea along the front?
- Does the "+ post" demo convince you the generator is real: type a title, a hill grows, same title gives the same seed?
- Is it a home page or a toy? Nav words fly the camera (Projects, Writing); everything else is a placeholder.

**Try:** Drag to pan, wheel or pinch to zoom. Hover (desktop) shows a tiny label; click or tap a town or hill for its card. ‹ › or the arrow keys step through items; ▶ replays from open sea to today; the slider scrubs. "+ post" → type a title → Grow hill.

**Shortcuts:**
- Project dates: the six Ben-repo projects use their first-commit dates, and Unciv uses Dec 4, 2026. Flight award tracker (~2025), Personal AI agent (~2026) and Time Travel (~2026) are guesses for ordering only; their cards say "date to confirm".
- Hill size comes from post type plus seed (essay: tall peak with obelisk; interview: twin peaks; weekly round-up: low hill with a numbered cairn). There's no word count yet; that would be the sensible scale with real data.
- The town size (3–6 houses) is seed-only. Position is by rank, not true time, so the 2024–2026 gap doesn't show as distance.
- Fake posts don't persist and are always dated today. Stepping backward just removes land with no reverse animation.
- No live ambience, dev mode or Konami code.

**Tech:** Plain SVG generated from JS (isometric heightfield + papercraft props, painter's-order string render), CSS pop-up/rise animations, FNV-1a hash + mulberry32 PRNG. No libraries.
