// Spreads, pop-up flats and their features.
// Units: a page is 4 wide (x, away from the gutter) by 5.6 deep (z).
// Each flat is a V-fold glued across the gutter at depth z. Features sit on it at
// X (distance along the card, negative = left page wing) with width w and height h.

const P = (name, prompt) => ({ kind: "project", name, prompt });
const POST = (title, date) => ({ kind: "post", title, date });
const SEC = (name, prompt) => ({ kind: "section", name, prompt });

export const POSTS = [
  ["Weekly round up #03: AI and tech", "Jun 24, 2026"],
  ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
  ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"],
  ["books I read in 2023", "Jan 17, 2024"],
  ["advice to my past self", "Jul 13, 2023"],
  ["Philadelphia and Vibecamp", "Jun 12, 2023"],
  ["an open letter to jesus christ", "Jan 30, 2022"],
  ["worldview interview with deepfates", "Dec 15, 2021"],
  ["worldview interview with BEAST", "Oct 30, 2021"],
];

const slip = (i, X, h) => ({
  type: "slip", X, w: 1.06, h, label: POSTS[i][0], date: POSTS[i][1], n: i + 1,
  action: POST(POSTS[i][0], POSTS[i][1]),
});

export const SPREADS = [
  {
    id: "contents",
    tab: "Contents",
    kicker: "Frontispiece",
    title: "Contents",
    slot: "One line: who you are",
    leftHead: "benratkey.com",
    rightHead: "Contents",
    chips: [
      { label: "Projects", action: { kind: "goto", spread: 1 } },
      { label: "What Hath God Wrought", action: { kind: "goto", spread: 2 } },
      { label: "Guestbook", action: { kind: "goto", spread: 3 } },
      { label: "About", action: { kind: "goto", spread: 4 } },
    ],
    flats: [
      {
        z: -1.15, wmax: 3.6, card: "moss",
        features: [
          { type: "mountain", X: -2.35, w: 1.9, h: 1.25, label: "Projects", plate: "I", action: { kind: "goto", spread: 1 } },
          { type: "mountain", X: -0.75, w: 2.0, h: 1.6, label: "Writing", plate: "II", action: { kind: "goto", spread: 2 } },
          { type: "mountain", X: 0.85, w: 1.9, h: 1.42, label: "Guestbook", plate: "III", action: { kind: "goto", spread: 3 } },
          { type: "mountain", X: 2.45, w: 1.8, h: 1.18, label: "About", plate: "IV", action: { kind: "goto", spread: 4 } },
        ],
      },
      {
        z: 0.95, wmax: 2.2, card: "kraft",
        features: [
          { type: "conifer", X: -1.75, w: 0.42, h: 0.62 },
          { type: "conifer", X: -1.35, w: 0.36, h: 0.48 },
          { type: "compass", X: 0, w: 1.0, h: 1.02, label: "benratkey.com", action: { kind: "hint" } },
          { type: "conifer", X: 1.3, w: 0.4, h: 0.55 },
          { type: "conifer", X: 1.72, w: 0.36, h: 0.44 },
        ],
      },
    ],
  },
  {
    id: "projects",
    tab: "Projects",
    kicker: "Plate I",
    title: "Projects",
    slot: "Two lines: intro to your projects",
    leftHead: "Plate I",
    rightHead: "Projects",
    flats: [
      {
        z: -1.15, wmax: 3.6, card: "moss",
        features: [
          { type: "hill", X: -2.5, w: 2.4, h: 0.95 },
          { type: "hill", X: -0.7, w: 2.6, h: 1.5 },
          { type: "hill", X: 1.35, w: 2.4, h: 1.2 },
          { type: "hill", X: 3.0, w: 1.6, h: 0.8 },
        ],
      },
      {
        z: -0.1, wmax: 3.5, card: "kraft",
        features: [
          { type: "conifer", X: -3.2, w: 0.38, h: 0.6 },
          { type: "card", X: -2.55, w: 0.78, h: 1.12, label: "Hard 17", action: P("Hard 17", "One line: what Hard 17 is") },
          { type: "conifer", X: -1.88, w: 0.4, h: 0.66 },
          { type: "library", X: -1.15, w: 1.0, h: 1.15, label: "Memex", action: P("Memex", "One line: what Memex is") },
          { type: "conifer", X: -0.5, w: 0.36, h: 0.7 },
          { type: "lighthouse", X: 0, w: 0.56, h: 1.7, label: "Lumiere", action: P("Lumiere", "One line: what Lumiere is") },
          { type: "conifer", X: 0.52, w: 0.34, h: 0.6 },
          { type: "mushroom", X: 1.18, w: 0.98, h: 1.05, label: "Mosswick", action: P("Mosswick", "One line: what Mosswick is") },
          { type: "conifer", X: 1.86, w: 0.38, h: 0.62 },
          { type: "board", X: 2.5, w: 0.86, h: 1.02, label: "Monoco", action: P("Monoco", "One line: what Monoco is") },
          { type: "conifer", X: 3.18, w: 0.36, h: 0.55 },
        ],
      },
      {
        z: 0.95, wmax: 3.1, card: "kraft",
        features: [
          { type: "terminal", X: -2.3, w: 1.05, h: 0.98, label: "Flight award tracker", action: P("Flight award tracker", "One line: what the tracker does") },
          { type: "clocktower", X: -0.85, w: 0.62, h: 1.18, label: "Time Travel", action: P("Time Travel", "One line: what Time Travel is") },
          { type: "hedge", X: 0, w: 0.7, h: 0.34 },
          { type: "antenna", X: 0.88, w: 0.82, h: 1.22, label: "Personal AI agent", action: P("Personal AI agent", "One line: what the agent does") },
          { type: "castle", X: 2.3, w: 1.08, h: 0.92, label: "Unciv controller support", action: P("Unciv controller support", "One line: what the fork adds") },
        ],
      },
    ],
  },
  {
    id: "writing",
    tab: "Writing",
    kicker: "Plate II",
    title: "What Hath God Wrought",
    slot: "Two lines: what the blog is",
    leftHead: "Plate II",
    rightHead: "What Hath God Wrought",
    flats: [
      {
        z: -1.15, wmax: 3.6, card: "sage",
        features: [
          { type: "wire", X: 0, w: 7.0, h: 1.5, poles: [-3.3, -1.1, 1.1, 3.3] },
        ],
      },
      {
        z: -0.1, wmax: 3.4, card: "kraft",
        features: [
          slip(8, -2.75, 0.95),
          slip(7, -1.62, 1.04),
          { type: "office", X: 0, w: 1.5, h: 1.45, label: "Telegraph office", action: { kind: "writing-index" } },
          slip(6, 1.62, 1.04),
          slip(5, 2.75, 0.95),
        ],
      },
      {
        z: 0.95, wmax: 3.1, card: "parchment",
        features: [
          slip(4, -2.36, 0.86),
          slip(3, -1.18, 0.94),
          slip(0, 0, 1.0),
          slip(1, 1.18, 0.94),
          slip(2, 2.36, 0.86),
        ],
      },
    ],
  },
  {
    id: "guestbook",
    tab: "Guestbook",
    kicker: "Plate III",
    title: "Guestbook",
    slot: "One line: invite visitors to sign",
    leftHead: "Plate III",
    rightHead: "Guestbook",
    flats: [
      {
        z: -1.15, wmax: 3.6, card: "moss",
        features: [
          { type: "hill", X: -2.3, w: 2.8, h: 1.1 },
          { type: "hill", X: 0.2, w: 2.8, h: 1.35 },
          { type: "hill", X: 2.6, w: 2.2, h: 0.95 },
          { type: "conifer", X: -1.0, w: 0.4, h: 1.3 },
          { type: "conifer", X: 1.9, w: 0.42, h: 1.2 },
        ],
      },
      {
        z: -0.1, wmax: 3.3, card: "kraft",
        features: [
          { type: "roundtree", X: -2.75, w: 0.7, h: 1.05 },
          { type: "house", X: -1.75, w: 0.92, h: 0.98 },
          { type: "inn", X: 0, w: 1.7, h: 1.52, label: "The Guestbook", action: { kind: "guestbook-read" } },
          { type: "house", X: 1.75, w: 0.92, h: 0.92 },
          { type: "roundtree", X: 2.75, w: 0.7, h: 1.0 },
        ],
      },
      {
        z: 0.95, wmax: 3.0, card: "parchment",
        features: [
          { type: "lamp", X: -2.55, w: 0.3, h: 1.05 },
          { type: "person", X: -1.75, w: 0.4, h: 0.72, tone: 0 },
          { type: "person", X: -1.15, w: 0.42, h: 0.8, tone: 1 },
          { type: "lectern", X: 0, w: 0.95, h: 0.86, label: "Sign the book", action: { kind: "guestbook-sign" } },
          { type: "person", X: 1.15, w: 0.42, h: 0.78, tone: 2 },
          { type: "noticeboard", X: 2.2, w: 1.0, h: 0.86, label: "Read entries", action: { kind: "guestbook-read" } },
        ],
      },
    ],
  },
  {
    id: "about",
    tab: "About",
    kicker: "Plate IV",
    title: "About",
    slot: "A few lines: about you",
    leftHead: "Plate IV",
    rightHead: "About",
    flats: [
      {
        z: -1.15, wmax: 3.6, card: "moss",
        features: [
          { type: "mountain", X: -2.2, w: 2.4, h: 1.2 },
          { type: "mountain", X: -0.3, w: 2.4, h: 1.55 },
          { type: "mountain", X: 1.7, w: 2.2, h: 1.3 },
          { type: "hill", X: 3.0, w: 1.6, h: 0.75 },
        ],
      },
      {
        z: -0.1, wmax: 3.3, card: "kraft",
        features: [
          { type: "fence", X: -2.45, w: 1.5, h: 0.36 },
          { type: "roundtree", X: -1.45, w: 0.8, h: 1.2 },
          { type: "cottage", X: 0, w: 1.5, h: 1.42, label: "Home", action: SEC("About", "A few lines: about you") },
          { type: "roundtree", X: 1.5, w: 0.74, h: 1.08 },
          { type: "fence", X: 2.5, w: 1.4, h: 0.36 },
        ],
      },
      {
        z: 0.95, wmax: 3.0, card: "parchment",
        features: [
          { type: "snake", X: -2.55, w: 0.5, h: 0.16, label: "a garter snake", action: { kind: "snake" } },
          { type: "dog", X: -1.55, w: 0.95, h: 0.44, label: "Pepper", action: { kind: "pet", name: "Pepper" } },
          { type: "signpost", X: 0, w: 1.5, h: 1.22, boards: ["About", "Contact", "Friends", "Colophon"] },
          { type: "cat", X: 1.3, w: 0.36, h: 0.6, label: "a cat", action: { kind: "pet", name: "Cat one" } },
          { type: "cat", X: 1.78, w: 0.32, h: 0.5, label: "another cat", action: { kind: "pet", name: "Cat two" }, flip: true },
          { type: "grass", X: 2.5, w: 0.6, h: 0.22 },
        ],
      },
    ],
  },
];

// Chips and the printed key are derived from the clickable features.
for (const s of SPREADS) {
  if (s.chips) continue;
  s.chips = [];
  for (const f of s.flats) for (const ft of f.features) {
    if (ft.type === "signpost") {
      for (const b of ft.boards) s.chips.push({ label: b, action: SEC(b, `A few lines: ${b.toLowerCase()} page`) });
    } else if (ft.action && ft.action.kind !== "snake" && ft.action.kind !== "pet" && ft.action.kind !== "writing-index") {
      if (!s.chips.some((c) => c.label === ft.label)) s.chips.push({ label: ft.label, action: ft.action });
    }
  }
  if (s.id === "writing") s.chips.sort((a, b) => POSTS.findIndex((p) => p[0] === a.label) - POSTS.findIndex((p) => p[0] === b.label));
}
for (const ft of SPREADS[4].flats[2].features) {
  if (ft.type === "signpost") ft.boardActions = ft.boards.map((b) => SEC(b, `A few lines: ${b.toLowerCase()} page`));
}
