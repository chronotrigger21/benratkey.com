# r1-28 Developer console

**Concept:** A hidden terminal that slides down like a drawer over a stand-in parchment home page. The Konami code (or a swipe version on phone) opens it; commands list, open and re-tint the site.

**Judge:**
- Does the drawer feel calm and physical, not jarring: the slow drop with a small settle, the page dimming and easing back?
- The night-moss look: cream text, lamp-orange prompt and caret, purple links, Space Grotesk instead of a mono font. Does it still read as a console?
- Is it discoverable enough? There's an engraved ↑↑↓↓←→←→BA in the footer that lights up as you enter the code, plus a plain "open console" button.
- `ambience <preset>` re-tints the page underneath. Is the variation subtle enough (dawn, noon, golden, overcast, rain, night, fog)?

**Try:**
- Desktop: type ↑ ↑ ↓ ↓ ← → ← → B A anywhere, or press `` ` ``. Esc or `` ` `` closes it. Try `help`, `ls projects`, `ls posts`, `open moss` then Tab (or →, which accepts the grey suggestion), `ambience rain`, `whoami`, `history`, then ↑/↓ to walk through history and `!3` to rerun an entry. Every listed name can be clicked.
- Phone: swipe up, up, down, down, left, right, left, right, then tap twice. Or long-press the footer glyphs, or tap "open console". The suggestion chips change with what you've typed (tap "open …" to get project chips). Drag the handle on the drawer's lip upward, or tap it, to close.
- Hidden: `pet pepper`, `pet cats`, `ls -a`, `sudo`, `rm`, `konami`, `xyzzy`, `ping`.
- `#console` in the URL (or localStorage `r1-28:demo` = `1`) opens it on load with `ls projects` already run, for screenshots.

**Shortcuts:**
- The page underneath is a deliberate placeholder.
- `open` shows a placeholder sheet, not a real page.
- `ambience auto` uses local time only; weather isn't wired up.
- History and the ambience choice persist in localStorage.
- Not checked on a real Pixel: keeping the input above the on-screen keyboard (it uses visualViewport) works in theory but couldn't be tested headless.
- The ← → arrows are drawn SVGs, because the vendored font subset lacks those glyphs.

**Tech:** Plain HTML/CSS/JS (one ES module), no libraries. Web Animations API for the drawer.
