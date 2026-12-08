import { THUMBS, markSVG, LEAF, isoDoodle, POSTMARK, STAMP_ART } from "./art.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)");

// ---------- content ----------
const POSTS_NEW = [
  ["Weekly round up #03: AI and tech", "Jun 24, 2026"],
  ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
  ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"],
  ["books I read in 2023", "Jan 17, 2024"],
];
const POSTS_OLD = [
  ["advice to my past self", "Jul 13, 2023"],
  ["Philadelphia and Vibecamp", "Jun 12, 2023"],
  ["an open letter to jesus christ", "Jan 30, 2022"],
  ["worldview interview with deepfates", "Dec 15, 2021"],
  ["worldview interview with BEAST", "Oct 30, 2021"],
];

const PROJECTS = {
  mosswick: { title: "Mosswick", tags: ["in-browser game", "PWA", "public"], url: "mosswick.benratkey.com", act: "Play it" },
  hard17: { title: "Hard 17", tags: ["blackjack trainer", "spaced repetition", "public"], url: "hard17.benratkey.com", act: "Train" },
  memex: { title: "Memex", tags: ["media tracker", "public"], act: "Open" },
  monoco: { title: "Monoco", tags: ["task manager"], act: "Open" },
  lumiere: { title: "Lumiere", tags: ["personal CRM", "social graph"], act: "Open" },
  flight: { title: "Flight award tracker", tags: ["built for a friend"], act: "Open" },
  agent: { title: "Personal AI agent", tags: ["Claude Code", "home server"], act: "Open" },
  timetravel: { title: "Time Travel", tags: ["Claude skill", "history simulation"], act: "Try it" },
  unciv: { title: "Unciv controller support", tags: ["fork", "gamepad"], act: "Open" },
};

const DETAIL = {
  about: { kind: "About · index card", title: "About", slot: "A few lines: who you are", acts: ["Read more"] },
  whgw: { kind: "Writing · clipping", title: "What Hath God Wrought", posts: POSTS_NEW, slot: "One line: what the blog is", acts: ["All posts"] },
  archive: { kind: "Writing · from the archive", title: "What Hath God Wrought", posts: POSTS_OLD, slot: "Optional: a note on the old posts", acts: ["All posts"] },
  guestbook: { kind: "Guestbook · ticket stub", title: "Guestbook", slot: "One line: an invitation to sign", acts: ["Sign the guestbook", "Read entries"] },
  contact: { kind: "Contact · envelope", title: "Contact", slot: "How to reach you (reuse the old contact copy)", acts: ["Write to Ben"] },
  friends: { kind: "Friends · pressed leaf", title: "Friends", slot: "One line: who's on this page", acts: ["See the neighbours"] },
  colophon: { kind: "Colophon · pencil sketch", title: "Colophon", tags: ["hand-built", "no CMS", "built with Claude Code"], slot: "A few lines: how the site was made", acts: ["Read the colophon", "Past versions"] },
};
for (const [id, p] of Object.entries(PROJECTS)) {
  DETAIL[id] = { kind: "Project · screenshot", title: p.title, tags: p.tags, url: p.url, slot: "Two lines: what it is and why you made it", acts: [p.act, "Project page"] };
}

