// r1-26 The Gazette: broadsheet / wire toggle for the "What Hath God Wrought" index.

const POSTS = [
  { title: "Weekly round up #03: AI and tech", date: "2026-06-24", words: 1240, no: "03" },
  { title: "Weekly round up #02: Games and emulation", date: "2026-06-11", words: 1080, no: "02" },
  { title: "Weekly round up #01: Personal updates from Oregon", date: "2026-05-27", words: 960, no: "01" },
  { title: "books I read in 2023", date: "2024-01-17", words: 2310 },
  { title: "advice to my past self", date: "2023-07-13", words: 870 },
  { title: "Philadelphia and Vibecamp", date: "2023-06-12", words: 1490 },
  { title: "an open letter to jesus christ", date: "2022-01-30", words: 1150 },
  { title: "worldview interview with deepfates", date: "2021-12-15", words: 3420 },
  { title: "worldview interview with BEAST", date: "2021-10-30", words: 2980 },
];
// NOTE: word counts are placeholders until the Ghost export is in.

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const parse = (d) => { const [y, m, dd] = d.split("-").map(Number); return { y, m, d: dd }; };
const wireDate = (s) => { const p = parse(s); return `${MON[p.m - 1]} ${p.d} ${p.y}`; };
const fmtWords = (n) => n.toLocaleString("en-US") + " words";

// ---------- dateline ----------
const now = new Date();
$("#today").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const vol = now.getFullYear() - 2021 + 1;
const roman = (n) => { const m = [[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]]; let r = ""; for (const [v, s] of m) while (n >= v) { r += s; n -= v; } return r; };
$("#vol").textContent = `Vol. ${roman(vol)} · No. ${POSTS.length}`;

// Weather: a stand-in for the site's live-ambience layer (season + hour + a daily seed).
(function weather() {
  const m = now.getMonth(), h = now.getHours();
  const seed = (now.getFullYear() * 400 + m * 31 + now.getDate()) % 7;
  const winter = ["Overcast", "Light rain", "Fog, lifting", "Cold, clear", "Drizzle", "Overcast", "Frost"];
  const summer = ["Fair", "Clear", "Warm, hazy", "Fair", "Bright", "Light breeze", "Clear"];
  const shoulder = ["Showers", "Fair", "Overcast", "Mild", "Breezy", "Clearing", "Fog"];
  const set = m <= 1 || m >= 10 ? winter : m >= 5 && m <= 7 ? summer : shoulder;
  let w = set[seed];
  if (h >= 20 || h < 6) w += " · night";
  $("#weather").textContent = w;
})();

// word counts in bylines
$$("[data-words]").forEach((el) => (el.textContent = fmtWords(POSTS[+el.dataset.words].words)));

// ---------- morse rule ----------
const MORSE = { A: ".-", D: "-..", G: "--.", H: "....", O: "---", R: ".-.", T: "-", U: "..-", W: ".--" };
(function morse() {
  const text = "WHAT HATH GOD WROUGHT";
  let x = 0; const parts = [];
  for (const ch of text) {
    if (ch === " ") { x += 10; continue; }
    for (const sym of MORSE[ch]) {
      const w = sym === "." ? 3 : 10;
      parts.push(`<rect x="${x}" y="5" width="${w}" height="3" rx="1.5"/>`);
      x += w + 3;
    }
    x += 6;
  }
  x -= 9;
  $("#morse").innerHTML = `<svg viewBox="-2 0 ${x + 4} 13" preserveAspectRatio="xMidYMid meet" fill="#7a2e28" role="img" aria-label="What hath god wrought, in Morse code">${parts.join("")}</svg>`;
})();

// ---------- masthead fit ----------
const mast = $(".masthead"), line = $(".mh-line");
const SCALE = 1.18;
function fitMasthead() {
  mast.classList.toggle("stack", innerWidth < 640);
  mast.style.fontSize = "100px";
  const avail = mast.clientWidth;
  const natural = line.offsetWidth;
  const fs = Math.min(150, (100 * avail) / (natural * SCALE));
  mast.style.fontSize = fs.toFixed(2) + "px";
}
// Refit whenever the line's natural width changes (web font swap, resize) unless it already fits.
new ResizeObserver(() => {
  if (!mast.clientWidth) return;
  const off = Math.abs(line.offsetWidth * SCALE - mast.clientWidth);
  if (off > 3 || mast.classList.contains("stack") !== innerWidth < 640) fitMasthead();
}).observe(line);
document.fonts.ready.then(fitMasthead);
document.fonts.addEventListener("loadingdone", fitMasthead);
addEventListener("resize", fitMasthead);
fitMasthead();

