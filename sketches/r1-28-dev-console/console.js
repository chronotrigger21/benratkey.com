// r1-28 Developer console: a hidden terminal over a placeholder home page.
// Plain ES module, no dependencies.

const $ = (s, r = document) => r.querySelector(s);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;
const LS = { hist: "r1-28:history", amb: "r1-28:ambience", demo: "r1-28:demo" };

// ---------------------------------------------------------------- content
const PROJECTS = [
  { slug: "memex", name: "Memex", tag: "public", kind: "live", aka: ["media tracker", "media"] },
  { slug: "hard17", name: "Hard 17", tag: "public", kind: "live", aka: ["hard 17", "blackjack", "h17"] },
  { slug: "mosswick", name: "Mosswick", tag: "live", kind: "live", aka: ["game", "mushroom"] },
  { slug: "monoco", name: "Monoco", tag: "private", kind: "private", aka: ["tasks", "todo"] },
  { slug: "lumiere", name: "Lumiere", tag: "private", kind: "private", aka: ["crm"] },
  { slug: "flight-tracker", name: "Flight award tracker", tag: "for a friend", kind: "other", aka: ["flights", "award", "flight"] },
  { slug: "ai-agent", name: "Personal AI agent", tag: "home server", kind: "other", aka: ["agent", "claude", "ai"] },
  { slug: "time-travel", name: "Time Travel", tag: "skill", kind: "other", aka: ["timetravel", "history"] },
  { slug: "unciv", name: "Unciv controller support", tag: "fork", kind: "other", aka: ["controller", "gamepad"] },
];
const POSTS = [
  { slug: "weekly-03", name: "Weekly round up #03: AI and tech", date: "2026-06-24" },
  { slug: "weekly-02", name: "Weekly round up #02: Games and emulation", date: "2026-06-11" },
  { slug: "weekly-01", name: "Weekly round up #01: Personal updates from Oregon", date: "2026-05-27" },
  { slug: "books-2023", name: "books I read in 2023", date: "2024-01-17" },
  { slug: "advice", name: "advice to my past self", date: "2023-07-13" },
  { slug: "philadelphia", name: "Philadelphia and Vibecamp", date: "2023-06-12" },
  { slug: "open-letter", name: "an open letter to jesus christ", date: "2022-01-30" },
  { slug: "deepfates", name: "worldview interview with deepfates", date: "2021-12-15" },
  { slug: "beast", name: "worldview interview with BEAST", date: "2021-10-30" },
];
const SECTIONS = [
  { slug: "projects", name: "Projects", slot: "One line: what this shelf holds" },
  { slug: "writing", name: "What Hath God Wrought", aka: ["blog", "posts", "writing"], slot: "One line: what the blog is" },
  { slug: "guestbook", name: "Guestbook", slot: "One line: invitation to sign" },
  { slug: "about", name: "About", slot: "A few lines: about you" },
  { slug: "contact", name: "Contact", slot: "How to reach you" },
  { slug: "friends", name: "Friends", slot: "One line: who's here" },
  { slug: "colophon", name: "Colophon", slot: "One line: how this was made" },
];
const PRESETS = {
  dawn: "#e9b7a6", noon: "#f4efdc", golden: "#e8a54e", overcast: "#a7aaa2",
  rain: "#7f8f97", night: "#2c3a36", fog: "#e6e4dc",
};

// Everything `open` can reach, with a path for display.
const TARGETS = [
  ...PROJECTS.map((p) => ({ ...p, type: "project", path: `~/projects/${p.slug}` })),
  ...POSTS.map((p) => ({ ...p, type: "post", path: `~/posts/${p.slug}`, aka: [] })),
  ...SECTIONS.map((s) => ({ ...s, type: "section", path: `~/${s.slug}`, aka: s.aka || [] })),
];

