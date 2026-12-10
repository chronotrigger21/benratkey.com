// r1-16 The manual: builds a staple-bound booklet from the page sources and flips its leaves.
// Desktop: two-page spreads (each leaf has a front and back). Phone: one page per leaf.

const $ = (s, r = document) => r.querySelector(s);
const stage = $("#stage"), scaler = $("#scaler"), shift = $("#shift"), book = $("#book");
const prevBtn = $("#prev"), nextBtn = $("#next"), tocBtn = $("#tocBtn"), tocMenu = $("#tocMenu");
const pageLabel = $("#pageLabel"), hint = $("#hint");

/* ---------- sample strategy chart (hard totals, from the Hard 17 app's chart) ---------- */
const HARD = {
  17: "SSSSSSSSSR",
  16: "SSSSSHHRRR",
  15: "SSSSSHHHRR",
  14: "SSSSSHHHHH",
  13: "SSSSSHHHHH",
  12: "HHSSSHHHHH",
  11: "DDDDDDDDDD",
  10: "DDDDDDDDHH",
  9:  "HDDDDHHHHH",
};
$("#chartBody").innerHTML = Object.keys(HARD).sort((a, b) => b - a).map(
  (t) => `<tr><th>${t}</th>${[...HARD[t]].map((c) => `<td class="${c}">${c}</td>`).join("")}</tr>`
).join("");

/* ---------- page sources: detach so SVG pattern ids resolve in the booklet copies ---------- */
const src = $("#pages");
const PAGES = [...src.children];
src.remove();
const N = PAGES.length; // 12: cover .. back cover

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const FLIP_MS = 950, STAGGER = 110;

let mode = null, leaves = [], L = 0, f = 0, pendingTimers = [];

function pickMode() {
  return innerWidth >= 760 && innerWidth / innerHeight > 0.95 ? "desk" : "phone";
}
function dims() {
  return mode === "desk" ? { pw: 440, ph: 620 } : { pw: 360, ph: 680 };
}

function makeFace(i, side) {
  const face = document.createElement("div");
  face.className = `face ${side}`;
  if (i == null) return face; // blank reverse of a phone page
  const pg = PAGES[i];
  const isCover = pg.classList.contains("cover");
  if (isCover) face.classList.add("cover-face");
  const inner = document.createElement("div");
  inner.className = "pg-in " + pg.className.replace("pg", "").trim();
  inner.innerHTML = pg.innerHTML;
  face.append(inner);
  if (!isCover) {
    const rh = document.createElement("div");
    rh.className = "runhead";
    rh.innerHTML = `<span>Hard 17<em> &middot; Instruction Booklet</em></span><b>${pg.dataset.title}</b>`;
    const fo = document.createElement("div");
    fo.className = "folio";
    fo.textContent = i;
    face.append(rh, fo);
  }
  return face;
}

function build(keepPage) {
  pendingTimers.forEach(clearTimeout);
  pendingTimers = [];
  mode = pickMode();
  document.body.classList.toggle("mode-phone", mode === "phone");
  document.body.classList.toggle("mode-desk", mode === "desk");
  const { pw, ph } = dims();
  stage.style.setProperty("--pw", pw);
  stage.style.setProperty("--ph", ph);
  stage.style.setProperty("--bw", mode === "desk" ? pw * 2 : pw);

  book.innerHTML = "";
  book.insertAdjacentHTML("beforeend", `<div class="stack l"></div><div class="stack r"></div>`);
  leaves = [];
  L = mode === "desk" ? N / 2 : N;
  for (let i = 0; i < L; i++) {
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    if (mode === "desk") leaf.append(makeFace(2 * i, "front"), makeFace(2 * i + 1, "back"));
    else leaf.append(makeFace(i, "front"), makeFace(null, "back"));
    book.append(leaf);
    leaves.push(leaf);
  }
  book.insertAdjacentHTML("beforeend", `<div class="staples"><span class="staple s1"></span><span class="staple s2"></span></div>`);
  f = pageToF(keepPage);
  render(true);
  fit();
}

function pageToF(p) {
  return mode === "desk" ? Math.ceil(p / 2) : Math.min(p, N - 1);
}
function visiblePages() {
  if (mode === "phone") return [f];
  if (f === 0) return [0];
  if (f === L) return [N - 1];
  return [2 * f - 1, 2 * f];
}
function maxF() { return mode === "desk" ? L : L - 1; }

