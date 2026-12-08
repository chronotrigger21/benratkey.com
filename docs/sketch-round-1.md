# Sketch round 1

**Goal:** 28 rough home-page sketches, so Ben can see and feel each concept before anything gets fuller treatment. Breadth over polish. About 40% of the sketches go to the converging papercraft-geography direction. The rest cover everything else Ben said he wants to see, including ideas he rated B-tier: he explicitly asked to see those too.

## Repo setup (ask Ben first)

- Ask whether to start a new repo or reuse `chronotrigger21/benratkey.com`. If reusing, move the old 2023 site into `archive/2023-courier/` rather than deleting it; it becomes the first entry in the version archive.
- Layout:
  - `sketches/r1-01-slug/index.html` and so on, one folder per sketch, each self-contained.
  - Each folder also gets a `notes.md`: the concept in two lines, what to judge, known shortcuts.
  - `sketches/index.html`: the gallery.

## Sketch rules

- **Home page only.** One screen plus whatever scrolling or panning the concept needs.
- **Fast.** About an hour of agent time each, maximum. Rough edges are fine; broken is not.
- **Libraries:** fine where they do real work (three.js for real 3D, for example). Pin exact versions.
- **Shared taste tokens** (from `brief.md`), unless a sketch deliberately tests something else:
  - Space Grotesk type
  - The parchment-and-moss, night-moss, and console grey/purple palettes
  - Slow, physical motion
- **Content:** real project names and post titles, plus copy slots with sparse prompts. See the rules in `CLAUDE.md`.
- **Phone and desktop:** must work on both. Respect reduced motion.
- **Parallel builds:** build with subagents in batches of 4–6. Each subagent gets `brief.md` and its one sketch brief.

## Gallery

`sketches/index.html` shows every sketch as a screenshot card. Take the screenshots headlessly at a desktop and a phone size. Each card links to its sketch.

Each card also has ★ / ✓ / ✗ buttons and a note field, saved in localStorage, plus a "Copy results" button that outputs plain text in this format:

```
r1-03 Dev-mode archipelago: ★ - note text
```

Ben used the same pattern in the taste sampler and liked it. Serve the gallery so Ben can browse it on his phone.

## The 28 sketches

### A. Papercraft and geography (the converging direction)

1. **Papercraft archipelago.** A pannable sea of papercraft isometric islands, one per part of the site (projects, writing, guestbook, about). Kraft and moss palette, drop shadows, gentle floating water. Clicking an island glides the camera to it.
2. **Diorama on a table.** One papercraft island, seen from above at an angle, with buildings as sections. The camera glides in to a building on click. Include small moving details such as smoke, a bird, or a flag.
3. **Dev-mode archipelago.** Sketch 1 plus a toggle that swaps the papercraft for glowing line-drawn isometric wireframes on near-black: the same geometry with a cyberspace feel. The toggle should feel tactile. This is Ben's own idea; give it care.
4. **Growing world.** The terrain is generated from content. Each project is a town and each post a hill or a landmark, seeded deterministically, so the world grows as Ben makes things. Papercraft style.
5. **Pop-up book atlas.** An open book whose spreads pop up papercraft regions as you turn pages.
6. **Contour survey.** A minimal topographic map in thin lines on parchment. Navigation is zooming (camera glide) into peaks instead of clicking links. Space Grotesk labels.
7. **Endpaper map.** A fantasy-novel endpaper map of an invented land, engraved line style. Every label is a link.
8. **Book of maps.** An atlas bound as a book: each spread is a region of the site, with a table of contents.
9. **Fog-of-war archipelago.** The map starts as blank parchment and inks itself in as you visit places (remembered in localStorage). Ben doubts it will work, so make a fair test that keeps the whole site reachable.
10. **Transit map.** Lines are threads of interest (games, AI, tools, writing); stations are projects and posts; transfer stations sit where interests cross.
11. **Star chart.** Projects as stars and interests as constellations, on a planisphere you can rotate. Night-moss palette.
12. **Papercraft overworld.** An RPG-style world map in papercraft, not pixel art (pixel was disliked). Paths connect towns, and a small marker walks between them.
13. **Ambience showcase.** One papercraft scene that cycles subtly through dawn, noon, golden hour, overcast rain, lamplit night, and fog. It demonstrates the live-ambience layer: subtle variation, never a total change of mood. Include a debug slider to scrub time and weather.

### B. Handheld console (secondary; may become its own hobby project)

14. **Power on.** A 3D original handheld floating in the dark. Tapping power boots it, and the site appears on its screen. Tactile clicks.
15. **Cartridge shelf.** The portfolio as a shelf of carts with box art. Pick one, open the box, and slot it in.
16. **The manual.** One project page (use Hard 17) laid out as a 90s instruction manual: controls, story, tips, credits.

### C. Paper book

17. **The bound book.** The site as a book: page turns, a table of contents, running heads, footnotes, and margin notes.
18. **Yearly almanac.** *The Ratkey Almanac, 2027 edition*, with older editions on a shelf (the version archive).
19. **Field guide.** Projects catalogued like species on illustrated plates, with field marks and habitat.
20. **Commonplace book.** A notebook with taped-in clippings, sketches, and margin scrawl.
21. **Encyclopedia.** Entries with "see also" cross-references as the navigation.

### D. Handmade, medieval-adjacent (visual experiments)

22. **Bayeux scroll and loom.** A long horizontal embroidered strip of the project timeline. Each project is a thread you can pull.
23. **Unweaving.** Hover or scroll loosens the threads to reveal content beneath, which re-knits as you move on.
24. **Illuminated manuscript.** Gilded initials, rubrics, and marginalia, but no blackletter (disliked). Use Space Grotesk or a humanist face for text.
25. **Stained glass.** A lead-lined glass home page with light moving through it. Use a muted palette, not jewel tones (disliked).

### E. Blog-section treatments and layers

26. **The Gazette.** The "What Hath God Wrought" blog index as a broadsheet or telegraph dispatch, as if reached from inside the main site.
27. **Memory card.** The blog index as save files on a memory-card manager screen.
28. **Developer console.** A standalone test of the hidden terminal: the Konami code opens it over a simple placeholder page. Commands: `help`, `ls projects`, `open <name>`, `ambience <preset>`, `whoami` (a copy slot).

## When the batch is done

Send Ben the gallery link. Then wait for his copied results before round 2, which will remix the winners.
