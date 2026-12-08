import { PAGES, renderPage, pageLabel } from "./pages.js";

const M = PAGES.length; // page sides, covers included (even)
const CONTENTS = 4; // page index of the Contents
const root = document.documentElement;
const stage = document.getElementById("stage");
let book = document.getElementById("book");
const where = document.getElementById("where");
const hint = document.getElementById("hint");
const btnPrev = document.getElementById("prev");
const btnNext = document.getElementById("next");
const reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");
const reduced = () => reducedMQ.matches;

let mode = null; // "spread" | "single"
let leaves = []; // { el, front, back, frontShade, backShade, cast, p, moving }
let k = 0; // leaves turned
let W = 0, H = 0, persp = 0;
let busy = false;
let queued = null;
let ribbon, stackL, stackR, shadowL, shadowR;

const leafCount = () => (mode === "spread" ? M / 2 : M);
const maxK = () => (mode === "spread" ? M / 2 : M - 1);
const pageToK = (i) => (mode === "spread" ? Math.ceil(i / 2) : i);
const currentPage = () => (mode === "spread" ? (k >= M / 2 ? M - 1 : 2 * k) : k);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------------- build ---------------- */

function size() {
  const vw = innerWidth, vh = innerHeight;
  if (mode === "spread") {
    H = Math.min(vh - 175, (vw - 110) / 2 / 0.7, 940);
    W = H * 0.7;
  } else {
    W = Math.min(vw - 34, 520);
    H = Math.min(vh - 165, W * 1.85);
  }
  W = Math.round(W);
  H = Math.round(H);
  persp = Math.round(W * (mode === "spread" ? 4.2 : 3.2));
  const fs = W * (mode === "spread" ? 0.0292 : 0.0368);
  book.style.setProperty("--W", W + "px");
  book.style.setProperty("--H", H + "px");
  book.style.setProperty("--hinge", (mode === "spread" ? W : 0) + "px");
  book.style.setProperty("--fs", fs.toFixed(2) + "px");
  book.style.setProperty("--ov", Math.max(4, Math.round(W * 0.012)) + "px");
  book.style.perspective = persp + "px";
}

function build() {
  const keep = mode ? currentPage() : startPage();
  mode = innerWidth < 760 ? "single" : "spread";
  root.classList.toggle("single", mode === "single");
  root.classList.toggle("spread", mode === "spread");
  hint.textContent = mode === "spread" ? "drag a page corner · click its edge · ← →" : "swipe to turn · tap the page edge";
  book.innerHTML = "";
  size();

  shadowR = div("book-shadow r");
  book.append(shadowR);
  shadowL = mode === "spread" ? div("book-shadow l") : null;
  if (shadowL) book.append(shadowL);
  if (mode === "single") book.append(div("spine"));

  const n = leafCount();
  leaves = [];
  for (let i = 0; i < n; i++) {
    const el = div("leaf");
    const front = div("face front");
    const back = div("face back");
    const isCover = i === 0 || i === n - 1;
    if (isCover) el.classList.add("cover-leaf");
    if (mode === "spread") {
      front.append(renderPage(2 * i));
      back.append(renderPage(2 * i + 1));
      if (i === 0) back.classList.add("cloth");
      if (i === n - 1) front.classList.add("cloth");
    } else {
      front.append(renderPage(i));
      back.append(div(isCover ? "blank cloth" : "blank paper"));
    }
    const frontShade = div("shade");
    const backShade = div("shade");
    front.append(frontShade);
    back.append(backShade);
    el.append(front, back);
    const cast = div("cast");
    book.append(el, cast);
    leaves.push({ el, front, back, frontShade, backShade, cast, p: 0, moving: false });
  }

  // page-block edges sit just above the boards
  stackR = div("stack r");
  stackR.style.zIndex = zOf(n - 1, 0) + 1;
  book.append(stackR);
  if (mode === "spread") {
    stackL = div("stack l");
    stackL.style.zIndex = zOf(0, 1) + 1;
    book.append(stackL);
  } else stackL = null;

  ribbon = document.createElement("button");
  ribbon.className = "ribbon";
  ribbon.type = "button";
  ribbon.setAttribute("aria-label", "Ribbon: back to Contents");
  ribbon.addEventListener("click", (e) => {
    e.stopPropagation();
    goPage(CONTENTS);
  });
  book.append(ribbon);

  k = clamp(pageToK(keep), 0, maxK());
  leaves.forEach((L, i) => (L.p = i < k ? 1 : 0));
  leaves.forEach((_, i) => renderLeaf(i));
  renderRegister();
  chrome();
}