// Page layout. x/y are page units on a 600×840 page; r is rotation in degrees.
// tapes: [style, x, y, rotation, width] relative to the clipping.
const PAGES = [
  { n: 11, side: "L", items: [
    { t: "header", x: 54, y: 56 },
    { t: "index", id: "about", x: 306, y: 40, r: 4, tapes: [["dots", 22, 10, -40, 72]], ann: { t: "about me", m: "arrowDown", ax: 150, ay: 168, ar: 6, pann: "below" } },
    { t: "news", id: "whgw", x: 50, y: 206, r: -2, posts: POSTS_NEW, tapes: [["sage", 30, 4, -32, 74], ["sage", 252, 6, 28, 64]],
      ann: { t: "older: p. 14", m: "arrowR", ax: 214, ay: 372, ar: -4, flip: true } },
    { t: "ticket", id: "guestbook", x: 348, y: 262, r: 7, tapes: [["lamp", 16, 12, -38, 54]], ann: { t: "sign it", m: "arrowUp", ax: 90, ay: 104, ar: 4 } },
    { t: "leaf", id: "friends", x: 418, y: 424, r: -6, tapes: [["masking", 12, 12, -45, 48], ["masking", 122, 168, -45, 48]], ann: { t: "friends", m: "arrowUp", ax: 34, ay: 196, ar: 3 } },
    { t: "sketch", id: "colophon", x: 64, y: 612, r: 2.5, tapes: [["masking", 20, 14, -42, 60], ["masking", 200, 16, 40, 56]], ann: { t: "how it's built", m: "arrowL", ax: 222, ay: 40, ar: -6 } },
    { t: "musing", x: 338, y: 686, r: -2, text: "Optional: a stray thought, pencilled in" },
    { t: "mark", m: "star", x: 262, y: 50, r: 10 },
  ] },
  { n: 12, side: "R", items: [
    { t: "label", x: 230, y: 20, text: "projects", m: "under" },
    { t: "polaroid", id: "mosswick", x: 50, y: 62, r: -4.5, tapes: [["masking", 92, 0, -6, 70]], ann: { t: "play it", m: "arrowL", ax: 194, ay: 72, ar: -6 } },
    { t: "polaroid", id: "hard17", x: 362, y: 84, r: 3.5, tapes: [["sage", 92, -2, 4, 72]], ann: { t: "live", m: "check", ax: 70, ay: 196, ar: -4 } },
    { t: "polaroid", id: "memex", x: 100, y: 322, r: 2, tapes: [["dots", 20, 10, -40, 58], ["dots", 166, 12, 38, 56]] },
    { t: "polaroid", id: "monoco", x: 346, y: 318, r: -3, tapes: [["purple", 92, 0, 3, 70]], ann: { t: "v2?", m: "circle", ax: 132, ay: -40, ar: -6, ring: true } },
    { t: "envelope", id: "contact", x: 316, y: 574, r: 5, tapes: [["masking", 116, 2, -3, 84]], ann: { t: "write", m: "arrowR", ax: -100, ay: 54, ar: 4, pann: "below" } },
    { t: "mark", m: "mushroom", x: 96, y: 690, r: -4, scale: 1.1 },
    { t: "mark", m: "arrowDR", x: 432, y: 752, r: 0, text: "see p. 13", tx: -78, ty: -10 },
  ] },
  { n: 13, side: "L", items: [
    { t: "label", x: 56, y: 20, text: "more projects", m: "under2" },
    { t: "polaroid", id: "lumiere", x: 70, y: 78, r: 3, tapes: [["lamp", 92, 0, -4, 70]], ann: { t: "people", m: "star", ax: 50, ay: 196, ar: -3 } },
    { t: "polaroid", id: "flight", x: 340, y: 120, r: -4, tapes: [["masking", 92, 0, 5, 70]], ann: { t: "for a friend", m: "arrowUp", ax: 40, ay: 196, ar: -3 } },
    { t: "polaroid", id: "agent", x: 96, y: 380, r: -2, tapes: [["sage", 18, 12, -38, 60], ["sage", 168, 12, 40, 60]], ann: { t: "home server", m: "arrowUp", ax: 40, ay: 196, ar: -4 } },
    { t: "musing", x: 336, y: 452, r: 2.5, text: "Optional: what links these" },
    { t: "mark", m: "plane", x: 120, y: 640, r: -6, scale: 1.2 },
  ] },
  { n: 14, side: "R", items: [
    { t: "polaroid", id: "timetravel", x: 76, y: 60, r: -3, tapes: [["dots", 92, 0, 2, 70]], ann: { t: "try it", m: "arrowL", ax: 196, ay: 70, ar: -5 } },
    { t: "polaroid", id: "unciv", x: 382, y: 84, r: 4, tapes: [["purple", 92, -2, -4, 66]], ann: { t: "w/ gamepad", m: "check", ax: 30, ay: 196, ar: -3 } },
    { t: "news", id: "archive", x: 140, y: 336, r: 1.5, wide: true, kicker: "From the archive", posts: POSTS_OLD,
      tapes: [["masking", 160, 0, -2, 90]], ann: { t: "older", m: "arrowUp", ax: -70, ay: 40, ar: -4 } },
    { t: "mark", m: "check", x: 486, y: 760, r: 0, text: "last page", tx: -80, ty: 2, keep: true },
  ] },
];

// ---------- render ----------
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
let delay = 0;

