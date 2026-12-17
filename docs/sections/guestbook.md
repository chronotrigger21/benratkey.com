# The Guestbook: the section design loop

The first loop of step 6's section round (`docs/build-step-6.md`). Ben's seeds are in
`docs/build-plan.md` (decision 12 and "The section design round"); his brainstorm answers are in
`docs/build-step-6.md`.

**Status: approved by Ben on 2026-12-12** through the reply form
(`sketches/_forms/step-6-guestbook-plan.html`); his answers are under "Ben's answers to the plan".
Phase 1: the 37 models and the bench were built 2026-12-12 and rated 2026-12-13 (a tray of 19,
fixes and three inns since). Phase 2: the six concepts were built and rated 2026-12-13 (04 and 05
kept); round 2, three front-desk variants (07–09), and the fill study were built 2026-12-13 and
rated 2026-12-15; the mix Ben chose, 10 the lobby and the book, is built (2026-12-15).

## What's already settled

- Entries wait for Ben's approval: an ntfy push for each, and a Guestbook tab in the admin app.
  The form asks for a name, an optional website, an optional place, and a message of up to about
  500 characters. No email. Spam measures as in decision 12.
- Each visitor picks a knick-knack from the tray (16–20 pieces) and customizes it with presets.
  Once approved, it stands on the Guestbook island for good. The island grows lobes as it fills.
- Placement is automatic (a hash picks the spot); the visitor picks which way the piece faces.
- Tapping a knick-knack opens the book at that guest's entry; the book can also be paged through.
- A few pieces move and a few glow at night, all in the shader. Seasonal pieces appear on the tray
  in their season, and one secret piece (the garter snake) is unlocked.
- No cat or dog: they belong to About.
- The hit counter is a paper odometer at the inn.

## Phase 1: the knick-knack models

Ben asked to see every ★ and ✓ piece before narrowing the tray to 16–20.

- **The pieces:** the 14 ★ and 20 ✓ (34), plus the three maybes that aren't pets (dovecote,
  rabbit, candle) if Ben wants them, so 37.
  - Ben's notes go in from the start: the cairn gets a few layouts, and the bicycle gets the
    detail it needs to read.
