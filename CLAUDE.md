# benratkey.com reboot

Ben is rebuilding his personal website, benratkey.com, from scratch with Claude Code. It replaces a sparse Ghost blog. There is no CMS: the site is hand-built and self-hosted like his other apps (Docker + Caddy on his Oracle Cloud VPS).

Read these before doing anything:

- `docs/brief.md`: goals, audience, taste profile, design principles, content inventory, and the concept list
- `docs/sketch-round-1.md`: the current task, a wide round of home-page sketches

## Where we are

Phases: brainstorm (done) → taste sampler (done) → **sketch round (now)** → about 12 fuller prototypes → pick, combine, iterate → build for real.

Ben isn't in a hurry and has plenty of usage, so wide exploration is deliberate. Many rough sketches beat a few polished ones at this stage.

## Rules that always apply

- **Ben writes every word of real copy.** Never write prose in his voice. Wherever copy goes, put a visible copy slot: a dashed box with a short, sparse prompt, such as "One line: who you are". Labels, navigation words, project names, and post titles are fine to fill in.
- **Use real content names**, not lorem ipsum: real project names and real blog post titles from `docs/brief.md`.
- **Keep every version.** Never overwrite a sketch. A new idea is a new folder. The archive feeds the site's colophon later.
- **Cleverness vs. usability:** an original, unorthodox site is the whole point, but navigation should stay intuitive. Treat this as a loose guideline, not a hard rule. If a sketch is deliberately high-friction to test an idea, say so in its notes.
- Respect `prefers-reduced-motion`. Every sketch must work on a phone (Ben browses on a Pixel) and on desktop.
- Ask Ben before anything hard to undo: deleting files, pushing, changing DNS, or deploying anything public.