function tapesHTML(tapes = []) {
  return tapes.map(([k, x, y, r, w]) => `<span class="tape ${k}" style="--tx:${x}px;--ty:${y}px;--tr:${r}deg;--tw:${w}px"><i></i></span>`).join("");
}

function clipInner(it) {
  switch (it.t) {
    case "polaroid": {
      const p = PROJECTS[it.id];
      return `<div class="polaroid"><div class="shot">${THUMBS[it.id]}<span class="chip">screenshot</span></div><div class="cap ${p.title.length > 18 ? "long" : ""}">${esc(p.title)}</div></div>`;
    }
    case "news":
      return `<div class="news ${it.wide ? "wide" : ""}"><div class="mast"><b>What Hath God Wrought</b><small>${it.kicker || "The latest dispatches"}</small></div>
        ${it.posts.map(([title, date], i) => `<div class="post ${i === 0 ? "lead" : ""}"><h4>${esc(title)}</h4><time>${date}</time>${i === 0 ? `<div class="lines"></div><div class="lines" style="--lw:70%"></div>` : ""}</div>`).join("")}</div>`;
    case "index":
      return `<div class="indexcard"><h3>About</h3><div class="copy-slot">A few lines: who you are</div></div>`;
    case "ticket":
      return `<div class="ticket"><div class="main"><span class="kicker">Admit one · please sign</span><span class="big">Guestbook</span><span class="sub">No. 000417 · all welcome</span></div><div class="stub"><span>No. 000417</span></div></div>`;
    case "envelope":
      return `<div class="envelope"><div class="flap-sh"></div><div class="flap"></div><div class="stamp"><div>${STAMP_ART}</div></div><div class="post-mark">${POSTMARK}</div>
        <div class="addr"><b>Contact</b><span></span><span style="width:90px"></span></div></div>`;
    case "leaf":
      return `<div class="leafsleeve">${LEAF}<div class="glass"></div><span class="lab">Friends</span></div>`;
    case "sketch":
      return `<div class="tracing">${isoDoodle()}<span class="lab">fig. 1 · colophon</span></div>`;
  }
  return "";
}

function annHTML(a) {
  if (!a) return "";
  const mark = markSVG(a.m, a.ring ? 1 : 0.8);
  if (a.ring) {
    return `<span class="ann ring" style="--ax:${a.ax}px;--ay:${a.ay}px;--ar:${a.ar}deg"><span style="position:relative;display:inline-grid;place-items:center">${mark}<span class="t" style="position:absolute">${esc(a.t)}</span></span></span>`;
  }
  const label = `<span class="t">${esc(a.t)}</span>`;
  return `<span class="ann ${a.pann || ""}" style="--ax:${a.ax}px;--ay:${a.ay}px;--ar:${a.ar}deg;--d:${(delay += 140) + 300}ms">${a.flip ? label + mark : mark + label}</span>`;
}

function renderPage(pg) {
  delay = 0;
  const el = document.createElement("section");
  el.className = `page ${pg.side}`;
  el.dataset.n = pg.n;
  el.setAttribute("aria-label", `Page ${pg.n}`);
  let alt = 0, html = "";
  for (const it of pg.items) {
    const pos = `--x:${it.x}px;--y:${it.y}px;--r:${it.r || 0}deg`;
    if (it.t === "header") {
      html += `<div class="slot header" style="${pos}"><div class="title-block"><div class="kick">commonplace book</div><h1>Ben Ratkey</h1><div class="copy-slot">Optional: a line under your name</div></div></div>`;
    } else if (it.t === "musing") {
      html += `<div class="slot ${alt++ % 2 ? "alt" : ""}" style="${pos}"><div class="copy-slot pencil-slot">${esc(it.text)}</div></div>`;
    } else if (it.t === "label") {
      html += `<div class="mark keep" style="--x:${it.x}px;--y:${it.y}px"><div class="page-label">${esc(it.text)}</div>${markSVG(it.m, 1.1)}</div>`;
    } else if (it.t === "mark") {
      const txt = it.text ? `<span class="t" style="position:absolute;left:${it.tx}px;top:${it.ty}px;white-space:nowrap">${esc(it.text)}</span>` : "";
      html += `<div class="mark ${it.keep ? "keep" : ""}" style="--x:${it.x}px;--y:${it.y}px;--r:${it.r}deg;--d:${(delay += 140) + 300}ms">${txt}${markSVG(it.m, it.scale || 1)}</div>`;
    } else {
      const d = DETAIL[it.id];
      const wide = it.t === "news" || it.t === "index" ? "wide-ok" : "";
      html += `<div class="slot ${alt++ % 2 ? "alt" : ""} ${wide} ${it.ann?.pann === "below" ? "has-below" : ""}" style="${pos}">
        <div class="clip" role="button" tabindex="0" data-id="${it.id}" data-r="${it.r || 0}" aria-label="${esc(d.title)}">${clipInner(it)}${tapesHTML(it.tapes)}</div>${annHTML(it.ann)}</div>`;
    }
  }
  html += `<div class="pnum">p. ${pg.n}</div>`;
  el.innerHTML = html;
  // stagger ink per page
  el.querySelectorAll(".scrawl").forEach((s, i) => { const ps = s.querySelectorAll("path"); const step = ps.length > 4 ? 50 : 120; ps.forEach((p, k) => (p.style.animationDelay = `${350 + i * 160 + k * step}ms`)); });
  return el;
}