- **The model format,** like the pop-ups': one module per piece with no imports,
  `export default { id, name, options, build(k, o) }`. `k` is a kit of the world's prop primitives
  (box, cylinder, frustum, cone, gable, thin card), the card stocks, lamps (the night glow, through
  the world's existing `uLights`), and motion tags (spin about an axis, flutter, bob) for the shader.
  `o` is the visitor's choices. Kept at `sketches/sections/guestbook/knick-knacks/r1/<id>.js`, a new
  folder each round. Approved pieces later move to `site/world/knick-knacks/`.
- **Where pieces stand:** land pieces on the meadow. Beach pieces (umbrella, beach hut, crab) on
  sand. Water pieces (paper boat, duck, frog on a lily pad) in slots just off the shore.
- **The knick-knack bench** (`sketches/sections/guestbook/bench/`, served at
  http://masamune:8472/sections/guestbook/bench/), drawn with the world's own renderer:
  - **Turntables:** every piece close up on its own paper disc. Drag to turn it, and use its
    customization chips. This is also a first try at the signing customizer.
  - **On the island:** the Guestbook island at the overview zoom, holding the pieces, to judge
    whether each still reads at a few pixels. Fill levels: 0, 10, 40 and 150 entries with random
    customizations, so the lobe growth shows.
  - Paper and dev mode, day and night (the glow), and reduced motion.
  - **The sandy beach** (Ben's idea): the island gets a wide sand shelf on one side, where the beach
    pieces stand.
- **How Ben rates them:** a reply form with every piece (★ ✓ ? ✗ and a note each), with links to
  the bench. A second round refines the survivors if needed.

### Phase 1, built (2026-12-12)

- **The models:** `sketches/sections/guestbook/knick-knacks/r1/` (37 files, plus `notes.md` with
  what moves, what glows, and the shortcuts). The kit is `site/world/knicks/kit.js` (not
  `site/world/knick-knacks/`); three Guestbook card stocks joined `site/world/palette.js` (rose,
  sky, pebble).
- **The bench:** `npm run knickbench` (`tools/knicks.mjs`) checks every model and option value, then
  builds `tools/knickbench/` into `sketches/sections/guestbook/bench/`.
  - Turntables: http://masamune:8472/sections/guestbook/bench/. They redraw the world's faces,
    colours and ordering on a 2D canvas so a piece can turn; motion plays here only.
  - On the island: http://masamune:8472/sections/guestbook/bench/island/guestbook/. It's the real
    world page, prerendered as the build would, with `<html data-base>` (new in
    `site/world/router.js`) so the router runs under the bench's path. Before the world boots,
    `tools/knickbench/island.js` refits the Guestbook island: the beach (the meadow shrinks and
    slides back), the inn, lectern, signpost, lamppost and four trees, and the pieces in slots. Its
    panel sets the fill (empty, one of each, 10, 40, 150), the reshuffle seed, the light, dev mode,
    and the pieces' size (60%, 80%, as modelled). The island widens to fit, as a stand-in for real
    growth.
- **The rating form:** `sketches/_forms/step-6-knick-knacks-r1.html` (all 37 with links to the
  bench, and ten questions: tray size, piece size, the beach, pieces afloat, the glow, motion,
  crowding, dev mode, how much to choose, and what's next). The reply-form template gained two
  optional fields for it: per-item links and a row of links under the intro.

### After the ratings (2026-12-13)

- **The tray** is recorded in `sketches/sections/guestbook/knick-knacks/tray.json` (19 pieces).
  The island view shows the tray by default (`?set=all` for the whole round).
- **Fixed:** the picnic cloth, the floppy disk and the mushroom (plus the birdhouse, dovecote and
  snake, which had the same cause). Their marks were separate two-sided cards sorted against their
  parent by centre point, so they popped behind it or showed through from behind as a piece
  turned. Now they're **decals**: faces marked `decal: <layer>` in their parent's mesh
  (`k.decal()` in the kit), drawn after it, layer by layer, and hidden when the face turns away
  (`meshFaces` in `site/world/build.js`). The mushroom's spots also lay at the wrong slope; they
  now lie on the cap's facets. `sheet.html` on the bench draws a piece at 12 facings in a row to
  check this.
- **The island:** radius 110 (from 95) and a narrower beach (the meadow at 0.8 of the radius,
  slid back less).
- **The inn** (Ben: bigger, and it should read as an inn): three designs in
  `sketches/sections/guestbook/inns/`, chosen with the island view's Inn switch (`?inn=`):
  01 the coaching inn (a long two-storey front, a porch, a hanging sign with an open book),
  02 the inn with a wing (a bay window, a cupola whose weathervane turns, the sign on a post),
  03 the tall timber inn (three jettied storeys, timber framing, dormers). Each has the paper
  odometer by the door. Today's house is still there as `?inn=today`.
- **Motion in the world:** a moving mesh's vertices carry its pivot, axis and rate (`aMot`,
  `aPiv`; build.js `motionAttrs`), and the paper, dev-void and wire shaders turn them
  (`moveProj` in `shaders.js`). Only islands with moving pieces carry the attributes or set
  `uMoving`, so every other island renders as before. Reduced motion and the lite tier freeze
  them with the rest of the world. Measuring it needs Ben's Pixel (headless runs on a software
  GPU): the island view with `&bench`, at 0 and at 150.
- **Dev-mode glow:** a prop may set `glow` (0–1), which dims and tightens its edges' glow
  (`buildWire` and `LINE_VS`). The island view compares the world's glow, soft (0.3, the default)
  and none (`?pools=`).

## Phase 2: the Guestbook concepts

After Ben narrows the set. Each concept is built on the real site code (a built copy, like the
pop-up workbench) at `sketches/sections/guestbook/<nn-name>/`, with a gallery card in a new
Sections group.

**Variants of Ben's flow.** All share the flow: tap the island; the camera frames it with every
piece in view; a "Sign the guestbook" prompt; tap a piece to open its entry; page through the
book; sign by choosing from the tray, customizing on a turntable (the angle you leave it at is its
facing), then filling in the fields; then the camera shows where it will stand. They differ in
where the book and the tray live:

1. **The book on the sea:** the visitors' book rises over the sea in front of the island, like the
   project folder. Its pages turn like r1-05's, without pop-ups. Signing slides the tray out
   beneath it.
2. **At the lectern:** the book stays in the world. The camera comes down to the lectern by the inn
   and the book opens there, large, with the island around it. The tray waits on the bench beside it.
   This is direction (c) folded into the flow.
3. **Linked, side by side:** the island and the book share the screen (desktop: island left, book
   right; phone: island above, book as a bottom sheet). Turning a page lights up that page's pieces
   on the island, and tapping a piece turns the book to its entry. Signing turns the next blank
   page into the form, with the tray at its foot.

**Alternatives.**

4. **The front desk** (★, direction a): inside the inn, a diorama of the desk with the ledger, the
   pen, the tray of knick-knacks and the odometer. The ledger's pages turn. After signing, the view
   pulls out of the window to the island.
5. **The pop-up visitors' book** (✓, direction b): r1-05's mechanic. Each spread's pop-up is that
   page's guests' own knick-knacks standing up.
6. **The dollhouse inn** (new): the inn's roof lifts off to show the lobby inside: the desk, the
   ledger, and a shelf where the tray's pieces wait. Signing puts your piece on the doorstep, and
   the camera follows it out to its spot.

**Shared rules for every concept:**
- **Demo entries** in the prototypes only, never shipped.
- **Fill levels** of 0 (launch day), 8, 40 and 150 entries.
- **After signing,** the visitor sees their piece in its spot as a pencil-outline "pending" ghost,
  visible only in their own browser until Ben approves it.
- **The odometer** at the inn.
- **Copy slots** for the invitation and the prompts.
- **Nothing is saved:** the real API comes after the winner.
- Phone and desktop, reduced motion, dev mode, and the lite tier.

### Phase 2, built (2026-12-13)

All six concepts are built on the real world code, each a page of its own:
http://masamune:8472/sections/guestbook/concepts/ (the index), with cards in the gallery's
**Sections · Guestbook** group. Sources are `sketches/sections/guestbook/<nn-name>/`
(`concept.js`, `concept.css`, `notes.md`); `npm run guestbook` (`tools/guestbook.mjs`) builds them
into `sketches/sections/guestbook/concepts/`. Every page opens on the world; tap the Guestbook.
The folded **Prototype** panel (top left) switches the fill (0, 8, 40, 150), the inn, light and
dev mode, jumps between the six, and forgets your pending entry.

**Shared layer** (`sketches/sections/guestbook/_shared/`): invented visitors (`demo.js`; No. 1 is
Ben, a copy slot; the snake turns up about one time in 30), the island refit (`island.js`: the
pieces laid out from the entries, the inn and its anchors), the book (`book.js`: one entry per
page, a spread on wide screens, page turns, swipe and arrow keys), the signer (`signer.js`: the
tray, the turntable whose angle is the facing, colour and choice chips, the fields, the place
step; the snake unlocks with the Konami code or five taps on the tray), the pencil overlay, the
paper odometer by the door, and the pending ghost (kept in `localStorage`, so it survives a
reload).

**The world's dev hook:** `window.__world` (`site/world/main.js`, off in production) lets a
concept own an island's landing (`own(group, {enter, leave})`), frame any box, read screen
positions that ride the island's bob, take taps and frames, and rebuild the world.

**How each one handles filling up** (Ben left this to phase 2):

| Concept | The idea | When the island fills |
|---|---|---|
| 01 The book on the sea | The book surfaces over the sea, tipped back; the pages on show are ringed on the island, and a tapped piece turns to its page | The island holds the newest 60; older guests are **pressed** in the book (a flat drawing on their page) |
| 02 At the lectern | The book lies open on a reading stand in the world, mapped onto the desk every frame; it lifts to read and goes back down | The island **widens** as entries come |
| 03 Linked, side by side | A register beside the island (a bottom sheet on phones); hover draws a leader line, chips filter by piece | **Annex islets** of 50 each, with a signpost, moor beside the island |
| 04 The front desk | The door opens into a paper room: a key rack of numbered pigeonholes, the book on the counter, a bell to sign | The newest 40 stand **outside**; everyone has a pigeonhole on the **rack** |
| 05 The pop-up visitors' book | One guest per spread, their piece standing up as a pop-up, with a printed map of where it stands | **Seasons**: the island shows this season and the last; ribbon tabs page through the rest |
| 06 The dollhouse inn | The roof lifts off a bigger inn: six rooms, each with the newest guests' pieces | A **room queue**: signing takes the oldest room, and its guest walks out of the door to a spot on the island |

**Prototype shortcuts:** nothing is saved (the real API comes with the winner); 06 rebuilds the
world when a guest moves out, which hitches; 03 reloads after signing when annexes exist; real
performance with 150 pieces still needs Ben's Pixel.

### Phase 2, round 2: going in to the front desk (built 2026-12-13)

Ben's verdict on round 1 (below) asked for three variants of 04's idea: go in to the inn's front
desk to read and sign, with no pigeonhole rack, a bigger and more substantial book (closed on the
desk until tapped), more entries a page, 05's printed map with each entry, a bell that clearly
says it signs, and on the island, a tapped knick-knack as a shortcut into the book at its entry.
All three do every one of those; they differ in the room, the book and the page.

| Variant | The room | The book | A page |
|---|---|---|---|
| 07 The reception | Straight on at the counter, painted in CSS: the timber frame, a leaded window, lantern, stair, clock, cork board, the chart of the islands | Lies closed on the counter, tilted toward you; stands up and opens | Three large entries, each with its knick-knack, words (clipped, "Read on ›") and printed map |
| 08 The paper lobby | Drawn with the world's kit (`lobby.js`), a three-quarter view into the lobby: fire, stair, clock, bench, lamp light | The register lifts off the desk and grows into the open book | A ruled register: eight rows (number, piece, name, words, a small map); a row opens its slip |
| 09 The book up close | Looking down at the desk: oak boards, the lamp's pool, ink and quill, postcards | Fills the screen: thick, brass corners, ribbon, month tabs cut into the fore-edge | Entries run on as many as fit (four to six), words in full, with the map |

The bell in each: a tent card "Ring to sign / the guestbook" (07), a paper tag (08), a big brass
bell with a plate that glows once (09). Signing is 04's: ring, the signer, the place step outside
in pencil, then back in, the book open at your entry. Each island grows lobes as it fills, and
opens with the tall timber inn.

**Shared layer, new** (`sketches/sections/guestbook/_shared/`): `frontdesk.js` (the door tag
outside, the circle reveal in and out, the piece-tap shortcut, "See it on the island", the bell
and its ding, signing), `ledger.js` and `ledger.css` (the physical book: boards, page block,
headband, cover, ribbon, month tabs, three layouts, the slip, pagination that measures the flow
layout), and `map.js` (the engraved iso chart of the island with the guest's spot ringed). The
island refit (`island.js`) also returns its outlines and the inn's footprint for the map, and
grows lobes (`growth: 'lobes'`).

**The fill study** (`sketches/sections/guestbook/fill-study/`, its page under the same index):
40, 80, 120, 160 and 200 guests, three ways, on a contact sheet
(http://masamune:8472/sections/guestbook/fill-study/fill-study.jpg). The island itself holds about
90 in all three.
- **Lobes:** the island's own field (`site/world/grow.js`, now exported) smooth-unions a rounded
  lobe onto the nearest coast once 55% of the dry spots are taken: none at 40 or 80, 2 at 120, 3
  at 160, 5 at 200. Land is only added; nothing moves.
- **Annex islets:** the first 90 on the island, then an islet with a signpost per 40 more (1, 2
  and 3 islets at 120, 160 and 200).
- **Cap:** the newest 90 on the island; the rest only in the book.

### The mix: 10 the lobby and the book (built 2026-12-15)

Ben's verdict on round 2 (below): 08's paper lobby with 09's book. Concept 10
(`sketches/sections/guestbook/10-lobby-and-book/`) is that:
- **The room:** 08's lobby, drawn with the world's kit. Its `lobby.js` is a copy, so 08 stays as it
  was rated; the book on the desk is now 09's (thick, dark cloth, brass corners, gilt title, month
  tabs standing out of the fore-edge, the ribbon).
- **The book:** 09's ledger: entries running on, as many as fit, each with its printed map; month
  tabs, the ribbon, the slider. Tapped on the desk, it lifts to the middle of the room still closed,
  then opens; "Put it back" lays it down again.
- **The bell:** 08's paper tag, "Ring to sign / the guestbook", kept in the corner while reading.
- **Outside:** a tapped knick-knack goes in, open at its entry (unchanged).
- **Filling up:** lobes up to 160 guests (`max: 160` with `growth: 'lobes'`), then the newest 160
  stand outside and the rest are only in the book. Its Fill row: 0, 8, 40, 120, 160, 250.

Next: building it for real (the API for entries and approval, and the admin app's tab), once Ben
has seen 10.

## Phase 3: building it for real (plan, 2026-12-16)

Ben approved concept 10 on 2026-12-16 ("This turned out excellent… proceed"). This phase turns it
into the site's Guestbook: the real island and lobby in `site/`, entries stored by the API, the
approval queue in the admin app, and an ntfy push for each new entry. Decision 12 of
`docs/build-plan.md` still holds: entries wait for approval; name, optional website, optional
place, a message up to about 500 characters; no email; a hidden field, a minimum time to fill the
form, a per-address limit with hashed addresses, and `rel="nofollow ugc"` on website links.

**Settled here (not Ben's call):**
- **Spots are fixed at approval.** The admin app lays out the island with the same code as the
  world (the refit, lobes and cap, from `_shared/island.js`, made incremental in
  `site/world/guestbook/layout.js`) and sends each approval's spot, lobes and moves; the API checks
  the island's version (a stale tab gets a 409) and stores them. (The plan first had the server do
  the layout; doing it in the browser keeps the API free of the world's code.) Nothing on the island ever moves: removing an entry frees its spot
  for a later guest; past 160 on the island, the oldest steps off (into the book only) and the new
  guest takes a free spot. Lobes are stored too, so the island's shape never shrinks.
- **The pencil ghost** is shown only in the visitor's browser: the spot the island gives them now.
  The browser sends that spot with the entry (`want`, schema version 3), and approval gives it to
  them if it's still free, so the piece stands where they saw it. (Fixed 2026-12-17: the spot is
  seeded by the entry's id, which doesn't exist while signing, so without `want` the piece always
  landed somewhere else. Ben spotted it on staging.) The browser keeps a token for its entry; once the entry is approved or deleted,
  the ghost goes, and an approved one is ringed once on the next visit ("Yours").
- **What ships:** the 19 tray pieces (the snake still secret, still the Konami code or five taps),
  the tall timber inn, the paper lobby, the book (flow layout, month tabs, ribbon, printed maps,
  the slip), the signer with its four steps, the bell's paper tag and ding (muted with the site),
  the odometer, the knick-knack shortcut. No demo entries ship.
- **Spam and limits:** a honeypot field; at least 8 seconds from opening the signer to sending; 3
  entries per address per day and 200 pending at most (past that the form says the book is full
  for now); the server checks the piece, its choices and every length again.
- **The API:** `GET /api/guestbook` (approved entries, public, cached briefly), `POST
  /api/guestbook` (sign), `GET /api/guestbook/mine` (a pending entry's status, by its token), and
  behind the login `GET /api/admin/guestbook`, `POST …/:id/approve`, `DELETE …/:id`. Schema version
  2 adds the `guestbook` table. Staging and production keep separate databases, as now.
- **The admin app's Guestbook tab:** the queue, newest first: the knick-knack on its turntable, the
  words, the spot it would take on a small printed map; Approve or Delete. Below, the approved
  entries with Remove. A badge counts pending entries.
- **Tests:** layout (same approvals → same island; approving never moves a placed piece; removal
  frees a spot; the cap), the API routes and limits, the tab (smoke, with the API mocked), and the
  page with WebGL and without.

**Ben's calls** (the reply form `sketches/_forms/step-6-guestbook-build.html`), answered
2026-12-16, every one as recommended:
1. **Approved entries come from the API at runtime**: the world fetches them and lays out the
   island in the browser, so an approval shows at once and visitors' words never enter git.
2. **The push:** its own ntfy topic; a tap opens the admin app's Guestbook tab at that entry.
3. **No editing:** approve, delete, or remove.
4. **Without WebGL:** the book and the signer on a plain page; the place step is skipped and the
   island picks the spot.
5. **No. 1:** Ben signs it himself on the live site right after launch, through the same queue.
6. **Staging:** a `?demo` switch shows the invented visitors without touching the database.

**Order of work, once answered:** the front end in `site/` (island, lobby, book, signer, plain
page) on a local API; then the API and its tests; then the admin tab; then ntfy; then staging (the
new settings in the API's `.env` on the VPS, with Ben's OK) and a pass on his Pixel.

### What was built (2026-12-16)

- **`site/world/guestbook/`**: `index.js` (`prepare()` before the world's first build: the entries
  from `GET /api/guestbook`, or `?demo=N` outside production; `start(W)` once the world is up),
  `layout.js` (the island's state `{ lobes, spots }`: `place`, `remove`, `apply`, `info`),
  `section.js` (the odometer, the pencil ghost, "yours"), `lobby-room.js` (concept 10), the shared
  pieces copied from the concepts' `_shared/` (`frontdesk`, `ledger`, `signer`, `map`, `overlay`,
  `pick`, `turntable`), the 19 tray models in `pieces/`, the inn, `data.js` (the API calls and the
  `gb-mine` token), `demo.js`, and `plain.js` (the plain page).
- **Copy slots:** `content/guestbook.yaml` (the book's invitation, the line over the tray, the
  write and place steps' lines, and the line after signing).
- **The API:** `api/guestbook.js` (limits, checks, the ticket, the ntfy push) and schema version 2
  (`guestbook`, `guestbook_island`, `kv`). `api/guestbook-pieces.json` is each piece's choices, for
  the server's checks: `node tools/guestbook/pieces.mjs` rewrites it, and a unit test fails if it's
  stale.
- **The push:** set `NTFY_TOPIC` (and optionally `NTFY_SERVER`, `NTFY_TOKEN`, `SITE_URL`) in the
  API's `.env`; without a topic, nothing is sent.
- **The admin app:** `site/admin/guestbook.js` (loaded with the tab); `#guestbook/<id>` opens it
  at that entry; the tab's badge counts the queue.
- **The plain page:** `/guestbook/` without WebGL mounts the same book and signer
  (`[data-guestbook]` in `site/pages/world.mjs`, mounted by `site/entries/world.js`).
- **Tests:** `test/unit/guestbook-layout.test.js`, `test/unit/guestbook-api.test.js`, and smoke
  tests for the island, the plain page (signing), and the admin tab; every smoke test gets an
  empty mocked guestbook API.

## Ben's answers to the plan (2026-12-12)

Summary:
- **37 pieces**, the maybes included. The bench as proposed, with the sandy beach. Ben rates the
  pieces in a reply form. **Pieces first, then the concepts.**
- **All six directions get built:** ★ for 1, 2, 3, 4 and 6, ✓ for 5. "Actually visualizing them
  with the built prototypes will be essential for narrowing down the direction."
- Invented demo visitors. **Ben signs first at launch** (entry No. 1). The pending ghost, yes.

Verbatim:

```
# Step 6: my answers on the Guestbook plan

## 1 · Which pieces get modelled

- Answer: 37, with the maybes (Claude’s pick)

## 2 · The knick-knack bench

- Answer: Approve (Claude’s pick)

## 3 · The sandy beach

- Answer: Yes, try it (Claude’s pick)

## 4 · How you rate the pieces

- Answer: A reply form (Claude’s pick)

## 5 · The order of the phases

- Answer: Pieces first, then concepts (Claude’s pick)

## 6 · The six directions

- 1 · The book on the sea: ★ Love
- 2 · At the lectern: ★ Love
- 3 · Linked, side by side: ★ Love
- 4 · The front desk (your ★ a): ★ Love
- 5 · The pop-up visitors’ book (your ✓ b): ✓ Keep
- 6 · The dollhouse inn (new): ★ Love
- Notes (other directions, mixes): I quite like the sound of all of these, to be honest. Actually visualizing them with the built prototypes will be essential for narrowing down the direction. There are a lot of promising possibilities here.

## 7 · Demo entries

- Answer: Invented visitors (Claude’s pick)

## 8 · Launch day

- Answer: Yes, I’ll sign first

## 9 · After signing

- Answer: Yes (Claude’s pick)
```

## Ben's ratings of round 1 (2026-12-13)

Summary:
- **The tray (19):** 16 ★ (lantern, flag, paper boat, cairn, beach umbrella, pumpkin, birdhouse,
  windmill, dovecote, duck, crab, paper crane, hourglass, pinwheel, candle, the garter snake) and
  3 ✓ that need fixes (picnic blanket: its cloth flickers; mushroom: the spots stick out; floppy
  disk: its decals pop in and out as it turns). 18 cut, including every seasonal piece; the
  secret snake stays.
- Tray of 16–20. Pieces stay as modelled; instead the island may grow and **the inn should get
  bigger and read as an inn** ("explore possibilities"). The beach stays, **a little narrower**,
  so the meadow has more room. Pieces afloat: yes. The glow: right as it is.
- **Motion: all of it**, especially the windmill and pinwheel, if it doesn't hurt performance with
  many pieces (test it). Dev mode: smaller, fainter light pools, compared with none at all.
  How the island fills: phase 2. Choices: about right. Next: straight to the six concepts.

His reply, verbatim:

```
# Step 6: my ratings of the knick-knacks, round 1

## Mark each piece

**★ Love (16):**
- Lantern
- Flag on a pole
- Paper boat
- Cairn
- Beach umbrella
- Pumpkin
- Birdhouse on a post
- Windmill
- Dovecote
- Duck
- Crab
- Paper crane
- Hourglass
- Pinwheel
- Candle
- The garter snake

**✓ Keep (3):**
- Picnic blanket and basket — I like this concept a lot, but I'm seeing flickering and inconsistent appearance of the picnic blanket surface. Check screenshots from a number of angles and see if you can diagnose and fix?
- Mushroom — I love this concept, but the white spots appear as though they are sticking out (perpendicular from the surface of the mushroom cap) rather than laying flat on the surface. Take some extra screenshots and examine closely and fix?
- Floppy disk — take some extra screenshots from multiple angles and doubke-check for consistent appearance of surface decals; I'm seeing them flicker and pop in and out a bit as the model turns.

**✗ Cut (18):**
- Bicycle
- Flower pot
- Sapling
- Scarecrow
- Beach hut
- Snail
- Frog on a lily pad
- Rabbit
- Owl on a stump
- Stack of books
- Gramophone
- Game cartridge
- Little CRT
- Die
- Playing card on its edge
- Snowman
- Jack-o’-lantern
- Painted egg

**Group notes:**
- Seasonal and secret: I'm deciding the cut the seasonal knick-knacks, but let's keep the secret snake.

## 1 · How big is the tray?

- Answer: 16–20 (Claude’s pick)

## 2 · How big are the pieces on the island?

- Answer: As modelled
- Notes: I don't want to make the knick-knack pieces any smaller. But to compensate, it may make sense to adjust the size of the guestbook island, and make the inn a larger structure so that it clearly stands out (it kind of just looks like a generic house right now). Let's explore possibilities.

## 3 · The sandy beach

- Answer: Keep it, but narrower
- Notes: I think we should make the beach slightly narrower. It seems like the meadow consis gets crowded long before the beach is full, so we want a slightly altered beach/meadow surface area ratio that gives the meadow a bit more space. Not a huge adjustment, though.

## 4 · Pieces afloat

- Answer: Yes (Claude’s pick)
- Notes: Yes, I love these. Keep them.

## 5 · The glow at night

- Answer: About right
- Notes: Looks right to me. No adjustment needed on the night glow for now.

## 6 · Motion in the world

- Answer: All of it (Claude’s pick)
- Notes: Ideally would love to have the motion, especially the turning windmill and pinwheel. But we'll need to test to ensure this doesn't tank the site's performance, especially with many knick-knacks in place.

## 7 · When the island fills up

- Answer: Leave it to phase 2
- Notes: Let's explore options and concepts in phase 2. I could imagine solving this in a few different ways, or a combination.

## 8 · The pieces in dev mode

- Answer: Smaller, fainter pools (Claude’s pick)
- Notes: Agreed, currently these pools of light look blown out and foggy. They should be much smaller and fainter for the knick-knacks. Maybe removing the light pools for knick-knacks altogether is also worth considering? I think I'd like to compare the options.

## 9 · How much can a visitor choose?

- Answer: About right (Claude’s pick)
- Notes: Yes, this seems about right.

## 10 · Then what?

- Answer: Straight to the six concepts (Claude’s pick)
- Notes: Straight to concepts; we have a solid list of knick-knack pieces now, and only a few need fixes/revisions.
```

## Ben's ratings of the six concepts (2026-12-13)

Summary:
- **04 The front desk ✓, the strongest**, with refinement: tap the island and see every piece
  without the book on screen, then *enter the inn* to the front desk to browse and sign. The
  pigeonhole rack is cluttered and repeats the island; the book should take centre stage, larger,
  perhaps with more entries per page. The bell to sign is very good, but needs a label or a clear
  call to action.
- **05 The pop-up book ✓** for its printed map of where each piece lives; one spread per entry is
  too slow to page through.
- **Cut:** 01 the book on the sea, 02 at the lectern (solid, but the desk inside the inn wins),
  03 side by side (strong UX, but no physical book), 06 the dollhouse.
- **Next: another round of three front-desk variants.** Ideas to mix: no rack and a bigger book;
  a more detailed front-desk scene behind it; the book closed on the desk until tapped open;
  clearer signs that the bell signs; a more substantial book; more entries per page; the printed
  map with each entry; and on the island, tapping a piece enters the inn, opens the book and turns
  to that entry.
- **Filling up:** pressed in the book, annex islets or the island widening. He wants screenshots
  at 40, 80, 120, 160 and 200 guests of (a) the island growing lobes and (b) annex islets, then
  he'll pick one, or cap the pieces on the island and keep the rest in the book.
- **The inn: 03, the tall timber inn** ("the clear winner"). Dev glow: soft. Motion on the Pixel:
  a steady 60 fps at 150 and at 0. The decal fixes: right now.

His reply, verbatim:

```
# Step 6: my ratings of the six Guestbook concepts

## Mark each concept

**✓ Keep (2):**
- The front desk — This is the strongest concept, but still needs a bit of refinement. I like the idea of selecting the Guestbook island, having the camera zoom/pan there, and being able to view all the existing knick-knacks without also having the guestbook itself on screen. Then I like the flow of "entering" the inn to visit the front desk for browsing and signing the guestbook. The pigeonhole rack feels a little cluttered, and duplicates the island exterior overhead view as a way to look at all of the existing knick-knacks. I would prefer to have a more detailed "front desk" scene where the guestbook itself takes center stage. And if the guestbook itself is larger, I wonder if it could become possible to include more entries per page without making the book feel cramped. Having the bell to the side, always present as a way to jump to the signing flow, is very good; but it needs a label or some kind of UI CTA indicating that that's what the bell does.
- The pop-up visitors' book — From this prototype, I like the inclusion of the printed map showing where a given knick-knack lives on the island. Having a full two-page spread for every entry is too much, though. It's tedious to flip through so many pages one at a time.

**✗ Cut (4):**
- The book on the sea
- At the lectern — This is a solid concept, but I prefer the guestbook appearing at the front desk inside the inn.
- Linked, side by side — This is a strong UX, but it's missing the tactile/physical element of the actual guestbook itself.
- The dollhouse inn — Clever, but not the direction I want to go. Cut this one.

## 1 · Then what?

- Answer: Another round of concepts
- Which, and what to change: Let's do another round of 3 prototypes, all of which are variants on the concept of entering the inn to visit the front desk and browse & sign the guestbook there. Possibilities I'm interested in exploring (use your judgment to mix and match to present three strong variation prototypes): Eliminate the pigeonhole cubby rack, enlarging the book itself. Add more detail to the surrounding "inn front desk" scene that serves as the backdrop behind the book. Book is sitting (closed?) on front desk when user enters the inn; must tap/click on book to open and browse it. Clearer UI/UX signals that the bell is a shortcut to the guestbook signing flow. Add more detail/depth to the book itself to make it feel like a more substantial physical object. Fit more entries on each book page. Include printed map with each entry showing where that knick-knack lives. When Guestbook island exterior is in focus, tapping/clicking a knick-knack is shortcut to enter the inn, open the book, and jump to that entry.

## 2 · When the island fills up

- Answer: Pressed in the book (01), Annex islets (03), The island widens (02)
- Notes: I'd like you to show me some screenshots of what the island looks like with 40, 80, 120, 160, and 200 guests with (a) the island growing additional lobes to house more guests, and (b) annexing islets to add more space for guests. I'll review how those look, and either choose one, or go with the option of capping the number of recent knick-knacks shown on the island and have the rest simply live in the book history.

## 3 · Which inn?

- Answer: 03 the tall timber inn
- Notes: Tall timber inn is the clear winner here. Really like the look and feel of that one. You did an excellent job on the design. Let's go with that one.

## 4 · The pieces in dev mode

- Answer: Soft (Claude’s pick)

## 5 · Motion on your Pixel

- Answer: Smooth at 150
- fps at 150 and at 0, and anything that stuttered: stays smooth and steady at 60fps for both

## 6 · The decal fixes

- Answer: They look right now
- Notes: Fixed! Great work solving that.
```

## Ben's ratings of round 2 (2026-12-15)

Summary:
- **Build a mix:** 08's 3D papercraft diorama lobby (entering the inn gives a sense of physical
  place, and paper dioramas may come back on the other small islands) with 09's thick book, its
  layout and month tabs. 07 the reception is cut.
- **A page:** entries running on, as many as fit (09).
- **The bell:** 08's paper tag, for a clear call to action.
- **Tapping a knick-knack outside:** keep it as it is (in, open at its entry).
- **Filling up:** the island grows lobes up to about 160 guests, then the cap (the newest stand
  outside, the rest live only in the book).

His reply, verbatim:

```
# Step 6: my ratings of the Guestbook's round 2

## Mark each variant

**✓ Keep (2):**
- The paper lobby — Use the paper diorama lobby interior from this prototype. It's a good UX of entering the inn building and experiencing a sense of physical place. Plus, I suspect we may do something similar with paper diorama displays on the other small islands.
- The book up close — Use the book from this prototype. I like the layout and the month tabs.

**✗ Cut (1):**
- The reception

**A mix you'd like to see, or a fourth idea:**
Use the 3d papercraft diorama lobby (from "The paper lobby") and the thick book with the month tabs from "The book up close".

## 1 · Then what?

- Answer: Build a mix (notes) (Claude’s pick)
- Which, and what to change: Mix, as described above.

## 2 · How much on a page?

- Answer: Running on (09) (Claude’s pick)

## 3 · Does the bell say it signs?

- Answer: Paper tag (08)
- Notes: I like having a paper tag for clear labeling of the CTA

## 4 · Tapping a knick-knack outside

- Answer: Keep it as it is (Claude’s pick)

## 5 · When the island fills up

- Answer: A mix (notes) (Claude’s pick)
- Notes: Your recommendation is good. Island grows with lobes up to about 160 guests, then the cap.
```

## Ben's answers on the build (2026-12-16)

His reply, verbatim:

```
# Step 6: the Guestbook build, my answers

## 1 · Where do approved entries come from?

- Answer: Runtime from the API (Claude’s pick)

## 2 · The push for a new entry

- Topic: Its own topic (Claude’s pick)
- A tap: Opens the Guestbook tab (Claude’s pick)

## 3 · Editing visitors' words

- Answer: Approve, delete, remove only (Claude’s pick)

## 4 · The Guestbook without WebGL

- Answer: Book and signer, spot picked for them (Claude’s pick)

## 5 · Your own first entry

- Answer: Sign it myself after launch (Claude’s pick)

## 6 · Demo entries on staging

- Answer: A ?demo switch (Claude’s pick)
```