function div(cls) {
  const d = document.createElement("div");
  d.className = cls;
  return d;
}

/* ---------------- rendering ---------------- */

const zOf = (i, p) => (p < 0.5 ? 2000 - 2 * i : 2000 + 2 * i);

function renderLeaf(i) {
  const L = leaves[i];
  const p = L.p;
  L.el.style.transform = p <= 0 ? "" : `rotateY(${(-180 * p).toFixed(3)}deg)`;
  const z = zOf(i, p);
  L.el.style.zIndex = z;
  L.cast.style.zIndex = z - 1;
  L.el.style.visibility = mode === "single" && p >= 1 ? "hidden" : "";
  L.el.style.willChange = p > 0 && p < 1 ? "transform" : "";
  L.frontShade.style.opacity = p <= 0 ? 0 : (Math.min(1, 2 * p) * 0.9).toFixed(3);
  L.backShade.style.opacity = p >= 1 ? 0 : (Math.min(1, 2 * (1 - p)) * 0.8).toFixed(3);

  if (shadowL && (i === 0 || i === leaves.length - 1)) {
    shadowL.style.opacity = clamp(leaves[0].p * 2 - 1, 0, 1).toFixed(3);
    shadowR.style.opacity = clamp(1 - leaves[leaves.length - 1].p * 2, 0, 1).toFixed(3);
  }

  // shadow the lifting leaf casts on the page beneath it
  if (p > 0 && p < 1) {
    const th = Math.PI * p;
    const s = Math.sin(th);
    const hinge = mode === "spread" ? W : 0;
    const bookW = mode === "spread" ? 2 * W : W;
    const ox = bookW / 2;
    const x = hinge + W * Math.cos(th);
    const zz = W * s;
    const xp = ox + ((x - ox) * persp) / (persp - zz);
    const a = (0.38 * s).toFixed(3);
    const band = W * (0.05 + 0.22 * s);
    const off = bookW * 0.4; // .cast is inset -40% horizontally
    const X = xp + off;
    const g =
      p < 0.5
        ? `linear-gradient(90deg, transparent ${X - 1}px, rgba(40,26,6,${a}) ${X}px, transparent ${X + band}px)`
        : `linear-gradient(90deg, transparent ${X - band}px, rgba(40,26,6,${a}) ${X}px, transparent ${X + 1}px)`;
    L.cast.style.background = g;
    L.cast.style.display = "block";
  } else {
    L.cast.style.display = "none";
  }
}

function chrome() {
  const n = leafCount();
  // book slides so a closed book sits centered
  let shift = 0;
  if (mode === "spread") {
    if (k === 0) shift = -W / 2;
    else if (k === n) shift = W / 2;
  }
  book.style.transform = shift ? `translateX(${shift}px)` : "";

  // page-block thickness on each side
  const right = mode === "spread" ? n - k - 2 : n - k - 2;
  const left = mode === "spread" ? k - 2 : 0;
  stackR.style.display = right > 0 ? "" : "none";
  stackR.style.boxShadow = edges(right, 1);
  if (stackL) {
    stackL.style.display = left > 0 ? "" : "none";
    stackL.style.boxShadow = edges(left, -1);
  }

  const open = mode === "spread" ? k > 0 && k < n : k > 0 && k < n - 1;
  ribbon.classList.toggle("hidden", !open);

  // where-label
  const cp = currentPage();
  let label;
  if (mode === "spread" && k > 0 && k < n) {
    const a = pageLabel(2 * k - 1), b = pageLabel(2 * k);
    const num = (s) => /^[0-9ivx]+$/.test(s);
    label = num(a) && num(b) ? `pp. ${a}–${b}` : num(b) ? `p. ${b}` : num(a) ? `p. ${a}` : b || a;
  } else {
    const l = pageLabel(cp);
    label = /^[0-9ivx]+$/.test(l) ? `p. ${l}` : l;
  }
  where.textContent = label;
  btnPrev.disabled = k === 0;
  btnNext.disabled = k >= maxK();
}

function edges(n, dir) {
  if (n <= 0) return "none";
  const layers = Math.min(n, 9);
  const step = 0.75;
  const out = [];
  for (let j = 1; j <= layers; j++) {
    const c = j % 2 ? "#d9ceb1" : "#ece3cd";
    out.push(`${(dir * j * step).toFixed(2)}px ${(j * step).toFixed(2)}px 0 ${c}`);
  }
  out.push(`${dir * (layers * step + 1)}px ${layers * step + 1.5}px 2px rgba(40,30,10,.25)`);
  return out.join(",");
}

