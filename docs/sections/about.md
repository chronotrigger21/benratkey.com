# About: Ben's notes for the section design loop

Ben's notes for the About section (`docs/build-plan.md`, "The section design round"), given in the
step 6 reply form on 2026-12-12, verbatim. Notes for Claude, never site copy.

> **Pepper and the cats: names, coats, personalities:** Pepper - red/brown dachshund. Loyal, stubborn, lazy, snuggly.
> Big Boy - orange tabby cat. playful, erratic, twitchy, cozy.
> Bramble - gray tabby cat. proud, small, insistent, demanding, bossy, loves attention.
>
> **Where the scene takes place (home, garden, study…?):** cozy fictional study/office/lounge with wooden desk, fireplace, bookshelves, computer
>
> **Things about you that could hide as easter eggs:** ASK ME for more ideas when we get to this design round.

- At least one concept is a pop-up and at least one a diorama visitors can turn (step 6, question 9).
- Pepper, Big Boy and Bramble belong to About alone: visitors can't leave a cat or a dog as a
  Guestbook knick-knack (question 2).
- **When the loop starts: ask Ben for easter-egg ideas first.**

## The loop: plan (2026-12-18)

**Approved by Ben on 2026-12-18** through the reply form `sketches/_forms/step-6-about-plan.html`
(http://masamune:8472/_forms/step-6-about-plan.html): the easter-egg brainstorm and the plan's
questions. His answers are under "Ben's answers to the plan"; what they change is in "After Ben's
answers", which overrides the plan below where they differ.

### What's already settled

- **The scene:** a cozy, made-up study, office or lounge: a wooden desk, a fireplace, bookshelves, a
  computer (Ben's notes above).
- **The pets:** Pepper, Big Boy and Bramble, with the personalities in Ben's notes. They live in
  About alone (no cat or dog knick-knacks in the Guestbook).
- **At least one concept is a pop-up and at least one a diorama visitors can turn** (step 6,
  question 9). r3-07's dioramas (`sketches/r3-07-page-in-world`) are the turnable starting point;
  the pop-up kit (`site/world/popup/`) is the pop-up's.
- **What the world already has** (`site/world/geometry.js`, `eggs.js`, `console.js`): the About
  island is "the lighthouse", with a lighthouse, a cottage with a chimney (parchment walls, forest
  roof), a dachshund and three trees. The console's `pet pepper` sends Pepper on a lap of the beach;
  `pet cats` puts two cats asleep by the cottage door; `whoami` shows a copy slot. The island's card
  says "More about Ben", with one item, Bio. The study would be the cottage's inside (its chimney is
  the fireplace's), unless a concept moves it into the lighthouse.
- **Ben writes every word.** The bio and any caption an egg shows are copy slots.
- As always: phone and desktop, reduced motion, dev mode (the Night moss wireframe), the lite tier.

### Phase 1: the easter eggs and the pets

1. **The easter-egg brainstorm** (now): about thirty candidate eggs drawn from what's already public
   on the site (the projects, the posts, the console), grouped, for Ben to mark ★ ✓ ? ✗, plus
   prompts for things only he knows (hobbies, places, objects he loves, what to keep off the site).
2. **The pets bench:** Pepper, Big Boy and Bramble as papercraft models, built from the world's kit
   like the knick-knacks (the world's dachshund is the first draft of Pepper), each in a few poses
   (asleep, sitting, walking, loafing) on the knick-knack bench's turntables, rated before the
   concepts. Reference photos, if Ben wants to give any, stay outside the repo (it's public).

### Phase 2: the About concepts

Built on the real world code, like the Guestbook's, at `sketches/sections/about/<nn-name>/`, with
gallery cards in the Sections group and a folded Prototype panel. Each holds the eggs Ben keeps.
The five directions (Ben rates them; everything not ✗ gets built):

- **(a) The cutaway study (turnable diorama):** the camera glides to the island, the cottage's roof
  and two walls lift away, and the room grows into a big diorama on a kraft plinth (r3-07's rise).
  Drag to turn it; tap things for the eggs; the bio on a card beside it.
- **(b) The pop-up study (pop-up):** the kraft folder opens and the study stands up out of it, like
  the project pop-ups, with pop-up-book tricks the projects don't use: pull-tabs (Big Boy's tail
  swishes), lift-the-flaps (behind the fire screen), a volvelle (a paper wheel that turns).
- **(c) Walk in:** like the Guestbook's lobby: through the cottage door into a paper room drawn with
  the world's kit, a three-quarter view. Swipe between its walls (the desk, the shelves, the fire,
  the window), each a part of the bio.
- **(d) The tunnel book:** the study as layers of cut paper one behind another, seen through the
  front; tilt the phone or move the pointer and the layers shift (pointer parallax, which Ben
  likes). A papercraft form of its own, between the pop-up and the diorama.
- **(e) The lighthouse keeper's room (turnable):** climb the island's lighthouse into a round room
  with windows all round, and turn around inside it: the desk, the fire, the shelves, the sea.

**Shared rules for every concept:** the same eggs and pets; live touches (the fire by the time of
day and season, the window showing the world's sky, the pets asleep at night) as Ben chooses;
copy slots for the bio and captions; demo nothing (no invented facts about Ben, ever); sound only
with the site's sound switch.

### After the concepts

Ben rates them in the gallery; a round of variants or a mix if needed; then building the winner for
real (its page, the island, the plain page without WebGL), as in the Guestbook's phase 3. Contact
follows (question 10 of the form).

## After Ben's answers (2026-12-18)

**The eggs that go into the concepts** (★ 10, ✓ 9; the 15 ✗ are out):
- ★ **Pepper by the fire**, **Big Boy pounces** (it replaces Big Boy loafs), **Bramble sits on the
  bio**, **the computer opens the console**, **the fire keeps time**, **the window**, **the mantel
  clock**, **a breadboard**, **a handheld on charge**, **the garter snake**.
- ✓ **Big Boy's zoomies** (to judge in a prototype: charming, or chaotic and in the way of the
  other eggs?), **name tags**, **the desk lamp**, **the locked drawer** (to judge in a prototype),
  **a mushroom on the sill**, **the server under the desk**, **the bookshelf** (some form of it must
  happen: the 2023 books, or a live or curated feed from Memex of what Ben's been reading and
  watching lately; this meets the after-launch Memex bookshelf in `docs/build-plan.md`, which was
  "a Library island or part of About"), **the Konami code indoors**, **seasonal touches**.
- **Ben's own idea: Claude appears.** A Claude mascot somewhere in the study, as an easter egg,
  because Claude has worked on nearly all his projects.
- **Wisconsin** (Madison, where Ben grew up; still "home"): cheese, cows, cornfields, dairy farms,
  red barns, sunsets, cold snowy winters, only where it fits naturally. Don't force it.
- **Keep off the site:** Ben's private life, human family members, and his home's location (town
  withheld here: this repo is public). Pets only, for now.

**The pets:** a bench round first, iterated until they look polished; readability and fidelity
matter most. Looks:
- **Pepper:** a dachshund, one colour, a brown-red coat; a little black on the ear tips, only if it
  reads cleanly at the models' size.
- **Big Boy:** an orange tabby with white feet, a little white under his face and on his upper
  chest.
- **Bramble:** mostly grey, with a little darker grey or black.
- No photos: from these notes.

**The concepts:** all five directions are ★: (a) the cutaway study, (b) the pop-up study, (c) walk
in, (d) the tunnel book, (e) the lighthouse keeper's room. All five get built.
- **Words:** tried differently across the concepts (bio + captions, bio only, the bio split across
  objects), so Ben can compare.
- **No Ben in the picture:** the empty chair, pushed back as if he just stepped out.
- **Live touches:** the fire by time and season, the window showing the world's sky, seasonal
  things on the mantel. (Not the pets asleep at night.)
- **Sound:** a few small sounds, with the site's mute.
- **Contact:** its own loop after About, linked to it.

### Phase 1, the pets bench: round 1 built (2026-12-18)

- **The pets:** `sketches/sections/about/pets/r1/` (`pepper.js`, `big-boy.js`, `bramble.js`, and
  Claude's `notes.md`). Pepper has 6 poses, Big Boy 5 (including the animated pounce and zoomies),
  Bramble 5 (including the stare for sitting on the bio, and a walk). The format is the
  knick-knacks' plus time: `build(k, o, t)` moves a pet, rebuilt each frame while it moves, as
  the world's eggs are. `local(model, choices, t)` in `site/world/knicks/kit.js` passes `t` on.
- **A new kit shape, `k.loft`:** a faceted tube swept through rings along a curved spine (bodies,
  necks, tails, legs), with per-facet colours for coats. New card stocks: `pupEar`, `marmalade`,
  `ash`, `ashDark`, `earPink`.
- **The bench:** `npm run petbench` (`tools/pets.mjs`) checks every pose with every choice, at rest
  and moving, then builds `tools/petbench/` into `sketches/sections/about/bench/`:
  http://masamune:8472/sections/about/bench/. A line-up at one scale, then a card per pet: drag to
  turn, a strip of every pose, the choices, an inset at the overview's zoom; Dev mode, Night,
  Turning and Moving switches. It reuses the knick-knack bench's turntable (which gained a
  `floor` ground).
- **The rating form:** `sketches/_forms/step-6-about-pets-r1.html`
  (http://masamune:8472/_forms/step-6-about-pets-r1.html): each pet and pose ★ ✓ ? ✗, and five
  questions (detail, sizes, Pepper's ears, the cats' coats, then what).

## Ben's answers to the plan (2026-12-18)

Verbatim, except one redaction: the town Ben named as his home's location is replaced with
[withheld], since he asked to keep it off the site and this repo is public.

```
# Step 6: my answers on the About plan and its easter eggs

## Mark each easter egg

**★ Love (10):**
- Pepper by the fire (Claude’s pick)
- Big Boy pounces (Claude’s pick)
- Bramble sits on the bio (Claude’s pick)
- The computer opens the console (Claude’s pick)
- The fire keeps time (Claude’s pick)
- The window (Claude’s pick)
- The mantel clock (Claude’s pick)
- A breadboard
- A handheld on charge
- The garter snake (Claude’s pick)

**✓ Keep (9):**
- Big Boy’s zoomies — maybe! curious how this would actually look and feel. is it chaotic and distracting, or fun and charming? does it interfere with other easter eggs, or work well?
- Name tags
- The desk lamp
- The locked drawer — Maybe. Curious to see in concept/prototype. Might keep or might cut.
- A mushroom on the sill
- The server under the desk
- The 2023 bookshelf (Claude’s pick) — some form of this should happen. Maybe as you describe, or maybe a live automatic (or curated) integration with Memex so interacting with the bookshelf shows media items I've been consuming recently?
- The Konami code, indoors
- Seasonal touches

**✗ Cut (15):**
- Pepper says no
- Pepper follows you
- Pepper under a blanket
- Big Boy loafs — the watching and pouncing idea is better
- Bramble up high
- Bramble knocks things off
- Petting
- A deck of cards
- A card-catalogue drawer
- Sticky notes
- Meditations on the desk
- A telegraph key
- A corkboard of keepsakes
- A tape recorder
- After midnight

**Ideas of your own (anything: objects, behaviours, jokes, secrets):**
include claude mascot as an easter egg somehow! you've contributed enormously to essentially all of my projects, and you should make an appearance on the website!

## 1 · Things only you know

- Things you’re into (hobbies, games, music, films, food, drink, sports): honestly I think you've already got quite a good sense of this from the sum of the website so far, my projects and repos, and Claude's saved memories about me and my life and my interests.
- Places that matter (where you’re from, where you’ve lived, trips): I grew up in Madison WI and to some extent, that will always feel like "home". I'm fond of Wisconsin. Thematic ideas: cheese, cows, corn fields, dairy farms, red barns, sunsets, cold snowy winters. This may or may not make sense to include in what we're building. Don't feel like you have to force it in if it doesn't make sense.
- Anything to keep off the site: no mention of private personal life, human family members, specific home location ([withheld])

## 2 · Family in the room

- Answer: Pets only (Claude’s pick)
- Notes: Pets only for now

## 3 · The pets bench first

- Answer: Pets first, then concepts (Claude’s pick)
- Notes (poses to add, anything else): Very curious to see how these turn out. It's important for the pet models to be readable and have high enough fidelity that they look polished. We may need to do a few prototype iterations/revisions on this, depending on how it goes.

## 4 · What they look like

- Pepper (red/brown dachshund): all one color. Dachshund. Brown-red coat. A little black on the tips of the ears (include that detail only if it can read cleanly at the size we're designing the pet models)
- Big Boy (orange tabby): orange tabby with white feet and a little white on the bottom of his face and on his upper chest.
- Bramble (grey tabby): Mostly grey with a little bit of darker grey/black.
- Answer: No photos: go from the notes

## 5 · The five directions

- (a) The cutaway study (turnable): ★ Love
- (b) The pop-up study (pop-up): ★ Love
- (c) Walk in: ★ Love
- (d) The tunnel book: ★ Love
- (e) The lighthouse keeper’s room (turnable): ★ Love
- Notes (other directions, mixes): I like all of these ideas and am very excited to see prototype concepts of each.

## 6 · Where your words go

- Answer: Try them across concepts (Claude’s pick)
- Notes: Try different ideas so I can see it in action and decide what I like best.

## 7 · You in the picture

- Answer: Neither (the empty chair)
- Notes: Empty chair - I just stepped out. No actual in-world representation of myself.

## 8 · Live touches

- Answer: The fire by time and season, The window shows the world’s sky, Seasonal things on the mantel

## 9 · Sound

- Answer: A few, with the site’s mute (Claude’s pick)

## 10 · Contact

- Answer: Own loop after About, linked (Claude’s pick)
```

## Ben's ratings of the pets, round 1 (2026-12-18)

**Summary:** 14 poses ★, the three pets and two poses (zoomies, walking over) ✓, nothing cut. 8
sides; sizes about right; Pepper's darker ears with dark tips; both cats' coats right. The one
fault on all three: **a gap where the head meets the body** from some angles, and **gaps where
the legs meet the body** in Big Boy's zoomies (and, barely, Bramble's walk). Next: **a round 2 of
the pets** to fix them; then Pepper is "good to go".

```
# Step 6: my ratings of the pets, round 1

## Mark each pet and pose

**★ Love (14):**
- Asleep by the fire
- Lying, head up
- Curled up
- Sitting
- Standing
- Trotting
- Watching (crouched)
- Pounce
- Sitting
- Standing
- Sitting on your page (staring)
- Sitting, proud
- Loaf
- Standing

**✓ Keep (5):**
- Pepper overall
- Big Boy overall
- Zoomies
- Bramble overall
- Walking over

**Group notes:**
- Pepper: Poses are great, and model itself is good. From certain angles, there appears to be an empty gap of space where the head connects to the body. If this can be corrected, I think Pepper is good to go.
- Big Boy: Similar to Pepper - from some angles there is a gap between head and body. The "zoomies" animation also introduces gaps where the legs connect to the body. The model overall is good.
- Bramble: Bramble also sometimes has a gap between head and body, depending on the camera angle. The walking animation has some barely-noticeable gaps between the body and the rear legs. Model is good.

## 1 · How faceted?

- Answer: 8 sides (Claude’s pick)

## 2 · Their sizes against each other

- Answer: About right

## 3 · Pepper’s ears

- Answer: Darker shade + dark tips (Claude’s pick)

## 4 · The cats’ coats

- Answer: Big Boy’s stripes: right (Claude’s pick)
- Answer: Bramble’s markings: right (Claude’s pick)

## 5 · Then what?

- Answer: Round 2 of the pets first
```

### Phase 1, the pets bench: round 2 built (2026-12-18)

`sketches/sections/about/pets/r2/` (round 1 kept as rated): the gaps closed. The neck now runs
on into the skull and closes there; each leg starts well inside the body, closed; the tail's base
too (it showed as a notch on Pepper's rump from behind); and the rump's end is rounded. Nothing
else changed. The bench shows round 2 by default (`?r=r1` for round 1), and `?t=<s>` freezes the
motion at a moment. Details in `r2/notes.md`. No reply form for this round: a short check by Ben.

**Approved by Ben on 2026-12-18:** "You fixed the issues I noticed. Great work Claude. Let's proceed
to the next step." Round 2 is the set the concepts use. Phase 1 is done.

## Next: phase 2, the five About concepts (handoff, 2026-12-18)

For a fresh session. Build all five directions (Ben ★'d every one): (a) the cutaway study,
(b) the pop-up study, (c) walk in, (d) the tunnel book, (e) the lighthouse keeper's room. Use
"After Ben's answers" above for what goes in (the 19 eggs, Claude appearing, Wisconsin only where
it fits, the empty chair, the live touches, sound, words tried differently across concepts) and
what stays out (private life, family, his home's location).
- **Where things go:** `sketches/sections/about/<nn-name>/` (`concept.js`, `concept.css`,
  `notes.md`), with a shared layer in `sketches/sections/about/_shared/`, built on the real world
  code like the Guestbook's concepts: `tools/guestbook.mjs` and `sketches/sections/guestbook/` are
  the pattern (a build step into a `concepts/` index, the world's dev hook `window.__world`, the
  folded Prototype panel, gallery cards in a Sections group).
- **The pets:** `sketches/sections/about/pets/r2/` (no imports; `build(k, o, t)`, rebuilt each
  frame while they move). Copy them into the concepts' shared layer rather than importing across
  rounds, so a concept stays as rated if the pets change later.
- **Open questions to settle while building, not before:** how Claude appears (ask Ben, or offer
  a few small options in the concepts); the bookshelf as the 2023 books or a Memex feed (a
  stand-in is fine in prototypes); the zoomies' dash and the locked drawer, both to judge in a
  prototype.
- **Before launching builder subagents** (Ben's usual: parallel builders, then gallery cards and a
  reply form to rate), update `sketches/_shared/BUILDER.md` with the new session's scratchpad path
  (see its round 3 section).

### Phase 2: the five concepts built (2026-12-19)

Built one by one in one session (no builder subagents), on the real world code like the Guestbook's.
`npm run about` builds every `sketches/sections/about/<nn-name>/concept.js` into
http://masamune:8472/sections/about/concepts/ (`tools/about.mjs`; it also writes `_shared/books.js`,
the 39 books of 2023). `?in` opens a concept straight in; the folded Prototype panel sets the light,
season, weather and dev mode, and jumps between the five. Gallery cards: Sections · About.

| Concept | Way in | Words | Claude | Eggs of its own |
|---|---|---|---|---|
| 01 the cutaway study | the cottage rises into a diorama; drag to turn | bio card + a caption slot on every tag | a paper spark on the shelves | zoomies, the locked drawer |
| 02 the pop-up study | the folder opens, the study folds up | under three lift-the-flaps (blind, note, fire screen) | a postcard on the mantel | pull-tab (Big Boy), the season wheel |
| 03 walk in | the door grows and swings open; swipe between four walls | split across the walls | a sticker on the monitor | zoomies up the bookcase |
| 04 the tunnel book | four cut-paper layers, pointer or tilt parallax | the bio only | a greeting in the console (a slot) | |
| 05 the keeper's room | up the lighthouse; drag to look round | a logbook + name tags | a boxy critter under the desk | the locked drawer, a Memex shelf stand-in |

Every concept has the ★ and ✓ eggs (Pepper by the fire, Big Boy pounces, Bramble sits on the
words, the console, the fire by time and season, the window's sky, the clock and Time Travel, the
breadboard, the handheld, the snake, the lamp, the mushroom, the server, the 2023 books, Konami
indoors, seasonal touches), the empty chair, sound behind the site's switch, reduced motion, and a
phone layout. Wisconsin: a red barn print over the mantel in 01 to 04.

**How it's built:** the room is painted on a 2D canvas with the world's kit models
(`_shared/paint.js`, a depth-sorted painter with a cache per angle), not WebGL; `_shared/room.js`
runs the pets, eggs and tags; `_shared/furniture.js` is the study's furniture; the round-2 pets are
copied into `_shared/pets/`. The world's dev hook gained `amb`, `onAmb`, `console`, `setMode` and
`onKonami` (`site/world/main.js`, off in production).

**Ratings:** the reply form is http://masamune:8472/_forms/step-6-about-concepts.html.
