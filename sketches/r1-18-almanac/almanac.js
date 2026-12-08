// r1-18 The Ratkey Almanac, 2027 edition.
const $ = (s, el = document) => el.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const YEAR = 2027;
const LAT = 45; // degrees N, stated on the page as approximate
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MON = MONTHS.map((m) => m.slice(0, 3));

/* ---------------- toast for placeholder links ---------------- */
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("on"), 2600);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a.ph");
  if (!a) return;
  e.preventDefault();
  toast(`Placeholder: ${a.dataset.ph} isn't built yet.`);
});

/* ---------------- content (real names from brief.md) ---------------- */
const WORKS = [
  ["Memex", "personal media tracker", "public"],
  ["Hard 17", "blackjack basic-strategy trainer", "public"],
  ["Mosswick", "in-browser / PWA game", "public"],
  ["Monoco", "task manager", ""],
  ["Lumiere", "personal CRM", ""],
  ["Flight award tracker", "built for a friend", ""],
  ["Personal AI agent", "Claude Code on a home server", ""],
  ["Time Travel", "history-simulation Claude skill", ""],
  ["Unciv controller support", "console-style controller fork", ""],
];
const POSTS = [
  ["Weekly round up #03: AI and tech", "2026-06-24"],
  ["Weekly round up #02: Games and emulation", "2026-06-11"],
  ["Weekly round up #01: Personal updates from Oregon", "2026-05-27"],
  ["books I read in 2023", "2024-01-17"],
  ["advice to my past self", "2023-07-13"],
  ["Philadelphia and Vibecamp", "2023-06-12", "to be recovered"],
  ["an open letter to jesus christ", "2022-01-30"],
  ["worldview interview with deepfates", "2021-12-15"],
  ["worldview interview with BEAST", "2021-10-30"],
];
// Notable days on the 2027 calendar: anniversaries of dispatches, plus works begun.
const NOTABLE = [
  ...POSTS.map(([t, d]) => ({ kind: "red", m: +d.slice(5, 7) - 1, d: +d.slice(8, 10), yr: d.slice(0, 4), label: t, what: "Dispatch" })),
  { kind: "work", m: 11, d: 4, yr: "2026", label: "Unciv controller support begun", what: "Work" },
].sort((a, b) => a.m - b.m || a.d - b.d);
// Approximate 2027 solstices and equinoxes (UTC dates).
const SOLAR = [[2, 20, "March equinox"], [5, 21, "June solstice"], [8, 23, "September equinox"], [11, 22, "December solstice"]];

/* ---------------- astronomy (approximate) ---------------- */
const rad = Math.PI / 180;
function dayOfYear(dt) {
  return Math.floor((Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) - Date.UTC(dt.getFullYear(), 0, 0)) / 864e5);
}
// NOAA-style approximation. Returns minutes after local midnight (clock time), or null if polar.
function sunTimes(dt) {
  const N = dayOfYear(dt);
  const g = (2 * Math.PI / 365) * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(decl)) - Math.tan(LAT * rad) * Math.tan(decl);
  if (cosH < -1 || cosH > 1) return null;
  const H = Math.acos(cosH) / rad;
  // Longitude: the meridian of the visitor's standard time zone.
  const y = dt.getFullYear();
  const stdTZO = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  const lon = (-stdTZO / 60) * 15;
  const localOffset = -dt.getTimezoneOffset();
  const rise = 720 - 4 * (lon + H) - eq + localOffset;
  const set = 720 - 4 * (lon - H) - eq + localOffset;
  return { rise, set, len: set - rise };
}
const SYNODIC = 29.530588853;
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);
function moonPhase(ms) {
  const p = ((ms - NEW_MOON_REF) / 864e5 / SYNODIC) % 1;
  return p < 0 ? p + 1 : p;
}
function moonName(p) {
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  return names[Math.round(p * 8) % 8];
}
// SVG path for the lit part of the moon (northern hemisphere view).
function moonPath(p, cx, cy, r) {
  const rx = Math.abs(Math.cos(p * 2 * Math.PI)) * r;
  const top = `${cx},${cy - r}`, bot = `${cx},${cy + r}`;
  if (p < 0.5) {
    const sweep = p < 0.25 ? 0 : 1;
    return `M${top} A${r},${r} 0 0 1 ${bot} A${rx},${r} 0 0 ${sweep} ${top}Z`;
  }
  const sweep = p < 0.75 ? 0 : 1;
  return `M${top} A${r},${r} 0 0 0 ${bot} A${rx},${r} 0 0 ${sweep} ${top}Z`;
}
const fmtClock = (min) => {
  min = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60), m = min % 60;
  const ampm = h < 12 ? "am" : "pm";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ampm}`;
};
const fmtDur = (min) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, "0")}m`;

