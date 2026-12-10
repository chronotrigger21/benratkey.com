# Sketch round 3: approved plan

Approved by Ben on 2026-12-10. It follows his round 2 verdicts in `sketch-round-2-results.md`; read that first, including his verbatim review. Round 2's plan is `sketch-round-2.md`.

**Goal:** combine round 2's winners. Build the world once, all together, then explore the two open questions on top of it (how the mainland grows, and what a project page looks like), with the blog combined in parallel. 7 prototypes.

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | The world | **r3-01** combines r2-06 (base) with r2-07's ambience, r2-08's console, r2-10's **peel** transition and r2-11's **Night moss** dev palette. It's mostly putting existing pieces together, and every later world prototype forks it. |
| 2 | Scan | Ben loved scan too, so it becomes a **console easter egg**: `flip scan` switches the transition to scan for the tab (`flip peel` switches back). Wavefront can come along as a further hidden option if it's cheap. |
| 3 | The mainland | **Two variants** combining r2-12 (surveyed plots) and r2-14 (growth rings), as Ben described: start with about 12 plots (today's 9 projects plus a few empty ones), add plots **in batches** (about 6) whenever vacancy runs low, so there are always a few empty plots and it never feels crowded. Each addition grows the island in **irregular, unpredictable** ways. No circle, no symmetry, no roads splitting it into thirds, and no visible chronology (creation order needn't show). The two variants differ in how land arrives (below). |
| 4 | Project pages | **Three variants** of a combined page: the **diorama** (the delight: a more detailed model of the project's structure) with the **kraft folder** (where the content lives: tabs, paper-clipped screenshots, lined paper, notecard). The Manual is struck; the sheet's unfolding animation may be reused. Each variant fixes the round 2 diorama's problems: smaller, screenshots readable (tap to enlarge), and real copy slots in every folder tab. |
| 5 | The blog | **One combined Gazette.** From r2-01: its typefaces, the Front page / Wire / Morgue navigation pill at top right, and its Wire and Morgue pages. From r2-05: the masthead layout, the three Wire telegrams pinned to the front page, and variable-width columns. A debug toggle switches the masthead between r2-01's typeface and r2-05's display face, so Ben can settle it in place. No ambience on the blog (r2-04's lesson: strong time-of-day lighting belongs on the island, not on a page meant to be read). |
| 6 | Order | r3-01 (world) and r3-02 (blog) build first, in parallel. The two mainland and three page variants fork r3-01 once it's done. |

## The prototypes

| Folder | What | Forks |
|---|---|---|
| `r3-01-world` | The combined world (decisions 1–2). Keeps r2-06's Projects island and the kraft folder for every project page as placeholders until round 3's variants settle them. | r2-06, pulling in r2-07, r2-08, r2-10, r2-11 |
| `r3-02-gazette` | The combined blog (decision 5): front page, the Wire, the Morgue, one post page, back issues if r2-01 or r2-05 had them. | r2-01, pulling in r2-05 |
| `r3-03-mainland-lobes` | Each batch of plots arrives as a seeded **lobe** of land somewhere on the coast: a peninsula, a cove's far arm, a bulge, so the coastline grows lumpier and more natural over time. | r3-01 |
| `r3-04-mainland-swell` | The **whole shoreline swells unevenly** with each batch: a seeded, noise-shaped coastline that expands by different amounts in different directions, with the new plots on the new ground. | r3-01 |
| `r3-05-page-side-by-side` | Ben's own sketch, built faithfully: diorama and folder side by side on desktop; on the phone the diorama sits above the folder and flies off the top as you scroll into it. | r3-01 |
| `r3-06-page-popup` | **Pop-up folder:** opening the folder makes the diorama pop up out of its inside cover (r1-05's pop-up book mechanic, which Ben loved); the tabs are on the facing page. On the phone the pop-up folds flat as you scroll. | r3-01 |
| `r3-07-page-in-world` | **In the world:** the camera glides down to the project's plot, the building there becomes the diorama in place, and the folder slides in over the sea beside it. On the phone the folder comes up as a sheet over the world. | r3-01 |

**Mainland variants, shared rules:** Ben's 9 real projects, then generic ones for testing; debug **Fill to 12 / 18 / 24 / 30** plus **New seed** (to see several possible islands from the same rules); `growth/` screenshots at 9, 18 and 30, desktop and phone; the other islands keep clear of the mainland as it grows; every project stays findable and tappable, with labels that never collide. A plot's empty state should feel intentional and charming, as in r2-12.

**Page variants, shared rules:** each shows **Monoco, Memex and Mosswick** (other projects can keep a "page coming" card). Screenshots are **placeholders**, never captures of Ben's real app data. Every tab's content is a copy slot. Back and reload work on every page.

## Shared rules for round 3

Everything in `CLAUDE.md`, `sketches/_shared/BUILDER.md` (round 1 rules and the round 2 additions) and `docs/perf-spike.md` still applies: Ben writes every word of copy, real names, phone and desktop, `prefers-reduced-motion`, routes in the URL, the lite tier, `?debug` and `?bench`, and **never overwrite an earlier folder**. Before launching builders in a new Claude Code session, update the scratchpad path in BUILDER.md's round 2 section (or add a round 3 section) to that session's scratchpad.

## Gallery

`tools/build-gallery.mjs` gets the r3 entries in two rated groups (**R3W** world, **R3B** blog). Round 2 collapses below them like round 1, with its ratings kept. "Copy results" covers round 3 only. Ben's verdicts go in `docs/sketch-round-3-results.md`, as before.

## Later, at the build phase (unchanged)

The Wire posting PWA and the Ghost JSON export, from `sketch-round-2.md`.
