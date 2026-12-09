// r2-03 Gilded: content model. Titles and dates are real; word counts, telegram dates and charges are placeholders.

export const POSTS = [
  { id: "wru-03", title: "Weekly round up #03: AI and tech", short: "AI and tech", no: "03", date: "2026-06-24", words: 1240, label: "Round-up", series: "wru" },
  { id: "wru-02", title: "Weekly round up #02: Games and emulation", short: "Games and emulation", no: "02", date: "2026-06-11", words: 1080, label: "Round-up", series: "wru" },
  { id: "wru-01", title: "Weekly round up #01: Personal updates from Oregon", short: "Personal updates from Oregon", no: "01", date: "2026-05-27", words: 960, label: "Round-up", series: "wru" },
  { id: "books-2023", title: "books I read in 2023", date: "2024-01-17", words: 2310, label: "Review" },
  { id: "advice-to-my-past-self", title: "advice to my past self", date: "2023-07-13", words: 870, label: "Letter" },
  { id: "philadelphia-vibecamp", title: "Philadelphia and Vibecamp", date: "2023-06-12", words: 1490, label: "Dispatch" },
  { id: "open-letter-jesus", title: "an open letter to jesus christ", date: "2022-01-30", words: 1150, label: "Letter" },
  { id: "worldview-deepfates", title: "worldview interview with deepfates", short: "deepfates", date: "2021-12-15", words: 3420, label: "Interview", series: "worldview" },
  { id: "worldview-beast", title: "worldview interview with BEAST", short: "BEAST", date: "2021-10-30", words: 2980, label: "Interview", series: "worldview" },
];

export const SERIES = {
  wru: { name: "Weekly round up", label: "Round-up", kind: "A recurring column", icon: "key" },
  worldview: { name: "Worldview interviews", label: "Interview", kind: "A series of conversations", icon: "globe" },
};

// The one post with a page in this prototype.
export const POST_PAGE = "advice-to-my-past-self";

// Back issues: past front pages. "2026" is the current edition (the live front page).
export const EDITIONS = [
  { id: "2026", name: "2026 edition", range: "May – Jun 2026", printed: "2026-06-24", vol: "VI", current: true,
    posts: ["wru-03", "wru-02", "wru-01", "books-2023", "advice-to-my-past-self", "philadelphia-vibecamp", "open-letter-jesus", "worldview-deepfates", "worldview-beast"] },
  { id: "2023-2024", name: "2023–2024 edition", range: "Jun 2023 – Jan 2024", printed: "2024-01-17", vol: "IV",
    posts: ["books-2023", "advice-to-my-past-self", "philadelphia-vibecamp"] },
  { id: "2021-2022", name: "2021–2022 edition", range: "Oct 2021 – Jan 2022", printed: "2022-01-30", vol: "II",
    posts: ["open-letter-jesus", "worldview-deepfates", "worldview-beast"] },
];

// The Wire: Ben's microblog. Every message is a copy slot. Dates, times and charges are placeholders.
export const TELEGRAMS = [
  { id: "t10", at: "2026-12-06T21:14", words: 64 },
  { id: "t09", at: "2026-12-06T08:02", words: 23 },
  { id: "t08", at: "2026-11-29T19:40", words: 140 },
  { id: "t07", at: "2026-11-11T12:31", words: 88 },
  { id: "t06", at: "2026-11-10T23:05", words: 17 },
  { id: "t05", at: "2026-10-02T07:48", words: 196 },
  { id: "t04", at: "2026-09-14T16:20", words: 51 },
  { id: "t03", at: "2026-08-03T10:12", words: 112 },
  { id: "t02", at: "2026-07-19T22:47", words: 9 },
  { id: "t01", at: "2026-07-02T14:03", words: 75 },
];

export const byId = (id) => POSTS.find((p) => p.id === id);

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const ymd = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return { y, m, d }; };
export const fmtDate = (s) => { const p = ymd(s); return `${MON[p.m - 1]} ${p.d}, ${p.y}`; };
export const fmtLong = (s) => { const p = ymd(s); return `${MONTH[p.m - 1]} ${p.d}, ${p.y}`; };
export const wireDate = (s) => { const p = ymd(s); return `${MON[p.m - 1].toUpperCase()} ${p.d} ${p.y}`; };
export const monthName = (s) => { const p = ymd(s); return `${MONTH[p.m - 1]} ${p.y}`; };
export const fmtWords = (n) => n.toLocaleString("en-US") + " words";
export const readMins = (n) => Math.max(1, Math.round(n / 230)) + " min read";
export const roman = (n) => { const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let r = ""; for (const [v, s] of m) while (n >= v) { r += s; n -= v; } return r; };
