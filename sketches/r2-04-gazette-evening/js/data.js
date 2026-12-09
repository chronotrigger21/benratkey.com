// r2-04 data: real post titles and dates; word counts, telegram dates/charges and the
// "See also" relations are PLACEHOLDERS (see notes.md, Shortcuts).

export const SERIES = {
  roundup: { name: "Weekly round up", sub: "A recurring column" },
  worldview: { name: "Worldview interviews", sub: "A series of conversations" },
};

// Newest first.
export const POSTS = [
  { slug: "weekly-round-up-03", title: "Weekly round up #03: AI and tech", short: "AI and tech", date: "2026-06-24", words: 1240, series: "roundup", no: 3 },
  { slug: "weekly-round-up-02", title: "Weekly round up #02: Games and emulation", short: "Games and emulation", date: "2026-06-11", words: 1080, series: "roundup", no: 2 },
  { slug: "weekly-round-up-01", title: "Weekly round up #01: Personal updates from Oregon", short: "Personal updates from Oregon", date: "2026-05-27", words: 960, series: "roundup", no: 1 },
  { slug: "books-i-read-in-2023", title: "books I read in 2023", date: "2024-01-17", words: 2310 },
  { slug: "advice-to-my-past-self", title: "advice to my past self", date: "2023-07-13", words: 870 },
  { slug: "philadelphia-and-vibecamp", title: "Philadelphia and Vibecamp", date: "2023-06-12", words: 1490 },
  { slug: "an-open-letter-to-jesus-christ", title: "an open letter to jesus christ", date: "2022-01-30", words: 1150 },
  { slug: "worldview-interview-with-deepfates", title: "worldview interview with deepfates", short: "deepfates", date: "2021-12-15", words: 3420, series: "worldview", no: 2 },
  { slug: "worldview-interview-with-beast", title: "worldview interview with BEAST", short: "BEAST", date: "2021-10-30", words: 2980, series: "worldview", no: 1 },
];
export const BY_SLUG = Object.fromEntries(POSTS.map((p) => [p.slug, p]));
// Edition numbers: one edition per day a post was published, oldest = No. 1.
POSTS.forEach((p, i) => (p.edition = POSTS.length - i));

// "See also": placeholder relations chosen from titles alone. Ben would set these.
const REL = [
  ["weekly-round-up-03", "weekly-round-up-02"],
  ["weekly-round-up-02", "weekly-round-up-01"],
  ["weekly-round-up-03", "weekly-round-up-01"],
  ["worldview-interview-with-deepfates", "worldview-interview-with-beast"],
  ["advice-to-my-past-self", "an-open-letter-to-jesus-christ"],
  ["advice-to-my-past-self", "books-i-read-in-2023"],
  ["advice-to-my-past-self", "weekly-round-up-01"],
  ["philadelphia-and-vibecamp", "weekly-round-up-01"],
  ["philadelphia-and-vibecamp", "worldview-interview-with-deepfates"],
  ["weekly-round-up-03", "worldview-interview-with-deepfates"],
  ["books-i-read-in-2023", "weekly-round-up-02"],
];
export const SEE_ALSO = {};
for (const [a, b] of REL) {
  (SEE_ALSO[a] ||= []).push(b);
  (SEE_ALSO[b] ||= []).push(a);
}

// The Wire: Ben's microblog. Text is a copy slot; dates, times and charges are placeholders.
// Newest first. Spread over months, some clustered.
export const TELEGRAMS = [
  { id: "t10", at: "2026-12-06T21:14", words: 38 },
  { id: "t09", at: "2026-12-06T08:02", words: 112 },
  { id: "t08", at: "2026-12-02T23:40", words: 64 },
  { id: "t07", at: "2026-11-19T12:15", words: 187 },
  { id: "t06", at: "2026-11-18T19:51", words: 23 },
  { id: "t05", at: "2026-11-18T19:07", words: 41 },
  { id: "t04", at: "2026-10-27T07:30", words: 150 },
  { id: "t03", at: "2026-09-03T16:45", words: 96 },
  { id: "t02", at: "2026-07-11T10:20", words: 58 },
  { id: "t01", at: "2026-05-30T22:05", words: 131 },
];
TELEGRAMS.forEach((t, i) => (t.no = TELEGRAMS.length - i));
