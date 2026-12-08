import { DEFS, C, specimenSVG, partsOf } from "./specimens.js";

// ---------- data (labels and facts only; prose lives in copy slots) ----------
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
const SPECIES = [
  { key: "memex", name: "Memex", bin: "Memex catalogus", order: "Instrumentales", marks: ["media tracker", "Express + Prisma + Postgres", "React + Vite", "public"], habitat: "the open web", status: "common", range: "web", similar: ["lumiere", "monoco"] },
  { key: "hard17", name: "Hard 17", bin: "Durus septendecim", order: "Ludiformes", marks: ["blackjack trainer", "spaced repetition", "PWA", "Express + Postgres", "public"], habitat: "hard17.benratkey.com", link: true, status: "common", range: "web", similar: ["mosswick", "unciv"] },
  { key: "mosswick", name: "Mosswick", bin: "Mosswick fungiludens", order: "Ludiformes", marks: ["game", "PWA", "Preact + Node + SQLite", "public"], habitat: "mosswick.benratkey.com", link: true, status: "common", range: "web", similar: ["hard17", "unciv"] },
  { key: "monoco", name: "Monoco", bin: "Monoco perficiens", order: "Domestica", marks: ["task manager", "FastAPI + React", "SQLite", "made for self"], habitat: "a private corner of the web", status: "captive", range: "pen", similar: ["agent", "lumiere"] },
  { key: "lumiere", name: "Lumiere", bin: "Lumiera amicorum", order: "Domestica", marks: ["personal CRM", "social graph", "PWA", "Express + Prisma + Postgres"], habitat: "lumiere.benratkey.com", link: true, status: "captive", range: "pen", similar: ["memex", "monoco"] },
  { key: "flight", name: "Flight award tracker", bin: "Avis praemiorum", order: "Instrumentales", marks: ["award-flight tracker", "built for a friend"], habitat: "with one friend", status: "rare", range: "patch", similar: ["memex", "timetravel"] },
  { key: "agent", name: "Personal AI agent", bin: "Famulus domesticus", order: "Domestica", marks: ["Claude Code", "home server"], habitat: "the home server", status: "captive", range: "home", similar: ["monoco", "timetravel"] },
  { key: "timetravel", name: "Time Travel", bin: "Chronoscopus peregrinus", order: "Instrumentales", marks: ["Claude skill", "history simulation", "immersive"], habitat: "inside Claude, as a skill", status: "rare", range: "patch", similar: ["agent", "flight"] },
  { key: "unciv", name: "Unciv controller support", bin: "Unciv gamepadensis", order: "Ludiformes", marks: ["fork of Unciv", "gamepad support", "Kotlin + libGDX", "Odin 2 Mini", "public fork"], habitat: "a handheld (Odin 2 Mini)", status: "common", range: "web", similar: ["mosswick", "hard17"] },
];
const BYKEY = Object.fromEntries(SPECIES.map((s, i) => [s.key, i]));

// Dichotomous key: couplet -> [lead a, lead b]; target is a couplet number or a species key.
const KEY = {
  1: [["Made for others", 2], ["Made for self", 7]],
  2: [["Played (a game, or drilled like one)", 3], ["Used (a tool or a skill)", 5]],
  3: [["Lives in a browser", 4], ["Lives on a handheld; carapace of hexes", "unciv"]],
  4: [["Carapace a blackjack chip", "hard17"], ["Cap a mushroom, lit by a wick", "mosswick"]],
  5: [["Made for one friend; wings swept like a jet", "flight"], ["Made for anyone", 6]],
  6: [["Wings of stacked media cards", "memex"], ["Shell coiled like a clock", "timetravel"]],
  7: [["Shell a home server", "agent"], ["Lives on the web", 8]],
  8: [["Leaves are checkboxes", "monoco"], ["Head of contacts, joined by threads", "lumiere"]],
};