function fit() {
  const r = stage.getBoundingClientRect();
  const { pw, ph } = dims();
  const bw = mode === "desk" ? pw * 2 : pw;
  const s = mode === "desk"
    ? Math.min((r.width - 40) / bw, (r.height - 20) / ph)
    : Math.min((r.width - 18) / bw, (r.height - 10) / ph);
  stage.style.setProperty("--s", Math.max(0.3, s).toFixed(4));
}

function stackShadow(n, dir) {
  const layers = Math.min(n, 7);
  const out = [];
  for (let k = 1; k <= layers; k++) {
    const x = (dir * k * 1.3).toFixed(1), y = (k * 1.1).toFixed(1);
    out.push(`${x}px ${y}px 0 ${k % 2 ? "#e3ddd0" : "#cfc8b9"}`);
  }
  out.push(`${dir * 4}px 18px 30px rgba(43,42,46,.28)`);
  return out.join(",");
}

/* Set every leaf's resting state (no animation). */
function render(instant) {
  leaves.forEach((leaf, i) => {
    const flipped = i < f;
    leaf.classList.toggle("flipped", flipped);
    leaf.classList.toggle("gone", mode === "phone" && flipped);
    leaf.classList.remove("turning");
    leaf.style.zIndex = flipped ? i + 1 : L - i + 1;
  });
  updateChrome();
  if (instant) shift.style.transition = "none";
  applyShift();
  if (instant) requestAnimationFrame(() => (shift.style.transition = ""));
}

function applyShift() {
  const { pw } = dims();
  let x = 0;
  if (mode === "desk") x = f === 0 ? -pw / 2 : f === L ? pw / 2 : 0;
  shift.style.transform = `translateX(${x}px)`;
  book.classList.toggle("at-start", f === 0);
  book.classList.toggle("at-end", f === L && mode === "desk");
  const r = $(".stack.r", book), l = $(".stack.l", book);
  const right = mode === "desk" ? L - f : L - f;
  const left = f;
  r.style.boxShadow = stackShadow(right, 1);
  r.style.opacity = right > 0 ? 1 : 0;
  r.style.background = "var(--paper-2)";
  l.style.boxShadow = stackShadow(left, -1);
  l.style.opacity = left > 0 ? 1 : 0;
  l.style.background = "var(--paper-2)";
}

function updateChrome() {
  const vis = visiblePages();
  const t = (i) => PAGES[i].dataset.title;
  if (vis.length === 1) pageLabel.textContent = vis[0] === 0 || vis[0] === N - 1 ? t(vis[0]) : `p. ${vis[0]} · ${t(vis[0])}`;
  else pageLabel.textContent = `pp. ${vis[0]}–${vis[1]}`;
  prevBtn.disabled = f === 0;
  nextBtn.disabled = f >= maxF();
  [...tocMenu.children].forEach((b) => b.classList.toggle("cur", vis.includes(+b.dataset.goto)));
}

/* Crossfade for reduced motion: snapshot the booklet, change underneath, fade the snapshot. */
function crossfade(change) {
  const ghost = scaler.cloneNode(true);
  ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  ghost.removeAttribute("id");
  ghost.classList.add("ghost");
  stage.append(ghost);
  change();
  requestAnimationFrame(() => requestAnimationFrame(() => (ghost.style.opacity = "0")));
  setTimeout(() => ghost.remove(), 450);
}

function go(nf) {
  nf = Math.max(0, Math.min(maxF(), nf));
  if (nf === f) return;
  hint.classList.add("hide");
  closeMenu();
  if (reduced.matches) {
    crossfade(() => { f = nf; render(true); });
    return;
  }
  // finish any in-flight flips instantly before starting new ones
  if (pendingTimers.length) { pendingTimers.forEach(clearTimeout); pendingTimers = []; }
  const old = f;
  const dir = nf > old ? 1 : -1;
  const moving = [];
  if (dir > 0) for (let i = old; i < nf; i++) moving.push(i);
  else for (let i = old - 1; i >= nf; i--) moving.push(i);
  f = nf;
  updateChrome();
  applyShift();
  const stagger = moving.length > 4 ? 70 : STAGGER;
  moving.forEach((i, k) => {
    const leaf = leaves[i];
    pendingTimers.push(setTimeout(() => {
      leaf.style.zIndex = 500 + k;
      leaf.classList.remove("gone");
      leaf.classList.add("turning");
      // force style flush so un-hiding takes effect before the transform changes
      void leaf.offsetWidth;
      leaf.classList.toggle("flipped", dir > 0);
      pendingTimers.push(setTimeout(() => leaf.classList.remove("turning"), FLIP_MS * 0.5));
    }, k * stagger));
  });
  const total = (moving.length - 1) * stagger + FLIP_MS + 40;
  pendingTimers.push(setTimeout(() => { pendingTimers = []; render(false); }, total));
}

