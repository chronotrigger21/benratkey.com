// Real project names and post titles (from docs/brief.md).
// Start dates are rough placeholders: most come from first git commits on masamune
// (some clones are shallow), the rest are guesses. Ben should correct them.

export const PROJECTS = [
  { id: "monoco", name: "Monoco", start: "2026-02-03", color: "forest", y: "low",
    facts: [["Kind", "Task manager"], ["Stack", "FastAPI · React · SQLite"]] },
  { id: "lumiere", name: "Lumiere", start: "2026-03-04", color: "lamp", y: "high",
    facts: [["Kind", "Personal CRM / social graph"], ["Stack", "Express · Prisma · React PWA"]] },
  { id: "hard17", name: "Hard 17", start: "2026-03-10", color: "oxblood", y: "low",
    facts: [["Kind", "Blackjack strategy trainer"], ["Method", "Spaced repetition"], ["Status", "Public"]] },
  { id: "memex", name: "Memex", start: "2026-03-17", color: "olive", y: "high",
    facts: [["Kind", "Personal media tracker"], ["Stack", "Express · Prisma · React"], ["Status", "Public"]] },
  { id: "flight", name: "Flight award tracker", start: "2026-04-20", color: "sage", y: "high",
    facts: [["Built for", "A friend"]] },
  { id: "agent", name: "Personal AI agent", start: "2026-05-15", color: "walnut", y: "low",
    facts: [["Kind", "Claude Code on a home server"], ["Lives on", "masamune"]] },
  { id: "timetravel", name: "Time Travel", start: "2026-08-10", color: "ochre", y: "high",
    facts: [["Kind", "History simulation"], ["Form", "Claude skill"]] },
  { id: "mosswick", name: "Mosswick", start: "2026-10-05", color: "moss", y: "low",
    facts: [["Kind", "Browser / PWA game"], ["Play", "mosswick.benratkey.com"], ["Status", "Public"]] },
  { id: "unciv", name: "Unciv controller support", start: "2026-12-01", color: "rust", y: "low",
    facts: [["Kind", "Console-style controller fork"], ["Stack", "Kotlin · libGDX"]] },
];

export const POSTS = [
  { title: "worldview interview with BEAST", date: "2021-10-30" },
  { title: "worldview interview with deepfates", date: "2021-12-15" },
  { title: "an open letter to jesus christ", date: "2022-01-30" },
  { title: "Philadelphia and Vibecamp", date: "2023-06-12" },
  { title: "advice to my past self", date: "2023-07-13" },
  { title: "books I read in 2023", date: "2024-01-17" },
  { title: "Weekly round up #01: Personal updates from Oregon", date: "2026-05-27" },
  { title: "Weekly round up #02: Games and emulation", date: "2026-06-11" },
  { title: "Weekly round up #03: AI and tech", date: "2026-06-24" },
];

export const SECTIONS = ["Projects", "Writing", "Guestbook", "About", "Contact", "Friends", "Colophon"];
