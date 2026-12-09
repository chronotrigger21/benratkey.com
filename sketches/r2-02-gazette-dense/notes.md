# r2-02 Dense

**Concept:** r1-26's Gazette pushed to the upper bound of density. A one-band masthead with a strip of paper tape under it, then a 6-column ruled broadsheet where recency and length alone decide each post's size. On a 1440×900 screen the whole current edition fits above the fold. No form labels; only the two real series get boxes.

**Pages:**
- Front page: `index.html#/`
- The Wire: `index.html#/wire`
- Post page: `index.html#/post/advice-to-my-past-self` (every headline opens the same post template)
- Back issues (the stack): `index.html#/back-issues`, with a paper pulled out: `#/back-issues/2023`
- A back issue: `index.html#/edition/2023` (also `2024`, `2022`, `2021`)
- The morgue: `index.html#/morgue`

**Judge:**
- Density: does the front page still read as a calm, ruled broadsheet or as a grid? Where I think it tips over: (1) at 5–6 columns, the second row of one-column stories, the series box and the index starts to feel like a row of tiles. The vertical rules and the missing card borders hold it back, but only just. (2) On the phone I kept two narrow columns below the lead. That's very dense and headlines wrap to 2–3 lines; a single column would be calmer. (3) On the post page I set the body in two newspaper columns on desktop. That's on brand, but the long copy may read worse than one column.
- The masthead band: is a single-line title strong enough, or did losing r1-26's big stretched masthead cost the paper its character?
- The tape under the masthead: newest 3 telegrams (2 on mid widths, stacked strips on the phone), with a red dot on ones you haven't read. Does it say "the Wire" at a glance?
- Back issues as a fanned stack of folded papers. Pick one and it slides out; its front page unfolds beside the stack (inline on the phone). Then "Unfold this edition" opens the full old front page under an oxblood "Back issue" banner.
- The Wire: forms print only telegrams you haven't seen, one at a time as each scrolls into view (about 2 s each). Ghost bars on the tape stand in for the words, one bar per word of the charge, with STOPs. Is that a fair stand-in for text?

**Try:** Tap any headline, the tape, the "Inside" index, the nav, or the stack. On a post page, "See that front page" jumps to the back issue it was filed in; older/newer links walk the archive. On the Wire, "Receive all" finishes at once. The faint "↺ replay arrival" at the very bottom forgets what you've seen and replays it. The purple "◐ ambience" pill (bottom left) opens the time-of-day scrubber, weather and "Live". `?hour=22&weather=rain` in the URL pins the ambience. "← benratkey.com" and RSS show toasts.

**Shortcuts:**
- Placeholders: all word counts (1,240 / 1,080 / 960 / 2,310 / 870 / 1,490 / 1,150 / 3,420 / 2,980, newest first) and the read times derived from them. Telegram numbers, dates, times and charges (Dec 7 21:40 46 wds, Dec 7 08:12 12, Dec 3 17:05 131, Nov 22 23:58 64, Nov 21 22:30 27, Nov 21 19:47 88, Oct 9 12:20 174, Sep 14 07:55 39, Jul 30 16:02 102, Jul 2 10:15 58). Vol. = year − 2020; No. = posts in that edition. Photos are halftone placeholders.
- Every excerpt, standfirst, paragraph, pull quote and telegram is a copy slot. There's no tagline under the masthead, to save the row.
- Editions are generated: each back issue is the front page as it stood on the day of that year's last post (2024, 2023, 2022, 2021). The current paper's dateline shows today. Telegrams only exist from 2026, so older editions print "No telegrams on file for this edition".
- Layout engine (`pack()` in `js/app.js`): 6/5/4/3/2 columns by width. The lead takes 3; posts of 2,000+ words take 2; series boxes 1 or 2 and can shrink to 1 to finish a row. In a row with a tall item, a one-column story takes the next short story stacked under it. Leftover columns go to the "Inside" index, then widen boxes. Some editions still leave white space under short stories, as real broadsheets do.
- Every post opens a post page with the same slot layout, not only "advice to my past self".
- Ambience is subtle by design: the paper dims and warms at night, a faint lamp glow sits at the top, the Wire's desk darkens, and shadows follow the sun. The dateline shows the weather. Weather (rain, fog) changes only the tint, with no particles.
- Under reduced motion: telegrams appear already printed (and count as seen), with no stamp thump, unfold or fades.
- The Wire's "seen" set is localStorage `r2-02:wire-seen`.

**Tech:** Plain HTML/CSS/ES modules, no libraries. Hash router in `js/app.js`, data in `js/data.js`, and r1-13's `js/ambience.js` copied as-is. Paper textures are inline SVG feTurbulence, the halftone is CSS gradients, and the Morse rule is generated SVG (from r1-26).