/* ---------------- Table I ---------------- */
const now = new Date();
function renderTables() {
  const t = sunTimes(now);
  const yest = sunTimes(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  $("#tDate").textContent = `${MON[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  if (t) {
    $("#tRise").textContent = fmtClock(t.rise);
    $("#tSet").textContent = fmtClock(t.set);
    $("#tLen").textContent = fmtDur(t.len);
    const dSec = Math.round((t.len - yest.len) * 60);
    const sign = dSec >= 0 ? "+" : "−";
    const a = Math.abs(dSec);
    $("#tDelta").textContent = `${sign}${Math.floor(a / 60)}m ${String(a % 60).padStart(2, "0")}s ${dSec >= 0 ? "lighter" : "darker"}`;
  }
  const p = moonPhase(now.getTime());
  const illum = Math.round(((1 - Math.cos(p * 2 * Math.PI)) / 2) * 100);
  $("#tMoon").textContent = `${moonName(p)}, ${illum}%`;
  $("#tMoonGlyph").innerHTML = `<circle cx="10" cy="10" r="8" fill="#d8ccae" stroke="#2a2a22" stroke-width="1"/><path d="${moonPath(p, 10, 10, 8)}" fill="#f7f0dc" stroke="#2a2a22" stroke-width="0.6"/>`;
  const y = now.getFullYear();
  const total = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
  const doy = dayOfYear(now);
  $("#tDoy").textContent = `${doy} of ${total}`;
  $("#tYearbar").style.width = `${(doy / total) * 100}%`;
  return t;
}

/* ---------------- Forecast (live ambience: season + time of day) ---------------- */
function seasonOf(m) {
  const s = m === 11 || m <= 1 ? "Winter" : m <= 4 ? "Spring" : m <= 7 ? "Summer" : "Autumn";
  const start = { Winter: 11, Spring: 2, Summer: 5, Autumn: 8 }[s];
  const pos = (m - start + 12) % 12;
  return { s, label: `${["Early", "High", "Late"][pos]} ${s.toLowerCase()}` };
}
function hourOf(minNow, t) {
  const rise = t ? t.rise : 420, set = t ? t.set : 1080;
  if (Math.abs(minNow - rise) <= 45) return "Dawn";
  if (Math.abs(minNow - set) <= 45) return "Dusk";
  if (minNow < rise || minNow > set + 180) return "Night";
  if (minNow > set) return "Evening";
  const f = (minNow - rise) / (set - rise);
  return f < 0.38 ? "Morning" : f < 0.62 ? "Midday" : "Afternoon";
}
const OUTLOOK = {
  Winter: { day: "Clear & cold", night: "Frost & stars", edge: "Low gold light" },
  Spring: { day: "Showers, then fair", night: "Mild, damp", edge: "Birdsong hour" },
  Summer: { day: "Warm, long light", night: "Warm & still", edge: "Long shadows" },
  Autumn: { day: "Leaves on the wind", night: "Cool, mist likely", edge: "Amber hour" },
};
const SKY = {
  Dawn: ["#ecd9c0", "#efe6d2"], Morning: ["#e3e6d3", "#efe6d2"], Midday: ["#e6e8d6", "#f2ead8"],
  Afternoon: ["#ebe3c8", "#efe6d2"], Dusk: ["#e6c9b0", "#ecdcc2"], Evening: ["#5c6650", "#a3ae8a"], Night: ["#2f3b26", "#4c5a3e"],
};
function renderForecast(t) {
  const d = new Date();
  const minNow = d.getHours() * 60 + d.getMinutes();
  const se = seasonOf(d.getMonth());
  const hr = hourOf(minNow, t);
  const dark = hr === "Night" || hr === "Evening";
  const edge = hr === "Dawn" || hr === "Dusk";
  $("#fcSeason").textContent = se.label;
  $("#fcHour").textContent = hr;
  $("#fcOutlook").textContent = OUTLOOK[se.s][dark ? "night" : edge ? "edge" : "day"];
  $("#fcStamp").textContent = `${fmtClock(minNow)}`;
  const [top, bot] = SKY[hr];
  const sky = $("#fcSky");
  sky.style.setProperty("--sky-top", top);
  sky.style.setProperty("--sky-bot", bot);
  // page-wide ambience: only a slightly deeper vignette after dark
  document.documentElement.style.setProperty("--shade", dark ? 1 : edge ? 0.5 : 0);

  // glyph: horizon, sun or moon on its arc, a season token
  const W = 160, H = 96, hy = 70;
  const ink = dark ? "#ece3cc" : "#2a2a22";
  const accent = dark ? "#e8963c" : "#7a2e28";
  let body = "";
  const rise = t ? t.rise : 420, set = t ? t.set : 1080;
  if (!dark) {
    const f = Math.min(1, Math.max(0, (minNow - rise) / (set - rise)));
    const x = 20 + f * 120, y = hy - Math.sin(f * Math.PI) * 50 + (edge ? 4 : 0);
    const rays = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * 2 * Math.PI;
      return `<line x1="${x + Math.cos(a) * 11}" y1="${y + Math.sin(a) * 11}" x2="${x + Math.cos(a) * (se.s === "Summer" ? 17 : 14)}" y2="${y + Math.sin(a) * (se.s === "Summer" ? 17 : 14)}"/>`;
    }).join("");
    body += `<path d="M20 ${hy} Q80 ${hy - 100} 140 ${hy}" fill="none" stroke="${ink}" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.5"/>`;
    body += `<g stroke="${accent}" stroke-width="1.6" stroke-linecap="round">${rays}</g><circle cx="${x}" cy="${y}" r="7.5" fill="${accent}"/>`;
  } else {
    const p = moonPhase(d.getTime());
    body += `<circle cx="112" cy="28" r="11" fill="none" stroke="${ink}" stroke-width="0.8" opacity="0.5"/><path d="${moonPath(p, 112, 28, 11)}" fill="${ink}"/>`;
    const stars = [[24, 18], [46, 34], [64, 14], [84, 40], [136, 52], [32, 50], [144, 16]];
    body += stars.map(([sx, sy], i) => `<circle cx="${sx}" cy="${sy}" r="${i % 3 ? 0.9 : 1.4}" fill="${ink}"/>`).join("");
  }
  // horizon: a moss ridge
  body += `<path d="M0 ${hy} C 30 ${hy - 6}, 50 ${hy - 2}, 70 ${hy - 5} S 120 ${hy - 1}, 160 ${hy - 6} V ${H} H 0 Z" fill="${dark ? "#1e271d" : "#a3ae8a"}"/>`;
  body += `<path d="M0 ${hy + 8} C 40 ${hy + 2}, 90 ${hy + 9}, 160 ${hy + 4} V ${H} H 0 Z" fill="${dark ? "#141a14" : "#6f7446"}"/>`;
  // season token
  const tok = {
    Winter: () => [[30, 26], [60, 44], [92, 20], [128, 38]].map(([x, y], i) =>
      `<g class="fall" style="animation-delay:${-i * 1.7}s"><g transform="translate(${x} ${y})" stroke="${ink}" stroke-width="1" stroke-linecap="round"><line x1="-4" y1="0" x2="4" y2="0"/><line x1="-2" y1="-3.5" x2="2" y2="3.5"/><line x1="-2" y1="3.5" x2="2" y2="-3.5"/></g></g>`).join(""),
    Spring: () => `<g class="drift"><path d="M34 22 h26 a7 7 0 0 0 -12 -6 a9 9 0 0 0 -14 6z" fill="${dark ? "#4c5a3e" : "#f4eedd"}" stroke="${ink}" stroke-width="0.8"/>` +
      [38, 44, 50, 56].map((x, i) => `<line class="fall" style="animation-delay:${-i * 1.3}s" x1="${x}" y1="27" x2="${x - 2}" y2="32" stroke="${ink}" stroke-width="0.9"/>`).join("") + "</g>" +
      `<path d="M96 ${hy - 4} v-8 M96 ${hy - 9} c-4 -1 -6 -4 -6 -6 c3 0 5 2 6 6 c1 -4 3 -6 6 -6 c0 2 -2 5 -6 6" fill="none" stroke="#2f3b26" stroke-width="1.1"/>`,
    Summer: () => `<g class="drift"><path d="M40 30 h30 a8 8 0 0 0 -14 -7 a10 10 0 0 0 -16 7z" fill="${dark ? "#4c5a3e" : "#f4eedd"}" stroke="${ink}" stroke-width="0.7" opacity="0.8"/></g>`,
    Autumn: () => [[36, 20, 0], [70, 36, 1], [118, 26, 2]].map(([x, y, i]) =>
      `<g class="fall" style="animation-delay:${-i * 2.2}s"><path transform="translate(${x} ${y}) rotate(${i * 50})" d="M0 -5 C4 -3 4 3 0 5 C-4 3 -4 -3 0 -5Z M0 -5 V6" fill="${i % 2 ? "#a68456" : "#7a2e28"}" stroke="${ink}" stroke-width="0.5"/></g>`).join(""),
  }[se.s]();
  body += tok;
  $("#fcGlyph").innerHTML = body;
  $("#fcGlyph").setAttribute("aria-label", `${se.label}, ${hr.toLowerCase()}`);
}

