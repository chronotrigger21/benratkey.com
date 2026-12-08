import { PLATES, KEY_RECTS } from "./data.js";
import { plateRelief, plateSea, plateTown, keyMap, gridRef } from "./maps.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");
const phoneMQ = matchMedia("(max-width: 760px)");
const ROMAN_PAGES = ["ii", "iii"];

const block = $("#block"), book = $("#book"), tabs = $("#tabs");
const builders = { 1: plateRelief, 2: plateSea, 3: plateTown };

// ---------- build spreads
const keyArt = keyMap(KEY_RECTS);
const rectSvg = (n, cls = "") => {
  const [x, y, w, h] = KEY_RECTS[n];
  return `<g class="kr ${cls}" data-goto="${n}" tabindex="0" role="link" aria-label="Plate ${PLATES[n - 1].numeral}">
    <rect x="${x}" y="${y}" width="${w}" height="${h}"/>
    <text x="${x + (n === 3 ? w + 6 : 8)}" y="${y + (n === 3 ? h - 4 : 22)}" ${n === 3 ? "" : ""}>${PLATES[n - 1].numeral}</text></g>`;
};

function allPlaces() {
  return PLATES.flatMap((p) => p.places.map((pl) => ({ p, pl })))
    .sort((a, b) => a.pl.name.localeCompare(b.pl.name, "en", { sensitivity: "base" }))
    .map(({ p, pl }) => `<li><button class="gi" data-plate="${p.n}" data-id="${pl.id}"><span class="gi-n">${pl.name.replace("\n", " ")}</span><span class="gi-r">${p.numeral} · ${pl.grid}</span></button></li>`).join("");
}

