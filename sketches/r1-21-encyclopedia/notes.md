# r1-21 Encyclopedia

**Concept:** The site as a small encyclopedia. Home is the entry "RATKEY, Ben"; bold → cross-references are the navigation, and each one you follow slides in as a new open volume, with older entries shelved as cloth spines on the left (a breadcrumb trail you can see).

**Judge:**
- Does following → links and watching the spines pile up feel like exploring, or like a reference work you have to study?
- The typesetting: oxblood headwords, letter-spaced small labels, infobox of facts, two-column body, "See also". Elegant enough, or too dry for a personal site?
- Thumb-index tabs (A–Z, empty letters recessed), the "Vol. R" spine that follows the current entry, page numbers and guide words in the running head: delightful detail or clutter?
- The "open" highlighter on links to entries already in the trail: helpful, or noise?

**Try:** Click any bold → CROSS-REFERENCE (in body, infobox, or See also). Click a spine to go back to it (closes everything after it). × or Esc closes the last entry; browser/Android Back also steps back. ⁂ Random article. Index (filterable; Enter opens the first hit). Thumb tabs jump the index to a letter. Guide words in the running head (‹ PREV / NEXT ›) leaf alphabetically. External URLs, "Play at…" and "Sign the guestbook" show a placeholder toast. The trail lives in the URL hash, e.g. `#ratkey/projects/games/hard-17`.

**Shortcuts:** 29 entries: Ben, 7 sections, 3 topics (Games, AI, Tools), all 9 projects and all 9 posts; every prose bit is a copy slot. Infobox facts come from brief.md; stacks and the hard17.benratkey.com URL come from the repos (please check), and unknown years/statuses are dashed "fill in" fact slots. Page numbers are a deterministic hash, not real pagination. Desktop shows up to two open entries side by side and turns the rest into spines; very long trails collapse the oldest into a "+N earlier" spine. Phone shows one card with the trail as stacked strips above it (max 3 plus "+N"). Reduced motion: no slide, entries just appear.

**Tech:** Plain HTML/CSS/JS (ES modules: entries.js data, enc.js logic), CSS container queries for the two-column body, inline SVG mask for the arrows. No libraries. Space Grotesk from _shared.