/* ---------------- Calendar of the year ---------------- */
function fullMoonDays() {
  // Days (local, in 2027) whose noon-UTC phase is nearest 0.5 within each lunation.
  const set = new Set();
  for (let i = 0; i < 366; i++) {
    const a = moonPhase(Date.UTC(YEAR, 0, 1 + i, 12));
    const b = moonPhase(Date.UTC(YEAR, 0, 2 + i, 12));
    if (a <= 0.5 && b > 0.5) {
      const pick = 0.5 - a < b - 0.5 ? i : i + 1;
      const d = new Date(Date.UTC(YEAR, 0, 1 + pick));
      if (d.getUTCFullYear() === YEAR) set.add(`${d.getUTCMonth()}-${d.getUTCDate()}`);
    }
  }
  return set;
}
function renderCalendar() {
  const fulls = fullMoonDays();
  const seasonColor = (m) => ({ Winter: "#a3ae8a", Spring: "#c3c79e", Summer: "#c9a878", Autumn: "#a0503f" })[seasonOf(m).s];
  const wrap = $("#months");
  const notableMap = new Map(NOTABLE.map((n) => [`${n.m}-${n.d}`, n]));
  const solarMap = new Map(SOLAR.map(([m, d, l]) => [`${m}-${d}`, l]));
  let html = "";
  for (let m = 0; m < 12; m++) {
    const first = new Date(YEAR, m, 1).getDay();
    const days = new Date(YEAR, m + 1, 0).getDate();
    html += `<div class="month" data-m="${m}" style="--season:${seasonColor(m)}"><h4>${MONTHS[m]}<small>${seasonOf(m).s}</small></h4><div class="mgrid">`;
    html += ["S", "M", "T", "W", "T", "F", "S"].map((w) => `<span class="wd">${w}</span>`).join("");
    html += "<span></span>".repeat(first);
    for (let d = 1; d <= days; d++) {
      const key = `${m}-${d}`;
      const cls = ["day"];
      const dow = (first + d - 1) % 7;
      if (dow === 0) cls.push("sun");
      const n = notableMap.get(key);
      if (n) cls.push(n.kind);
      if (fulls.has(key)) cls.push("moon");
      if (solarMap.has(key)) cls.push("sol");
      if (m === now.getMonth() && d === now.getDate()) cls.push("today");
      const marked = n || fulls.has(key) || solarMap.has(key) || cls.includes("today");
      html += marked
        ? `<button type="button" class="${cls.join(" ")}" data-key="${key}" aria-label="${MON[m]} ${d}">${d}</button>`
        : `<span class="${cls.join(" ")}">${d}</span>`;
    }
    html += "</div></div>";
  }
  wrap.innerHTML = html;

  const describe = (key) => {
    const [m, d] = key.split("-").map(Number);
    const bits = [];
    const n = notableMap.get(key);
    if (n) bits.push(n.kind === "red" ? `<b>Red-letter day.</b> “${n.label}”, dispatched ${n.yr}` : `<b>Work begun.</b> ${n.label.replace(" begun", "")}, ${n.yr}`);
    if (solarMap.has(key)) bits.push(`<b>${solarMap.get(key)}</b> (approx.)`);
    if (fulls.has(key)) bits.push(`<b>Full moon</b> (approx.)`);
    if (m === now.getMonth() && d === now.getDate()) bits.push(`<b>Today's date</b>`);
    return `${MONTHS[m]} ${d} · ${bits.join(" · ")}`;
  };
  const select = (key) => {
    document.querySelectorAll(".day.sel, .redletters button.sel").forEach((e) => e.classList.remove("sel"));
    const btn = wrap.querySelector(`[data-key="${key}"]`);
    if (btn) btn.classList.add("sel");
    const rl = document.querySelector(`.redletters button[data-key="${key}"]`);
    if (rl) rl.classList.add("sel");
    $("#calCaption").innerHTML = describe(key);
    return btn;
  };
  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button.day");
    if (b) select(b.dataset.key);
  });

  // Red-letter list
  $("#redletters").innerHTML = NOTABLE.map((n) => `<li><button type="button" data-key="${n.m}-${n.d}">
    <span class="rl-date ${n.kind === "work" ? "w" : ""}">${MON[n.m]} ${n.d}</span>
    <span>${n.label}</span><span class="rl-yr">${n.yr}</span></button></li>`).join("");
  $("#redletters").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const btn = select(b.dataset.key);
    if (btn) {
      const month = btn.closest(".month");
      if (wrap.scrollWidth > wrap.clientWidth) wrap.scrollTo({ left: month.offsetLeft - wrap.offsetLeft - 20, behavior: reduced ? "auto" : "smooth" });
      $("#calendar").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  });

  // phone strip: start at the current month without moving the page
  const cur = wrap.querySelector(`.month[data-m="${now.getMonth()}"]`);
  if (wrap.scrollWidth > wrap.clientWidth && cur) wrap.scrollLeft = cur.offsetLeft - wrap.offsetLeft - 20;
}

