# Build step 6: the other sections

Step 6 of `docs/build-plan.md`: the knick-knack brainstorm, then the section design round
(Guestbook, About, Contact, Colophon, the 404 page, and Friends after launch), then building each
winner. Started 2026-12-12.

**The Guestbook** (loop: `docs/sections/guestbook.md`) was built for real on 2026-12-16: concept
10, the lobby and the book, in `site/world/guestbook/`, with entries in the API, the admin app's
Guestbook tab and an ntfy push. What went where is under "What was built" in that doc. Next:
About and Contact.

## The knick-knack brainstorm (2026-12-12)

Claude proposed 50 knick-knacks in seven groups (travellers and the inn, garden and growing,
little buildings, creatures, curios from a mantelpiece, digital and nods to the site, seasonal and
secret), each with a few preset customizations, plus 12 questions about knick-knacks and the round.
Ben answered in a reply form, `sketches/_forms/step-6-brainstorm.html` (http://masamune:8472/_forms/step-6-brainstorm.html),
which lists every idea with its customizations. **The reply form became a standing workflow** for
any long set of questions (`~/.claude/CLAUDE.md`, "Asking Ben many questions").

The rules the knick-knacks were drawn to: built from the world's prop primitives
(`site/world/geometry.js`), about bench or lectern height (4–9 units), one clear silhouette and one
strong colour so they read at the overview, and preset customizations only (colour chips from the
card stocks, a variant or two), never visitors' text drawn on an object.

## Summary of Ben's answers

**Knick-knacks.** 14 ★, 20 ✓, 5 ?, 11 ✗ (lists below).
- **The tray holds 16–20.** First, a **prototyping round of the models**, every ★ and ✓ piece, so
  Ben can see them and narrow the set.
- His notes on pieces: the **paper boat** uses the water and shore as well as the land (he loved
  that). The **lantern's** night glow is a favourite. The **cairn** could offer a few different
  structures or layouts. The **bicycle** works only if its detail reads. The **beach umbrella**
  suggests giving the Guestbook island a **sandy beach** ("just spitballing").
- **Pets belong to About:** no cat or dog knick-knacks.
- **Tap to read:** visitors can open the guestbook and flip through it, or tap a knick-knack to jump
  to that guest's entry.
- **Placement:** automatic (a hash picks the spot), and the visitor picks which way it faces.
- **Seasonal and secret pieces:** both.
- **Motion and light:** both (a few pieces move, a few glow at night, all in the shader).

**The round.**
- **One section at a time,** in Claude's order: the **Guestbook alone first** ("a very involved,
  interactive part of the website which will require several rounds of iterative prototyping and
  refinement"), then About and Contact, then the Colophon and the 404 page. **Friends after
  launch.**
- **Concept counts:** the proposed 15 are a starting point; stay flexible, and the Guestbook may get
  a few more.
- **About and Contact:** at least one pop-up and one turnable diorama each.
- **The Guestbook's directions:** (a) the front desk ★, (b) the pop-up visitors' book ✓, (c) in the
  world ✓. Ben's own picture of the flow (verbatim below): the camera zooms to the island with every
  knick-knack in frame; a prompt invites visitors to sign; tapping a knick-knack opens the book at
  that entry; the book can be flipped through; signing means choosing a knick-knack from the tray,
  customizing it (perhaps turning it in 3D), and filling in the fields. He'd like **2–3 variants of
  that flow plus 2–3 of the alternatives.**
- **About:** Ben's notes are in `docs/sections/about.md`. Ask him for easter-egg ideas when that loop
  starts.
- **Contact:** current channels are email, GitHub, and texts for friends. Ben will send an edited
  version of the 2023 contact copy. A letter form vs. revealing the address only: undecided, to
  discuss in that loop.
- **Colophon:** Ben's notes come when that loop starts.
- **Friends:** after launch. Check which of the 2023 neighbours' sites are still alive first, then
  concepts for both the cottages and the campsite's tents.
- **The hit counter:** at the inn (a paper odometer, part of the Guestbook concepts).

**Next:** the Guestbook loop's plan, `docs/sections/guestbook.md`.

## Ben's reply (verbatim)

```
# Step 6: my answers to the knick-knack brainstorm and the section questions

## Knick-knacks

**★ Love (14):**
- Lantern (Claude’s 16) — love the customization options, and I love the extra touch of the after-dark glow
- Flag on a pole (Claude’s 16)
- Paper boat (Claude’s 16) — love this one. It's a great idea to use the water/shore space in addition to the guestbook island landmass itself
- Mushroom (Claude’s 16)
- Windmill (Claude’s 16)
- Snail (Claude’s 16)
- Duck (Claude’s 16)
- Frog on a lily pad
- Stack of books (Claude’s 16)
- Floppy disk
- Little CRT (Claude’s 16)
- Snowman
- Jack-o’-lantern
- The garter snake

**✓ Keep (20):**
- Bicycle — this could be cute as long as the visual detail is readable. Could be cut in favor of better ideas though.
- Cairn (Claude’s 16) — maybe visitor can select from a few different structures/shapes/layouts?
- Picnic blanket and basket
- Beach umbrella — this could be cute, especially if we tweaked the geography of the Guestbook island to include a sandy beach area. (unsure if that's feasible, just spitballing ideas)
- Flower pot (Claude’s 16)
- Sapling (Claude’s 16)
- Pumpkin
- Birdhouse on a post (Claude’s 16)
- Scarecrow
- Beach hut
- Owl on a stump (Claude’s 16)
- Crab
- Paper crane (Claude’s 16)
- Gramophone
- Hourglass
- Pinwheel
- Game cartridge (Claude’s 16)
- Die
- Playing card on its edge
- Painted egg

**? Maybe (5):**
- Dovecote
- Cat
- Dog
- Rabbit
- Candle

**✗ Cut (11):**
- Hat on a walking stick
- Steamer trunk
- Message in a bottle
- Signpost arrow
- Kite — decent idea but probably superseded by others
- Bee skep
- Cactus in a pot
- Telegraph booth
- Teapot
- Typewriter
- Globe on a stand

## 1 · The final set: tray size

- Answer: 16–20
- Notes: maybe we can do a prototyping round to allow me to see what the models for each ✓ and ★ knick-knack would look like? then I can narrow down further to an appropriately-sized set.

## 2 · Pets

- Answer: Keep both for About (Claude’s pick)

## 3 · Tap to read

- Answer: Yes (Claude’s pick)
- Notes: Yes - users viewing the Guestbook island can open and flip through the guestbook itself, or tap on a given knick-knack to jump to that guest's entry

## 4 · Where pieces stand

- Answer: Automatic + visitor picks facing (Claude’s pick)

## 5 · Seasonal and secret pieces

- Answer: Both

## 6 · Motion and light

- Answer: Both (Claude’s pick)

## 7 · How the round runs

- Answer: Claude’s order (Claude’s pick)
- Notes: Yes, let do each of these sequentially, one at a time. The Guestbook alone is a very involved, interactive part of the website which will require several rounds of iterative prototyping and refinement.

## 8 · How many concepts

- Answer: Change some counts (notes)
- Notes: Basically sounds good for starters. We'll stay flexible as we go through these and generate additional concepts, variants, and refined prototypes as needed. May want to generate a few additional concept prototypes for the Guestbook.

## 9 · Pop-up or diorama, and the Guestbook’s directions

- About and Contact: At least one of each (Claude’s pick)
- (a) The front desk: ★ Love
- (b) The pop-up visitors’ book: ✓ Keep
- (c) In the world: ✓ Keep
- Notes (other directions, mixes of these): without having seen any prototypes yet or having a clear idea of the functional UX, what I'm imagining is: selecting Guestbook island causes camera to zoom there. All existing knick-knacks on the island are in frame. There is some kind of button or prompt inviting visitors to sign the guest book and add a knick-knack of their own. Tapping an existing knick-knack opens the guestbook and flips to that entry. Entries can also be browsed by flipping through the guestbook. The "sign the guestbook" UX involves choosing a knick-knack from the tray and customizing it (maybe it can even be examined and rotated in 3d space while doing so), then completing the fields to submit the entry to the guestbook. I think I'd like to see 2-3 prototypes that are variants on this general concept, plus 2-3 other prototypes of the possible alternative concepts.

## 10 · About notes

- Answer: Here now
- Pepper and the cats: names, coats, personalities: Pepper - red/brown dachshund. Loyal, stubborn, lazy, snuggly.
  Big Boy - orange tabby cat. playful, erratic, twitchy, cozy.
  Bramble - gray tabby cat. proud, small, insistent, demanding, bossy, loves attention.
- Where the scene takes place (home, garden, study…?): cozy fictional study/office/lounge with wooden desk, fireplace, bookshelves, computer
- Things about you that could hide as easter eggs: ASK ME for more ideas when we get to this design round.

## 10 · Contact notes

- Channels that are current now: GitHub, Texts for friends, Email
- The 2023 contact copy: Reuse it, edited (I’ll send the text)
- Letters: Not sure yet
- Notes: revisit and discuss this further when we reach this design round.

## 10 · Colophon notes

- Answer: Later, when the Colophon loop starts

## 11 · Friends

- When: After launch
- The list: Check which sites are alive first
- Cottages or tents: Concepts for both
- Notes (additions, removals): Let's revisit this later. Probably get the site launched first and then add the Friends shortly after.

## 12 · The hit counter

- Answer: At the inn (Claude’s pick)
```