function contentsSpread() {
  const toc = PLATES.map((p) => `
    <li><button class="toc-row" data-goto="${p.n}">
      <svg class="toc-thumb" viewBox="0 0 600 420" aria-hidden="true"><use href="#keymap-art"/>
        ${PLATES.map((q) => { const [x, y, w, h] = KEY_RECTS[q.n]; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${q.n === p.n ? "th-on" : "th-off"}"/>`; }).join("")}
      </svg>
      <span class="toc-main"><span class="toc-t"><b>Plate ${p.numeral}</b> · ${p.title}</span>
        <span class="toc-d">${p.treatment} · ${p.places.length} places · ${p.places.map((x) => x.name.replace("\n", " ")).slice(0, 4).join(", ")}…</span></span>
      <span class="dots"></span><span class="toc-p">${p.pages[0]}</span>
    </button></li>`).join("");
  return `<section class="spread" data-i="0" aria-label="Contents">
    <div class="page left title-page">
      <div class="tp-top">Plates I – III · with gazetteers</div>
      <h1>The Ratkey<br>Atlas</h1>
      <div class="copy-slot tp-slot">One line: what this atlas is</div>
      <figure class="keymap">
        <svg viewBox="0 0 600 420" class="keymap-svg">${keyArt}
          <text class="km-label" x="120" y="216">THE PROJECTS</text>
          <text class="km-label sea" x="455" y="380">WHAT HATH GOD WROUGHT</text>
          <text class="km-label sm" x="292" y="345">THE TOWN</text>
          ${[1, 2, 3].map((n) => rectSvg(n)).join("")}
        </svg>
        <figcaption>Key map, showing the extent of each plate. Tap one to turn to it.</figcaption>
      </figure>
      <div class="copy-slot toc-slot">Optional: a note to the reader</div>
      <div class="tp-imprint">benratkey.com · First edition · MMXXVI</div>
      <div class="folio">${ROMAN_PAGES[0]}</div>
    </div>
    <div class="page right toc-page">
      <div class="runhead"><span>The Ratkey Atlas</span><span>Contents</span></div>
      <h2 class="toc-h">Contents</h2>
      <ol class="toc">
        <li><button class="toc-row plain" data-goto="0" data-km="1"><span class="toc-main"><span class="toc-t">Key map</span></span><span class="dots"></span><span class="toc-p">ii</span></button></li>
        ${toc}
      </ol>
      <div class="gindex">
        <div class="gi-h"><span>General index of places</span><span>Plate · grid</span></div>
        <ol>${allPlaces()}</ol>
      </div>
      <div class="folio">${ROMAN_PAGES[1]}</div>
    </div>
  </section>`;
}

function plateSpread(p) {
  const svg = builders[p.n](p); // also fills in computed positions (town plan)
  const entries = [...p.places].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })).map((pl) => {
    const g = gridRef(pl.x, pl.y);
    pl.grid = g.ref;
    const meta = [pl.feature, pl.date].filter(Boolean).join(" · ");
    return `<li><button class="gz" data-id="${pl.id}"><span class="gz-name">${pl.name.replace("\n", " ")}<small>${meta}</small></span><span class="dots"></span><span class="gz-ref">${g.ref}</span></button></li>`;
  }).join("");
  const others = PLATES.filter((q) => q.n !== p.n).map((q) => `<button data-goto="${q.n}">Plate ${q.numeral} · ${q.title}</button>`).join("");
  return `<section class="spread" data-i="${p.n}" style="--accent:${p.color}" aria-label="Plate ${p.numeral}">
    <div class="page left map-page">
      <div class="mapwrap">${svg}
        <div class="pop" hidden><button class="pop-x" aria-label="Close">×</button>
          <div class="pop-name"></div><div class="pop-meta"></div><div class="pop-slot"></div>
          <button class="pop-go">Open →</button></div>
      </div>
      <div class="folio">${p.pages[0]}</div>
    </div>
    <div class="page right gz-page">
      <div class="runhead"><span>Plate ${p.numeral} · ${p.title}</span><span>Gazetteer</span></div>
      <div class="gz-head"><div class="gz-num">Plate ${p.numeral}</div><h2>${p.title}</h2><div class="gz-treat">${p.treatment}</div></div>
      <div class="copy-slot gz-slot">Two lines: an introductory note to this plate</div>
      <div class="gz-cols"><span>Gazetteer</span><span>Grid</span></div>
      <ol class="gz-list">${entries}</ol>
      ${p.streets ? `<div class="gz-cols gz-st-h"><span>Streets and open spaces</span><span>Grid</span></div><ol class="gz-streets">${p.streets.map(([n, r]) => `<li><span>${n}</span><span>${r}</span></li>`).join("")}</ol>` : ""}
      <div class="gz-adj"><span>Adjoining plates</span>${others}<button data-goto="0">Contents</button></div>
      <div class="folio">${p.pages[1]}</div>
    </div>
  </section>`;
}

const plateHTML = PLATES.map(plateSpread).join("");
block.innerHTML = contentsSpread() + plateHTML;
const spreads = $$(".spread", block);
const N = spreads.length;

// fore-edge tabs
tabs.innerHTML = [`<button data-goto="0" style="--tab:#40513a"><b>C</b><span>Contents</span></button>`]
  .concat(PLATES.map((p) => `<button data-goto="${p.n}" style="--tab:${p.color}"><b>${p.numeral}</b><span>${p.tab}</span></button>`)).join("");

// ---------- navigation
let cur = -1, finishTurn = null;
const isPhone = () => phoneMQ.matches;
const reduced = () => reducedMQ.matches;

function go(i, dir) {
  if (i < 0 || i >= N || i === cur) return;
  if (finishTurn) finishTurn();
  clearSel();
  const out = cur >= 0 ? spreads[cur] : null, inn = spreads[i];
  dir = dir ?? (i > cur ? 1 : -1);
  inn.classList.add("active");
  if (out && !isPhone() && !reduced()) {
    out.classList.add("leaving");
    inn.classList.add("arriving");
    const leaf = document.createElement("div");
    leaf.className = "leaf " + (dir > 0 ? "fwd" : "back");
    block.appendChild(leaf);
    const t = setTimeout(() => finishTurn && finishTurn(), 820);
    finishTurn = () => {
      clearTimeout(t);
      out.classList.remove("active", "leaving");
      inn.classList.remove("arriving");
      leaf.remove();
      finishTurn = null;
    };
  } else {
    if (out) out.classList.remove("active");
    if (out) { inn.classList.remove("fadein"); void inn.offsetWidth; inn.classList.add("fadein"); }
  }
  cur = i;
  $$("button", tabs).forEach((b) => b.classList.toggle("on", +b.dataset.goto === i));
  history.replaceState(null, "", i ? `#plate-${i}` : "#contents");
  if (isPhone() && out) window.scrollTo({ top: 0, behavior: "auto" });
  updateBar();
}

function fromHash() {
  const m = location.hash.match(/plate-(\d)/);
  return m ? Math.min(N - 1, +m[1]) : 0;
}

document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-goto]");
  if (g) {
    if (g.dataset.km && isPhone()) { spreads[0].querySelector(".title-page").scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); return; }
    go(+g.dataset.goto);
    return;
  }
  const place = e.target.closest(".place");
  if (place) { select(cur, place.dataset.id); return; }
  const gi = e.target.closest(".gi");
  if (gi) { go(+gi.dataset.plate); select(+gi.dataset.plate, gi.dataset.id); return; }
  const gz = e.target.closest(".gz");
  if (gz) { select(cur, gz.dataset.id, { scroll: true }); return; }
  if (e.target.closest(".pop-x")) { clearSel(); return; }
  const goBtn = e.target.closest(".pop-go");
  if (goBtn) { toast(`Placeholder: would open ${goBtn.dataset.href}`); return; }
  if (e.target.closest(".plate-svg") && !e.target.closest(".pop")) clearSel();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "PageDown") go(cur + 1, 1);
  else if (e.key === "ArrowLeft" || e.key === "PageUp") go(cur - 1, -1);
  else if (e.key === "Home") go(0);
  else if (e.key === "Escape") clearSel();
  else if (e.key === "Enter" || e.key === " ") {
    const a = document.activeElement;
    if (a?.classList?.contains("place")) { e.preventDefault(); select(cur, a.dataset.id); }
    else if (a?.matches?.("g[data-goto]")) { e.preventDefault(); go(+a.dataset.goto); }
  }
});

