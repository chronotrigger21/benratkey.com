// r3-02 content (forked from r2-01). Titles and dates are real; word counts, telegram times and charges are
// placeholders (listed in notes.md) until the Ghost export and the Wire's posting app exist.

export const SERIES = {
  roundup: { name: "Weekly round up", kind: "A recurring column", unit: "issue", icon: "key" },
  worldview: { name: "Worldview interviews", kind: "A series", unit: "conversation", icon: "mic" },
};

export const POSTS = [
  { title: "Weekly round up #03: AI and tech", short: "AI and tech", date: "2026-06-24", words: 1240, label: "Round-up", series: "roundup", no: "03", photo: true },
  { title: "Weekly round up #02: Games and emulation", short: "Games and emulation", date: "2026-06-11", words: 1080, label: "Round-up", series: "roundup", no: "02" },
  { title: "Weekly round up #01: Personal updates from Oregon", short: "Personal updates from Oregon", date: "2026-05-27", words: 960, label: "Round-up", series: "roundup", no: "01", photo: true },
  { title: "books I read in 2023", date: "2024-01-17", words: 2310, label: "Review", photo: true },
  { title: "advice to my past self", date: "2023-07-13", words: 870, label: "Letter", pull: true },
  { title: "Philadelphia and Vibecamp", date: "2023-06-12", words: 2050, label: "Dispatch", photo: true },
  { title: "an open letter to jesus christ", date: "2022-01-30", words: 1150, label: "Letter" },
  { title: "worldview interview with deepfates", date: "2021-12-15", words: 3420, label: "Interview", series: "worldview" },
  { title: "worldview interview with BEAST", date: "2021-10-30", words: 2980, label: "Interview", series: "worldview" },
].map((p) => ({ ...p, slug: p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }));

// The Wire: Ben's microblog. No titles; the text of each is a copy slot. Newest first.
export const TELEGRAMS = [
  { id: "t010", at: "2026-12-06T21:40", words: 84 },
  { id: "t009", at: "2026-12-06T08:12", words: 31 },
  { id: "t008", at: "2026-11-29T17:05", words: 156 },
  { id: "t007", at: "2026-11-14T23:18", words: 12 },
  { id: "t006", at: "2026-11-14T22:51", words: 47 },
  { id: "t005", at: "2026-11-14T19:30", words: 120 },
  { id: "t004", at: "2026-10-30T09:02", words: 192 },
  { id: "t003", at: "2026-10-02T13:44", words: 66 },
  { id: "t002", at: "2026-09-18T20:15", words: 23 },
  { id: "t001", at: "2026-08-21T07:58", words: 140 },
];
