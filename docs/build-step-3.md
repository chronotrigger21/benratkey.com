# Build step 3: the pop-up folder framework

Claude's build notes for step 3 of `docs/build-plan.md`, written 2026-12-11. What's built, the choices made on the way, and what's next.

## What's done

- **A project is a content file plus an optional pop-up model.** `content/projects/<slug>.yaml` gets a `popup: <id>` line once its pop-up is approved; the model is `site/world/popup/models/<id>.js`. With one, the project opens r3-06's pop-up folder; without one, the plain kraft folder from step 2 (decision 6: never "page coming"). The build fails if a project names a model that doesn't exist. **No project has one yet**: each pop-up goes to staging after Ben approves it (the design loop, step 4 of "Projects and pop-ups").
- **The pop-up folder** (`site/world/pages/popup.js`, the kit in `site/world/popup/`) is r3-06's, on real paths:
  - its tabs are the folder's four paths (`/projects/<slug>/`, `.../screenshots/`, `.../how-its-built/`, `.../notes/`), and its sheets hold the same copy slots as the kraft folder, from the project's content file;
  - an enlarged screenshot is a history entry on the same path, so Back closes it (it has no path of its own, so it isn't a prerendered page; a reload reopens the folder without it);
  - the page, the kit and each model are their own chunks, fetched the first time a pop-up folder opens (about 12 kB gzipped, plus about 1 kB per model). The world's first load is unchanged.
- **The model format.** A model is a module with no imports: `export default function model(k) { ... }`, where `k` is the kit (`site/world/popup/parts.js`: outlines, cards, flats, parallel-fold boxes, the ground, the card stocks). So the same file works in the site, in the workbench and in a frozen concept folder. r3-06's three models moved into it unchanged (checked: identical output) as `site/world/popup/models/stand-ins/`.
- **The pop-up workbench**: http://masamune:8472/popups/workbench/ (built by `npm run workbench` into `sketches/popups/workbench/`). Pick a concept; the frames are the site's real pop-up folder page at desktop (1280 × 800) and phone (412 × 915) size, with an Open slider (0 closed, 1 open), ▶ Open and ◀ Close at the site's timings, a Dev mode switch, the concept's notes, and a URL that keeps the concept, the slider and the mode (`?c=memex/00-r3-06-library&t=0.5&dev=1`). Scroll the phone frame to fold the pop-up flat.
- **Concept folders**: `sketches/popups/<project>/<nn-name>/` (`model.js`, `notes.md`). The `00-r3-06-*` folders for Memex, Monoco and Mosswick hold r3-06's stand-ins as each project's starting point. They aren't concepts and aren't rated.
- **The gallery** (http://masamune:8472/) now opens on **Pop-ups**: one group per project, in the plan's order (Memex, Monoco, Mosswick, Hard 17, then the rest), rated ★/✓/✗ like the rounds, with Copy results. Round 3 joined rounds 2 and 1 in the collapsed sections, its verdicts kept.
- **`sketches/_shared/BUILDER.md`** has a build-phase section for concept builders: the folder, the model format, the kit's limits, the workbench, and how to check the work.
- **A dev hook to try the framework on staging:** `?popups=stand-ins` (off in production) opens Monoco, Memex and Mosswick as pop-up folders with the stand-ins, e.g. https://next.benratkey.com/projects/memex/?popups=stand-ins. The query rides along as you move around.
- **Tests:** unit tests for the model loader, the kit and the `popup` field; a smoke test that opens a pop-up folder, switches tabs, enlarges a screenshot, closes it with Back, leaves with Escape, and checks a project without a model still opens the kraft folder.

## Fixed on the way

- **On a phone, closing a pop-up folder could stall for good** (r3-06's bug). Closing scrolls the sheets back to the top, waited a fixed 260 ms, then folds the pop-up down. If the scroll was still going, each scroll event cancelled the fold-down's next frame, so the folder never closed. The scroll now has its own frame, and closing waits for the scroll to end. The smoke test caught it under software rendering; a slow phone could have hit it too.

## Choices made on the way (Ben may want to change these)

- **The plain kraft folder stays as it was in step 2** for projects without a pop-up, rather than the pop-up folder with an empty cover. They're the two folders Ben rated (r2-06's and r3-06's), and the kraft one has the cover-swing of its own.
- **The pop-up folder's sheets use the content file's slots** (story, audience, the screenshots line, built, notes), the same as the kraft folder, instead of r3-06's invented ones ("where it stands now", "the trickiest part", the three dated notes, the screenshot captions). Ben can ask for more slots per project later.
- **Labels carried over from r3-06**, all still Claude's: "POP-UP MODEL", "Projects · file", "Fig. N", the "OPEN" stamp, the dev captions (`// memex/popup.mesh · 8 cards · hinged`).
- **Concept models are rendered by the current workbench**, so the kit only ever grows (adding is fine; renaming or changing what's there would break old concepts). The gallery's screenshots are the record of how each looked when it was made.

## Shortcuts

- **The workbench is a built copy** (`sketches/popups/workbench/`, about 770 kB, mostly three.js), committed so the gallery server can serve it. Rebuild it after changing the folder page or the kit: `npm run workbench`.
- **Stand-in models ship in staging and production builds** as unused chunks (about 1 kB each), because the loader bundles everything under `site/world/popup/models/`. Nothing fetches them in production.
- **Tested headless** (SwiftShader). The pop-up folder itself is r3-06's, which Ben has seen on his Pixel.

## Next

- **The Memex design loop:** Ben's notes on Memex (what it is, what it means to him, what picture captures it, any references or a sketch: notes for Claude, never site copy), then three concepts in `sketches/popups/memex/01-…` to `03-…`.
- Then step 4, the API and the admin app, alongside the pop-up loops.