/* ---------------- Departments ---------------- */
function renderWorks() {
  $("#worksList").innerHTML = WORKS.map(([name, kind, st], i) => `<li><a class="ph" href="#" data-ph="the ${name} page">
    <span class="no">${String(i + 1).padStart(2, "0")}</span><span class="nm">${name}</span>
    <span class="kind">${kind}</span><span class="st ${st ? "" : "priv"}">${st || "private"}</span></a></li>`).join("");
}
function renderPosts() {
  const byYear = new Map();
  for (const p of POSTS) {
    const y = p[1].slice(0, 4);
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(p);
  }
  $("#postList").innerHTML = [...byYear].map(([y, ps]) => `<div class="dgroup"><h3>${y}</h3><ol>${ps.map(([t, d, tag]) => {
    const dt = new Date(d + "T12:00:00");
    return `<li><a class="ph" href="#" data-ph="“${t}”"><span class="t">${t}</span>${tag ? `<span class="tag">${tag}</span>` : ""}<i></i><span class="d">${MON[dt.getMonth()]} ${dt.getDate()}</span></a></li>`;
  }).join("")}</ol></div>`).join("");
}

/* ---------------- The Register (guestbook, local only) ---------------- */
const REG_KEY = "r1-18-register";
const loadReg = () => { try { return JSON.parse(localStorage.getItem(REG_KEY)) || []; } catch { return []; } };
function renderRegister(freshIdx = -1) {
  const entries = loadReg();
  const rows = Math.max(5, entries.length + 1);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let html = "";
  for (let i = 0; i < rows; i++) {
    const e = entries[i];
    html += e
      ? `<li class="${i === freshIdx ? "fresh" : ""}"><span class="who">${esc(e.name)}${e.from ? `<small>of ${esc(e.from)}</small>` : ""}</span><span class="when">${e.when}</span></li>`
      : `<li><span></span><span></span></li>`;
  }
  $("#registerLines").innerHTML = html;
}
$("#signForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = String(f.get("name") || "").trim();
  if (!name) return;
  const entries = loadReg();
  const d = new Date();
  entries.push({ name, from: String(f.get("from") || "").trim(), when: `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}` });
  localStorage.setItem(REG_KEY, JSON.stringify(entries.slice(-12)));
  e.target.reset();
  renderRegister(Math.min(entries.length, 12) - 1);
  toast("Signed. Entered in the Register (this device only).");
});