// swipe between plates
let sw = null;
book.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") sw = { x: e.clientX, y: e.clientY, t: performance.now() }; });
book.addEventListener("pointerup", (e) => {
  if (!sw) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && performance.now() - sw.t < 800) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  sw = null;
});
book.addEventListener("pointercancel", () => (sw = null));

// ---------- selection
function placeOf(pn, id) { return PLATES[pn - 1].places.find((p) => p.id === id); }

function clearSel() {
  $$(".place.sel, .gz.sel, .gl.on, .cellhl.on").forEach((el) => el.classList.remove("sel", "on"));
  $$(".pop").forEach((p) => (p.hidden = true));
}

function select(pn, id, opts = {}) {
  if (pn < 1) return;
  clearSel();
  const sp = spreads[pn], p = placeOf(pn, id);
  const svg = $(".plate-svg", sp);
  const g = svg.querySelector(`.place[data-id="${id}"]`);
  g.classList.add("sel");
  svg.appendChild(g); // bring to front
  const gr = gridRef(p.x, p.y);
  const hl = $(".cellhl", svg);
  hl.setAttribute("x", 30 + gr.ci * 90); hl.setAttribute("y", 30 + gr.ri * 90);
  hl.classList.add("on");
  $$(`.gl[data-col="${gr.col}"], .gl[data-row="${gr.row}"]`, svg).forEach((el) => el.classList.add("on"));
  const entry = $(`.gz[data-id="${id}"]`, sp);
  entry.classList.add("sel");
  showPop(sp, p, gr.ref);
  if (opts.scroll && isPhone()) $(".mapwrap", sp).scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
}

function showPop(sp, p, ref) {
  const pop = $(".pop", sp), wrap = $(".mapwrap", sp), plate = PLATES[sp.dataset.i - 1];
  $(".pop-name", pop).textContent = p.name.replace("\n", " ");
  $(".pop-meta", pop).textContent = [p.feature, p.date, `grid ${ref}`].filter(Boolean).join(" · ");
  $(".pop-slot", pop).innerHTML = plate.unit === "project" ? `<div class="copy-slot">One line: what it is</div>` : "";
  const go = $(".pop-go", pop);
  go.dataset.href = p.href;
  go.textContent = plate.unit === "post" ? "Read the post →" : plate.unit === "project" ? "Visit the project →" : `Go to ${p.name} →`;
  pop.hidden = false;
  const W = wrap.clientWidth, H = wrap.clientHeight;
  const px = (p.x / 600) * W, py = (p.y / 780) * H;
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  pop.style.left = Math.max(8, Math.min(W - pw - 8, px - pw / 2)) + "px";
  pop.style.top = (py + 24 + ph < H - 8 ? py + 24 : Math.max(8, py - ph - 24)) + "px";
}

// hover preview from the gazetteer (desktop)
block.addEventListener("pointerover", (e) => {
  const gi = e.target.closest(".gi");
  if (gi) { go(+gi.dataset.plate); select(+gi.dataset.plate, gi.dataset.id); return; }
  const gz = e.target.closest(".gz");
  $$(".place.hov").forEach((g) => g.classList.remove("hov"));
  if (gz && e.pointerType === "mouse") spreads[cur].querySelector(`.place[data-id="${gz.dataset.id}"]`)?.classList.add("hov");
});

// ---------- phone bottom bar
const bar = $("#pbar");
function updateBar() {
  const left = cur === 0 ? "Key map" : "Map", right = cur === 0 ? "Contents" : "Gazetteer";
  $("#seg-l").textContent = left; $("#seg-r").textContent = right;
  $("#prev").disabled = cur === 0; $("#next").disabled = cur === N - 1;
  $("#prev").setAttribute("aria-label", cur > 0 ? `Previous: ${cur === 1 ? "Contents" : "Plate " + PLATES[cur - 2].numeral}` : "Previous");
  $("#pg").textContent = cur === 0 ? "Contents" : `Plate ${PLATES[cur - 1].numeral} of III`;
  segState();
}
function segState() {
  if (!isPhone() || cur < 0) return;
  const r = spreads[cur].querySelector(".page.right").getBoundingClientRect();
  const onRight = r.top < innerHeight * 0.55;
  $("#seg-l").classList.toggle("on", !onRight); $("#seg-r").classList.toggle("on", onRight);
}
$("#prev").onclick = () => go(cur - 1, -1);
$("#next").onclick = () => go(cur + 1, 1);
$("#seg-l").onclick = () => window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
$("#seg-r").onclick = () => spreads[cur].querySelector(".page.right").scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
addEventListener("scroll", segState, { passive: true });

// ---------- toast
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

go(fromHash());
addEventListener("hashchange", () => go(fromHash()));
addEventListener("resize", () => { const s = $(".place.sel"); if (s) select(cur, s.dataset.id); });
