# The Guestbook: the section design loop

The first loop of step 6's section round (`docs/build-step-6.md`). Ben's seeds are in
`docs/build-plan.md` (decision 12 and "The section design round"); his brainstorm answers are in
`docs/build-step-6.md`.

**Status: approved by Ben on 2026-12-12** through the reply form
(`sketches/_forms/step-6-guestbook-plan.html`); his answers are under "Ben's answers to the plan".
Phase 1: the 37 models, the bench and the rating form are built (2026-12-12), waiting for Ben's
marks.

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