const POSTS = [
  ["Weekly round up #03: AI and tech", "Jun 24, 2026"], ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
  ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"], ["books I read in 2023", "Jan 17, 2024"],
  ["advice to my past self", "Jul 13, 2023"], ["Philadelphia and Vibecamp", "Jun 12, 2023"],
  ["an open letter to jesus christ", "Jan 30, 2022"], ["worldview interview with deepfates", "Dec 15, 2021"],
  ["worldview interview with BEAST", "Oct 30, 2021"],
];

const STATUS_NOTE = { common: "public, out in the wild", rare: "made for a few", captive: "kept at home, for one" };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrowMQ = matchMedia("(max-width: 720px)");
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// ---------- life list (localStorage) ----------
const LL = "fg-lifelist-r1-19";
const sighted = new Set(JSON.parse(localStorage.getItem(LL) || "[]"));
function sight(key) {
  if (sighted.has(key)) return;
  sighted.add(key);
  localStorage.setItem(LL, JSON.stringify([...sighted]));
  renderIndex();
}

// ---------- range map ----------
let rmId = 0;
const LAND = "M8,40 C9,22 28,9 50,13 C62,4 84,6 96,16 C112,18 117,33 108,45 C115,59 99,73 81,69 C67,78 45,76 35,66 C19,68 6,57 8,40Z";
function rangeMap(type) {
  const id = `rm${rmId++}`;
  let range = "";
  if (type === "web") range = `<g clip-path="url(#${id})"><ellipse cx="58" cy="40" rx="50" ry="30" fill="${C.sage}"/><ellipse cx="58" cy="40" rx="50" ry="30" fill="url(#fg-h)"/></g>`;
  if (type === "patch") range = `<g clip-path="url(#${id})"><ellipse cx="86" cy="32" rx="14" ry="10" fill="${C.sage}"/><ellipse cx="86" cy="32" rx="14" ry="10" fill="url(#fg-h)"/></g><circle cx="70" cy="48" r="1.6" fill="${C.olive}"/><circle cx="64" cy="26" r="1.3" fill="${C.olive}"/>`;
  if (type === "pen") range = `<rect x="34" y="36" width="16" height="12" fill="${C.sage}" stroke="${C.ink}" stroke-width=".8"/><path d="M34,36 h16 M34,42 h16 M34,48 h16 M38,34 v16 M46,34 v16" stroke="${C.ink}" stroke-width=".6"/>`;
  if (type === "home") range = `<circle cx="42" cy="46" r="7" fill="none" stroke="${C.ox}" stroke-width=".8" stroke-dasharray="2 1.5"/><path d="M37,48 L42,42 L47,48 V52 H37Z" fill="${C.ox}"/>`;
  return `<svg viewBox="0 0 120 80" class="rangemap" aria-hidden="true"><defs><clipPath id="${id}"><path d="${LAND}"/></clipPath></defs>` +
    `<path d="${LAND}" fill="${C.parch}" stroke="${C.ink}" stroke-width="1"/><circle cx="111" cy="62" r="3" fill="${C.parch}" stroke="${C.ink}" stroke-width=".8"/><circle cx="104" cy="72" r="1.8" fill="${C.parch}" stroke="${C.ink}" stroke-width=".7"/>${range}` +
    `<path d="M0,20 H120 M0,40 H120 M0,60 H120 M30,0 V80 M60,0 V80 M90,0 V80" stroke="${C.ink}" stroke-width=".25" opacity=".5"/></svg>`;
}
const scaleBar = () => `<svg viewBox="0 0 160 22" class="scalebar" aria-hidden="true"><g stroke="${C.ink}" stroke-width=".8"><rect x="4" y="4" width="25" height="4" fill="${C.ink}"/><rect x="29" y="4" width="25" height="4" fill="${C.parch}"/><rect x="54" y="4" width="50" height="4" fill="${C.ink}"/></g><g font-size="7.5" fill="${C.ink}" text-anchor="middle"><text x="4" y="18">0</text><text x="29" y="18">½</text><text x="54" y="18">1</text><text x="104" y="18">2</text></g><text x="112" y="9" font-size="7.5" fill="${C.ink}">screens</text></svg>`;

