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

## The loop: plan (draft, 2026-12-18)

Waiting on Ben's answers in the reply form `sketches/_forms/step-6-about-plan.html`
(http://masamune:8472/_forms/step-6-about-plan.html): the easter-egg brainstorm, plus the plan's
open questions. Everything below can change with his answers.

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