// ---------------------------------------------------------------- page
const pageProjects = $("#page-projects");
for (const p of PROJECTS) {
  pageProjects.insertAdjacentHTML("beforeend",
    `<li><a href="#" data-open="${p.slug}"><span class="nm">${p.name}</span><span class="tag">${p.tag}</span></a></li>`);
}
const pagePosts = $("#page-posts");
for (const p of POSTS.slice(0, 6)) {
  pagePosts.insertAdjacentHTML("beforeend",
    `<li><a href="#" data-open="${p.slug}"><span class="nm">${p.name}</span><span class="date">${fmtDate(p.date)}</span></a></li>`);
}
function fmtDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][m - 1]} ${d}, ${y}`;
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-open]");
  if (!a) return;
  e.preventDefault();
  const t = TARGETS.find((x) => x.slug === a.dataset.open);
  if (t) showSheet(t);
});

const sheet = $("#sheet");
function showSheet(t) {
  $("#sheet-path").textContent = t.path.replace("~", "benratkey.com");
  $("#sheet-title").textContent = t.name;
  $("#sheet-tag").textContent =
    t.type === "project" ? `project · ${t.tag}` : t.type === "post" ? `post · ${fmtDate(t.date)}` : "section";
  $("#sheet-slot").textContent =
    t.type === "project" ? `Two lines: what ${t.name} is` : t.type === "post" ? "The post lives here" : t.slot;
  $("#sheet-shot").hidden = t.type !== "project";
  sheet.hidden = false;
  $("#sheet-back").focus({ preventScroll: true });
}
function hideSheet() { sheet.hidden = true; }
$("#sheet-back").addEventListener("click", hideSheet);
sheet.addEventListener("click", (e) => { if (e.target === sheet) hideSheet(); });

// ---------------------------------------------------------------- ambience
let ambMode = localStorage.getItem(LS.amb) || "auto";
function autoPreset(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 16.5) return "noon";
  if (h >= 16.5 && h < 19.5) return "golden";
  return "night";
}
function currentPreset() { return ambMode === "auto" ? autoPreset() : ambMode; }
const FILTERS = {
  dawn: "saturate(0.95)", noon: "none", golden: "saturate(1.05)", overcast: "saturate(0.72) brightness(0.98)",
  rain: "saturate(0.7) brightness(0.96)", night: "saturate(0.85)", fog: "saturate(0.6) contrast(0.88)",
};
function applyAmbience() {
  const p = currentPreset();
  document.querySelectorAll(".wash").forEach((w) => w.classList.toggle("on", w.dataset.p === p));
  $("#home").style.setProperty("--amb-filter", FILTERS[p]);
  $("#amb-readout").textContent = `ambience: ${ambMode === "auto" ? `auto (${p})` : p}`;
}
applyAmbience();
setInterval(() => { if (ambMode === "auto") applyAmbience(); }, 60_000);

// ---------------------------------------------------------------- console open/close
const con = $("#console"), dim = $("#dim"), log = $("#log"), input = $("#cmd"), mirror = $("#mirror");
const home = $("#home");
let isOpen = false, anim = null, greeted = false, openedAt = 0;

function openConsole() {
  if (isOpen) return;
  isOpen = true; openedAt = performance.now();
  con.hidden = false; dim.hidden = false;
  fitViewport();
  anim?.cancel();
  if (reduced()) {
    con.classList.add("open");
  } else {
    // a drawer with a little weight: overshoot, then settle
    anim = con.animate([
      { transform: "translateY(calc(-100% - 30px))", easing: "cubic-bezier(0.3, 0.05, 0.25, 1)" },
      { transform: "translateY(10px)", offset: 0.72, easing: "ease-in-out" },
      { transform: "translateY(-3px)", offset: 0.88, easing: "ease-in-out" },
      { transform: "translateY(0)" },
    ], { duration: 1050 });
    anim.onfinish = () => con.classList.add("open");
  }
  requestAnimationFrame(() => { dim.classList.add("on"); home.classList.add("pushed"); });
  if (!greeted) { greeted = true; motd(); }
  renderChips();
  if (!coarse) input.focus({ preventScroll: true });
  paintMirror();
}
function closeConsole() {
  if (!isOpen) return;
  isOpen = false;
  input.blur();
  dim.classList.remove("on"); home.classList.remove("pushed");
  anim?.cancel();
  const done = () => {
    con.hidden = true; dim.hidden = true; con.classList.remove("open");
    con.style.transform = "";
  };
  if (reduced()) return done();
  con.classList.remove("open");
  const from = getComputedStyle(con).transform; // current position, in case it's mid-drag
  anim = con.animate([
    { transform: from === "none" ? "translateY(0)" : from },
    { transform: "translateY(8px)", offset: 0.18 },
    { transform: "translateY(calc(-100% - 30px))" },
  ], { duration: 620, easing: "cubic-bezier(0.55, 0, 0.75, 0.3)", fill: "forwards" });
  anim.onfinish = () => { anim.cancel(); done(); };
}
const toggleConsole = () => (isOpen ? closeConsole() : openConsole());

$("#open-console").addEventListener("click", openConsole);
$("#con-x").addEventListener("click", closeConsole);
// ignore the stray click that follows a long-press or tap-to-open
dim.addEventListener("click", () => { if (performance.now() - openedAt > 700) closeConsole(); });

// drag the handle up to put the drawer away (or tap it)
{
  const handle = $("#handle");
  let y0 = null;
  handle.addEventListener("pointerdown", (e) => { y0 = e.clientY; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener("pointermove", (e) => {
    if (y0 == null) return;
    const dy = Math.min(0, e.clientY - y0);
    con.style.transform = `translateY(${dy}px)`;
  });
  const end = (e) => {
    if (y0 == null) return;
    const dy = e.clientY - y0; y0 = null;
    if (dy < -50 || Math.abs(dy) < 6) closeConsole();
    else con.style.transform = "";
  };
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", () => { y0 = null; con.style.transform = ""; });
}

// keep the input above the on-screen keyboard
function fitViewport() {
  const vv = window.visualViewport;
  if (!vv) return;
  const keyboardUp = vv.height < window.innerHeight * 0.78;
  if (keyboardUp) {
    con.style.top = `${vv.offsetTop}px`;
    con.style.height = `${Math.round(vv.height)}px`;
  } else {
    con.style.top = ""; con.style.height = "";
  }
  log.scrollTop = log.scrollHeight;
}
window.visualViewport?.addEventListener("resize", () => isOpen && fitViewport());
window.visualViewport?.addEventListener("scroll", () => isOpen && fitViewport());

// ---------------------------------------------------------------- global keys + konami
const SEQ = ["U", "U", "D", "D", "L", "R", "L", "R", "B", "A"];
const KEYMAP = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R", b: "B", B: "B", a: "A", A: "A" };
let buf = [], meterTimer = 0;

function konamiProgress() {
  for (let k = Math.min(buf.length, SEQ.length); k > 0; k--) {
    const tail = buf.slice(-k);
    if (tail.every((t, i) => t === SEQ[i] || (t === "T" && (SEQ[i] === "B" || SEQ[i] === "A")))) return k;
  }
  return 0;
}
function feed(token) {
  if (isOpen) return;
  buf.push(token); if (buf.length > 12) buf.shift();
  const n = konamiProgress();
  showProgress(n);
  if (n === SEQ.length) {
    buf = [];
    setTimeout(() => { openConsole(); showProgress(0); }, reduced() ? 0 : 260);
  }
}
const kmeter = $("#kmeter");
kmeter.innerHTML = [...document.querySelectorAll("#glyph .g")].map((g) => `<span class="g">${g.innerHTML}</span>`).join("");
function showProgress(n) {
  document.querySelectorAll("#glyph .g").forEach((g, i) => g.classList.toggle("lit", i < n));
  kmeter.querySelectorAll(".g").forEach((g, i) => g.classList.toggle("lit", i < n));
  kmeter.classList.toggle("show", n >= 3);
  clearTimeout(meterTimer);
  if (n) meterTimer = setTimeout(() => { buf = []; showProgress(0); }, 2600);
}

document.addEventListener("keydown", (e) => {
  if (e.key === "`") {
    e.preventDefault(); toggleConsole(); return;
  }
  if (e.key === "Escape") {
    if (isOpen) { e.preventDefault(); closeConsole(); }
    else if (!sheet.hidden) hideSheet();
    return;
  }
  if (isOpen) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  const t = KEYMAP[e.key];
  if (t) feed(t); else if (e.key.length === 1) { buf = []; showProgress(0); }
});