const pagesEl = document.getElementById("pages");
const pageEls = PAGES.map((p) => pagesEl.appendChild(renderPage(p)));

// ---------- layout + state ----------
const wrap = document.getElementById("wrap");
const book = document.getElementById("book");
let single = false, scale = 1, idx = 0, busy = false;
const inked = new Set();

function ink(el) {
  if (inked.has(el)) return;
  inked.add(el);
  el.classList.add("inked");
}

function layout() {
  const vw = innerWidth, vh = innerHeight;
  const was = single;
  single = vw < 760;
  document.body.classList.toggle("single", single);
  if (!single) {
    scale = Math.min((vw - 50) / 1320, (vh - 40) / 940);
    wrap.style.transform = `scale(${scale})`;
    if (was !== single) idx = idx - (idx % 2);
  } else {
    scale = 1;
  }
  show();
}

function visible() {
  return single ? [pageEls[idx]] : [pageEls[idx - (idx % 2)], pageEls[idx - (idx % 2) + 1]];
}
function show() {
  const vis = visible();
  pageEls.forEach((p) => p.classList.toggle("show", vis.includes(p)));
  vis.forEach((p) => setTimeout(() => ink(p), 30));
  updateCorners();
}

const cNext = document.getElementById("cNext"), cPrev = document.getElementById("cPrev");
const pNext = document.getElementById("pNext"), pPrev = document.getElementById("pPrev");
const dots = document.getElementById("dots");
function updateCorners() {
  const spread = idx >> 1;
  cNext.hidden = spread >= 1;
  cPrev.hidden = spread <= 0;
  cNext.querySelector(".lbl").textContent = `p. ${PAGES[2].n} →`;
  cPrev.querySelector(".lbl").textContent = `← p. ${PAGES[1].n}`;
  pNext.hidden = idx >= PAGES.length - 1;
  pPrev.hidden = idx <= 0;
  if (!pNext.hidden) pNext.querySelector(".lbl").textContent = `p. ${PAGES[idx + 1].n} →`;
  if (!pPrev.hidden) pPrev.querySelector(".lbl").textContent = `← p. ${PAGES[idx - 1].n}`;
  dots.innerHTML = PAGES.map((_, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("");
}

function cloneFace(page, cls) {
  const face = document.createElement("div");
  face.className = "face " + cls;
  const c = page.cloneNode(true);
  c.classList.add("show");
  if (cls === "front") c.classList.add("static");
  else { c.classList.remove("inked"); }
  c.querySelectorAll("[tabindex]").forEach((n) => n.removeAttribute("tabindex"));
  face.appendChild(c);
  const sh = document.createElement("div");
  sh.className = "shade";
  face.appendChild(sh);
  return face;
}

function turn(dir) {
  if (busy || overlayOpen) return;
  if (single) return turnSingle(dir);
  const s = idx >> 1, ns = s + dir;
  if (ns < 0 || ns > 1) return;
  const L = pageEls[2 * s], R = pageEls[2 * s + 1], nL = pageEls[2 * ns], nR = pageEls[2 * ns + 1];
  if (reduce.matches) {
    idx = 2 * ns;
    pagesEl.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 200 });
    show();
    return;
  }
  busy = true;
  const turning = dir > 0 ? R : L, back = dir > 0 ? nL : nR, under = dir > 0 ? nR : nL;
  const leaf = document.createElement("div");
  leaf.className = "leaf";
  leaf.style.left = dir > 0 ? "622px" : "22px";
  leaf.style.transformOrigin = dir > 0 ? "0 50%" : "100% 50%";
  const front = cloneFace(turning, "front"), backF = cloneFace(back, "back");
  leaf.append(front, backF);
  pagesEl.appendChild(leaf);
  turning.classList.remove("show");
  under.classList.add("show");
  ink(under);
  const end = dir > 0 ? -180 : 180;
  const dur = 1250;
  const anim = leaf.animate(
    [
      { transform: "rotateY(0deg) translateZ(1px)" },
      { transform: `rotateY(${end / 2}deg) translateZ(1px) skewY(${dir > 0 ? -1.2 : 1.2}deg)`, offset: 0.5 },
      { transform: `rotateY(${end}deg) translateZ(1px)` },
    ],
    { duration: dur, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }
  );
  front.querySelector(".shade").animate([{ opacity: 0 }, { opacity: 0.9 }], { duration: dur / 2, easing: "ease-in", fill: "forwards" });
  backF.querySelector(".shade").animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0 }], { duration: dur, easing: "ease-out", fill: "forwards" });
  anim.onfinish = () => {
    idx = 2 * ns;
    leaf.remove();
    show();
    busy = false;
  };
}