const next = () => go(f + 1);
const prev = () => go(f - 1);
const gotoPage = (p) => go(pageToF(p));

/* ---------- contents menu ---------- */
tocMenu.innerHTML = PAGES.map((p, i) =>
  `<button data-goto="${i}"><span>${p.dataset.title}</span><b>${i === 0 ? "" : i === N - 1 ? "" : i}</b></button>`
).join("");
function closeMenu() { tocMenu.hidden = true; tocBtn.setAttribute("aria-expanded", "false"); }
tocBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = tocMenu.hidden;
  tocMenu.hidden = !open;
  tocBtn.setAttribute("aria-expanded", String(open));
});
tocMenu.addEventListener("click", (e) => {
  const b = e.target.closest("[data-goto]");
  if (b) gotoPage(+b.dataset.goto);
});
document.addEventListener("click", (e) => { if (!e.target.closest(".hud")) closeMenu(); });

prevBtn.addEventListener("click", prev);
nextBtn.addEventListener("click", next);

/* ---------- taps and swipes on the booklet ---------- */
let down = null;
stage.addEventListener("pointerdown", (e) => {
  down = { x: e.clientX, y: e.clientY, t: performance.now(), target: e.target };
});
stage.addEventListener("pointerup", (e) => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  const target = down.target;
  down = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
  if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
  const g = target.closest("[data-goto]");
  if (g) { gotoPage(+g.dataset.goto); return; }
  if (target.closest("a, button")) return;
  if (!target.closest(".leaf")) return;
  const r = stage.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  if (mode === "desk") x < 0.5 ? prev() : next();
  else x < 0.3 ? prev() : next();
});
stage.addEventListener("pointercancel", () => (down = null));

addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) { e.preventDefault(); next(); }
  else if (e.key === "ArrowLeft" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) { e.preventDefault(); prev(); }
  else if (e.key === "Home") go(0);
  else if (e.key === "End") go(maxF());
  else if (e.key === "Escape") closeMenu();
});

/* ---------- placeholder links visibly respond ---------- */
const toast = document.createElement("div");
toast.className = "toast";
document.body.append(toast);
let toastT;
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href="#"]');
  if (!a) return;
  e.preventDefault();
  const label = a.textContent.replace(/\s+/g, " ").replace(/[▶↗←]/g, "").trim();
  toast.textContent = `${label}: placeholder link`;
  toast.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => toast.classList.remove("show"), 1800);
});

/* ---------- resize: refit, rebuild if the layout mode changes ---------- */
addEventListener("resize", () => {
  if (pickMode() !== mode) build(visiblePages()[0]);
  else fit();
});

build(0);

/* ======================================================================
   r2-06 bridge: the booklet runs in an iframe over the world (js/pages/manual.js hosts it).
   ×, "← Projects", Escape and the Contact/Guestbook links ask the host to route; the host
   owns the URL, so the back button and these buttons always agree.
   Opened on its own (no host), the links just navigate to the world.
   ====================================================================== */
const hosted = window.parent !== window;
const toHost = (action, path) => window.parent.postMessage({ type: "r2-06", action, path }, location.origin);
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-host]");
  if (!a) return;
  if (!hosted) { if (a.dataset.host === "close") location.href = "../../#/projects"; return; }
  e.preventDefault();
  toHost(a.dataset.host, a.dataset.path);
});
// capture phase: runs before the booklet's own handler, so Escape closes the contents menu first
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && tocMenu.hidden && hosted) { e.preventDefault(); toHost("close"); }
}, true);
addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.data?.type !== "r2-06") return;
  if (e.data.action === "reset") { // back to the cover, no animation, before the next opening
    pendingTimers.forEach(clearTimeout); pendingTimers = [];
    closeMenu(); hint.classList.remove("hide");
    f = 0; render(true);
  }
});