// ---------- home ----------
function renderIndex() {
  $("#index-list").innerHTML = SPECIES.map((s, i) => `<li><a href="#plate/${i + 1}"><span class="ix-n">${ROMAN[i]}</span><span class="ix-thumb">${specimenSVG(s.key)}</span><span class="ix-name"><b>${esc(s.name)}</b><i>${s.bin}</i></span><span class="ix-st st-${s.status}">${s.status}</span><span class="ix-seen" title="sighted">${sighted.has(s.key) ? "✓" : ""}</span></a></li>`).join("");
  $("#lifelist").textContent = `Life list: ${sighted.size} of ${SPECIES.length} sighted`;
}
function renderPlates() {
  $("#plates").innerHTML = SPECIES.map((s, i) => `<a class="plate-card" href="#plate/${i + 1}"><div class="pc-frame"><div class="pc-top"><span>Plate ${ROMAN[i]}</span><span class="st st-${s.status}">${s.status}</span></div><div class="pc-art">${specimenSVG(s.key, { title: s.name })}</div><div class="pc-name"><b>${esc(s.name)}</b><i>${s.bin}</i></div><div class="pc-foot">tap to open the plate</div></div></a>`).join("");
}

// ---------- the key ----------
let path = []; // [{c, lead}] chosen leads
function keyCurrent() { if (!path.length) return 1; const last = path[path.length - 1]; return KEY[last.c][last.lead][1]; }
function renderKey(animate = true) {
  const cur = keyCurrent();
  const trail = path.map((p, i) => `<button class="trail-step" data-back="${i}">${p.c}${"ab"[p.lead]}. ${esc(KEY[p.c][p.lead][0])}</button>`).join(`<span class="trail-arr">→</span>`);
  let body;
  if (typeof cur === "number") {
    body = `<div class="couplet"><div class="couplet-n">Couplet ${cur}</div>` + KEY[cur].map(([label, to], j) =>
      `<button class="lead" data-c="${cur}" data-lead="${j}"><span class="lead-n">${cur}${"ab"[j]}.</span><span class="lead-t">${esc(label)}</span><span class="lead-dots"></span><span class="lead-to">${typeof to === "number" ? to : "Pl. " + ROMAN[BYKEY[to]]}</span></button>`).join("") + `</div>`;
  } else {
    const i = BYKEY[cur], s = SPECIES[i];
    body = `<div class="keyed"><div class="keyed-art">${specimenSVG(s.key)}</div><div><div class="couplet-n">Keyed out</div><div class="keyed-name">${esc(s.name)}</div><i class="keyed-bin">${s.bin}</i><a class="btn" href="#plate/${i + 1}">Open Plate ${ROMAN[i]} →</a></div></div>`;
  }
  $("#key-trail").innerHTML = path.length ? trail : `<span class="trail-hint">Start at couplet 1. Choose the lead that fits.</span>`;
  const box = $("#key-step");
  box.innerHTML = body;
  $("#key-reset").hidden = !path.length;
  const alive = new Set(reachable(cur));
  $("#cands-h").textContent = alive.size === 1 ? "One species remains" : `Candidates remaining: ${alive.size} of ${SPECIES.length}`;
  if (!$("#cands-row").children.length) $("#cands-row").innerHTML = SPECIES.map((s, i) => `<a class="cand" href="#plate/${i + 1}" title="${esc(s.name)}" data-k="${s.key}">${specimenSVG(s.key, { title: s.name })}</a>`).join("");
  $("#cands-row").querySelectorAll(".cand").forEach((el) => el.classList.toggle("out", !alive.has(el.dataset.k)));
  if (animate && !reduced()) { box.classList.remove("enter"); void box.offsetWidth; box.classList.add("enter"); }
}
function reachable(t) { return typeof t === "string" ? [t] : KEY[t].flatMap(([, to]) => reachable(to)); }
function pathTo(target) { // find the path of leads from couplet 1 to a couplet number
  const walk = (c, acc) => { if (c === target) return acc; for (let j = 0; j < 2; j++) { const to = KEY[c][j][1]; if (typeof to === "number") { const r = walk(to, [...acc, { c, lead: j }]); if (r) return r; } } return null; };
  return walk(1, []) || [];
}
function renderFullKey() {
  $("#fullkey").innerHTML = Object.entries(KEY).map(([c, leads]) => leads.map(([label, to], j) =>
    `<li><button class="fk-lead" data-c="${c}" data-lead="${j}"><span class="lead-n">${j ? "" : c}${"ab"[j]}.</span><span class="lead-t">${esc(label)}</span><span class="lead-dots"></span><span class="lead-to">${typeof to === "number" ? to : "<i>" + SPECIES[BYKEY[to]].bin + "</i>"}</span></button></li>`).join("")).join("");
}

