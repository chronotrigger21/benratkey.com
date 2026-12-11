# benratkey.com: brief

Compiled December 2026 from a brainstorm doc and two taste-sampler rounds with Ben.

## Goal

A personal website Ben is proud to point people to and that brings him joy. Past versions failed for three reasons:

- An inactive blog made the whole site dull.
- It never felt like a representation of him.
- Platforms and themes boxed it in.

The new site must feel complete and alive even when he hasn't posted in months.

**Audience, in order:** Ben himself, friends, family, the indie-web neighborhood, then the general public.

**Mood:** intrigued but never confused, a little surprised, delighted by detail, clever. Navigation should be intuitive *and* invite exploration.

## What the site holds

| Part | Status | Notes |
| --- | --- | --- |
| Portfolio of projects | Central pillar | A page per project: story, screenshots, live or playable demo where possible |
| Blog, "What Hath God Wrought" | In | One room of the site, not its identity. It may get its own distinct look (newspaper/telegraph broadsheet is a candidate) |
| Contact | In | Copy from the old site is reusable |
| Colophon and version archive | In | How the site was built with Claude, with every past design browsable |
| Guestbook | In | Visitors can "sign" it in some way |
| Friends / neighbors page | In | Needs an upkeep plan |
| Bookshelf / media log from Memex | After launch | Auto-fed, showing only items tagged for the site (`build-plan.md`) |
| /now, /uses | /now skipped; /uses after launch | The Wire does /now's job; /uses becomes a Colophon page |
| Snail-mail newsletter, recipes, garden log, maps | Out | |

## Layers that work with any concept

- **Live ambience (yes).** Time of day, weather, and season shift the mood subtly. Ben was clear that it should never be "always cozy night" or "always rainy fog": gentle variance over time that doesn't change the site's core feel.
- **Hidden developer console (yes, if it isn't jarring).** Possibly opened by the Konami code.
- **Konami code easter egg (yes).**
- **"Connected to" links between related pages:** probably, if they fit naturally. Don't shoehorn them in.
- **Web-1.0 touches:** a hit counter, "best viewed in" badges.
- **Pets (Pepper the dachshund, two cats) or a hidden garter snake:** only if they fit the concept.

## Taste profile (from two sampler rounds)

**Type**
- Loves **Space Grotesk**, used for both headlines and body.
- Likes Archivo Expanded, Krona One, and Dela Gothic One as display faces.
- Dislikes didone, blackletter, Syne, and grotesk-plus-Garamond pairings.

**Color**
- Loves **parchment and moss** (cream paper, sage, olive, deep forest, an oxblood accent) and **night moss** (near-black forest, sage, cream, a warm lamp-orange accent).
- Loves **console grey and purple** (warm light grey, muted purple, charcoal, a red accent).
- Likes kraft and ink, and translucent purple.
- Dislikes jewel tones, pure monochrome, pea-green LCD, and amber phosphor.

**Materials**
- Loves laid paper and molded plastic.
- Likes cardboard papercraft, graph paper, and an LCD screen in a bezel.

**Illustration**
- Loves **papercraft isometric** (kraft-colored card stock with real drop shadows) and **line-drawn isometric** (blueprint-style outlines).
- Likes flat low-poly isometric and isometric at night.
- Dislikes clay-toy, pixel isometric, and watercolor.

**Motion**
- Loves ambient float, slow sky shift, camera glide (smooth zoom toward a destination), and tactile click (buttons that physically depress).
- Likes pointer parallax. Calm, physical motion; nothing frantic.

**Layout**
- Loves spatial layouts: panning around a map, one object in the void, a diorama on a table.
- Likes zooming to go deeper and floating nodes.
- Dislikes dense magazine grids.

**Era**
- No single era anchors him, so the site should feel original, not retro-themed.

## Converging direction

Ben's own words after round 2: the papercraft diorama, especially combined with geography, map, overworld, and archipelago themes, "appeals more and more."

**His new idea: dev mode.** A toggle peeks behind the papercraft world to reveal the same geometry as glowing line-drawn isometric wireframes, like Gibson's cyberspace. It pairs the tactile, physical world with a digital one underneath, and it could double as the developer console's home.

**The handheld console** (power-on in the void, cartridge shelf, instruction manuals) still appeals strongly. But Ben now feels it may belong to a future, narrowly scoped hobby project rather than being the pillar of the whole site. Keep exploring pieces of it, such as a cartridge shelf for the portfolio or a tactile-click feel.

## Content inventory (use these real names)

**Projects (final list, settled with Ben on 2026-12-11; see `build-plan.md`, decision 7):**
- Memex: personal media tracker (public)
- Hard 17: blackjack basic-strategy trainer with spaced repetition (public)
- Mosswick: in-browser/PWA mobile game, at mosswick.benratkey.com (public)
- Lumiere: personal CRM / social graph (public: anyone can register)
- Monoco: task manager (private, single user, but showcased)
- Time Travel: an immersive history-simulation Claude skill
- Unciv controller support: a public fork of Unciv adding gamepad support
- Bit by Bit: a guided course that builds an 8-bit calculator from logic gates, at bitbybit.benratkey.com (public)
- Lyra's World: a shared baby log (public: anyone can register)
- Home server: masamune and its services, including the boxdash dashboard

Cut on 2026-12-11: the flight award tracker and the personal AI agent, which were only ideas, never real projects.

**Blog posts (newest first):**
- Weekly round up #03: AI and tech (Jun 24, 2026)
- Weekly round up #02: Games and emulation (Jun 11, 2026)
- Weekly round up #01: Personal updates from Oregon (May 27, 2026)
- books I read in 2023 (Jan 17, 2024)
- advice to my past self (Jul 13, 2023)
- Philadelphia and Vibecamp (Jun 12, 2023; only on the old site, to be recovered)
- an open letter to jesus christ (Jan 30, 2022)
- worldview interview with deepfates (Dec 15, 2021)
- worldview interview with BEAST (Oct 30, 2021)

**Other sources:**
- The current live site is Ghost, at benratkey.com. Its posts will need a JSON export later.
- The older hand-built site (Courier New, cyan links, a friends page, a contact page) is at github.com/chronotrigger21/benratkey.com. It is a candidate for the first entry in the version archive.

## Hosting notes

- Production: Ben's Oracle Cloud VPS (ARM), using its existing conventions: nginx, certbot and PM2, with no Docker or Caddy. (This said "Docker + Caddy" until 2026-12-11, but the VPS has neither.) Staging is `next.benratkey.com`. Details are in `build-plan.md`.
- The sketch gallery is served tailnet-only from masamune (http://masamune:8472/).
