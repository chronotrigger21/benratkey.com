# r2-04 Evening edition

**Concept:** r1-26's broadsheet, printed anew through the day. The ambience model sets the paper and the edition: cool morning newsprint with window light, flat midday, a lamplit evening edition, and a late edition read under a lamp in a dark room. "See also" cross-references (after r1-21) link posts on the post page and, lightly, on the front page.

**Pages:**
- Front page (today's edition): `#/`
- The Wire: `#/wire`
- Post: `#/post/advice-to-my-past-self` (every post has a page in the same template, so the cross-references go somewhere)
- Back issues, a calendar of editions: `#/issues` (opens on the latest month), e.g. `#/issues/2023-07`
- A back issue: `#/edition/2024-01-17` (the 2021–2024 front page), `#/edition/2021-10-30` (No. 1)
- The morgue: `#/morgue`

**Judge:**
- Is the palette range right? Use the dev pill's Morning / Midday / Evening / Late buttons. Late is the strongest move: a warm lamp pool in the middle, darker edges. Does it still read as the same paper, or is it too far (or too timid)?
- The masthead's left ear names the edition, with an icon, a "set at" time, and stars (1 to 4, as real papers marked their editions). Is that enough "changes with the time of day", or should the masthead itself change?
- The bulletin box: in the rail, or boxed across the foot of the lead when the rail already holds a series (as on today's front page). Does "Bulletin" earn its place above the fold?
- Back issues as a calendar: an edition is any day a post went to press. Each back issue is laid out by the same rules as today's front page, with older cross-references only. Is the calendar (year tabs, month chips, month grid) the right way in?
- See also: one light line per story on the front page; a full box on the post page. Helpful or clutter?

**Try:** Tap headlines, "See also" links, the series numbers on a post page, "That day's front page", the leaves in the Back issues box, calendar days, and ‹ No. N › on a back issue. The Wire badge in the nav counts unseen telegrams. On the Wire, only unseen ones arrive and print (oldest first, each landing on top). "Receive all" finishes at once. "↺ replay arrival" at the bottom forgets what you've seen. The purple "dev · edition" pill opens the scrubber: time slider, the four edition presets (they glide), a weather override, "Live", and "Wire: 2 unseen" to see the normal return-visit case. The browser back button and reloads work on every URL.

**Shortcuts:**
- **Placeholders:** word counts (1240, 1080, 960, 2310, 870, 1490, 1150, 3420, 2980, in post order) drive the layout; ≥2,000 words spans two columns, ≥1,400 gets a photo slot. The 10 telegrams' dates, times and charges (38–187 words) are invented. **The "See also" relations are placeholders chosen from titles alone** (the round ups with each other; the two interviews; advice ↔ the open letter, books, round up #01; Philadelphia ↔ round up #01 and deepfates; round up #03 ↔ deepfates; books ↔ round up #02). Ben would set the real ones.
- Edition hours: Morning 5–11, Midday 11–16, Evening 16–21, Late 21–5. Edition numbers: one per post day, oldest = No. 1; Vol. = year − 2020.
- Telegram text is the copy-slot prompt printed on tape; blank tape (about one strip per 40 words) stands in for the length. All excerpts, standfirsts, the tagline and post bodies are copy slots. Photos are halftone placeholders.
- Weather only nudges the palette (greyer when overcast, cooler in rain, softer in fog); r1-13's weather of the day sets the ear's word. The scrubber's override lasts for the tab (sessionStorage); seen telegrams persist (localStorage).
- Layout packing is automatic: rows of three by recency, gaps filled with the Back issues / Morgue boxes, otherwise the last item stretches. Some back issues get an "In this edition" list in the rail.
- Reduced motion: the tape prints instantly, no fades, presets jump instead of gliding.

**Tech:** Plain HTML/CSS/ES modules, no libraries. `js/ambience.js` is r1-13's model, unchanged; `js/edition.js` maps the hour and weather to the edition and CSS variables (paper, ink, accent, lamp pool, window shaft, vignette) on one fixed backdrop layer. Hash router in `js/main.js`, views in `js/views.js`, the Wire in `js/wire.js`. Space Grotesk only.