// ---------- the plate viewer ----------
let cur = -1;
function plateHTML(i) {
  const s = SPECIES[i], narrow = narrowMQ.matches, parts = partsOf(s.key);
  return `<div class="v-left"><figure class="plate-frame"><div class="pf-head"><span>Pl. ${ROMAN[i]}</span><span>${s.order}</span></div>
    <div class="pf-art">${specimenSVG(s.key, { labels: true, narrow, title: s.name })}</div>
    <div class="pf-foot">${scaleBar()}<figcaption>Fig. ${i + 1}. <i>${s.bin}</i>, adult specimen.</figcaption></div></figure></div>
  <div class="v-right">
    <div class="acc-order">Order <i>${s.order}</i></div>
    <h2>${esc(s.name)}</h2><div class="acc-bin"><i>${s.bin}</i> Ratkey</div>
    <div class="copy-slot">Description: what it is, in a line or two</div>
    ${narrow ? `<h3>Parts</h3><ol class="parts" type="a">${parts.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>` : ""}
    <h3>Field marks</h3><ul class="marks">${s.marks.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
    <div class="acc-grid">
      <div><h3>Habitat</h3><p class="habitat">${s.link ? `<a href="#">${esc(s.habitat)}</a>` : esc(s.habitat)}</p>
        <h3>Status</h3><p><span class="st st-${s.status}">${s.status}</span> <span class="st-note">${STATUS_NOTE[s.status]}</span></p></div>
      <div><h3>Range</h3>${rangeMap(s.range)}</div>
    </div>
    <div class="copy-slot">Notes: how you came to build it</div>
    <h3>Similar species</h3><p class="similar">${s.similar.map((k) => `<a href="#plate/${BYKEY[k] + 1}">${esc(SPECIES[BYKEY[k]].name)} <i>(Pl. ${ROMAN[BYKEY[k]]})</i></a>`).join("")}</p>
    <p class="acc-actions"><a class="btn" href="#">Observe in the wild →</a><span class="sighted">✓ Added to your life list</span></p>
  </div>`;
}
function openPlate(i, dir = 0) {
  const v = $("#viewer"), stage = $("#v-plate");
  const first = v.hidden;
  cur = i;
  $("#v-count").textContent = `Plate ${ROMAN[i]} of ${ROMAN[SPECIES.length - 1]}`;
  const swap = () => {
    stage.innerHTML = plateHTML(i);
    stage.scrollTop = 0; $("#v-scroll").scrollTop = 0;
    if (!reduced()) {
      const body = stage.querySelector(".sp-body");
      body.querySelectorAll("path,line,polyline,polygon,circle,ellipse,rect").forEach((el) => { if (!el.classList.contains("dash") && !el.closest(".dash")) el.setAttribute("pathLength", "1"); });
      stage.classList.add("drawing");
      setTimeout(() => stage.classList.remove("drawing"), 2200);
      stage.style.setProperty("--dx", `${dir * 28}px`);
      stage.classList.remove("slide"); void stage.offsetWidth; stage.classList.add("slide");
    }
    sight(SPECIES[i].key);
  };
  if (first) {
    v.hidden = false; document.body.classList.add("locked");
    swap();
    if (!reduced()) { v.classList.remove("open"); void v.offsetWidth; }
    v.classList.add("open");
    $("#v-close").focus({ preventScroll: true });
  } else swap();
}
function closeViewer() {
  const v = $("#viewer"); if (v.hidden) return;
  v.classList.remove("open"); document.body.classList.remove("locked");
  const done = () => { v.hidden = true; cur = -1; };
  reduced() ? done() : setTimeout(done, 260);
}
const step = (d) => { if (cur < 0) return; const n = (cur + d + SPECIES.length) % SPECIES.length; history.replaceState(null, "", `#plate/${n + 1}`); openPlate(n, d); };

// ---------- front matter & appendices ----------
const PANELS = {
  preface: ["Front matter", "Preface", `<div class="frontis"><svg viewBox="0 0 120 150" aria-hidden="true"><ellipse cx="60" cy="75" rx="52" ry="68" fill="${C.parch}" stroke="${C.ink}"/><ellipse cx="60" cy="75" rx="46" ry="62" fill="url(#fg-st)" stroke="${C.ink}" stroke-width=".6"/><circle cx="60" cy="60" r="17" fill="${C.t1}" stroke="${C.ink}"/><path d="M28,130 C30,98 90,98 92,130" fill="${C.t1}" stroke="${C.ink}"/></svg><span>Frontispiece: the naturalist</span></div><div class="copy-slot">A paragraph: who you are</div><div class="copy-slot">One line: why you build things</div>`],
  howto: ["Front matter", "How to use this guide", `<p class="plain">Each project is described as a species on its own plate. Work through the key on the first page, choosing one lead of each couplet, or browse the index of plates.</p><h3>Status</h3><ul class="legend">${Object.entries(STATUS_NOTE).map(([k, v]) => `<li><span class="st st-${k}">${k}</span> ${v}</li>`).join("")}</ul><h3>Reading a plate</h3><ul class="legend"><li>Leader lines name the parts of each specimen</li><li>Field marks: stack, platform and status</li><li>Habitat: where it lives; Range: how far it travels</li><li>Your life list ticks itself as you open plates</li></ul>`],
  contact: ["Front matter", "Correspondence", `<div class="copy-slot">How to reach you, and what you like hearing about</div><p class="plain"><a href="#">Email</a> · <a href="#">GitHub</a></p>`],
  writing: ["Appendix A", "What Hath God Wrought", `<div class="copy-slot">One line: what the blog is</div><ol class="posts">${POSTS.map(([t, d]) => `<li><a href="#"><span>${esc(t)}</span><span class="dots"></span><time>${d}</time></a></li>`).join("")}</ol>`],
  guestbook: ["Appendix B", "Register of sightings", `<div class="copy-slot">One line inviting visitors to sign</div><form id="gb"><label>Observer<input name="who" maxlength="40" required placeholder="your name"></label><label>Field note<input name="note" maxlength="120" placeholder="where you came from, what you saw"></label><button class="btn" type="submit">Record sighting</button></form><ol class="gb-list" id="gb-list"></ol>`],
  friends: ["Appendix C", "Fellow naturalists", `<div class="copy-slot">List of friends' sites, one line each</div>`],
  colophon: ["Appendix D", "Colophon", `<div class="copy-slot">How this site was built, with Claude</div><p class="plain">Set in Space Grotesk. Plates engraved in SVG. Earlier editions: see the version archive.</p>`],
};
function renderGB() {
  const list = JSON.parse(localStorage.getItem("fg-gb-r1-19") || "[]");
  const el = $("#gb-list"); if (!el) return;
  el.innerHTML = list.length ? list.map((e) => `<li><b>${esc(e.who)}</b> <span>${esc(e.note || "")}</span><time>${e.d}</time></li>`).join("") : `<li class="empty">No sightings recorded yet in this browser.</li>`;
}
function openPanel(id) {
  const p = PANELS[id]; if (!p) return;
  const el = $("#panel");
  $("#panel-body").innerHTML = `<div class="pn-kicker">${p[0]}</div><h2>${p[1]}</h2>${p[2]}`;
  el.hidden = false; document.body.classList.add("locked");
  if (!reduced()) void el.offsetWidth;
  el.classList.add("open");
  if (id === "guestbook") {
    renderGB();
    $("#gb").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), list = JSON.parse(localStorage.getItem("fg-gb-r1-19") || "[]");
      list.unshift({ who: fd.get("who"), note: fd.get("note"), d: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) });
      localStorage.setItem("fg-gb-r1-19", JSON.stringify(list.slice(0, 30))); e.target.reset(); renderGB();
    });
  }
  $("#panel-close").focus({ preventScroll: true });
}
function closePanel() {
  const el = $("#panel"); if (el.hidden) return;
  el.classList.remove("open"); document.body.classList.remove("locked");
  reduced() ? (el.hidden = true) : setTimeout(() => (el.hidden = true), 260);
}

