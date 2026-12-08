# r1-16 The manual

**Concept:** The Hard 17 project page as a staple-bound, two-color (charcoal + muted purple, red accent) instruction booklet on toothy paper. You page through cover, contents, story, getting started, controls, rules, memory system, tips, credits, notes, warranty and back cover.

**Judge:**
- Does the manual format work as a project page? Is it fun to page through, or does it hide the "Play now" too much?
- The cover: a big Space Grotesk "HARD 17", the platform strip, the soft-17 cards and the "Dealer hits soft 17" stamp.
- The diagram pages: Controls (callouts on the app's real 5 buttons, laid out as the app lays them out), the memory-system staircase (real SRS intervals from `srs.ts`) and the sample chart.
- Desktop spreads with a 3D page turn vs. one page at a time on the phone.

**Try:** Tap the right or left side of the booklet, swipe, or use ← → (Home/End too). The "Contents" button gives a jump menu, and the entries on the contents page also work. On a multi-page jump the pages riffle. Placeholder links (Play now, Projects, Contact) show a toast.

**Shortcuts:** All prose is copy slots. Facts are filled in as labels from the hard17 repo: house rules (6 decks, H17, DAS, late surrender), button names, the 1 min / 10 min / ×ease / 30-day-cap intervals, and the hard-totals chart rows (marked "Sample", partial). Short factual control glosses ("take a card") and one factual NOTE line ("No chips, no bets…") are mine, so swap them freely. The page turn is a rigid 3D leaf with no paper curl. On the phone a turned page swings off to the left; the page backs are blank. Reduced motion uses a crossfade. Content is sized for fixed logical pages (440×620 desktop, 360×680 phone) and scaled to fit, so a very short landscape phone gets small text.

**Tech:** Plain HTML/CSS/JS with CSS 3D transforms and inline SVG. No libraries.