/* ---------------- turning ---------------- */

function tween(i, to, dur, delay = 0) {
  const L = leaves[i];
  L.moving = true;
  return new Promise((res) => {
    const from = L.p;
    let t0 = null;
    const step = (t) => {
      if (t0 === null) t0 = t + delay;
      const u = clamp((t - t0) / dur, 0, 1);
      L.p = from + (to - from) * easeInOut(u);
      renderLeaf(i);
      if (u < 1) requestAnimationFrame(step);
      else {
        L.p = to;
        L.moving = false;
        renderLeaf(i);
        res();
      }
    };
    requestAnimationFrame(step);
  });
}

async function goK(tk) {
  tk = clamp(tk, 0, maxK());
  if (busy) {
    queued = tk;
    return;
  }
  if (tk === k) return;
  busy = true;
  stopPeek();
  dismissHint();
  if (reduced()) {
    crossfade(() => {
      k = tk;
      leaves.forEach((L, i) => {
        L.p = i < k ? 1 : 0;
        renderLeaf(i);
      });
      chrome();
    });
    await new Promise((r) => setTimeout(r, 120));
  } else {
    const dist = Math.abs(tk - k);
    const dur = dist === 1 ? 1250 : 900;
    const stagger = dist === 1 ? 0 : Math.min(170, 1100 / dist);
    const jobs = [];
    if (tk > k) for (let i = k, j = 0; i < tk; i++, j++) jobs.push(tween(i, 1, dur, j * stagger));
    else for (let i = k - 1, j = 0; i >= tk; i--, j++) jobs.push(tween(i, 0, dur, j * stagger));
    k = tk;
    chrome();
    await Promise.all(jobs);
  }
  busy = false;
  if (queued !== null) {
    const q = queued;
    queued = null;
    goK(q);
  }
}
const goPage = (i) => goK(pageToK(i));
const next = () => goK((queued ?? k) + 1);
const prev = () => goK((queued ?? k) - 1);

function crossfade(apply) {
  const ghost = book.cloneNode(true);
  ghost.removeAttribute("id");
  ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  ghost.classList.add("ghost");
  ghost.setAttribute("aria-hidden", "true");
  stage.append(ghost);
  apply();
  requestAnimationFrame(() => {
    ghost.style.opacity = "0";
    setTimeout(() => ghost.remove(), 320);
  });
}

/* ---------------- peek (desktop corner hover) ---------------- */

let peek = null; // { i, base, target }
let peekRaf = 0;
function setPeek(i, base, target) {
  if (busy || drag) return;
  if (peek && peek.i !== i) {
    leaves[peek.i].p = peek.base;
    renderLeaf(peek.i);
  }
  peek = { i, base, target };
  if (!peekRaf) peekRaf = requestAnimationFrame(peekStep);
}
function releasePeek() {
  if (peek) peek.target = peek.base;
}
function stopPeek() {
  if (peek) {
    leaves[peek.i].p = peek.base;
    renderLeaf(peek.i);
  }
  peek = null;
  cancelAnimationFrame(peekRaf);
  peekRaf = 0;
}
function peekStep() {
  peekRaf = 0;
  if (!peek) return;
  const L = leaves[peek.i];
  L.p += (peek.target - L.p) * 0.16;
  if (Math.abs(peek.target - L.p) < 0.001) {
    L.p = peek.target;
    renderLeaf(peek.i);
    if (peek.target === peek.base) peek = null;
    return;
  }
  renderLeaf(peek.i);
  peekRaf = requestAnimationFrame(peekStep);
}

/* ---------------- pointer: drag / swipe / tap ---------------- */

let drag = null;
let swallowClick = false;

function bookX(e) {
  const r = book.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top, r };
}

function zoneAt(e) {
  // which side of the spread, and whether we're in an outer corner
  const { x, y } = bookX(e);
  if (mode !== "spread") return { side: "page", corner: false, x, y };
  const side = x >= W ? "right" : "left";
  const cx = side === "right" ? 2 * W - x : x;
  const corner = cx >= -8 && cx < W * 0.16 && y > H * 0.78 && y < H + 10;
  const edge = cx >= -8 && cx < W * 0.13;
  return { side, corner, edge, x, y };
}

function onDown(e) {
  if (e.button > 0 || busy) return;
  if (e.target.closest("input, textarea, select, .ribbon")) return;
  const z = zoneAt(e);
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, side: z.side, started: false, last: [] };
}