// ---------- routing ----------
function route() {
  const h = location.hash;
  let m;
  if ((m = h.match(/^#plate\/(\d+)$/))) { closePanel(); const i = +m[1] - 1; if (SPECIES[i]) return openPlate(i, cur >= 0 ? Math.sign(i - cur) : 0); }
  if ((m = h.match(/^#(preface|howto|contact|writing|guestbook|friends|colophon)$/))) { closeViewer(); return openPanel(m[1]); }
  closeViewer(); closePanel();
}
const goHome = () => { if (location.hash) history.pushState(null, "", location.pathname); route(); };

// ---------- boot ----------
document.body.insertAdjacentHTML("afterbegin", DEFS);
renderIndex(); renderPlates(); renderKey(false); renderFullKey();

document.addEventListener("click", (e) => {
  const lead = e.target.closest(".lead, .fk-lead");
  if (lead) {
    const c = +lead.dataset.c, j = +lead.dataset.lead, to = KEY[c][j][1];
    if (lead.classList.contains("fk-lead")) {
      if (typeof to === "string") { location.hash = `#plate/${BYKEY[to] + 1}`; return; }
      path = [...pathTo(c), { c, lead: j }];
      renderKey(); $("#key").scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); return;
    }
    path.push({ c, lead: j }); renderKey(); return;
  }
  const back = e.target.closest(".trail-step");
  if (back) { path = path.slice(0, +back.dataset.back); renderKey(); return; }
  if (e.target.closest("#key-reset")) { path = []; renderKey(); return; }
  if (e.target.closest("#v-prev")) return step(-1);
  if (e.target.closest("#v-next")) return step(1);
  if (e.target.closest("#v-close, #panel-close")) return goHome();
  if (e.target.matches("#panel, #viewer")) return goHome();
  const a = e.target.closest('a[href="#"]');
  if (a) { e.preventDefault(); a.classList.add("nudge"); setTimeout(() => a.classList.remove("nudge"), 900); }
});
document.addEventListener("keydown", (e) => {
  if (!$("#viewer").hidden) {
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Escape") goHome();
  } else if (!$("#panel").hidden && e.key === "Escape") goHome();
});
// swipe between plates
let sx = null, sy = 0;
$("#v-scroll").addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { sx = e.clientX; sy = e.clientY; } });
$("#v-scroll").addEventListener("pointerup", (e) => {
  if (sx === null) return;
  const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
});
$("#v-scroll").addEventListener("pointercancel", () => (sx = null));
narrowMQ.addEventListener("change", () => { if (cur >= 0) $("#v-plate").innerHTML = plateHTML(cur); });
window.addEventListener("hashchange", route);
route();
