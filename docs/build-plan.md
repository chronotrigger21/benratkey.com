# Build plan

Approved by Ben on 2026-12-11, one question at a time, like the round 2 and round 3 plans. It follows his round 3 verdicts in `sketch-round-3-results.md`. Sketching is done: this is the plan for building the real benratkey.com.

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | The site's overall structure | **Real paths** (no hash routes). **Every path is a prerendered HTML file** with its real text, title and link-preview card. The **world is one WebGL app** that takes over the world's paths. Without WebGL it falls back to a plain papercraft-styled HTML page. The **Gazette is a separate reading site at `/writing/`** with no WebGL. **One small API** handles the dynamic parts. |
| 2 | Tooling | **Vite with no UI framework**, plus **our own prerender script** (Node, a few hundred lines). **Plain JavaScript** ported from the sketches. **three.js 0.187.0 from npm** (pinned). Same repo: `site/`, `content/`, `api/`, with `sketches/` frozen. Vitest for the pure logic, a Playwright smoke test of the built site, GitHub Actions CI and the standard Dependabot setup. |
| 3 | Hosting | **The VPS's existing conventions: nginx, certbot, PM2.** Static files deploy the way Bit by Bit does (releases plus a `current` link). The API is Node + SQLite under PM2 behind nginx, with a nightly SQLite backup. **No Caddy. No Docker** unless a concrete reason appears. (The brief's "Docker + Caddy" was corrected on 2026-12-11.) |
| 4 | Staging, `main`, DNS and Ghost | **Staging at `next.benratkey.com`** on the VPS, behind a password (HTTP basic auth) and hidden from search engines. Every push to `reboot` that passes tests deploys there. **`main` stays "what's live"**: `reboot` merges into it only at launch, and from then on a push to `main` that passes tests deploys production. The DNS switch happens at launch. Before the switch: the Ghost export, its images, and screenshots. Ghost's old URLs get 301 redirects. Ghost(Pro) keeps running for 2–4 weeks as a fallback (Ben let it renew on 2026-12-15 and cancels before the next renewal). |
| 5 | The mainland in production | **One island on every device** (growth no longer follows the screen's long axis). **Ben picks the seed** from a contact sheet. **Growth runs at build time.** A **`grow` console easter egg** previews future islands in dev mode. |
| 6 | What launch needs | **Launch at "complete", then add pop-ups after launch.** Projects without a pop-up yet open the plain kraft folder, never "page coming". |
| 7 | The project list | **10 projects:** Memex, Hard 17, Mosswick, Lumiere, Monoco, Time Travel, Unciv controller support, Bit by Bit, Lyra's World, Home server (including boxdash). **Cut:** the flight award tracker and the personal AI agent, which were only ideas. benratkey.com itself belongs in the Colophon. |
| 8 | Designing pop-ups | **A loop per project:** Ben's notes, three concepts in a pop-up workbench, his ★/✓/✗, one or two rounds of refining. Every concept is kept. Screenshots come from demo data, and Ben approves each one. **Order: Memex, Monoco, Mosswick, Hard 17**, then Ben's choice. |
| 9 | Content and copy | Posts and copy live as **Markdown/YAML in `content/`**. Ben edits the files himself or hands Claude text to place word for word. **An admin app at `/admin/` with a Copy tab saves into the repo** through the GitHub API (no database CMS). `npm run slots` lists unfilled slots. Production deploys **refuse empty required slots**. |
| 10 | The Wire | **Telegrams are files in git**, posted from the admin app's Telegram tab. They appear in 2–3 minutes. **200-word limit**, enforced. The login: one account, a long hashed password, 90-day sessions, rate limits. Passkeys come later. |
| 11 | Subscriptions | **At launch:** three RSS feeds (everything, writing, the Wire); **email** through a hosted newsletter service chosen at build time, sending each post automatically plus an optional weekly Wire digest; **microformats** tags. **After launch:** following from Mastodon or Bluesky. **Never:** push notifications. There are no Ghost subscribers to bring across. |
| 12 | The Guestbook | **Entries wait for Ben's approval.** Each new entry sends an **ntfy push**, and a **Guestbook tab** in the admin app approves or deletes. The form: name, optional website, optional place, and a message up to about 500 characters. No email is asked for. Spam measures: a hidden field, a minimum time to fill the form, a per-IP limit using hashed addresses, and website links search engines ignore. **Each visitor picks a knick-knack and customizes it**, and once approved it becomes a permanent part of the Guestbook island, which grows as it fills. |
| 13 | About, Contact, Friends, Guestbook | **A section design round** at step 6, using the same concept loop as the pop-ups, with Ben's seeds (below). |
| 14 | The Colophon and the archive | Every sketch, the 2023 site, Ghost screenshots, and every future pop-up and section concept are **published unchanged at `/colophon/archive/<id>/`**, hidden from search engines. Each card shows **Claude's build notes and Ben's ★/✓/✗ mark, never the text of his reviews**. The Colophon joins the section design round. |
| 15 | Leftovers | **At launch:** a hit counter, "best viewed in" badges, a private report built from nginx logs (no tracking), "connected to" links, and a 404 page. **After launch:** the Memex bookshelf and /uses. **Skip** /now. |

## The site

**What goes in** (decided by rounds 1–3; see `sketch-round-3-results.md`):
- **The world: r3-01.** Paper mode at every visit, `?mode=dev`, the peel, Night moss, r2-07's ambience, r2-08's console, `flip scan` as a hidden option, and the lite tier.
  - **One change:** the peel runs at **0.75× its r3-01 speed**, so it takes about a third longer. That's the speed Ben chose in the debug slider. Under reduced motion it stays the 320 ms crossfade.
- **The mainland: r3-03 Lobes.** The rule is unchanged: whenever fewer than 3 plots are empty, a seeded lobe of 5–7 plots grows, so there are always a few vacancies, and existing plots never move. Plots are chosen by a hash of the project's name, so creation order never shows. The other islands slide clear of the mainland, and labels fold into pins.
  - Changed by decision 5: one shape for every device, a seed Ben picks, growth at build time, and the `grow` easter egg.
  - Projects still without a pop-up may carry the "under construction" crane on their plot.
- **Project pages: r3-06 pop-up folders.**
  - The kraft folder with tabs (Story, Screenshots, How it's built, Notes), paper-clipped screenshots with a lightbox, and the pop-up rising from the inside cover. On a phone, the pop-up folds flat as you scroll.
  - Projects without a finished pop-up open the same folder without one, as in r3-01, with real copy in every tab.
  - The three r3-06 models are only Claude's stand-ins; the design loop replaces them.
- **The blog: r3-02 Gazette.** Space Grotesk throughout, the masthead in Space Grotesk, the Front page / Wire / Morgue pill, the pinned Wire slips kept where they are, variable-width columns, back issues and the Morgue. No ambience.
  - **The Morse rule replaces the length bar:** a short oxblood dot-dash rule under each title spells the post's form label in Morse, echoing the masthead's Morse rule.

**Paths** (decision 1):

| Path | What |
|---|---|
| `/` | The world, overview |
| `/projects/`, `/projects/<slug>/`, `/projects/<slug>/<tab>/` | The mainland, a project's folder, a tab. Screenshot lightboxes get their own path as in r3-06. |
| `/guestbook/`, `/about/`, `/contact/`, `/friends/`, `/colophon/` | The other islands |
| `/writing/` | The Gazette's front page |
| `/writing/wire/`, `/writing/morgue/`, `/writing/<post-slug>/`, `/writing/issue/<year>/` | The Wire, the Morgue, a post, a back issue |
| `/colophon/archive/<id>/` | The version archive (search engines told to skip it) |
| `/admin/` | The admin app (logged in) |
| `/api/…` | The API |

Every path is a prerendered HTML file. World paths boot the WebGL app, which glides to its destination. Without WebGL, or with JavaScript off, the same page reads as plain papercraft-styled HTML. The Writing island links into `/writing/`; how that hand-off looks gets decided while building step 5.

## Code structure and tooling

- **`site/`**: the world (ported from r3-01 and r3-03), the pop-up folder (from r3-06), the Gazette (from r3-02), shared parts, and the admin app.
- **`content/`**: posts (`content/writing/<slug>.md` plus images), telegrams (`content/wire/<year>/…`), projects, page copy and the friends list, all Markdown or YAML.
- **`api/`**: a small Node + SQLite service with its own `package.json`.
- **`tools/`**: the prerender script, the slots report, the gallery builder (kept), deploy helpers.
- **`deploy/`**: nginx config, the security headers, `receive.sh`, and `DEPLOY.md`.
- **`sketches/`**: frozen. The build copies from it and never edits it.

**The build:**
- Vite bundles the JavaScript and CSS with hashed file names.
- The prerender script reads `content/` and writes one HTML file per path. It also grows the mainland and the Guestbook island, packs the Gazette's columns (moved from `js/app.js` into the build), and writes the feeds.
- Markdown goes through a single library.
- No TypeScript conversion.

**Tests:**
- **Vitest:** growth gives the same island for the same seed and list, column packing, the Morse rule, routes, the slots check.
- **A Playwright smoke test of the built site:** every path loads on phone and desktop with no console errors. CI passes `--trace off`.
- On masamune, use the persistent headless Chromium in `~/.local/share/ms-playwright`.

**CI:** GitHub Actions on every push and PR, Dependabot like the other repos (weekly grouped npm updates with a 5-day cooldown, plus Actions), and the `dependabot-automerge` job for dev-only patch and minor updates.

## Hosting and deploys

- **Static files:**
  - CI pipes a tarball of `dist/` over SSH with a deploy key pinned to a forced command (`receive.sh`).
  - That script unpacks it into `/var/www/benratkey/releases/<timestamp>`, checks it, repoints `current` in one step, and keeps the five newest releases.
  - The archive's repeated three.js copies are stored only once on the server, and releases share the archive, so a normal deploy uploads only what changed.
  - Staging and production get separate directories and separate deploy keys.
- **The API:**
  - Node + SQLite under PM2, on the next free port (check `pm2 ls` on the VPS when setting up). nginx passes `/api/` through.
  - It holds only **visitors' words and counters** (guestbook entries, hit counts, login sessions). Ben's own words live in git.
  - A nightly backup like Mosswick's `backup-mosswick.sh`.
  - Staging has its own database.
- **The admin app's GitHub token** can write to this repo only. It stays on the server and is never sent to the browser.
- **Every nginx, certbot, PM2 and DNS change on the VPS goes through Ben,** since the guardrail asks first.

## Staging, `main` and launch

- **Staging, `next.benratkey.com`:**
  - a DNS record at Tiger Technologies, an nginx site, a certificate, basic auth, and an `X-Robots-Tag: noindex` header;
  - every push to `reboot` that passes tests deploys there;
  - copy slots show as dashed boxes, and `draft: true` posts appear.
- **`main`** keeps the 2023 site until launch. At launch, `reboot` merges into `main`, which needs Ben's OK. After that, pushes to `main` deploy production.
- **The production nginx site** is set up and tested ahead of launch, on the VPS's address, before DNS points at it.
- **Before the DNS switch:**
  - **done 2026-12-12:** the Ghost JSON export, imported into `content/writing/` (the export itself stays outside the repo);
  - **done 2026-12-12:** the Ghost member list: no subscribers, nothing to export (Ben grows the following from scratch after launch);
  - **done 2026-12-11:** every post image, each page's HTML, the RSS feed and full-page screenshots, saved in `archive/2026-ghost/` (see its README).
- **The DNS switch:**
  - lower the TTLs a day ahead;
  - point `benratkey.com` and `www` at the VPS;
  - run certbot right away (expect a few minutes of certificate warnings);
  - the bare `benratkey.com` is the main address, and `www` redirects to it.
- **Redirects** (301):
  - Ghost's `/<slug>/` → `/writing/<slug>/`
  - `/rss/` → the new feed
  - tag and author pages → `/writing/`
- **Ghost(Pro)** keeps running for 2–4 weeks after the switch, then Ben cancels it. Ben decided on 2026-12-14 to let it renew on 2026-12-15 and to cancel before the next renewal, by which time the new site should have launched.

## Content

**Old posts:**
- The Ghost export becomes `content/writing/<slug>.md`, with fields for title, date, slug, series and form label, and images in the post's folder. The words are imported as they are.
- Word counts come from the real text and drive the column widths.
- "Philadelphia and Vibecamp" comes from `archive/2023-courier/philadelphia-01.html`. The other 2023 posts get checked against their Ghost versions.

**Form labels and the rest:**
- **Form labels** drive the Morse rule. Claude proposes one per post (Letter, Interview, Round up, Review…), and Ben approves the list.
- **Series** stay as they are: Weekly round up and Worldview interviews.
- **Excerpts:** Ghost's custom excerpt where a post has one, otherwise its own opening lines. **Pull quotes:** sentences Ben picks, or none.

**New copy:**
- **Ben writes every word.** Every slot is a named field in `content/`, with its prompt as a comment.
- Ben edits the files himself, hands Claude text to place word for word, or uses the admin app's Copy tab.
- `npm run slots` lists every unfilled slot, page by page.
- **Slots are required or optional:**
  - On staging, empty slots show as dashed boxes.
  - In production, an empty optional slot is left out quietly, and an empty required slot **stops the deploy**.
  - The same check means a new project or section can't go live until its copy is in.

**New long posts** are a Markdown file pushed to `main`.

**"Connected to" links:** a post or telegram can name projects (`projects: [mosswick]`), and that project's folder lists them in its Notes tab. Nothing is linked by force.

## The admin app

`/admin/` is an installable PWA, phone first, with one login (decision 10). It has three tabs:

- **Copy:**
  - Lists every slot page by page, empty ones first, each with its prompt, a plain text or Markdown box, and a preview. No rich-text editor.
  - **Saving commits one file** through the GitHub API. Before launch, saves go to `reboot`, so they show on staging. After launch, Ben chooses **Save to staging** or **Publish**; Publish commits to `main` and is live in 2–3 minutes.
  - If the file changed since Ben opened it, the save is refused rather than overwriting, and the app asks him to reload.
- **Telegram:**
  - A live word count (the "charge") with a **200-word limit**.
  - Sending commits one file to `main` (staging only before launch).
  - Editing and deleting are commits too.
- **Guestbook:** the approval queue (approve or delete), fed by ntfy pushes to Ben's phone.

**A telegram file** (`content/wire/2026/2026-12-11T1432.md`):

```
---
sent: 2026-12-11T14:32:00-08:00
from: Portland, OR        # optional place line
---
The telegram's text. Plain text; links allowed. No title, no images.
```

The telegram number ("No. 47") and the charge are worked out at build time. Times carry their offset.

## Subscriptions

- **RSS/Atom feeds:** everything, writing only, and the Wire only.
- **Email:**
  - A hosted newsletter service chosen at build time, after comparing current options and prices (Buttondown is the obvious indie choice). It reads the writing feed and emails each new post. The Wire goes out as an optional weekly digest, only in weeks with telegrams.
  - The sign-up form sits in the Gazette, and its wording is Ben's.
  - There are no Ghost subscribers to import.
- **Microformats** tags at launch, so following from Mastodon or Bluesky (through Bridgy Fed) can be switched on after launch.
- **No push notifications, ever.**

## Projects and pop-ups

**The 10 projects at launch** (decision 7):
- Memex
- Hard 17
- Mosswick
- Lumiere
- Monoco (private, single user, but showcased)
- Time Travel
- Unciv controller support
- Bit by Bit
- Lyra's World
- Home server (including boxdash)

**The design loop, for each project:**
1. **Ben's notes:** what the project is, what it means to him, what picture captures it, plus references or a pencil sketch. These are notes for Claude, never site copy.
2. **Three rough concepts** as pop-up models in a **pop-up workbench**: a standalone dev page with an open-angle slider, the paper/dev switch, and phone and desktop frames. They appear as gallery cards in a "Pop-ups" group, and Ben rates them ★/✓/✗.
3. **Ben picks one, and Claude refines it** over one or two rounds of notes until he approves it.
4. **It goes to staging,** and then to production at launch or whenever it's ready after launch.

**Where things are kept:**
- Every concept is kept at `sketches/popups/<project>/<nn-name>/`.
- Before the first concept round, `sketches/_shared/BUILDER.md` gets a build-phase section covering the workbench, the folder layout, and the session's scratchpad path.

**Order:** Memex, Monoco, Mosswick, Hard 17, then Ben's choice.

**Screenshots:**
- Taken by Claude from local copies of each app, loaded with **invented demo data** (never real data, whether Ben's tasks, baby data, contacts, server addresses or other people's accounts), in headless Chromium at phone and desktop sizes.
- Nothing is published until Ben approves it.

**The pop-up kit's limits** (from r3-06): cards hinge on folds parallel to the spine, box pieces are parallel folds, the model's design size is about 480 × 470, the face ramp comes from the world's palette, and dev mode gets the Night moss wireframe for free.

## The section design round

It happens at step 6 and uses the same concept loop: two or three concepts per section, built on the real site code, with gallery cards and ★/✓/✗. Every concept is kept at `sketches/sections/<section>/<nn-name>/`. Ben's seeds:

- **Guestbook** (first):
  - A wooden desk with a pen, a tray of knick-knacks, and a visitors' book visitors can open and page through. r1-05's pop-up book is a candidate mechanic, if it doesn't step on the project pop-ups.
  - **Before the round, a knick-knack brainstorm:** a few dozen ideas, narrowed by Ben to a final set. Each knick-knack has a few simple customizations, such as colours.
  - After signing, the camera can show where the piece will stand once approved.
  - The island grows as it fills (the mainland's lobe growth, reused).
- **About:**
  - Pepper and the cats.
  - Either a pop-up, or a **detailed 3D diorama** visitors can turn, with tappable easter eggs (r3-07's dioramas, `sketches/r3-07-page-in-world`, are the starting point).
- **Contact:**
  - The post office world: postcards, envelopes, a mailbox, paper mail.
  - A pop-up or a diorama, in several prototypes.
  - The email address is harder for spam bots to copy, and the old site's contact copy can be reused where Ben wants it.
- **Friends:**
  - A little town of distinct papercraft cottages, one per friend's site.
  - **Upkeep:** the build reads friends' RSS feeds, and a cottage's chimney smokes when that friend has posted recently.
  - The list is one content file, edited through the Copy tab. Friends' 88×31 buttons can appear here.
  - It can slip to after launch.
- **Colophon:** the archive index (below), the 88×31 "best viewed in" badges, and later /uses.
- **The 404 page:** "lost at sea", with a way home.

## The Colophon and the version archive

- **Published unchanged at `/colophon/archive/<id>/`, hidden from search engines:**
  - every sketch folder (rounds 1–3 and the bench pages);
  - every future pop-up and section concept;
  - the 2023 site (`archive/2023-courier/`);
  - full-page screenshots of the Ghost site.
- **Left as they are:** unfilled copy slots and debug panels stay as part of the record, and the bench pages' "send results" button just fails quietly.
- **The archive index** grows out of today's gallery: screenshot cards grouped by round, each with its date, **Claude's build notes** (`notes.md`, clearly marked as Claude's), and **Ben's ★/✓/✗ mark**. **Never the text of his reviews.** Its look comes from the section design round.

## Small pieces at launch

- **Hit counter:**
  - The API counts each browser once a day.
  - It shows in the world (perhaps a paper odometer) and in the console's `stats`.
- **Analytics:**
  - No tracking scripts and no cookies.
  - A private weekly report from nginx's access logs (popular pages, referrers), using GoAccess or a boxdash card, to be decided when building.

## Order of work

Each step deploys to staging as it lands, and each step is a good point for a fresh Claude Code session, as at the round boundaries.

1. **Scaffold.**
   - Vite, the prerender script, CI, Dependabot.
   - `deploy/` and `DEPLOY.md`.
   - The staging site on the VPS (Ben approves the DNS record, nginx, certbot and the deploy key).
   - An empty page deployed through the full pipeline.
2. **The world.**
   - Port r3-01 onto real paths, with the peel at 0.75×.
   - The lobes mainland from r3-03, with one shape for every device and growth at build time.
   - **The seed contact sheet:** about 12 seeds at 9, 18 and 30 projects, phone and desktop. Ben picks one.
   - The `grow` easter egg.
   - The no-WebGL fallback pages.
   - **A bench check on Ben's Pixel against staging:** p95 ≤ 16.7 ms, lite tier intact (`docs/perf-spike.md`).
3. **The pop-up folder framework.**
   - Generalize r3-06: a project is a content file plus an optional pop-up model. Without one, it's the plain kraft folder.
   - The pop-up workbench.
   - **From here, the pop-up design loop runs alongside everything else,** starting with Memex.
4. **The API and the admin app.**
   - The login, the Copy tab, `npm run slots` and the required-slot check, so Ben can write copy while the rest gets built.
   - The Telegram tab later in this step.
   - The nightly SQLite backup.
5. **The Gazette.**
   - Port r3-02 with the Morse rule.
   - The Ghost import, the form labels, the post pages, the Wire pages from `content/wire/`, back issues, the Morgue.
   - The three feeds, microformats, the email sign-up and the redirect list.
   - The hand-off from the Writing island.
6. **The other sections.**
   - The knick-knack brainstorm, then the section design round (Guestbook, About, Contact, Friends, Colophon, the 404 page).
   - Then build each winner: the Guestbook API and its admin tab, ntfy, the archive, the hit counter, the badges, the log report.
7. **Launch.**
   - Copy filled in (no empty required slots).
   - The Ghost export, images and screenshots.
   - The production nginx site.
   - Merge `reboot` into `main` (Ben's OK), lower the TTLs, switch the DNS, run certbot, check the redirects.

## Launch checklist (decision 6)

**At launch:**
- [ ] The world, with the mainland on Ben's chosen seed and all 10 projects
- [ ] Every project's folder with Ben's real copy
- [ ] Pop-ups for every project designed by then: at least Memex, Monoco and Mosswick, and Hard 17 if it's ready
- [ ] The Gazette with every old post, the Wire, the Morgue, back issues, the three feeds, email sign-up
- [ ] About, Contact, Guestbook (with knick-knacks), Colophon with the archive, the 404 page
- [ ] Hit counter, badges, the private log report, "connected to" links
- [ ] Redirects from every old Ghost URL
- [ ] No empty required slots

**Allowed to come after launch:**
- [ ] Friends

## After launch

Saved to revisit. Also filed in Monoco, Dev Projects › benratkey.com: #5379 (the remaining pop-ups) and #5380 (the features). Cancelling Ghost(Pro) is Ben's own task, #5322 in Admin › Finances.

- **The remaining pop-ups,** one at a time through the design loop: after Memex, Monoco, Mosswick and Hard 17 come Lumiere, Time Travel, Unciv controller support, Bit by Bit, Lyra's World and Home server, in Ben's order. Each could arrive with a telegram on the Wire.
- **Friends**, if it didn't make launch.
- **Cancel Ghost(Pro)** 2–4 weeks after the DNS switch, and before its next renewal (it renewed on 2026-12-15); the JSON export is saved outside the repo, and the images and screenshots are already in `archive/2026-ghost/` (Admin › Finances #5322).
- **Following from Mastodon or Bluesky** through Bridgy Fed (the microformats are already in place).
- **The Memex bookshelf:**
  - fed automatically from Memex at each build, showing only items Ben tags for the site;
  - either a Library island or part of About.
- **/uses,** as a page in the Colophon.
- **Passkey login** for the admin app.
- **Console tweaks** Ben mentioned in round 2 ("minor tweaks, adjustments, or additions… down the road").

## Rules that still apply

Everything in `CLAUDE.md`:
- Ben writes every word of copy.
- Real names.
- Phone and desktop, and `prefers-reduced-motion`.
- Never overwrite a sketch.
- Ask before anything hard to undo.

The performance rules in `docs/perf-spike.md` carry over to the real world code: per-frame work O(islands), no live blur, and the lite tier.
