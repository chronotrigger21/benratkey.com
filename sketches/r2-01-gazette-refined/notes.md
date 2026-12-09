# r2-01 Refined

**Concept:** The closest variant to r1-26's Gazette, with its rough edges fixed: the same typefaces, oxblood on newsprint, Morse rule and column rhythm. Form labels replace the invented kickers, the Wire becomes Ben's microblog, and only real series get column boxes.

**Pages:**
- Front page: `index.html#/`
- The Wire: `index.html#/wire`
- Post page: `index.html#/post/advice-to-my-past-self` (every post title opens the same template)
- The Morgue: `index.html#/morgue`
- Back issue: `index.html#/issue/2023` (also `#/issue/2021`, `#/issue/2022`, `#/issue/2024`)

**Judge:**
- Is this "r1-26 but right", or too timid next to the other four variants?
- The masthead row: weather ear | masthead | Wire ear on one line. It's tighter than r1-26's ears stacked above the masthead, but the masthead is a little smaller on desktop.
- Do the form labels (Round-up, Review, Letter, Dispatch, Interview) read better than r1-26's "Books / Letters / Dispatch"?
- The Wire as telegrams with "charge" word counts, and a printout only for what's new. Is it still tedious?

**Try:** Tap headlines, the Inside box, the Wire ear, the topbar tabs, or the year strip in the footer (2025 shows "no issue"). On the Wire, the three newest telegrams print on a first visit. "Receive all" finishes them, and the faint "↺ replay arrival" at the bottom resets them. Revisit and nothing reprints. The small purple clock pill at the bottom right scrubs the ambience (time and weather; "Live" returns to real time). Back and reload work on every route.

**What changed from r1-26** (to compare side by side):
- **Navigation:** the Broadsheet/Wire switch is now a three-way tab (Front page · Wire · Morgue) with the same pressable knob, and every view has its own URL.
- **Masthead:** the ears flank the masthead on one line instead of floating above it, which saves about 80 px of height. The left ear is now the weather, driven by ambience, and the right ear is "Latest from the Wire". The tagline slot is shorter.
- **Kickers:** "Books / Letters / Dispatch" are now form labels. The "From the morgue" tag on Philadelphia is gone, since "the Morgue" is now the index.
- **Layout from data:** recency sets order and length sets span (≥ 2,000 words = 2 columns). Rows close cleanly: the item at the end of a row stretches to fill the gap, and alternate rows put the wide story on the right so the page doesn't lean left. The same composer builds the back issues.
- **Series boxes:** Worldview interviews now gets the same boxed column head as Weekly round up. The round-up box notes that No. 03 is leading today, so the box shows the whole series.
- **The "As wired" slip under the lead is gone** (the Wire no longer mirrors posts). A small **Inside** index box (Wire, Morgue, Back issues) fills the empty space under the round-up box.
- **Pull quote:** the quote mark now sits above the slot instead of wrapping around it.
- **Column padding:** cells set their padding by their position in the row, so slots no longer touch the column rules.
- **Phone:** the masthead stacks with room above the Morse rule. The ears no longer sit in two cramped boxes: the weather moves into a two-line dateline, and the Wire ear becomes a full-width strip. Photos are shorter (2:1), and series items stack. The year strip is a 3×2 grid. The topbar tabs shorten to "Front".
- **Back issues:** a strip of years in the footer, plus an oxblood "Back issue" banner, a back-issue ear and a "Today's paper" link.
- **Wire:** telegrams have no titles and no "Read in full". The fields are NO. / CHARGE / FILED (date and time) / FROM. Each message is a dashed copy slot whose tape prints the prompt, then blank dotted tape whose length follows the charge, ending in STOP. Printing is about twice as fast as r1-26, and only new telegrams print. Older ones carry a faint "On file" stamp.

**Shortcuts:**
- Placeholder word counts: #03 1,240 · #02 1,080 · #01 960 · books I read in 2023 2,310 · advice to my past self 870 · Philadelphia and Vibecamp 2,050 (raised so it takes two columns) · open letter 1,150 · deepfates 3,420 · BEAST 2,980.
- The 10 telegram times (Aug 21 to Dec 6, 2026, with clusters on Nov 14 and Dec 6) and their charges (12–192 words) are invented. Telegram numbers are 001–010.
- **"New" on a first visit means the newest three**, not all ten (printing all ten was the tedium Ben flagged). Seen IDs are kept in localStorage (`r2-01:wire-seen`), and a telegram counts as seen only once it has finished printing. Replay resets to the first-visit state.
- The brief's baseline asks for the newest 2–3 telegrams. This variant's ear shows one, plus an "N new" count, per its own brief. The Inside box repeats the count.
- A back issue is "the front page as it stood after the last post of that year", composed live. The weather ear shows tonight's weather, not the weather on that day.
- Every post opens the same post template (title, label, date, slots). Only the treatment was designed for "advice to my past self".
- Ambience: r1-13's `ambience.js` is copied unchanged. The paper takes half of r1-13's UI paper shift, the Wire desk darkens a little at night, and there's a faint daylight sheen and a lamp glow. Weather is "of the day" (a seed from the date). Live mode updates once a minute.
- Photos are halftone placeholders. "Continued on p. 2" goes to the post page.
- Reduced motion: the tape prints instantly, and there are no arrival animations or transitions.

**Tech:** Plain HTML/CSS/JS (ES modules), hash router, no libraries. `js/data.js` holds posts and telegrams, `js/app.js` the composer, views and Wire, and `js/ambience.js` comes from r1-13. Space Grotesk only (no display faces).
