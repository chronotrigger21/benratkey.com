# r3-02 Gazette

**Concept:** The one combined "What Hath God Wrought". It's r2-01 (typefaces, the Front page / Wire / Morgue pill, the Wire, the Morgue, the post page, back issues) with r2-05's masthead layout, its three Wire telegrams pinned and clipped to the front page, and its variable-width columns. No ambience: one fixed daytime palette.

**Pages:**
- Front page: `index.html#/`
- Front page, r2-05 masthead face: `index.html?mast=r2-05#/`
- The Wire: `index.html#/wire`
- The Morgue: `index.html#/morgue`
- Post page: `index.html#/post/advice-to-my-past-self` (every post title opens the same template)
- Back issue: `index.html#/issue/2023` (also `#/issue/2021`, `#/issue/2022`, `#/issue/2024`)
- Debug (masthead face toggle): `index.html?debug#/`

**Judge:**
- **The masthead face.** The default is **r2-01's Space Grotesk** (drawn wide), because you picked r2-01's typefaces and it keeps the whole paper in one family. Flip to r2-05's Archivo Expanded in `?debug` (bottom left) and decide in place. Both fill the full width under the ears.
- Do the pinned slips belong straight under the lead, ahead of the other posts? On the phone they come right after the lead, before the round-up box.
- Width by length: books I read in 2023 and Philadelphia get 5 of 12 columns with a photo, while advice to my past self and the open letter get 3. The thin oxblood bar under each byline shows the length that set the width. Keep the bar, or let the widths speak alone?
- r2-01's Inside box survives under the round-up box. It's partly redundant now that the slips and the year strip exist.

**Try:** Tap the pill, a pinned slip (it opens the Wire), any headline, the "Also on the Wire" ear, or a year in the footer strip (2025 has no issue). On the Wire, the three newest print on a first visit. "Receive all" finishes them, and the slips on the front page then lose their "New" tags. Add `?debug` for the masthead toggle and a Wire replay. Your choice is kept for the tab (sessionStorage `r3-02:mast`). `?mast=r2-01` or `?mast=r2-05` sets it from a link. Back and reload work on every route. "← benratkey.com" and RSS show a toast.

**Phone (Pixel):** the masthead stacks on two lines with the ears side by side under it, as in r2-05. The 12 columns collapse to two: the lead, series boxes and long posts take the full width, and short posts (3–4 columns on desktop) pair up two across, with a rule between them. So advice to my past self and Philadelphia share a row, and length still shows. A short post with no partner goes full width. The three slips stack in one column, staggered left/right with their pins and clip, right after the lead.

**What changed from r2-01:**
- **Ambience is gone completely:** no `ambience.js`, no weather ear, no weather in the dateline, no sheen or lamp glow, and no time scrubber. The paper is r2-01's daytime `#efe6d2`, and the Wire desk is its fixed daytime green.
- **Masthead layout from r2-05:** a "Section · Writing" ear and an "Also on the Wire" ear on top, with the masthead fitted to the full width beneath them. The dateline is now Vol./No. · date · Price (Back issue on back issues).
- **"Latest from the Wire" ear → three pinned slips** (pin, paper clip, pin) in a band under the lead. Each shows its number, date and time, charge, a copy slot, and "New" until you've seen it.
- **Columns from r2-05:** a 12-column grid, recency sets the order, length sets the span, and rows are packed greedily. r2-01's 3-column grid and its zigzag are gone. Series boxes stack when narrow and go two across when wide.
- **Back issues** keep r2-01's year strip and `#/issue/<year>` URLs, now drawn by the new composer with the new masthead (no slips, since the Wire starts in 2026).
- **Wire fix:** the small "What Hath God Wrought" link above THE WIRE ran inline beside the title on desktop in r2-01. It now sits on its own line.
- The compact nameplate on the post and Morgue pages follows the masthead toggle too.
- Small fix: the Inside box showed "2021–21" when a back issue had only one earlier year.

**Shortcuts:**
- Placeholders: word counts #03 1,240 · #02 1,080 · #01 960 · books I read in 2023 2,310 · advice to my past self 870 · Philadelphia and Vibecamp 2,050 · open letter 1,150 · deepfates 3,420 · BEAST 2,980. These drive the layout. The 10 telegram dates and times (Aug 21 to Dec 6, 2026) and their charges (12–192 words) are invented. Photos are halftone placeholders.
- Every standfirst, excerpt, pull quote, post body and telegram is a copy slot.
- "New" on a first visit means the newest three (localStorage `r3-02:wire-seen`). A back issue is the front page as it stood after that year's last post.
- r2-05's other display faces (Krona One, Dela Gothic One), its back-issue stack, its form-label tags and its automatic Wire bulletins were left out, as briefed.
- Reduced motion: the tape prints instantly, and there are no fades or slip hover moves.

**Tech:** Plain HTML/CSS/JS (ES modules), hash router, no libraries. Space Grotesk, plus Archivo (variable, `font-stretch: 125%`) in `fonts-display/` (Fontsource 5.3.1, OFL) for the r2-05 face only. Layout packing is in `js/app.js` (`buildItems`, `packRows`), and data is in `js/data.js`.
