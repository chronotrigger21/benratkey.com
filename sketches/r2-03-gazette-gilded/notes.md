# r2-03 Gilded

**Concept:** The r1-26 Gazette, made airy. It has a large masthead with room around it, two wide columns plus a sidebar instead of three, and form labels. Its signature is a gilded drop cap borrowed from r1-24, set as a newspaper ornamental initial: a burnished gold letter on an engraved oxblood ground. It catches the light as you move the pointer, touch the screen or scroll.

**Pages:**
- Front page (broadsheet): `index.html` or `#/`
- The Wire: `#/wire`
- Post page: `#/post/advice-to-my-past-self`
- Back issues (card file): `#/back-issues`, or open at a given card with `#/back-issues/2023-2024`, `#/back-issues/2021-2022` or `#/back-issues/morgue`
- Back issue front pages: `#/edition/2023-2024`, `#/edition/2021-2022`
- The morgue: `#/morgue`

**Judge:**
- The gilded initial: does it feel at home on newsprint, or does it read as manuscript pastiche? The dev pill can switch it between **Boxed** (gold on engraved oxblood, thin gold frame) and **Bare** (just the gold letter with a faint oxblood offset). Which one?
- Airy versus dense: does two wide columns with more white space beat r1-26's three? Is the masthead's extra breathing room worth the scroll on a phone?
- Form labels as small framed tags (Round-up, Review, Letter, Dispatch, Interview): useful, or noise?
- "Latest from the Wire" as a desk-green sidebar of telegram slips (sticky on desktop), and back issues as a card file you flip through: are they charming or fussy?

**Try:**
- Move the mouse, and the gold follows it like a lamp, with a slow, heavy lag.
- On a phone, drag a finger (even mid-scroll) and the sheen follows it; scrolling also sweeps the initial under the light. Where the browser allows it (https), device tilt steers the light; iOS asks permission on the first tap. With no input, the light drifts slowly around where the ambience puts the sun or moon.
- On the Wire, unseen telegrams print onto tape as they scroll into view, one at a time, and are stamped "Received" with the date you saw them. Reload, and they're already printed. "Print all" finishes them at once. "↺ replay arrival", at the bottom, forgets what you've seen.
- In back issues, swipe a card, tap a tab, use ← → or the ‹ › buttons. The front card tips forward and drops to the back of the file. The URL tracks the card.
- Use the purple "dev · ambience" pill (bottom right) to scrub the hour and the weather, or go back to Live. The paper, desk green, shadows and the gold's sheen shift subtly. At night the sheen warms toward lamplight and a faint lamp pool appears at the top of the page.

**Shortcuts:**
- Placeholders: the post word counts are invented (#03 1,240; #02 1,080; #01 960; books 2,310; advice 870; Philadelphia 1,490; open letter 1,150; deepfates 3,420; BEAST 2,980), and they drive the layout: 1,800 words or more spans both columns, and headline size comes from length and age. Telegram dates, times and charges (9–196 words) are also invented. So are the edition groupings (2026, 2023–2024, 2021–2022), the "printed" dates and the Vol./No. numbers.
- The drop cap shows the first letter of the title (W, B, A) as a stand-in. In the real build, it would be the first letter of the first paragraph Ben writes. The slot prompt says so.
- Only "advice to my past self" has a page. Other post titles, and its older/newer links, show a toast. "← benratkey.com" and RSS are toasts.
- Each telegram is a copy slot. Its tape prints the slot prompt, followed by blank tape lengths that hint at the telegram's charge. "Seen" is stored per telegram in localStorage (`r2-03-wire-seen`). The initial style is stored in `r2-03-initial-style`.
- The current front page still shows every post, because there are only nine. Back issues reuse the same layout engine on a subset.
- Reduced motion: the tape prints instantly, the sheen holds one frozen highlight, and card flips and fades are instant.
- The ambience model is r1-13's `ambience.js`, copied unchanged. Season only feeds the dateline label.

**Tech:** Plain HTML/CSS/ES modules, no libraries. The initials are inline SVG: Space Grotesk text, a gold gradient plus an feTurbulence grain, and a sheen gradient moved with `gradientTransform` in a rAF loop that skips off-screen initials and pauses when the tab is hidden. Routing is by hash, with manual scroll restoration on back/forward.
