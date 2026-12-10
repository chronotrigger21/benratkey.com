# r2-09 Projects island variant

**Concept:** Projects is the mainland. A big central landmass takes about half the width and height of the overview, and the other islands sit around it like an archipelago off its coast. Each project gets a district: the three oldest are terraced quarters on the old upland around a square with a signpost, and every later project is a headland on the coast. Roads link them all: a ring road, lanes, and steps down from the upland to each headland. A new project is raised out of the sea at the coast and folds up like a paper pop-up. Nothing that was already there moves. Forked from r2-06; everything else is unchanged.

**Judge:** compare it directly with r2-06 (`../r2-06-world-base/`), on the phone and on desktop.
- **Size.** In the overview the mainland spans about half the screen each way, against r2-06's modest island. Does Projects now read as the centre of the site? Is it too dominant, so the other islands feel like an afterthought?
- **Legibility.** On desktop the district signs show from the overview (zoom 0.55 and up), and tapping a district there opens its page straight away. On the phone the signs appear once you land on Projects. Its panel there is a short sheet, so the mainland fills the screen. Can you find a project faster on the map or in the list?
- **How growth reads.** In `?debug`, add two or three projects. Each one first slides out of the coast as a flat card, then folds up into a headland. Does that read as growth, rather than r2-06's ring added to one island? Add `&slow=6` to watch it slowly.
- **The order rule.** Oldest projects are inland (yes, I did it). The coast fills clockwise: first every other slot, then the bays between them, then the headlands extend further out to sea. Newer land is lower, like a cross-section. Does the clockwise timeline matter to you, or would you rather choose where each project goes?

**Try:**
- Tap Projects (chart, island or label). Then tap a district: its landmark, sign or ground all work.
- On desktop you can also tap a district straight from the overview.
- `?debug#/projects`: type a name and press Add (a workshop district folds up in the next bay). Remove last and Reset also work. Add `&slow=6` to slow the fold-up.
- Flip the switch or press **`**: the dev-mode wireframe covers the whole mainland, with the roads as cable lines.
- Everything from r2-06 still works: the four page formats, ×/Escape/back, reloads on deep links, `?mode=dev`, `?tier=lite|full`, `?bench`.

**Pages:**
- `#/` overview
- `#/projects` the mainland and its panel
- Project pages:
  - `#/projects/hard-17` the manual
  - `#/projects/mosswick` the sheet
  - `#/projects/monoco` the diorama
  - `#/projects/memex` the folder
- "Page coming" cards, which glide to the district close up: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Variants: `?mode=dev#/projects`, `?debug#/projects`, `?debug&slow=6#/projects`

**Shortcuts:**
- **The growth order is r2-06's guess:** Flight award tracker, Personal AI agent and Monoco are inland. The coast starts at 12 o'clock and runs clockwise: Lumiere, Hard 17, Memex, Time Travel, Mosswick, Unciv. Fix the order in `js/projects.js` and the map follows.
- **Fields, benches and the furrows are decoration I invented.** So are a district's raised terrace or jetty, which are seeded from its name.
- **No shadows between parts.** The upland's wall casts no shadow onto a headland, because each part bakes only its own shadows.
- **The fold-up draws the new district's sea shadow and foam ring from the start.** They show for a moment before the land arrives.
- **Remove last just drops the district,** with no reverse animation. A project that becomes inland again, after removing down to three or fewer, appears without a fold.
- **The coast has 12 slots per ring.** The 13th coastal project and beyond extend existing headlands outward (lower again). This is untested past about 16 projects.
- **Other islands move only when needed.** An island moves only when the coast grows toward it, and then straight back from the mainland.
- On a phone, the mainland and the other islands use a taller layout (`atP`). The core is a long oval there, so the mainland is about as tall as it is wide.
- **Headless only:** SwiftShader. In this harness Mosswick's sheet takes a few seconds longer to close than in r2-06 (the scene is heavier), but it closes. The real phones are the test.

**Tech:**
- three.js r187 (WebGL 2), as r2-06. What changed:
  - `js/grow.js` was rewritten (`growMainland`).
  - `js/geometry.js`: the layout, `buildWorld`, and the `fingerpost` and `steps` props.
  - `js/build.js`: roads and squares as flat card strips, and as cable lines in dev mode.
  - `js/main.js`: the parts move as one, tap zones, the fold-up, sign visibility, and the phone sheet.
  - `style.css`: the r2-09 block at the end.
- Storage keys are `r2-09:`.
- The mainland is 1 core island plus 1 island per coastal district, all in group `projects`. That's one merged mesh per district per look, so it can fold on its own. They share one bob. Per frame it's O(islands): a folding district costs one matrix per mesh, because the world-space slide and fold is conjugated into the projected space the meshes live in.
- `renderer.info`, headless, for the frame as rendered. Paper triangles are for the whole world.

| View | r2-06 calls / tris | r2-09 calls / tris |
|---|---|---|
| Overview, desktop | 17 / 4.9k | 24 / 10.4k |
| Overview, phone | 18 / 4.9k | 23 / 10.2k |
| `#/projects`, desktop | 13 / 4.0k | 23 / 10.3k |
| `#/projects`, phone | 15 / 3.8k | 21 / 9.3k |
| `#/projects` in dev mode, desktop | 17 / 9.9k | 37 / 24.5k |
| `#/projects` + 3 debug projects, desktop | – | 26 / 12.2k |

  - Islands: 11 in r2-06, 17 here (20 with 3 added).
  - Paper triangles: 4.5k in r2-06, 9.7k here.
  - Wire edges: 4.3k in r2-06, 8.8k here.
  - Shadow and water textures: 9.4 MB in r2-06, 14.5 MB here.
  - Each added coastal project costs about 1 draw call and about 600 triangles per look.
