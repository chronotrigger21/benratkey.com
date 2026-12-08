import { ENTRIES, pageOf } from "./entries.js";

const $ = (s, r = document) => r.querySelector(s);
const ids = Object.keys(ENTRIES);
const sorted = [...ids].sort((a, b) => ENTRIES[a].sort.localeCompare(ENTRIES[b].sort));
for (const id of ids) ENTRIES[id].vol = ENTRIES[id].sort[0].toUpperCase();

const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
const phoneMQ = matchMedia("(max-width: 720px)");
const stage = $("#stage");
const KIND_CLASS = { Biography: "bio", Project: "proj", Article: "post", Section: "sect", Topic: "topic" };

let trail = [];
let cols = []; // [{ id, el }]

// ---------- rendering ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function xref(id, label, extra = "") {
  const e = ENTRIES[id];
  if (!e) { console.warn("missing entry", id); return esc(label || id); }
  return `<a href="#${id}" class="xref ${extra}" data-to="${id}">${esc(label || e.label)}</a>`;
}

function inline(text) {
  if (text === "@sign") return `<button class="btn btn-ox" data-toast="Placeholder · signing the guestbook comes later">Sign the guestbook</button>`;
  if (text.startsWith("@play:")) {
    const url = text.slice(6);
    return `<button class="btn" data-toast="Placeholder · would open ${esc(url)}">Play at ${esc(url)} <span aria-hidden="true">↗</span></button>`;
  }
  return esc(text)
    .replace(/\{([^}]+)\}/g, (_, p) => `<span class="copy-slot inline">${p}</span>`)
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id, label) => xref(id, label));
}

function infoRow([k, v]) {
  if (k === "plate") return `<tr><td colspan="2"><div class="plate"><span>${esc(v)}</span><small>image slot</small></div></td></tr>`;
  let val;
  if (v == null) val = `<span class="fact-slot">fill in</span>`;
  else if (k === "URL") val = `<a href="#" class="ext" data-toast="Placeholder · would open ${esc(v)}">${esc(v)}</a>`;
  else val = inline(v);
  return `<tr><th scope="row">${esc(k)}</th><td>${val}</td></tr>`;
}

function cardHTML(id, depth) {
  const e = ENTRIES[id];
  const i = sorted.indexOf(id);
  const prev = sorted[i - 1], next = sorted[i + 1];
  const body = e.body.map((s) => `
      <section class="esec">
        ${s.h ? `<h3>${esc(s.h)}</h3>` : ""}
        ${s.p.map((p) => `<p>${inline(p)}</p>`).join("")}
      </section>`).join("");
  return `
  <article class="card" aria-labelledby="hw-${id}-${depth}">
    <div class="runhead">
      <span class="rh-vol">Vol. ${e.vol} · p. ${pageOf(id)}</span>
      <span class="rh-guide">
        ${prev ? xref(prev, "‹ " + ENTRIES[prev].label, "guide") : ""}
        ${next ? xref(next, ENTRIES[next].label + " ›", "guide") : ""}
      </span>
      <button class="close" aria-label="Close ${esc(e.label)}" title="Close (Esc)">×</button>
    </div>
    <div class="scroll">
      <header class="ehead">
        <div class="kind">${esc(e.kind)}${e.kind === "Article" ? " · What Hath God Wrought" : ""}</div>
        <h2 class="headword ${e.kind === "Article" ? "is-title" : ""}" id="hw-${id}-${depth}" tabindex="-1">${esc(e.head)}</h2>
        ${e.pron ? `<p class="pron"><span class="pm">/</span><span class="copy-slot inline">${esc(e.pron)}</span><span class="pm">/</span></p>` : ""}
        <div class="copy-slot def">${esc(e.def)}</div>
      </header>
      <aside class="infobox" aria-label="Facts">
        <div class="ib-cap">Facts</div>
        <table>${e.info.map(infoRow).join("")}</table>
      </aside>
      <div class="ebody">${body}</div>
      <footer class="seealso">
        <h3>See also</h3>
        <ul>${e.see.map((s) => `<li>${xref(s)}</li>`).join("")}</ul>
      </footer>
      <div class="endmark" aria-hidden="true">⁂</div>
    </div>
  </article>`;
}

function makeCol(id, depth) {
  const e = ENTRIES[id];
  const el = document.createElement("section");
  el.className = `col k-${KIND_CLASS[e.kind]}`;
  el.dataset.id = id;
  el.innerHTML = `
    <button class="spine" aria-label="Return to ${esc(e.label)}" title="${esc(e.label)}">
      <span class="sp-head">${esc(e.label)}</span>
      <span class="sp-vol">${e.vol}</span>
    </button>
    ${cardHTML(id, depth)}`;
  return el;
}