/* ---------------- The shelf (version archive) ---------------- */
const EDITIONS = [
  { year: 2023, ord: "First", sub: "the Courier site", path: "archive/2023-courier/", cloth: "#a68456", label: "#2a2a22", courier: true, w: 44, h: 128 },
  { year: 2024, ord: "Second", sub: "", path: "archive/2024/", cloth: "#6f7446", label: "#efe6d2", w: 48, h: 140 },
  { year: 2025, ord: "Third", sub: "", path: "archive/2025/", cloth: "#7a2e28", label: "#efe6d2", w: 42, h: 134 },
  { year: 2026, ord: "Fourth", sub: "", path: "archive/2026/", cloth: "#2f3b26", label: "#dcc199", w: 50, h: 146 },
];
function renderShelf() {
  const shelf = $("#shelf");
  shelf.insertAdjacentHTML("beforeend", EDITIONS.map((e) => `<button type="button" class="spine ${e.courier ? "courier" : ""}" data-year="${e.year}"
      aria-expanded="false" aria-controls="editionCard" aria-label="${e.year} edition"
      style="--cloth:${e.cloth};--label:${e.label};--w:${e.w}px;--h:${e.h}px">
      <span class="sp-title">Almanac</span><span class="sp-year">${e.year}</span></button>`).join("") +
    `<a class="gap-2027" href="#top" title="The 2027 edition is open below"><span>2027 · open</span></a><div class="shelf-filler"></div>`);
  shelf.id = "shelf";
  shelf.closest(".shelf-wrap").id = "shelf-top";

  const card = $("#editionCard");
  const close = () => {
    shelf.querySelectorAll(".spine").forEach((s) => s.setAttribute("aria-expanded", "false"));
    shelf.classList.remove("has-open");
    card.hidden = true;
  };
  const open = (spine) => {
    const e = EDITIONS.find((x) => x.year === +spine.dataset.year);
    shelf.querySelectorAll(".spine").forEach((s) => s.setAttribute("aria-expanded", String(s === spine)));
    shelf.classList.add("has-open");
    card.style.setProperty("--cloth", e.cloth);
    card.innerHTML = `
      <div class="ec-row"><span class="ec-kicker"><span class="ec-swatch"></span>${e.ord} edition</span>
        <button type="button" class="press" id="ecClose" style="padding:5px 10px;font-size:0.78rem">Shelve it</button></div>
      <h3 class="${e.courier ? "courier" : ""}">${e.year} edition${e.sub ? ` · ${e.sub}` : ""}</h3>
      ${e.sub ? "" : `<div class="copy-slot">Name this edition (which design it was)</div>`}
      <div class="copy-slot">One line: what this version was</div>
      <div class="ec-row"><a class="ec-link ph" href="${e.path}" data-ph="the ${e.year} archive">Read the ${e.year} edition →</a><code>${e.path}</code></div>`;
    card.hidden = false;
    if (!reduced) { card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; }
    $("#ecClose").addEventListener("click", close);
  };
  shelf.addEventListener("click", (ev) => {
    const s = ev.target.closest(".spine");
    if (!s) return;
    s.getAttribute("aria-expanded") === "true" ? close() : open(s);
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") close(); });
  document.addEventListener("pointerdown", (ev) => {
    if (!card.hidden && !ev.target.closest("#editionCard, .spine")) close();
  });
}

/* ---------------- small things ---------------- */
$("#snake").addEventListener("click", () => toast("Census note: garter snake sightings remain unconfirmed."));
try {
  const n = (+localStorage.getItem("r1-18-hits") || 0) + 1;
  localStorage.setItem("r1-18-hits", n);
  $("#hits").textContent = String(n).padStart(5, "0");
} catch { /* private mode */ }
document.body.id = "top";

const sun = renderTables();
renderForecast(sun);
setInterval(() => renderForecast(sunTimes(new Date())), 60_000);
renderCalendar();
renderWorks();
renderPosts();
renderRegister();
renderShelf();