// touch: swipe up up down down left right left right, then tap twice
{
  let sx = 0, sy = 0, st = 0, tracking = false;
  addEventListener("touchstart", (e) => {
    if (isOpen || e.touches.length !== 1) { tracking = false; return; }
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); tracking = true;
  }, { passive: true });
  addEventListener("touchend", (e) => {
    if (!tracking) return; tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    const dt = performance.now() - st, ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < 12 && dt < 350) {
      if (konamiProgress() >= 8) { feed("T"); }
      return;
    }
    if (Math.max(ax, ay) < 36 || dt > 900) return;
    // finger moves up = "up"
    feed(ay > ax ? (dy < 0 ? "U" : "D") : (dx < 0 ? "L" : "R"));
  }, { passive: true });
}

// long-press the footer glyph
{
  const glyph = $("#glyph");
  let timer = 0;
  const cancel = () => { clearTimeout(timer); glyph.classList.remove("holding"); };
  glyph.addEventListener("pointerdown", () => {
    glyph.classList.add("holding");
    timer = setTimeout(() => { cancel(); openConsole(); }, reduced() ? 450 : 600);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => glyph.addEventListener(ev, cancel));
  glyph.addEventListener("contextmenu", (e) => e.preventDefault());
}

// ---------------------------------------------------------------- log helpers
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function entry(html, cls = "") {
  const d = document.createElement("div");
  d.className = `entry ${cls} ${reduced() ? "" : "fresh"}`;
  d.innerHTML = html;
  log.append(d);
  log.scrollTop = log.scrollHeight;
  return d;
}
const out = (html, cls = "") => entry(`<div class="out ${cls}">${html}</div>`);
const echo = (cmd) => entry(`<div class="echo"><span class="p-host">ratkey</span> <span class="path">~</span> <span class="p-sym">›</span> <span class="cmdtext">${esc(cmd)}</span></div>`);
const run = (cmd, label = cmd) => `<button type="button" class="lnk" data-run="${esc(cmd)}">${esc(label)}</button>`;

log.addEventListener("click", (e) => {
  const b = e.target.closest("[data-run]");
  if (b) exec(b.dataset.run);
});

function motd() {
  out(`<span class="motd"><b>benratkey.com</b> <span class="muted">console · sketch r1-28</span>\n` +
    `<span class="muted">type</span> ${run("help")}<span class="muted">, or tap a suggestion below. tab completes.</span></span>`);
}

// ---------------------------------------------------------------- fuzzy matching
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function subseq(q, s) { let i = 0; for (const c of s) if (c === q[i]) i++; return i === q.length; }
function scoreOne(q, key) {
  if (!q || !key) return 0;
  if (key === q) return 100;
  if (key.startsWith(q)) return 85 - Math.min(10, key.length - q.length) * 0.5;
  if (key.includes(q)) return 65;
  const d = Math.min(lev(q, key.slice(0, q.length)), lev(q, key.slice(0, q.length + 1)), lev(q, key));
  if (q.length >= 4 && d <= (q.length >= 6 ? 2 : 1)) return 55 - d * 8;
  if (q.length >= 3 && subseq(q, key)) return 40 - (key.length - q.length) * 0.4;
  return 0;
}
function fuzzy(query, items, keysOf) {
  const q = norm(query);
  return items
    .map((it) => ({ it, s: Math.max(...keysOf(it).map((k) => scoreOne(q, norm(k)))) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
}
const targetKeys = (t) => [t.slug, t.name, ...(t.aka || [])];

// ---------------------------------------------------------------- commands
const COMMANDS = {
  help: { args: "", desc: "this list" },
  ls: { args: "[projects | posts]", desc: "list things" },
  open: { args: "<name>", desc: "go somewhere · fuzzy, tab completes" },
  ambience: { args: "<preset>", desc: "re-tint the page underneath" },
  whoami: { args: "", desc: "who runs this place" },
  history: { args: "", desc: "past commands · ↑ ↓ to walk them" },
  clear: { args: "", desc: "wipe the screen" },
  exit: { args: "", desc: "close · or esc, or `" },
};
const HIDDEN = ["pet", "sudo", "konami", "cd", "cat", "xyzzy", "hello", "hi", "rm", "man", "ping"];

let history = JSON.parse(localStorage.getItem(LS.hist) || "[]");
let hIdx = history.length, draft = "";

function exec(raw) {
  const line = raw.trim();
  echo(line);
  if (line) {
    if (history[history.length - 1] !== line) history.push(line);
    history = history.slice(-60);
    localStorage.setItem(LS.hist, JSON.stringify(history));
  }
  hIdx = history.length; draft = "";
  input.value = ""; paintMirror(); renderChips();
  if (!line) return;

  const bang = line.match(/^!(\d+)$/);
  if (bang) {
    const h = history[Number(bang[1]) - 1];
    if (h) { history.pop(); return exec(h); }
    return out(`<span class="muted">no entry ${esc(bang[1])} in history</span>`);
  }

  const [cmd0, ...rest] = line.split(/\s+/);
  const cmd = cmd0.toLowerCase(), arg = rest.join(" ");
  switch (cmd) {
    case "help": case "?": return cmdHelp();
    case "ls": case "dir": return cmdLs(arg);
    case "open": case "go": case "goto": return cmdOpen(arg);
    case "ambience": case "amb": case "weather": return cmdAmbience(arg);
    case "whoami": case "about": return cmdWhoami();
    case "history": return cmdHistory();
    case "clear": case "cls": log.innerHTML = ""; return;
    case "exit": case "quit": case "q": case "close": out(`<span class="muted">closing</span>`); setTimeout(closeConsole, reduced() ? 0 : 250); return;
    // hidden extras
    case "pet": return cmdPet(arg);
    case "sudo": return out(`<span class="warm">permission denied</span> <span class="muted">· nice try</span>`);
    case "rm": return out(`<span class="warm">read-only filesystem</span>`);
    case "konami": return out(`<span class="muted">↑ ↑ ↓ ↓ ‹ › ‹ › B A · you already know it</span>`);
    case "xyzzy": return out(`<span class="muted">nothing happens</span>`);
    case "hello": case "hi": case "hey": return out(`<span class="sage">hello</span>`);
    case "cd": return out(`<span class="muted">no rooms to walk into yet · try</span> ${run(arg ? `ls ${arg}` : "ls")} <span class="muted">or</span> ${run(arg ? `open ${arg}` : "open projects")}`);
    case "cat": case "man": return cmdOpen(arg || "about");
    case "ping": return out(`<span class="sage">pong</span> <span class="muted">· masamune is awake</span>`);
    default: return unknown(cmd0, line);
  }
}

function cmdHelp() {
  const rows = Object.entries(COMMANDS).map(([k, v]) =>
    `<span class="c">${run(k, k)}${v.args ? ` <i>${esc(v.args)}</i>` : ""}</span><span class="d">${esc(v.desc)}</span>`).join("");
  out(`<div class="grid-help">${rows}</div>` +
    `<div class="muted" style="margin-top:6px">presets: ${Object.keys(PRESETS).map((p) => run(`ambience ${p}`, p)).join(" ")} ${run("ambience auto", "auto")}</div>`);
}

function lsProjects() {
  const items = PROJECTS.map((p) =>
    `<span class="it">${run(`open ${p.slug}`, p.slug)}<span class="ttag t-${p.kind}">${esc(p.tag)}</span></span>`).join("");
  out(`<span class="muted">~/projects · ${PROJECTS.length}</span><div class="grid-ls">${items}</div>`);
}
function lsPosts() {
  const rows = POSTS.map((p) => `<span class="dt">${p.date}</span><span>${run(`open ${p.slug}`, p.name)}</span>`).join("");
  out(`<span class="muted">~/posts · What Hath God Wrought · ${POSTS.length}</span><div class="grid-posts">${rows}</div>`);
}
function cmdLs(arg) {
  const a = arg.toLowerCase().replace(/^~?\/?/, "").replace(/\/$/, "");
  if (!a || a === "-a" || a === "-la" || a === "-al") {
    const dirs = [["projects/", "ls projects"], ["posts/", "ls posts"]];
    const files = SECTIONS.filter((s) => !["projects", "writing"].includes(s.slug)).map((s) => [s.slug, `open ${s.slug}`]);
    let html = [...dirs, ...files].map(([n, c]) => run(c, n)).join("   ");
    if (a.includes("a")) html = `<span class="muted">.</span>   <span class="muted">..</span>   ${run("pet pepper", ".pepper")}   ${run("pet snake", ".garter-snake")}   ` + html;
    return out(html);
  }
  if (/^projects?$|^p$/.test(a)) return lsProjects();
  if (/^(posts?|writing|blog|w)$/.test(a)) return lsPosts();
  const hit = fuzzy(a, [{ k: "projects" }, { k: "posts" }], (x) => [x.k])[0];
  if (hit) return out(`<span class="muted">no folder “${esc(arg)}” · did you mean</span> ${run(`ls ${hit.it.k}`)}<span class="muted">?</span>`);
  return out(`<span class="muted">nothing called “${esc(arg)}” · try</span> ${run("ls projects")} <span class="muted">or</span> ${run("ls posts")}`);
}

function cmdOpen(arg) {
  if (!arg) {
    return out(`<span class="muted">open what? e.g.</span> ${run("open mosswick")} <span class="muted">·</span> ${run("ls projects")}`);
  }
  const hits = fuzzy(arg, TARGETS, targetKeys);
  if (!hits.length) {
    return out(`<span class="muted">couldn't find “${esc(arg)}” · try</span> ${run("ls projects")} <span class="muted">or</span> ${run("ls posts")}`);
  }
  const [best, second] = hits;
  if (best.s < 100 && second && best.s - second.s < 8) {
    const opts = hits.slice(0, 4).map((h) => run(`open ${h.it.slug}`, h.it.slug)).join("  ");
    return out(`<span class="muted">a few things match “${esc(arg)}”:</span> ${opts}`);
  }
  const t = best.it;
  const ent = out(`<span class="opening">opening <span class="warm">${esc(t.slug)}</span><span class="dots"><span>.</span><span>.</span><span>.</span></span></span>`);
  const wait = reduced() ? 300 : 900;
  setTimeout(() => {
    ent.insertAdjacentHTML("beforeend", `<div class="out"><span class="path">${esc(t.path)}</span> <span class="muted">· placeholder page · press</span> <kbd>\`</kbd> <span class="muted">to come back</span></div>`);
    log.scrollTop = log.scrollHeight;
    closeConsole();
    setTimeout(() => showSheet(t), reduced() ? 0 : 450);
  }, wait);
}

function cmdAmbience(arg) {
  const a = arg.toLowerCase().trim();
  const list = () => `<div class="swatches">${[...Object.keys(PRESETS), "auto"].map((p) => {
    const cur = (p === ambMode);
    const sw = p === "auto" ? "linear-gradient(90deg,#e9b7a6,#f4efdc,#e8a54e,#2c3a36)" : PRESETS[p];
    return `<span class="sw ${cur ? "cur" : ""}"><i style="background:${sw}"></i>${run(`ambience ${p}`, p)}${cur ? " ‹" : ""}</span>`;
  }).join("")}</div>`;
  if (!a) {
    return out(`<span class="muted">ambience is</span> <span class="warm">${ambMode === "auto" ? `auto · ${currentPreset()}` : ambMode}</span>${list()}`);
  }
  let p = a;
  if (!(p in PRESETS) && p !== "auto") {
    const hit = fuzzy(a, [...Object.keys(PRESETS), "auto"], (x) => [x])[0];
    if (!hit || hit.s < 50) return out(`<span class="muted">no preset “${esc(arg)}” · pick one:</span>${list()}`);
    p = hit.it;
  }
  ambMode = p;
  localStorage.setItem(LS.amb, p);
  applyAmbience();
  // lift the dim for a moment so the re-tint underneath is visible
  dim.classList.remove("on");
  setTimeout(() => { if (isOpen) dim.classList.add("on"); }, reduced() ? 1200 : 2600);
  const now = currentPreset();
  out(`<span class="sw"><i style="background:${PRESETS[now]}"></i></span> <span class="muted">ambience</span> <span class="warm">${p === "auto" ? `auto · ${now}` : p}</span>` +
    (p === "auto" ? ` <span class="muted">· by local time; weather not wired up in this sketch</span>` : ` <span class="muted">· look below</span>`));
}

function cmdWhoami() {
  out(`<div class="whobox"><div class="who">ben<span>.</span></div>` +
    `<div class="copy-slot">Two lines: who you are</div>` +
    `<div class="links">${run("open about", "about")} · ${run("open contact", "contact")} · ${run("open friends", "friends")}</div></div>`);
}

function cmdHistory() {
  if (!history.length) return out(`<span class="muted">empty</span>`);
  const rows = history.slice(-20).map((h, i, arr) => {
    const n = history.length - arr.length + i + 1;
    return `<span class="dt">${String(n).padStart(3, " ")}</span><span>${run(h)}</span>`;
  }).join("");
  out(`<div class="grid-posts">${rows}</div><div class="muted" style="margin-top:4px">↑ ↓ to walk · !n to rerun</div>`);
}

const PEPPER_SVG = `<svg class="pepper" width="64" height="30" viewBox="0 0 64 30" aria-hidden="true">
  <g fill="#8a4f2c" stroke="#ece3cc" stroke-width="0.8" stroke-opacity="0.35">
    <path class="tail" d="M8 13 Q2 9 1 4" fill="none" stroke="#8a4f2c" stroke-width="2.4" stroke-linecap="round" stroke-opacity="1"/>
    <rect x="7" y="10" width="40" height="11" rx="5.5"/>
    <rect x="10" y="19" width="3" height="7" rx="1.2"/><rect x="16" y="19" width="3" height="7" rx="1.2"/>
    <rect x="37" y="19" width="3" height="7" rx="1.2"/><rect x="42" y="19" width="3" height="7" rx="1.2"/>
    <path d="M44 9 Q50 3 56 6 L62 10 Q63 13 59 14 L52 15 Q46 16 44 13 Z"/>
    <path d="M50 6 Q47 10 49 15 Q52 12 52 7 Z" fill="#5e341c"/>
  </g>
  <circle cx="56" cy="8.6" r="0.9" fill="#141a14"/><circle cx="62" cy="10.6" r="1" fill="#141a14"/>
</svg>`;
function cmdPet(arg) {
  const a = norm(arg);
  if (!a || a.startsWith("pep") || a.includes("dog") || a.includes("dachs")) {
    return out(`${PEPPER_SVG}<span class="sage">pepper</span> <span class="muted">· dachshund · tail: wagging</span>`);
  }
  if (a.includes("cat")) return out(`<span class="sage">cats ×2</span> <span class="muted">· status: unimpressed</span>`);
  if (a.includes("snake")) return out(`<span class="sage">garter snake</span> <span class="muted">· not found · it's hiding somewhere on the real site</span>`);
  return out(`<span class="muted">pet who? ·</span> ${run("pet pepper", "pepper")} ${run("pet cats", "cats")}`);
}

function unknown(cmd0, line) {
  const known = Object.keys(COMMANDS);
  const sug = fuzzy(cmd0, known, (k) => [k]).slice(0, 2).map((h) => h.it);
  const asTarget = fuzzy(line, TARGETS, targetKeys)[0];
  let html = `<span class="muted">don't know</span> <span class="warm">${esc(cmd0)}</span><span class="muted">.</span>`;
  if (asTarget && asTarget.s >= 45) html += ` <span class="muted">did you mean</span> ${run(`open ${asTarget.it.slug}`)}<span class="muted">?</span>`;
  else if (sug.length) html += ` <span class="muted">did you mean</span> ${sug.map((s) => run(s)).join(" <span class=muted>or</span> ")}<span class="muted">?</span>`;
  html += ` <span class="muted">·</span> ${run("help")} <span class="muted">lists everything</span>`;
  out(html);
}

// ---------------------------------------------------------------- completion
function candidatesFor(value) {
  const parts = value.replace(/^\s+/, "").split(/\s+/);
  if (parts.length <= 1) {
    const q = parts[0].toLowerCase();
    return { prefix: "", list: Object.keys(COMMANDS).filter((c) => c.startsWith(q)), word: q, cmd: true };
  }
  const cmd = parts[0].toLowerCase();
  const word = parts.slice(1).join(" ").toLowerCase();
  const prefix = `${parts[0]} `;
  let pool = [];
  if (cmd === "open") pool = TARGETS.map((t) => t.slug);
  else if (cmd === "ambience") pool = [...Object.keys(PRESETS), "auto"];
  else if (cmd === "ls") pool = ["projects", "posts"];
  else if (cmd === "pet") pool = ["pepper", "cats"];
  let list = pool.filter((p) => p.startsWith(word));
  if (!list.length && word && cmd === "open") list = fuzzy(word, TARGETS, targetKeys).slice(0, 6).map((h) => h.it.slug);
  return { prefix, list, word };
}
function commonPrefix(arr) {
  if (!arr.length) return "";
  let p = arr[0];
  for (const s of arr) while (!s.startsWith(p)) p = p.slice(0, -1);
  return p;
}
function complete() {
  const { prefix, list, word } = candidatesFor(input.value);
  if (!list.length) return;
  if (list.length === 1) {
    input.value = prefix + list[0] + (prefix ? "" : " ");
  } else {
    const cp = commonPrefix(list);
    if (cp.length > word.length) input.value = prefix + cp;
    else {
      echo(input.value);
      out(list.map((c) => `<button type="button" class="lnk" data-fill="${esc(prefix + c)}">${esc(c)}</button>`).join("   "));
    }
  }
  setCaretEnd(); renderChips();
}
log.addEventListener("click", (e) => {
  const b = e.target.closest("[data-fill]");
  if (b) { input.value = b.dataset.fill + " "; input.value = input.value.trimEnd(); setCaretEnd(); input.focus(); renderChips(); }
});
function ghostFor(value) {
  // inline suggestion: rest of the single best completion
  if (!value || /\s$/.test(value) && value.trim().split(/\s+/).length < 2) return "";
  const { prefix, list, word } = candidatesFor(value);
  if (list.length !== 1 || !list[0].startsWith(word)) return "";
  const full = prefix + list[0];
  return full.toLowerCase().startsWith(value.toLowerCase()) ? full.slice(value.length) : "";
}

// ---------------------------------------------------------------- input + caret mirror
function setCaretEnd() { const n = input.value.length; input.setSelectionRange(n, n); paintMirror(); }
function paintMirror() {
  const v = input.value;
  const pos = input.selectionStart ?? v.length;
  const focused = document.activeElement === input;
  const at = v.slice(pos, pos + 1) || " ";
  const ghost = pos === v.length && focused ? ghostFor(v) : "";
  mirror.innerHTML = `${esc(v.slice(0, pos))}<span class="caret ${focused ? "" : "idle"}">${esc(at === " " && ghost ? ghost[0] : at)}</span>` +
    (ghost ? `<span class="ghost">${esc(ghost.slice(1))}</span>` : esc(v.slice(pos + 1)));
  mirror.scrollLeft = input.scrollLeft;
}
["input", "focus", "blur", "click", "keyup", "select"].forEach((ev) => input.addEventListener(ev, () => { paintMirror(); if (ev === "input") renderChips(); }));
document.addEventListener("selectionchange", () => { if (document.activeElement === input) paintMirror(); });
input.addEventListener("scroll", () => (mirror.scrollLeft = input.scrollLeft));

input.addEventListener("keydown", (e) => {
  if (e.key === "Tab") { e.preventDefault(); complete(); return; }
  if (e.key === "ArrowRight" && input.selectionStart === input.value.length) {
    const g = ghostFor(input.value);
    if (g) { e.preventDefault(); input.value += g; setCaretEnd(); renderChips(); return; }
  }
  if (e.key === "ArrowUp") {
    e.preventDefault();
    if (hIdx === history.length) draft = input.value;
    if (hIdx > 0) { hIdx--; input.value = history[hIdx]; setCaretEnd(); }
    return;
  }
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (hIdx < history.length) { hIdx++; input.value = hIdx === history.length ? draft : history[hIdx]; setCaretEnd(); }
    return;
  }
  if (e.key === "l" && e.ctrlKey) { e.preventDefault(); log.innerHTML = ""; }
  requestAnimationFrame(paintMirror);
});
$("#line").addEventListener("submit", (e) => { e.preventDefault(); exec(input.value); });
$(".prompt").addEventListener("click", () => input.focus());

// ---------------------------------------------------------------- suggestion chips (context-aware)
const chips = $("#chips");
function renderChips() {
  const v = input.value.trimStart();
  const parts = v.split(/\s+/);
  let list;
  if (parts.length >= 2 && parts[0] === "open") {
    const w = parts.slice(1).join(" ");
    const pool = w ? fuzzy(w, TARGETS, targetKeys).map((h) => h.it) : PROJECTS;
    list = pool.slice(0, 9).map((t) => ({ label: t.slug, cmd: `open ${t.slug}`, arg: true }));
  } else if (parts.length >= 2 && parts[0] === "ambience") {
    list = [...Object.keys(PRESETS), "auto"].map((p) => ({ label: p, cmd: `ambience ${p}`, arg: true }));
  } else if (parts.length >= 2 && parts[0] === "ls") {
    list = ["projects", "posts"].map((p) => ({ label: p, cmd: `ls ${p}`, arg: true }));
  } else {
    list = [
      { label: "help", cmd: "help" },
      { label: "ls projects", cmd: "ls projects" },
      { label: "open", fill: "open ", more: true },
      { label: "ambience", fill: "ambience ", more: true },
      { label: "whoami", cmd: "whoami" },
      { label: "ls posts", cmd: "ls posts" },
      { label: "history", cmd: "history" },
      { label: "clear", cmd: "clear" },
      { label: "exit", cmd: "exit" },
    ];
  }
  chips.innerHTML = list.map((c) =>
    `<button type="button" class="chip ${c.arg ? "arg" : ""} ${c.more ? "more" : ""}" ${c.cmd ? `data-cmd="${esc(c.cmd)}"` : `data-chipfill="${esc(c.fill)}"`}>${esc(c.label)}</button>`).join("");
  chips.scrollLeft = 0;
}
chips.addEventListener("pointerdown", (e) => { if (e.target.closest(".chip")) e.preventDefault(); }); // keep keyboard up
chips.addEventListener("click", (e) => {
  const c = e.target.closest(".chip");
  if (!c) return;
  if (c.dataset.cmd) exec(c.dataset.cmd);
  else { input.value = c.dataset.chipfill; setCaretEnd(); renderChips(); if (!coarse) input.focus(); }
});

// ---------------------------------------------------------------- deep links (for screenshots / demos)
if (location.hash === "#console" || localStorage.getItem(LS.demo) === "1") {
  openConsole();
  anim?.finish();
  exec("ls projects");
  input.value = "open moss"; setCaretEnd(); renderChips();
}