// ---------- layout ----------
const S = 46, G = 12;
let moreEl = null;

function layout() {
  const phone = phoneMQ.matches;
  const n = cols.length;
  const W = stage.clientWidth - (phone ? 0 : 8);
  let k = 1, C;
  if (!phone && n >= 2) {
    const sp = Math.min(n - 2, 5);
    const c2 = Math.floor((W - sp * (S + G) - G) / 2);
    if (c2 >= 540) { k = 2; C = Math.min(690, c2); }
  }
  if (k === 1) {
    const sp = Math.min(n - 1, 8);
    C = Math.max(280, Math.min(n === 1 ? 900 : 780, W - sp * (S + G)));
  }
  stage.style.setProperty("--card-w", phone ? "100%" : C + "px");

  const spineCount = n - k;
  const room = phone ? 3 : Math.max(1, Math.floor((W - k * C - (k - 1) * G) / (S + G)));
  const hidden = spineCount > room ? spineCount - room + 1 : 0;

  cols.forEach((c, i) => {
    const state = i >= n - k ? "open" : i < hidden ? "gone" : "spine";
    c.el.classList.toggle("open", state === "open");
    c.el.classList.toggle("spined", state === "spine");
    c.el.classList.toggle("gone", state === "gone");
    c.el.classList.toggle("current", i === n - 1);
    c.el.classList.toggle("prior", state === "open" && i !== n - 1);
    c.el.style.setProperty("--d", String(n - k - i)); // depth behind the open card (phone inset)
    c.el.querySelector(".close").hidden = i === 0;
    c.el.querySelector(".card").inert = state !== "open";
    c.el.querySelector(".spine").tabIndex = state === "spine" ? 0 : -1;
  });

  if (hidden) {
    if (!moreEl) {
      moreEl = document.createElement("button");
      moreEl.className = "col more spined";
      stage.prepend(moreEl);
    }
    moreEl.dataset.back = String(hidden - 1);
    moreEl.innerHTML = `<span class="sp-head">+${hidden} earlier</span>`;
    moreEl.setAttribute("aria-label", `${hidden} earlier entries; return to ${ENTRIES[cols[hidden - 1].id].label}`);
  } else if (moreEl) { moreEl.remove(); moreEl = null; }
}

// ---------- trail ----------
function setTrail(next, { push = true } = {}) {
  next = next.filter((id) => ENTRIES[id]);
  if (!next.length) next = ["ratkey"];
  let common = 0;
  while (common < cols.length && common < next.length && cols[common].id === next[common]) common++;

  const animate = !reduceMQ.matches;
  // Close entries beyond the shared prefix.
  for (const c of cols.slice(common)) {
    if (animate && !phoneMQ.matches) {
      c.el.classList.add("leaving");
      c.el.classList.remove("open", "spined");
      setTimeout(() => c.el.remove(), 650);
    } else c.el.remove();
  }
  cols = cols.slice(0, common);

  const added = [];
  for (let i = common; i < next.length; i++) {
    const el = makeCol(next[i], i);
    if (animate) el.classList.add("entering");
    stage.appendChild(el);
    cols.push({ id: next[i], el });
    added.push(el);
  }
  trail = next;
  layout();
  if (animate && added.length) {
    stage.offsetWidth; // commit the starting width before the glide
    requestAnimationFrame(() => added.forEach((el) => el.classList.remove("entering")));
  }

  // Bookkeeping: volume letter, thumb index, open markers, URL.
  const cur = ENTRIES[trail[trail.length - 1]];
  $("#volLetter").textContent = cur.vol;
  $("#volLetter2").textContent = cur.vol;
  document.querySelectorAll(".thumb").forEach((t) => t.classList.toggle("cur", t.dataset.l === cur.vol));
  markOpen();
  document.title = `${cur.label} · The Ratkey Encyclopædia`;
  const hash = "#" + trail.join("/");
  if (push && location.hash !== hash) history.pushState(null, "", hash);
  else if (!push) history.replaceState(null, "", hash);

  if (added.length) {
    const hw = added[added.length - 1].querySelector(".headword");
    hw.focus({ preventScroll: true });
    const last = cols[cols.length - 1].el;
    if (phoneMQ.matches) last.scrollIntoView({ block: "nearest" });
  }
}

function markOpen() {
  const open = new Set(trail);
  document.querySelectorAll(".xref, .ix-item").forEach((a) => a.classList.toggle("is-open", open.has(a.dataset.to)));
}

function openFrom(target, fromIndex) {
  const at = trail.indexOf(target);
  if (at >= 0) return setTrail(trail.slice(0, at + 1));
  const base = fromIndex == null ? trail : trail.slice(0, fromIndex + 1);
  setTrail([...base, target]);
}

