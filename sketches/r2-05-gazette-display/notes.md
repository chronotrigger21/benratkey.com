# r2-05 Display face

**Concept:** r1-26's Gazette, with the masthead (and the biggest headlines) set in a display face. A 12-column broadsheet where each post's width comes from its length and its position from its date. Form labels on every post, Wire slips pinned to the page, back issues as a stack of yearly editions, and a Wire that also files an automatic service bulletin when a long post is published.

**Pages:**
- Front page (broadsheet): `index.html` or `#/`
- The Wire: `#/wire`
- Post: `#/post/advice-to-my-past-self` (the reference post; every other post uses the same template at `#/post/<slug>`)
- Back issues (the stack): `#/back-issues`
- One back issue, the 2023 edition: `#/edition/2023` (also `2021`, `2022`, `2024`)
- The morgue: `#/morgue`, filtered by form: `#/morgue/letter` (also `roundup`, `review`, `dispatch`, `interview`)

**Judge:**
- The display face: Archivo Expanded 800 is the default. Compare it in place with Krona One and Dela Gothic One (debug panel). Should it also set the lead headline and the post title ("Also the biggest headlines", on by default), or only the masthead?
- Width by length: books I read in 2023 (long) gets 5 of 12 columns and a photo, advice to my past self (short) gets 3 columns, and the interviews box spans 9. Does the rhythm read as deliberate, or uneven? See the 2023 and 2024 back issues, which use the same rules on fewer posts.
- Form labels (Round-up, Review, Letter, Dispatch, Interview) as small stamped tags. They link to the morgue filtered by that form. Are they useful, or just noise next to the series boxes?
- The pinned slips under the lead, the stack of back issues, and the service bulletins in the Wire.

**Try:**
- On the front page, tap any headline, a label tag, the pinned slips, or the "Wire ⌁" ear (it shows how many telegrams you haven't seen).
- In the Wire, unseen telegrams arrive one at a time on top of the pile and type out onto paper tape. Ones you've seen are already printed. "Receive all" finishes the printing at once. "↺ replay arrival" at the foot of the Wire (also in the debug panel) forgets what you've seen.
- On a post page, there are older/newer links, links to the series or to more posts of the same form, and "In print" opens the back issue the post first appeared in.
- In back issues, tap a year's edge to open that edition. Its banner leads back to the stack or to today's paper.
- **Debug pill** (bottom left): masthead face (Archivo Expanded / Krona One / Dela Gothic One; your choice is remembered in localStorage as `r2-05.face`), the "biggest headlines" toggle, a time-of-day scrubber, a weather select, "Live", and the Wire replay.

**Shortcuts:**
- **Placeholders:** the word counts (1,240 / 1,080 / 960 / 2,310 / 870 / 1,490 / 1,150 / 3,420 / 2,980, newest first; they drive the layout), the 12 Wire forms' dates and times (Jun 3 to Dec 6, 2026, with clusters on Jun 3, Jun 24 and Dec 6), and the telegrams' charges (word counts). Photos are halftone placeholders. Every excerpt, standfirst, body paragraph, pull quote and telegram is a copy slot.
- **Service bulletins:** these are automatic. The text is generated from the post title ("NEW ON THE FRONT PAGE STOP WEEKLY ROUND UP 03 STOP AI AND TECH STOP 1240 WORDS STOP"), so it isn't prose in Ben's voice. There are two, at the publication dates of Weekly round up #02 (Jun 11) and #03 (Jun 24). The invented Wire opens on Jun 3, 2026, so older posts have no bulletin. I used "NEW ON THE FRONT PAGE" rather than "NEW IN THE GAZETTE" because the paper is called What Hath God Wrought. Bulletins carry no charge, show the article's length instead, and link to the post.
- **Seen telegrams:** on a first visit, only the newest three count as unseen, so the whole archive doesn't print out at once (Ben found r1-26's Wire tedious). The tape prints the copy slot's prompt, in a dashed slot frame.
- **Layout rule:** span = 3/4/5/6 columns for under 1,300 / 1,300+ / 1,800+ / 2,500+ words. The lead takes 6 to 8 columns. A series box sits where its newest member falls, or beside the lead if the lead is in that series. Rows are packed greedily: an item shrinks to fill a row if it can, otherwise the row stretches. A narrow series box stacks its items.
- **Back issues:** each edition is the front page as it stood on Dec 31 of that year. The 2025 edition is missing because nothing was posted that year, and the page says so. There is no Wire band in back issues, because the Wire started in 2026.
- **Ambience:** r1-13's `ambience.js`, unchanged. The paper shift is softened (55% of r1-13's), the Wire desk darkens slightly, a faint lamp glow appears at night, and the pinned slips' and stacked papers' shadows follow the sun. The dateline's weather shows the preset name. In live mode it updates once a minute.
- **Reduced motion:** the tape prints instantly, slips don't animate in, and the ambience changes without easing.
- The debug pill sits over the page's bottom-left corner on phones.

**Tech:** Plain HTML/CSS/JS (ES modules), hash router, no libraries. Space Grotesk, plus Archivo (variable, `font-stretch: 125%`), Krona One and Dela Gothic One from `fonts-display/` (Fontsource 5.3.1, OFL). `js/ambience.js` is copied from r1-13. Layout packing is in `js/app.js` (`buildItems`, `packRows`), and data is in `js/data.js`.
