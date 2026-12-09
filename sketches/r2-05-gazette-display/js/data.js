// r2-05 data. Titles and dates are real; word counts, telegram dates/times and charges are placeholders.

export const SERIES = {
  roundup: { name: "Weekly round up", sub: "A recurring column", icon: "key" },
  worldview: { name: "Worldview interviews", sub: "A series", icon: "mic" },
};

// Form labels (this variant uses them). Each post carries one.
export const LABELS = {
  roundup: "Round-up",
  review: "Review",
  letter: "Letter",
  dispatch: "Dispatch",
  interview: "Interview",
};

// newest first. words = placeholder (until the Ghost export)
export const POSTS = [
  { slug: "weekly-round-up-03", title: "Weekly round up #03: AI and tech", short: "AI and tech", date: "2026-06-24", words: 1240, label: "roundup", series: "roundup", no: 3 },
  { slug: "weekly-round-up-02", title: "Weekly round up #02: Games and emulation", short: "Games and emulation", date: "2026-06-11", words: 1080, label: "roundup", series: "roundup", no: 2 },
  { slug: "weekly-round-up-01", title: "Weekly round up #01: Personal updates from Oregon", short: "Personal updates from Oregon", date: "2026-05-27", words: 960, label: "roundup", series: "roundup", no: 1 },
  { slug: "books-i-read-in-2023", title: "books I read in 2023", date: "2024-01-17", words: 2310, label: "review" },
  { slug: "advice-to-my-past-self", title: "advice to my past self", date: "2023-07-13", words: 870, label: "letter" },
  { slug: "philadelphia-and-vibecamp", title: "Philadelphia and Vibecamp", date: "2023-06-12", words: 1490, label: "dispatch" },
  { slug: "an-open-letter-to-jesus-christ", title: "an open letter to jesus christ", date: "2022-01-30", words: 1150, label: "letter" },
  { slug: "worldview-interview-with-deepfates", title: "worldview interview with deepfates", short: "with deepfates", date: "2021-12-15", words: 3420, label: "interview", series: "worldview" },
  { slug: "worldview-interview-with-beast", title: "worldview interview with BEAST", short: "with BEAST", date: "2021-10-30", words: 2980, label: "interview", series: "worldview" },
];

// The Wire: Ben's microblog. Text is a copy slot; date/time and charge (word count) are placeholders.
// kind "bulletin" = automatic service bulletin generated when a long post is published (text built from the title).
export const TELEGRAMS = [
  { id: "t12", at: "2026-12-06T21:14", charge: 42 },
  { id: "t11", at: "2026-12-06T08:02", charge: 118 },
  { id: "t10", at: "2026-11-19T13:47", charge: 64 },
  { id: "t09", at: "2026-10-30T23:05", charge: 187 },
  { id: "t08", at: "2026-10-02T17:20", charge: 23 },
  { id: "t07", at: "2026-08-15T10:41", charge: 96 },
  { id: "t06", at: "2026-07-04T22:58", charge: 51 },
  { id: "t05", at: "2026-06-24T19:40", kind: "bulletin", post: "weekly-round-up-03" },
  { id: "t04", at: "2026-06-14T09:12", charge: 140 },
  { id: "t03", at: "2026-06-11T18:03", kind: "bulletin", post: "weekly-round-up-02" },
  { id: "t02", at: "2026-06-03T20:31", charge: 77 },
  { id: "t01", at: "2026-06-03T07:55", charge: 31 },
];