// ---------- telegram text ----------
function wireText(p) {
  const t = p.title.toUpperCase().replace(/#/g, "").replace(/:\s*/g, " STOP ").replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  return `${t} STOP ${wireDate(p.date)} STOP ${p.words} WORDS STOP`;
}
function splitLines(text, max) {
  const words = text.split(" "), lines = []; let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > max) { lines.push(cur); cur = w; }
    else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
// Render a finished strip's text with STOPs in oxblood.
function stopify(el, s) {
  el.innerHTML = s.replace(/\bSTOP\b/g, '<span class="stop">STOP</span>');
}

// mini wire form under the lead story
(function mini() {
  const box = $(".mini-wire");
  const p = POSTS[+box.dataset.wireOf];
  splitLines(wireText(p), 30).forEach((l) => { const s = document.createElement("span"); s.className = "strip"; stopify(s, l); box.append(s, " "); });
  box.style.display = "grid"; box.style.gap = "5px"; box.style.justifyItems = "start";
})();

// ---------- wire mode ----------
const slips = $("#slips"), lamp = $("#lamp"), status = $("#status"), btnAll = $("#receiveAll"), wireEnd = $("#wireEnd");
let gen = 0, fastForward = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const todayStamp = `${MON[now.getMonth()]} ${now.getDate()} ${now.getFullYear()}`;

function buildSlip(p, i) {
  const el = document.createElement("article");
  el.className = "slip";
  el.dataset.open = i;
  el.innerHTML = `
    <div class="slip-top">
      <span class="slip-brand">TELEGRAM</span>
      <span class="slip-co">What Hath God Wrought<br>Wire service</span>
    </div>
    <div class="fields">
      <div><small>NO.</small>${String(POSTS.length - i).padStart(3, "0")}</div>
      <div><small>CHECK</small>${p.words} WDS</div>
      <div><small>FILED</small>${wireDate(p.date)}</div>
      <div><small>VIA</small>BENRATKEY.COM</div>
    </div>
    <div class="msg"></div>
    <div class="slip-foot"><span>To: Reader</span><a class="read" href="#" data-open="${i}">Read in full →</a></div>
    <div class="stamp">Received<small>${todayStamp}</small></div>`;
  return el;
}

function maxChars() {
  const w = slips.clientWidth || 600;
  return Math.max(16, Math.min(34, Math.floor((w - 70) / 12.5)));
}

async function receive() {
  const my = ++gen;
  fastForward = reduced;
  slips.innerHTML = "";
  wireEnd.hidden = true;
  btnAll.disabled = false;
  lamp.classList.add("on");
  const max = maxChars();
  for (let i = 0; i < POSTS.length; i++) {
    if (my !== gen) return;
    const p = POSTS[i];
    status.textContent = `Receiving ${i + 1} of ${POSTS.length}`;
    const slip = buildSlip(p, i);
    slips.append(slip);
    const msg = $(".msg", slip);
    if (!fastForward) await sleep(700);
    for (const line of splitLines(wireText(p), max)) {
      const strip = document.createElement("span");
      strip.className = "strip";
      msg.append(strip);
      if (fastForward) { stopify(strip, line); continue; }
      const txt = document.createTextNode(""), head = document.createElement("span");
      head.className = "head";
      strip.append(txt, head);
      for (const ch of line) {
        if (my !== gen) return;
        if (fastForward) break;
        txt.data += ch;
        lamp.classList.toggle("blink", ch !== " ");
        await sleep(ch === " " ? 90 : 55 + Math.random() * 35);
      }
      stopify(strip, line);
      if (!fastForward) await sleep(260); // the tape is cut and pasted
    }
    slip.classList.add("done");
    if (!fastForward) await sleep(380);
  }
  if (my !== gen) return;
  lamp.classList.remove("on", "blink");
  status.textContent = `Line idle · ${POSTS.length} received`;
  btnAll.disabled = true;
  wireEnd.hidden = false;
}
btnAll.addEventListener("click", () => { fastForward = true; });

// ---------- mode switch ----------
function setMode(mode, push = true) {
  const wire = mode === "wire";
  document.body.dataset.mode = mode;
  $("#broadsheet").hidden = wire;
  $("#wire-view").hidden = !wire;
  $$(".toggle button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === mode)));
  if (push) history.replaceState(null, "", wire ? "#wire" : location.pathname + location.search);
  scrollTo({ top: 0, behavior: "instant" });
  if (wire) receive();
  else { gen++; fitMasthead(); }
}
document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) { e.preventDefault(); if (set.dataset.set !== document.body.dataset.mode) setMode(set.dataset.set); return; }
  const open = e.target.closest("[data-open]");
  if (open) { e.preventDefault(); toast(`Opening <b>${POSTS[+open.dataset.open].title}</b> · post page not in this sketch`); return; }
  const ph = e.target.closest("[data-placeholder]");
  if (ph) { e.preventDefault(); toast(`${ph.dataset.placeholder} · not in this sketch`); }
});

// ---------- toast ----------
const toastEl = $("#toast"); let toastT;
function toast(html) {
  toastEl.hidden = true; void toastEl.offsetWidth;
  toastEl.innerHTML = html; toastEl.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2600);
}

if (location.hash === "#wire") setMode("wire", false);