function turnSingle(dir) {
  const ni = idx + dir;
  if (ni < 0 || ni >= PAGES.length) return;
  const cur = pageEls[idx], next = pageEls[ni];
  const go = () => {
    idx = ni;
    show();
    scrollTo({ top: 0, behavior: "instant" });
  };
  if (reduce.matches) {
    go();
    next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    return;
  }
  busy = true;
  const a = cur.animate(
    [{ transform: "none", opacity: 1 }, { transform: `translateX(${-dir * 60}px) rotate(${-dir * 1.5}deg)`, opacity: 0 }],
    { duration: 320, easing: "cubic-bezier(.5,0,.75,0)" }
  );
  a.onfinish = () => {
    go();
    next.animate([{ transform: `translateX(${dir * 60}px) rotate(${dir * 1.5}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], {
      duration: 520,
      easing: "cubic-bezier(.22,.61,.25,1)",
    }).onfinish = () => (busy = false);
  };
}

[cNext, pNext].forEach((b) => b.addEventListener("click", () => turn(1)));
[cPrev, pPrev].forEach((b) => b.addEventListener("click", () => turn(-1)));

// swipe
let sx = 0, sy = 0, swiping = false, suppress = false;
book.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  sx = e.clientX; sy = e.clientY; swiping = true;
});
book.addEventListener("pointerup", (e) => {
  if (!swiping) return;
  swiping = false;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    suppress = true;
    setTimeout(() => (suppress = false), 60);
    turn(dx < 0 ? 1 : -1);
  }
});
book.addEventListener("pointercancel", () => (swiping = false));

// ---------- lift a clipping off the page ----------
const ov = document.getElementById("ov");
const card = document.getElementById("detail");
let overlayOpen = false, lifted = null;

function detailHTML(id) {
  const d = DETAIL[id];
  return `<button class="close-x" aria-label="Put it back">×</button>
    <div class="kind">${esc(d.kind)}</div>
    <h2 id="dTitle">${esc(d.title)}</h2>
    ${d.tags ? `<div class="tags">${d.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
    ${d.url ? `<div class="kind" style="letter-spacing:.06em;text-transform:none;margin:-4px 0 8px">${esc(d.url)}</div>` : ""}
    <div class="copy-slot">${esc(d.slot)}</div>
    ${d.posts ? `<ul class="posts">${d.posts.map(([t, dt]) => `<li><a href="#" data-ph="${esc(t)}">${esc(t)}</a><time>${dt}</time></li>`).join("")}</ul>` : ""}
    <div class="actions">${d.acts.map((a, i) => `<a href="#" class="btn ${i ? "ghost" : ""}" data-ph="${esc(a)}">${esc(a)} →</a>`).join("")}</div>`;
}

function openClip(clip) {
  if (busy || overlayOpen) return;
  overlayOpen = true;
  const id = clip.dataset.id, r = parseFloat(clip.dataset.r) || 0;
  const slot = clip.parentElement;
  const rect = clip.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const w = clip.offsetWidth, h = clip.offsetHeight;
  const s0 = scale;
  const c = clip.cloneNode(true);
  c.classList.add("lifted");
  c.removeAttribute("tabindex");
  c.removeAttribute("role");
  Object.assign(c.style, { left: cx - w / 2 + "px", top: cy - h / 2 + "px", width: w + "px", height: h + "px" });
  card.innerHTML = detailHTML(id);
  ov.scrollTop = 0;
  ov.classList.add("open");
  ov.appendChild(c);
  slot.classList.add("away");

  const vw = innerWidth, vh = innerHeight;
  let s1, tx, ty;
  if (vw >= 760) {
    const cardW = 360, gap = 56;
    const maxW = Math.min(460, vw - cardW - gap - 100);
    s1 = Math.min(maxW / w, (vh * 0.74) / h, 2.2);
    const groupW = w * s1 + gap + cardW, left0 = (vw - groupW) / 2;
    tx = left0 + (w * s1) / 2; ty = vh / 2;
    card.style.width = cardW + "px";
    card.style.left = left0 + w * s1 + gap + "px";
    card.style.top = Math.max(20, vh / 2 - card.offsetHeight / 2) + "px";
  } else {
    s1 = Math.min((vw - 56) / w, (vh * 0.4) / h, 1.9);
    tx = vw / 2; ty = 30 + (h * s1) / 2;
    card.style.width = vw - 28 + "px";
    card.style.left = "14px";
    card.style.top = 30 + h * s1 + 30 + "px";
  }
  const from = `translate(0px,0px) scale(${s0}) rotate(${r}deg)`;
  const to = `translate(${tx - cx}px,${ty - cy}px) scale(${s1}) rotate(${(r * 0.15).toFixed(2)}deg)`;
  const mid = `translate(${(tx - cx) * 0.35}px,${(ty - cy) * 0.35 - 30}px) scale(${s0 + (s1 - s0) * 0.45}) rotate(${(r * 0.6).toFixed(2)}deg)`;
  const dur = reduce.matches ? 0 : 950;
  const anim = c.animate([{ transform: from }, { transform: mid, offset: 0.4 }, { transform: to }], { duration: dur, easing: "cubic-bezier(.3,.1,.2,1)", fill: "forwards" });
  if (reduce.matches) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
  lifted = { c, slot, clip, from, to, anim };
  setTimeout(() => {
    ov.classList.add("card-in");
    card.querySelector(".close-x").focus({ preventScroll: true });
  }, reduce.matches ? 20 : 380);
}

function closeClip() {
  if (!lifted || lifted.closing) return;
  lifted.closing = true;
  const { c, slot, clip, from, to } = lifted;
  ov.classList.remove("card-in");
  ov.scrollTop = 0;
  const dur = reduce.matches ? 0 : 800;
  const a = c.animate([{ transform: to }, { transform: from }], { duration: dur, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" });
  a.onfinish = () => {
    c.remove();
    slot.classList.remove("away");
    ov.classList.remove("open");
    overlayOpen = false;
    lifted = null;
    clip.focus({ preventScroll: true });
  };
}

pagesEl.addEventListener("click", (e) => {
  const clip = e.target.closest(".clip");
  if (!clip || suppress) return;
  openClip(clip);
});
pagesEl.addEventListener("keydown", (e) => {
  const clip = e.target.closest(".clip");
  if (clip && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openClip(clip); }
});
ov.addEventListener("click", (e) => {
  const ph = e.target.closest("[data-ph]");
  if (ph) { e.preventDefault(); toast(`“${ph.dataset.ph}” would open its own page (not built in this sketch)`); return; }
  if (e.target.closest(".close-x") || !e.target.closest(".detail")) closeClip();
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && overlayOpen) closeClip();
  else if (!overlayOpen && e.key === "ArrowRight") turn(1);
  else if (!overlayOpen && e.key === "ArrowLeft") turn(-1);
});

const toastEl = document.getElementById("toast");
let tt;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("on");
  clearTimeout(tt);
  tt = setTimeout(() => toastEl.classList.remove("on"), 2600);
}

addEventListener("resize", () => { if (!overlayOpen && !busy) layout(); });
layout();
