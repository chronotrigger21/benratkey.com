// r2-02 Dense: content data. Titles and dates are real; word counts, telegram dates and charges are placeholders.

export const SERIES = {
  roundup: { name: "Weekly round up", unit: "issues" },
  worldview: { name: "Worldview interviews", unit: "conversations" },
};

// Newest first. `words` are invented placeholders until the Ghost export exists.
export const POSTS = [
  { title: "Weekly round up #03: AI and tech", short: "AI and tech", date: "2026-06-24", words: 1240, series: "roundup", no: "03" },
  { title: "Weekly round up #02: Games and emulation", short: "Games and emulation", date: "2026-06-11", words: 1080, series: "roundup", no: "02" },
  { title: "Weekly round up #01: Personal updates from Oregon", short: "Personal updates from Oregon", date: "2026-05-27", words: 960, series: "roundup", no: "01" },
  { title: "books I read in 2023", date: "2024-01-17", words: 2310 },
  { title: "advice to my past self", date: "2023-07-13", words: 870 },
  { title: "Philadelphia and Vibecamp", date: "2023-06-12", words: 1490 },
  { title: "an open letter to jesus christ", date: "2022-01-30", words: 1150 },
  { title: "worldview interview with deepfates", short: "deepfates", date: "2021-12-15", words: 3420, series: "worldview" },
  { title: "worldview interview with BEAST", short: "BEAST", date: "2021-10-30", words: 2980, series: "worldview" },
].map((p) => ({ ...p, slug: slugify(p.title) }));

// The Wire: Ben's microblog. Text is a copy slot; dates, times and charges (word counts) are placeholders.
export const TELEGRAMS = [
  { at: "2026-12-07T21:40", words: 46 },
  { at: "2026-12-07T08:12", words: 12 },
  { at: "2026-12-03T17:05", words: 131 },
  { at: "2026-11-22T23:58", words: 64 },
  { at: "2026-11-21T22:30", words: 27 },
  { at: "2026-11-21T19:47", words: 88 },
  { at: "2026-10-09T12:20", words: 174 },
  { at: "2026-09-14T07:55", words: 39 },
  { at: "2026-07-30T16:02", words: 102 },
  { at: "2026-07-02T10:15", words: 58 },
].map((t, i, all) => ({ ...t, id: "t" + String(all.length - i).padStart(3, "0"), no: all.length - i }));

export function slugify(s) {
  return s.toLowerCase().replace(/#/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Editions: the front page as it stood on the day of the last post of each year.
const years = [...new Set(POSTS.map((p) => p.date.slice(0, 4)))];
export const EDITIONS = years.map((y) => {
  const inYear = POSTS.filter((p) => p.date.startsWith(y));
  const date = inYear[0].date;
  const posts = POSTS.filter((p) => p.date <= date);
  return { key: y, date, posts, vol: +y - 2021 + 1, lead: posts[0] };
});
export const CURRENT = EDITIONS[0];