function closeLast() {
  if (trail.length > 1) setTrail(trail.slice(0, -1));
  else toast("This is the first entry");
}

// ---------- index & thumbs ----------
const ixEl = $("#index"), scrim = $("#scrim"), ixList = $("#ixList"), ixFilter = $("#ixFilter");

function buildIndex() {
  const groups = {};
  for (const id of sorted) (groups[ENTRIES[id].vol] ||= []).push(id);
  ixList.innerHTML = Object.entries(groups).map(([L, list]) => `
    <section class="ix-group" data-l="${L}">
      <h3 id="ix-${L}">${L}</h3>
      ${list.map((id) => {
        const e = ENTRIES[id];
        return `<button class="ix-item" data-to="${id}" data-s="${esc(e.sort)}">
          <span class="ix-hw ${e.kind === "Article" ? "is-title" : ""}">${esc(e.head)}</span>
          <span class="ix-lead" aria-hidden="true"></span>
          <span class="ix-kind">${e.kind}</span>
          <span class="ix-pg">${e.vol}&thinsp;${pageOf(id)}</span>
        </button>`;
      }).join("")}
    </section>`).join("");

  const active = new Set(Object.keys(groups));
  $("#thumbs").innerHTML = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((L) =>
    `<button class="thumb" data-l="${L}" ${active.has(L) ? "" : "disabled"} aria-label="${active.has(L) ? `Index: ${L}` : `${L}, no entries`}">${L}</button>`).join("");
  $("#entryCount").textContent = ids.length;
}

function openIndex(letter) {
  ixFilter.value = "";
  filterIndex();
  ixEl.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { ixEl.classList.add("show"); scrim.classList.add("show"); });
  if (letter) {
    const h = $("#ix-" + letter);
    if (h) {
      ixList.scrollTop = h.parentElement.offsetTop - ixList.offsetTop;
      h.parentElement.classList.remove("flash"); void h.offsetWidth; h.parentElement.classList.add("flash");
    }
  } else ixList.scrollTop = 0;
  markOpen();
  (phoneMQ.matches ? $("#ixClose") : ixFilter).focus({ preventScroll: true });
}

function closeIndex() {
  if (ixEl.hidden) return;
  ixEl.classList.remove("show"); scrim.classList.remove("show");
  const done = () => { ixEl.hidden = true; scrim.hidden = true; };
  reduceMQ.matches ? done() : setTimeout(done, 320);
}

function filterIndex() {
  const q = ixFilter.value.trim().toLowerCase();
  ixList.querySelectorAll(".ix-group").forEach((g) => {
    let any = false;
    g.querySelectorAll(".ix-item").forEach((b) => {
      const hit = !q || b.dataset.s.includes(q);
      b.hidden = !hit; any ||= hit;
    });
    g.hidden = !any;
  });
}

// ---------- toast ----------
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2400);
}

// ---------- events ----------
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-to], [data-toast], .spine, .close, .more, .thumb");
  if (!el) return;
  ev.preventDefault();
  if (el.matches("[data-toast]")) return toast(el.dataset.toast);
  if (el.matches(".thumb")) return openIndex(el.dataset.l);
  if (el.matches(".more")) return setTrail(trail.slice(0, Number(el.dataset.back) + 1));
  const col = el.closest(".col");
  const idx = col ? cols.findIndex((c) => c.el === col) : -1;
  if (el.matches(".spine")) return setTrail(trail.slice(0, idx + 1));
  if (el.matches(".close")) return setTrail(trail.slice(0, idx));
  if (el.closest("#index")) { closeIndex(); return openFrom(el.dataset.to, null); }
  openFrom(el.dataset.to, idx >= 0 ? idx : null);
});

$("#indexBtn").addEventListener("click", () => openIndex());
$("#ixClose").addEventListener("click", closeIndex);
scrim.addEventListener("click", closeIndex);
ixFilter.addEventListener("input", filterIndex);
ixFilter.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { const b = ixList.querySelector(".ix-item:not([hidden])"); if (b) b.click(); }
});

$("#randomBtn").addEventListener("click", () => {
  const pool = ids.filter((id) => !trail.includes(id));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const btn = $("#randomBtn .ast");
  btn.classList.remove("spin"); void btn.offsetWidth; btn.classList.add("spin");
  openFrom(pick, null);
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!ixEl.hidden) return closeIndex();
  closeLast();
});

addEventListener("popstate", () => setTrail(parseHash(), { push: false }));
addEventListener("resize", () => layout());
phoneMQ.addEventListener("change", () => layout());

function parseHash() {
  return decodeURIComponent(location.hash.slice(1)).split("/").filter(Boolean);
}

buildIndex();
setTrail(parseHash(), { push: false });