function onMove(e) {
  if (!drag) {
    if (e.pointerType === "mouse" && mode === "spread" && !busy && !reduced()) hover(e);
    return;
  }
  if (e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x0;
  const dy = e.clientY - drag.y0;
  if (!drag.started) {
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
    let forward = dx < 0;
    if (mode === "spread") {
      if (drag.side === "right" && !forward) return cancelDrag();
      if (drag.side === "left" && forward) return cancelDrag();
    }
    if (forward && k >= maxK()) return cancelDrag();
    if (!forward && k <= 0) return cancelDrag();
    const i = forward ? k : k - 1;
    if (peek && peek.i !== i) stopPeek();
    peek = null;
    drag.started = true;
    drag.forward = forward;
    drag.i = i;
    drag.p0 = leaves[i].p;
    const { x } = bookX(e);
    drag.rel0 = (x - W) / W; // spread: position relative to spine
    try { book.setPointerCapture(e.pointerId); } catch {}
    book.classList.add("grabbing");
    dismissHint();
  }
  drag.last.push([e.clientX, performance.now()]);
  if (drag.last.length > 6) drag.last.shift();
  if (reduced()) return; // swipe only: no page follows the finger
  const L = leaves[drag.i];
  let p;
  if (mode === "spread") {
    const { x } = bookX(e);
    const rel = (x - W) / W;
    const edge = drag.forward ? rel - drag.rel0 + 1 : rel - drag.rel0 - 1;
    p = Math.acos(clamp(edge, -1, 1)) / Math.PI;
    if (drag.forward) p = Math.max(p, drag.p0 * (1 - Math.min(1, Math.abs(dx) / 40)));
  } else {
    p = drag.forward ? clamp(-dx / (W * 0.85), 0, 1) : 1 - clamp(dx / (W * 0.85), 0, 1);
  }
  L.p = p;
  renderLeaf(drag.i);
}

function cancelDrag() {
  drag = null;
}

function onUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  book.classList.remove("grabbing");
  if (!d.started) return; // a tap: handled by click
  swallowClick = true;
  setTimeout(() => (swallowClick = false), 50);
  // velocity in px/ms (negative = leftward)
  let v = 0;
  if (d.last.length > 1) {
    const [a, b] = [d.last[0], d.last[d.last.length - 1]];
    v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]);
  }
  if (reduced()) {
    const dx = e.clientX - d.x0;
    if (Math.abs(dx) > 40) d.forward ? next() : prev();
    return;
  }
  const L = leaves[d.i];
  const commit = d.forward ? L.p > 0.45 || (v < -0.35 && L.p > 0.04) : L.p < 0.55 || (v > 0.35 && L.p < 0.96);
  const to = d.forward ? (commit ? 1 : 0) : commit ? 0 : 1;
  const remaining = Math.abs(to - L.p);
  busy = true;
  if (commit) {
    k += d.forward ? 1 : -1;
    chrome();
  }
  tween(d.i, to, 260 + 900 * remaining).then(() => {
    busy = false;
    if (queued !== null) {
      const q = queued;
      queued = null;
      goK(q);
    }
  });
}

function hover(e) {
  const z = zoneAt(e);
  const n = leafCount();
  const inBook = z.x >= 0 && z.x <= 2 * W && z.y >= 0 && z.y <= H;
  const canR = inBook && z.side === "right" && k < n && (z.corner || z.edge);
  const canL = inBook && z.side === "left" && k > 0 && (z.corner || z.edge);
  book.classList.toggle("can-grab-r", canR);
  book.classList.toggle("can-grab-l", canL);
  if (canR && z.corner) setPeek(k, 0, 0.07);
  else if (canL && z.corner) setPeek(k - 1, 1, 0.93);
  else releasePeek();
}

