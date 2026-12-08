// Entries of the encyclopedia. Prose is never written here: `{prompt}` becomes an inline copy slot,
// `[[id]]` or `[[id|LABEL]]` becomes a bold cross-reference. Facts (infobox) come from docs/brief.md;
// a value of null renders as a small "fill in" fact slot.

const P = "Project", POST = "Article", SEC = "Section", TOPIC = "Topic";

export const ENTRIES = {
  ratkey: {
    head: "RATKEY, Ben", label: "RATKEY, BEN", kind: "Biography", vol: "R",
    pron: "Pronunciation, dictionary style",
    def: "One line: who you are",
    info: [
      ["plate", "Portrait plate"],
      ["Site", "benratkey.com"],
      ["Works", "[[projects|9 projects]]"],
      ["Writing", "[[wwhgw|9 articles]]"],
      ["Reach", "[[contact|CONTACT]]"],
    ],
    body: [
      { h: "Life", p: ["{Two or three sentences: who you are}", "{Where you are, what you do by day}"] },
      { h: "Works", p: ["{What you build, and why}", "Chief works: [[mosswick]], [[hard-17]], [[memex]]. Full list under [[projects]]."] },
      { h: "Writing", p: ["{What you write about}", "Collected in [[wwhgw]]."] },
      { h: "Interests", p: ["{Your interests, in a line}", "See [[games]], [[ai]], [[tools]]."] },
      { h: "Correspondence", p: ["{An invitation to say hello}", "Visitors sign the [[guestbook]]; letters via [[contact]]."] },
    ],
    see: ["about", "friends", "colophon", "projects"],
  },

  // ---- Sections ----
  projects: {
    head: "PROJECTS", kind: SEC, vol: "P",
    def: "One line: what counts as a project here",
    info: [["Path", "/projects"], ["Entries", "9"], ["Kind", "Section of the site"]],
    body: [
      { h: "Games", p: ["[[mosswick]], [[hard-17]], [[unciv]]."] },
      { h: "Tools", p: ["[[memex]], [[monoco]], [[lumiere]], [[flight]]."] },
      { h: "AI", p: ["[[agent]], [[timetravel]]."] },
      { h: null, p: ["{How you choose what to build}"] },
    ],
    see: ["games", "tools", "ai", "colophon"],
  },
  wwhgw: {
    head: "WHAT HATH GOD WROUGHT", kind: SEC, vol: "W",
    def: "One line: what the blog is",
    info: [["Path", "/writing"], ["Articles", "9"], ["Since", "2021"], ["Kind", "Section of the site (the blog)"]],
    body: [
      { h: null, p: ["{Why the name}"] },
      { h: "2026", p: ["[[wr03]] · Jun 24", "[[wr02]] · Jun 11", "[[wr01]] · May 27"] },
      { h: "2021–2024", p: ["[[books23]] · Jan 17, 2024", "[[advice]] · Jul 13, 2023", "[[philly]] · Jun 12, 2023", "[[jesus]] · Jan 30, 2022", "[[deepfates]] · Dec 15, 2021", "[[beast]] · Oct 30, 2021"] },
    ],
    see: ["ratkey", "about", "ai", "games"],
  },
  guestbook: {
    head: "GUESTBOOK", kind: SEC, vol: "G",
    def: "One line: an invitation to sign",
    info: [["Path", "/guestbook"], ["Signatures", null], ["Kind", "Section of the site"]],
    body: [{ h: null, p: ["{What signing means here}", "@sign"] }],
    see: ["friends", "contact", "colophon"],
  },
  about: {
    head: "ABOUT", kind: SEC, vol: "A",
    def: "One line: the longer version of you",
    info: [["Path", "/about"], ["Kind", "Section of the site"]],
    body: [{ h: null, p: ["{The longer story, a paragraph}", "Short form under [[ratkey]]. Recent life in [[wr01]] and [[advice]]."] }],
    see: ["ratkey", "contact", "friends"],
  },
  contact: {
    head: "CONTACT", kind: SEC, vol: "C",
    def: "One line: how to reach you",
    info: [["Path", "/contact"], ["Email", null], ["Kind", "Section of the site"]],
    body: [{ h: null, p: ["{Reusable copy from the old site}"] }],
    see: ["guestbook", "friends", "about"],
  },
  friends: {
    head: "FRIENDS", kind: SEC, vol: "F",
    def: "One line: who your neighbors are",
    info: [["Path", "/friends"], ["Kind", "Section of the site"], ["Upkeep", null]],
    body: [{ h: null, p: ["{Why you keep a friends page}"] }],
    see: ["guestbook", "contact", "deepfates", "beast"],
  },
  colophon: {
    head: "COLOPHON", kind: SEC, vol: "C",
    def: "One line: how this site was made",
    info: [["Path", "/colophon"], ["Type", "Space Grotesk"], ["Built with", "Claude Code"], ["Editions", "2023 – present"]],
    body: [{ h: null, p: ["{How the site was built with Claude}", "See [[agent]]."] }],
    see: ["agent", "projects", "tools"],
  },

  // ---- Topics ----
  games: {
    head: "GAMES", kind: TOPIC, vol: "G",
    def: "One line: what games mean to you",
    info: [["Entries", "4"], ["Kind", "Topic"]],
    body: [{ h: null, p: ["{What draws you to games}", "See [[mosswick]], [[hard-17]], [[unciv]]; writing in [[wr02]]."] }],
    see: ["ai", "tools", "projects"],
  },
  ai: {
    head: "AI", kind: TOPIC, vol: "A",
    def: "One line: your stance on AI",
    info: [["Entries", "5"], ["Kind", "Topic"]],
    body: [{ h: null, p: ["{How you use AI}", "See [[agent]], [[timetravel]]; writing in [[wr03]] and [[deepfates]]."] }],
    see: ["tools", "games", "colophon"],
  },
  tools: {
    head: "TOOLS", kind: TOPIC, vol: "T",
    def: "One line: why you build your own tools",
    info: [["Entries", "5"], ["Kind", "Topic"]],
    body: [{ h: null, p: ["{What makes a good tool}", "See [[memex]], [[monoco]], [[lumiere]], [[flight]], [[agent]]."] }],
    see: ["ai", "games", "projects"],
  },

  // ---- Projects ----
  memex: {
    head: "MEMEX", kind: P, vol: "M",
    def: "One line: what Memex is",
    info: [["Type", "Personal media tracker"], ["Stack", "Express · Prisma · Postgres · React"], ["Year", null], ["URL", null], ["Status", "Public"]],
    body: [{ h: null, p: ["{What it does, two sentences}", "{Why you built it}", "See [[books23]]."] }],
    see: ["tools", "lumiere", "monoco"],
  },
  "hard-17": {
    head: "HARD 17", kind: P, vol: "H",
    def: "One line: what Hard 17 is",
    info: [["Type", "Blackjack basic-strategy trainer, spaced repetition"], ["Stack", "Express · Postgres · React PWA"], ["Year", null], ["URL", "hard17.benratkey.com"], ["Status", "Public"]],
    body: [{ h: null, p: ["{What it teaches}", "{Why blackjack}"] }],
    see: ["games", "mosswick", "tools"],
  },
  mosswick: {
    head: "MOSSWICK", kind: P, vol: "M",
    def: "One line: what Mosswick is",
    info: [["Type", "In-browser / PWA mobile game"], ["Stack", "Vite · Preact · Node · SQLite"], ["Year", null], ["URL", "mosswick.benratkey.com"], ["Status", "Public"]],
    body: [{ h: null, p: ["{What the game is about}", "{How it started}", "@play:mosswick.benratkey.com"] }],
    see: ["games", "hard-17", "wr02"],
  },
  monoco: {
    head: "MONOCO", kind: P, vol: "M",
    def: "One line: what Monoco is",
    info: [["Type", "Task manager"], ["Stack", "FastAPI · React · SQLite"], ["Year", null], ["Status", null]],
    body: [{ h: null, p: ["{What it does}", "{What makes it yours}", "See [[agent]]."] }],
    see: ["tools", "memex", "agent"],
  },
  lumiere: {
    head: "LUMIERE", kind: P, vol: "L",
    def: "One line: what Lumiere is",
    info: [["Type", "Personal CRM / social graph"], ["Stack", "Express · Prisma · Postgres · React"], ["Year", null], ["Status", null]],
    body: [{ h: null, p: ["{What it does}", "{Why a CRM for friends}"] }],
    see: ["tools", "friends", "memex"],
  },
  flight: {
    head: "FLIGHT AWARD TRACKER", kind: P, vol: "F",
    def: "One line: what it tracks",
    info: [["Type", "Award-seat tracker, built for a friend"], ["Stack", null], ["Year", null], ["Status", null]],
    body: [{ h: null, p: ["{Who it was for, and why}"] }],
    see: ["tools", "friends"],
  },
  agent: {
    head: "PERSONAL AI AGENT", kind: P, vol: "P",
    def: "One line: what the agent does",
    info: [["Type", "Claude Code on a home server"], ["Year", null], ["Status", null]],
    body: [{ h: null, p: ["{What it runs, what it does for you}", "{What surprised you}", "See [[colophon]]."] }],
    see: ["ai", "timetravel", "monoco", "wr03"],
  },
  timetravel: {
    head: "TIME TRAVEL", kind: P, vol: "T",
    def: "One line: what Time Travel is",
    info: [["Type", "Immersive history-simulation Claude skill"], ["Year", null], ["Status", null]],
    body: [{ h: null, p: ["{Where it drops you}", "{A favorite trip so far}"] }],
    see: ["ai", "agent", "games"],
  },
  unciv: {
    head: "UNCIV CONTROLLER SUPPORT", kind: P, vol: "U",
    def: "One line: what the fork adds",
    info: [["Type", "Console-style controller fork of Unciv"], ["Stack", "Kotlin · libGDX"], ["Begun", "Dec 2026"], ["Status", "In progress"]],
    body: [{ h: null, p: ["{Why a controller}", "{Which handheld}"] }],
    see: ["games", "wr02", "mosswick"],
  },

  // ---- Articles (What Hath God Wrought) ----
  wr03: {
    head: "Weekly round up #03: AI and tech", label: "WEEKLY ROUND UP #03", kind: POST, vol: "W",
    def: "One line: the gist", info: [["Published", "Jun 24, 2026"], ["Series", "Weekly round up"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}", "Mentions [[agent]], [[timetravel]]. Previous: [[wr02]]."] }],
    see: ["ai", "wr02", "wr01"],
  },
  wr02: {
    head: "Weekly round up #02: Games and emulation", label: "WEEKLY ROUND UP #02", kind: POST, vol: "W",
    def: "One line: the gist", info: [["Published", "Jun 11, 2026"], ["Series", "Weekly round up"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}", "See [[games]], [[unciv]]. Next: [[wr03]]; previous: [[wr01]]."] }],
    see: ["games", "wr03", "wr01"],
  },
  wr01: {
    head: "Weekly round up #01: Personal updates from Oregon", label: "WEEKLY ROUND UP #01", kind: POST, vol: "W",
    def: "One line: the gist", info: [["Published", "May 27, 2026"], ["Series", "Weekly round up"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}", "Next: [[wr02]]."] }],
    see: ["about", "wr02", "wr03"],
  },
  books23: {
    head: "books I read in 2023", label: "BOOKS I READ IN 2023", kind: POST, vol: "B",
    def: "One line: the gist", info: [["Published", "Jan 17, 2024"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}", "Logged with [[memex]]."] }],
    see: ["memex", "advice"],
  },
  advice: {
    head: "advice to my past self", label: "ADVICE TO MY PAST SELF", kind: POST, vol: "A",
    def: "One line: the gist", info: [["Published", "Jul 13, 2023"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}"] }],
    see: ["about", "books23", "jesus"],
  },
  philly: {
    head: "Philadelphia and Vibecamp", label: "PHILADELPHIA AND VIBECAMP", kind: POST, vol: "P",
    def: "One line: the gist", info: [["Published", "Jun 12, 2023"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"], ["Status", "On the old site; to be recovered"]],
    body: [{ h: null, p: ["{Excerpt, two lines}"] }],
    see: ["advice", "friends"],
  },
  jesus: {
    head: "an open letter to jesus christ", label: "AN OPEN LETTER TO JESUS CHRIST", kind: POST, vol: "A",
    def: "One line: the gist", info: [["Published", "Jan 30, 2022"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}"] }],
    see: ["advice", "deepfates"],
  },
  deepfates: {
    head: "worldview interview with deepfates", label: "WORLDVIEW INTERVIEW WITH DEEPFATES", kind: POST, vol: "W",
    def: "One line: the gist", info: [["Published", "Dec 15, 2021"], ["Series", "Worldview interviews"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}", "Earlier in the series: [[beast]]."] }],
    see: ["beast", "ai", "friends"],
  },
  beast: {
    head: "worldview interview with BEAST", label: "WORLDVIEW INTERVIEW WITH BEAST", kind: POST, vol: "W",
    def: "One line: the gist", info: [["Published", "Oct 30, 2021"], ["Series", "Worldview interviews"], ["In", "[[wwhgw|WHAT HATH GOD WROUGHT]]"]],
    body: [{ h: null, p: ["{Excerpt, two lines}", "Later in the series: [[deepfates]]."] }],
    see: ["deepfates", "friends"],
  },
};

for (const [id, e] of Object.entries(ENTRIES)) {
  e.id = id;
  e.label = e.label || e.head.toUpperCase();
  e.sort = e.head.toLowerCase().replace(/[^a-z0-9 ]/g, "");
}

// Stable fake page numbers, so each entry has an address in its volume.
export function pageOf(id) {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return 40 + (h % 860);
}