function onClick(e) {
  if (swallowClick) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  const t = e.target;
  const jump = t.closest("[data-p]");
  if (jump && !jump.classList.contains("page")) {
    e.preventDefault();
    goPage(+jump.dataset.p);
    return;
  }
  const ref = t.closest(".fn-ref");
  if (ref) {
    e.preventDefault();
    const pg = ref.closest(".page");
    flash(pg.querySelector("#" + CSS.escape(ref.dataset.fn)));
    return;
  }
  const back = t.closest(".fn-back");
  if (back) {
    e.preventDefault();
    const pg = back.closest(".page");
    flash(pg.querySelector(`.fn-ref[data-fn="${back.dataset.back}"]`));
    return;
  }
  const mark = t.closest(".sn-mark");
  if (mark) {
    mark.parentElement.classList.toggle("open");
    return;
  }
  const link = t.closest("a.more, a.post, .editions a");
  if (link) {
    e.preventDefault();
    const name =
      link.classList.contains("more") ? link.closest(".entry").querySelector("h3").firstChild.textContent : link.textContent.replace(/[*†]/g, "");
    toast(`“${name.trim()}” would open as its own page. This sketch is the home page only.`);
    return;
  }
  if (t.closest("button, a, input, label, form, .copy-slot")) return;
  // tap zones: outer edges turn the page; the cover opens the book
  const z = zoneAt(e);
  const page = t.closest(".page");
  if (page && (+page.dataset.p === 0)) return next();
  if (page && +page.dataset.p === M - 1) return prev();
  if (mode === "spread") {
    if (z.edge || z.corner) z.side === "right" ? next() : prev();
  } else {
    if (z.x > W * 0.78) next();
    else if (z.x < W * 0.14) prev();
  }
}

function flash(el) {
  if (!el) return;
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1300);
}

let toastEl, toastTimer;
function toast(msg) {
  if (!toastEl) {
    toastEl = div("toast");
    toastEl.setAttribute("role", "status");
    document.body.append(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2800);
}

function dismissHint() {
  hint.classList.add("gone");
}

/* ---------------- guestbook ---------------- */

const GB_KEY = "r1-17-guestbook";
const loadGB = () => {
  try {
    return JSON.parse(localStorage.getItem(GB_KEY)) || [];
  } catch {
    return [];
  }
};
function renderRegister() {
  const entries = loadGB().slice(-11);
  document.querySelectorAll(".register").forEach((ol) => {
    ol.innerHTML = "";
    for (let j = 0; j < 12; j++) {
      const li = document.createElement("li");
      const en = entries[j];
      if (en) {
        const who = document.createElement("span");
        who.className = "who";
        who.textContent = en.name;
        const line = document.createElement("span");
        line.className = "line";
        line.textContent = en.line || "";
        const when = document.createElement("span");
        when.className = "when";
        when.textContent = en.date;
        li.append(who, line, when);
      } else if (j === entries.length) {
        li.innerHTML = `<span class="empty">your name here (sign on p. 7)</span>`;
      }
      ol.append(li);
    }
  });
}
document.addEventListener("submit", (e) => {
  const form = e.target.closest(".sign");
  if (!form) return;
  e.preventDefault();
  const fd = new FormData(form);
  const name = String(fd.get("name") || "").trim();
  if (!name) return;
  const list = loadGB();
  list.push({
    name,
    line: String(fd.get("line") || "").trim(),
    date: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
  });
  try {
    localStorage.setItem(GB_KEY, JSON.stringify(list));
  } catch {}
  form.reset();
  renderRegister();
  const ok = form.querySelector(".sign-ok");
  ok.innerHTML = `Signed. See the <a href="#" class="xref" data-p="13">register, p. 8</a>.`;
});

/* ---------------- wiring ---------------- */

function startPage() {
  const m = location.hash.match(/^#page-(\d+)$/);
  return m ? clamp(+m[1], 0, M - 1) : 0;
}

book.addEventListener("pointerdown", onDown);
addEventListener("pointermove", onMove);
addEventListener("pointerup", onUp);
addEventListener("pointercancel", (e) => {
  if (drag && drag.started) onUp(e);
  drag = null;
});
book.addEventListener("click", onClick);
book.addEventListener("pointerleave", () => {
  if (!drag) releasePeek();
  book.classList.remove("can-grab-r", "can-grab-l");
});
btnNext.addEventListener("click", next);
btnPrev.addEventListener("click", prev);
document.getElementById("toc").addEventListener("click", () => goPage(CONTENTS));

addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("input, textarea")) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") (e.preventDefault(), next());
  else if (e.key === "ArrowLeft" || e.key === "PageUp") (e.preventDefault(), prev());
  else if (e.key === "Home") goK(0);
  else if (e.key === "End") goK(maxK());
});

let resizeT;
addEventListener("resize", () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    if (busy || drag) return;
    const want = innerWidth < 760 ? "single" : "spread";
    if (want !== mode) build();
    else {
      size();
      leaves.forEach((_, i) => renderLeaf(i));
      chrome();
    }
  }, 120);
});

build();
// the shift transition shouldn't play on first paint
book.style.transition = "none";
requestAnimationFrame(() => requestAnimationFrame(() => (book.style.transition = "")));

// hooks for automated checks
window.__book = { goPage, next, prev, get k() { return k; }, get mode() { return mode; } };
