// r1-27 Memory card: the blog index as save files.
const CREAM = "#ece3cc", PURPLE = "#8f7fb0", DEEP = "#6c5a8e", RED = "#c2443a", GREY = "#b9b4ab";

let uid = 0;
/* ---------- tiny looping icons (inline SVG + CSS keyframes in style.css) ---------- */
const ICONS = {
  telegraph: (d = 0) => `
    <svg class="ic" viewBox="0 0 48 48" style="--d:${d}s" aria-hidden="true">
      <rect x="6" y="35" width="36" height="6" rx="2" fill="${DEEP}"/>
      <rect x="8" y="33" width="32" height="3" rx="1" fill="${PURPLE}"/>
      <rect x="31" y="26" width="6" height="8" rx="1" fill="${GREY}"/>
      <rect x="10" y="31" width="6" height="2.5" rx="1" fill="${GREY}"/>
      <g class="tele-lever">
        <path d="M13 27 H35" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
        <rect x="9" y="21" width="8" height="5" rx="2.5" fill="${RED}"/>
        <rect x="12" y="25" width="2" height="3" fill="${CREAM}"/>
      </g>
      <g class="tele-spark" stroke="${CREAM}" stroke-width="1.6" stroke-linecap="round">
        <path d="M7 16 l-3 -3"/><path d="M13 13 v-4"/><path d="M19 16 l3 -3"/>
      </g>
    </svg>`,
  book: () => `
    <svg class="ic" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M5 38 Q14 34 24 38 Q34 34 43 38 V40 Q34 36.5 24 40 Q14 36.5 5 40Z" fill="${DEEP}"/>
      <path d="M6 13 Q15 10 24 14 V37 Q15 33 6 36 Z" fill="${CREAM}"/>
      <path d="M42 13 Q33 10 24 14 V37 Q33 33 42 36 Z" fill="${CREAM}"/>
      <g stroke="${PURPLE}" stroke-width="1.3" stroke-linecap="round">
        <path d="M10 18 Q15 16.5 20 18.5"/><path d="M10 22 Q15 20.5 20 22.5"/><path d="M10 26 Q15 24.5 20 26.5"/>
        <path d="M28 18.5 Q33 16.5 38 18"/><path d="M28 22.5 Q33 20.5 38 22"/>
      </g>
      <path class="book-flip" d="M24 14 Q33 10 42 13 V36 Q33 33 24 37 Z" fill="#d9d2c0" stroke="${GREY}" stroke-width="0.6"/>
      <path d="M24 14 V37" stroke="${GREY}" stroke-width="1"/>
      <path d="M34 11.5 V19 l2 -1.5 l2 1.5 V12" fill="${RED}"/>
    </svg>`,
  envelope: () => `
    <svg class="ic" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="7" y="16" width="34" height="22" rx="2" fill="#b4ab98"/>
      <g class="env-letter">
        <rect x="11" y="18" width="26" height="16" rx="1" fill="#f6f0e0"/>
        <g stroke="${PURPLE}" stroke-width="1.2" stroke-linecap="round"><path d="M15 22 H33"/><path d="M15 25.5 H30"/></g>
      </g>
      <path d="M7 18 L24 29 L41 18 V36 a2 2 0 0 1 -2 2 H9 a2 2 0 0 1 -2 -2 Z" fill="${CREAM}"/>
      <path d="M7 36 L19 26 M41 36 L29 26" stroke="#cfc5ad" stroke-width="1"/>
      <g class="env-flap">
        <path d="M7 16 L24 29 L41 16 Z" fill="#ddd3ba" stroke="#c9bea3" stroke-width="0.8" stroke-linejoin="round"/>
        <circle cx="24" cy="26" r="3.2" fill="${RED}"/>
      </g>
    </svg>`,
  bubbles: (d = 0) => `
    <svg class="ic" viewBox="0 0 48 48" style="--d:${d}s" aria-hidden="true">
      <g class="bub-a">
        <path d="M5 12 a4 4 0 0 1 4 -4 H25 a4 4 0 0 1 4 4 V22 a4 4 0 0 1 -4 4 H14 l-6 5 v-5 a4 4 0 0 1 -3 -4 Z" fill="${PURPLE}"/>
        <g fill="${CREAM}"><circle class="bub-dot" cx="11" cy="17" r="1.8"/><circle class="bub-dot" cx="17" cy="17" r="1.8"/><circle class="bub-dot" cx="23" cy="17" r="1.8"/></g>
      </g>
      <g class="bub-b">
        <path d="M19 24 a4 4 0 0 1 4 -4 H39 a4 4 0 0 1 4 4 V34 a4 4 0 0 1 -3 4 v5 l-6 -5 H23 a4 4 0 0 1 -4 -4 Z" fill="${CREAM}"/>
        <g stroke="${DEEP}" stroke-width="1.6" stroke-linecap="round"><path d="M24 27.5 H38"/><path d="M24 31.5 H34"/></g>
      </g>
    </svg>`,
  train: () => `
    <svg class="ic" viewBox="0 0 48 48" aria-hidden="true">
      <g class="pin">
        <path d="M35 4 a6 6 0 0 1 6 6 c0 4.5 -6 11 -6 11 s-6 -6.5 -6 -11 a6 6 0 0 1 6 -6Z" fill="${RED}"/>
        <circle cx="35" cy="10" r="2.2" fill="${CREAM}"/>
      </g>
      <path d="M2 39 H46" stroke="${GREY}" stroke-width="1.6"/>
      <g stroke="${GREY}" stroke-width="1.4"><path d="M5 37 v4"/><path d="M12 37 v4"/><path d="M19 37 v4"/><path d="M26 37 v4"/><path d="M33 37 v4"/><path d="M40 37 v4"/></g>
      <g class="train"><g class="train-body">
        <rect x="6" y="25" width="20" height="10" rx="2" fill="${PURPLE}"/>
        <rect x="20" y="21" width="6" height="6" rx="1" fill="${DEEP}"/>
        <rect x="9" y="28" width="4" height="3" rx="0.6" fill="${CREAM}"/><rect x="15" y="28" width="4" height="3" rx="0.6" fill="${CREAM}"/>
        <path d="M26 33 l3 2 h-3z" fill="${RED}"/>
        <circle cx="10" cy="36" r="2" fill="${CREAM}"/><circle cx="21" cy="36" r="2" fill="${CREAM}"/>
      </g></g>
    </svg>`,
  mirror: (_, id = "m" + (++uid)) => `
    <svg class="ic" viewBox="0 0 48 48" aria-hidden="true">
      <defs><clipPath id="${id}"><ellipse cx="24" cy="24" rx="13" ry="16"/></clipPath></defs>
      <ellipse cx="24" cy="24" rx="16" ry="19" fill="${DEEP}"/>
      <ellipse cx="24" cy="24" rx="13" ry="16" fill="#cfd3da"/>
      <g clip-path="url(#${id})">
        <path class="shine" d="M14 4 L22 4 L10 44 L2 44Z" fill="#ffffff" opacity="0.45"/>
      </g>
      <g fill="${DEEP}"><circle cx="24" cy="11" r="1.2"/><circle cx="24" cy="37" r="1.2"/><circle cx="13.5" cy="24" r="1.2"/><circle cx="34.5" cy="24" r="1.2"/></g>
      <path class="clk-hr" d="M24 24 V17" stroke="#2b2a2e" stroke-width="2.4" stroke-linecap="round"/>
      <path class="clk-min" d="M24 24 V12.5" stroke="${RED}" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="24" cy="24" r="1.8" fill="#2b2a2e"/>
      <path d="M20 43 h8" stroke="${DEEP}" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  draft: () => `
    <svg class="ic" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="9" y="7" width="26" height="34" rx="2" fill="none" stroke="${GREY}" stroke-width="1.6" stroke-dasharray="3 3"/>
      <g stroke="${PURPLE}" stroke-width="1.4" stroke-linecap="round"><path d="M14 15 H28"/><path d="M14 20 H25"/></g>
      <g class="draft-pen">
        <path d="M27 33 L39 21 l3 3 L30 36 l-4 1z" fill="${CREAM}"/>
        <path d="M39 21 l3 3 l1.5 -1.5 a1 1 0 0 0 0 -1.4 l-1.6 -1.6 a1 1 0 0 0 -1.4 0z" fill="${RED}"/>
      </g>
    </svg>`,
  blank: () => `
    <svg class="ic" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="12" y="10" width="24" height="28" rx="3" fill="none" stroke="#a9a3ad" stroke-width="1.4" stroke-dasharray="2 3"/>
    </svg>`,
};

/* ---------- data (titles and dates from brief.md; words, slugs are guesses) ---------- */
const POSTS = [
  { title: "Weekly round up #03: AI and tech", date: "2026-06-24", icon: "telegraph", d: 0, words: 1500, slug: "weekly-round-up-03" },
  { title: "Weekly round up #02: Games and emulation", date: "2026-06-11", icon: "telegraph", d: -1.1, words: 1400, slug: "weekly-round-up-02" },
  { title: "Weekly round up #01: Personal updates from Oregon", date: "2026-05-27", icon: "telegraph", d: -2.2, words: 1300, slug: "weekly-round-up-01" },
  { title: "books I read in 2023", date: "2024-01-17", icon: "book", words: 2400, slug: "books-i-read-in-2023" },
  { title: "advice to my past self", date: "2023-07-13", icon: "mirror", words: 1100, slug: "advice-to-my-past-self" },
  { title: "Philadelphia and Vibecamp", date: "2023-06-12", icon: "train", words: 1800, slug: "philadelphia-and-vibecamp", badge: "OLD CARD" },
  { title: "an open letter to jesus christ", date: "2022-01-30", icon: "envelope", words: 900, slug: "an-open-letter-to-jesus-christ" },
  { title: "worldview interview with deepfates", date: "2021-12-15", icon: "bubbles", d: 0, words: 2900, slug: "worldview-interview-with-deepfates" },
  { title: "worldview interview with BEAST", date: "2021-10-30", icon: "bubbles", d: -0.9, words: 2700, slug: "worldview-interview-with-beast" },
];
const SLOT2 = [
  { draft: true, prompt: "Draft title" },
  { draft: true, prompt: "Next post title" },
  ...Array.from({ length: 7 }, () => ({ empty: true })),
];
const CAPACITY = 15;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const playtime = (w) => { const m = Math.max(1, Math.round(w / 230)); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`; };
const blocks = () => 1; // 1 block holds up to ~3,000 words: every post fits in one
const kwords = (w) => `${(w / 1000).toFixed(1)}k words`;
const link = (p) => `https://benratkey.com/${p.slug}/`;

/* ---------- sound: soft synthesized blips, silent until first interaction ---------- */
const soundBtn = document.getElementById("sound");
let actx = null;
let soundOn = localStorage.getItem("r1-27-sound") !== "off";
let interacted = false;
function syncSoundBtn() {
  const on = soundOn && interacted;
  soundBtn.setAttribute("aria-pressed", String(on));
  soundBtn.querySelector(".sound-label").textContent = on ? "sound on" : "sound off";
}
let justWoke = false;
function wake(e) {
  if (interacted) return;
  interacted = true;
  justWoke = soundBtn.contains(e.target) || (e.key || "").toLowerCase() === "m";
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; }
  syncSoundBtn();
}
function tone(freq, t0, dur, { type = "sine", vol = 0.05, to = null } = {}) {
  const o = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 2400;
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(f).connect(g).connect(actx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
const SFX = {
  move: (t) => tone(880, t, 0.06, { vol: 0.035 }),
  select: (t) => { tone(660, t, 0.07); tone(990, t + 0.06, 0.1); },
  tab: (t) => { tone(520, t, 0.08, { type: "triangle", vol: 0.04 }); tone(780, t + 0.07, 0.1, { type: "triangle", vol: 0.04 }); },
  load: (t) => { [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.08, 0.14, { type: "triangle", vol: 0.045 })); },
  copy: (t) => tone(700, t, 0.12, { to: 1400, vol: 0.04 }),
  ask: (t) => { tone(440, t, 0.1, { type: "triangle", vol: 0.045 }); tone(440, t + 0.14, 0.1, { type: "triangle", vol: 0.045 }); },
  deny: (t) => { tone(196, t, 0.16, { type: "square", vol: 0.025 }); tone(165, t + 0.16, 0.24, { type: "square", vol: 0.025 }); },
  close: (t) => tone(620, t, 0.08, { to: 420, vol: 0.035 }),
};
function sfx(name) {
  if (!soundOn || !actx) return;
  if (actx.state === "suspended") actx.resume();
  SFX[name](actx.currentTime + 0.01);
}
addEventListener("pointerdown", wake, { capture: true });
addEventListener("keydown", wake, { capture: true });
soundBtn.addEventListener("click", () => {
  if (justWoke) { justWoke = false; soundOn = true; } // first tap on the toggle just turns sound on
  else soundOn = !soundOn;
  localStorage.setItem("r1-27-sound", soundOn ? "on" : "off");
  syncSoundBtn();
  sfx("select");
});
syncSoundBtn();

/* ---------- rendering ---------- */
const $ = (id) => document.getElementById(id);
const savesEl = $("saves"), detailsEl = $("details"), detInner = $("detInner"), cellsEl = $("cells");
const phone = matchMedia("(max-width: 760px)");
let slot = 1, sel = 0;
const items = () => (slot === 1 ? POSTS : SLOT2);

function renderSlot() {
  const list = items();
  $("slotLabel").textContent = `SLOT ${slot}`;
  $("slotSub").textContent = slot === 1 ? "posts" : "drafts & upcoming";
  $("cardNum").textContent = String(slot);
  document.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", String(+t.dataset.slot === slot)));
  const used = slot === 1 ? POSTS.reduce((n, p) => n + blocks(p), 0) : SLOT2.filter((s) => s.draft).length;
  $("used").textContent = used;
  $("free").textContent = `${CAPACITY - used} free`;
  cellsEl.innerHTML = Array.from({ length: CAPACITY }, (_, i) =>
    `<span class="cell ${i < used ? (slot === 1 ? "used" : "draft") : ""}" data-i="${i}"></span>`).join("");

  savesEl.innerHTML = list.map((it, i) => {
    if (it.empty) return `<button class="save empty" data-i="${i}" type="button"><span class="well">${ICONS.blank()}</span><span class="save-text"><span class="save-title">— empty —</span></span></button>`;
    if (it.draft) return `<button class="save" data-i="${i}" type="button"><span class="well">${ICONS.draft()}</span><span class="save-text"><span class="copy-slot">${it.prompt}</span><span class="save-meta"><span>not saved yet</span><span class="blk">1 blk</span></span></span></button>`;
    return `<button class="save" data-i="${i}" type="button">
      <span class="well">${ICONS[it.icon](it.d)}</span>
      <span class="save-text"><span class="save-title">${it.title}</span>
      <span class="save-meta"><span>saved ${fmtDate(it.date)}</span><span class="blk">≈${blocks(it)} blk</span>${it.badge ? `<span class="badge">${it.badge}</span>` : ""}</span></span>
    </button>`;
  }).join("");
  select(Math.min(sel, list.length - 1), { quiet: true, force: true });
}

function renderDetails() {
  const it = items()[sel];
  let html;
  if (it.empty) {
    html = `<div class="det-empty">${ICONS.blank()}<div class="big">— empty —</div><div>Free block. New posts save here.</div></div>`;
  } else if (it.draft) {
    html = `<div class="det-top"><div class="det-icon">${ICONS.draft()}</div><div><div class="det-no">SLOT 2 · DRAFT ${sel + 1}</div><div class="copy-slot" style="margin-top:8px">${it.prompt}</div></div></div>
      <dl class="det-list"><dt>Saved</dt><dd>— not yet —</dd><dt>Playtime</dt><dd>—</dd><dt>Size</dt><dd>1 block <span class="approx">(reserved)</span></dd></dl>
      <div class="copy-slot">Optional: a hint of what's coming</div>
      <div class="actions"><button class="act load" disabled>LOAD</button><button class="act copy" disabled>COPY</button><button class="act del" data-act="del">DELETE</button></div>`;
  } else {
    html = `<div class="det-top"><div class="det-icon">${ICONS[it.icon](it.d)}</div>
        <div><div class="det-no">SAVE ${String(sel + 1).padStart(2, "0")} / ${String(POSTS.length).padStart(2, "0")}</div><h2 class="det-title" id="detTitle">${it.title}</h2></div></div>
      <dl class="det-list">
        <dt>Saved</dt><dd>${fmtDate(it.date)}</dd>
        <dt>Playtime</dt><dd>≈ ${playtime(it.words)} <span class="approx">reading, approx.</span></dd>
        <dt>Size</dt><dd>${blocks(it)} block <span class="approx">(≈ ${kwords(it.words)}, a guess)</span></dd>
        ${it.badge ? `<dt>Source</dt><dd>recovered from the old site</dd>` : ""}
      </dl>
      <div class="copy-slot">Excerpt: a line or two from the post</div>
      <div class="actions">
        <button class="act load" data-act="load">LOAD</button>
        <button class="act copy" data-act="copy">COPY</button>
        <button class="act del" data-act="del">DELETE</button>
      </div>
      <div class="det-foot">COPY puts the post's link on your clipboard.</div>`;
  }
  detInner.innerHTML = html;
  detInner.classList.remove("swap"); void detInner.offsetWidth; detInner.classList.add("swap");
}

function select(i, { quiet = false, force = false, focus = false } = {}) {
  const list = items();
  i = Math.max(0, Math.min(list.length - 1, i));
  if (i === sel && !force) return;
  sel = i;
  savesEl.querySelectorAll(".save").forEach((b) => b.classList.toggle("sel", +b.dataset.i === sel));
  cellsEl.querySelectorAll(".cell").forEach((c) => c.classList.toggle("on", +c.dataset.i === sel && !list[sel].empty));
  const btn = savesEl.querySelector(`.save[data-i="${sel}"]`);
  if (focus) { btn.focus({ preventScroll: true }); btn.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  renderDetails();
  if (!quiet) sfx("move");
}

function setSlot(n) {
  if (n === slot) return;
  slot = n; sel = 0;
  closeSheet(true);
  renderSlot();
  sfx("tab");
}

/* ---------- phone sheet ---------- */
const backdrop = $("backdrop");
function openSheet() {
  if (!phone.matches) return;
  detailsEl.classList.add("open"); backdrop.classList.add("show");
}
function closeSheet(quiet) {
  if (!detailsEl.classList.contains("open")) return;
  detailsEl.classList.remove("open"); backdrop.classList.remove("show");
  if (!quiet) sfx("close");
}
backdrop.addEventListener("click", () => closeSheet());
$("sheetClose").addEventListener("click", () => closeSheet());
// swipe the sheet down to close
let sy = null;
detailsEl.addEventListener("pointerdown", (e) => { if (phone.matches && detailsEl.scrollTop <= 0) sy = e.clientY; });
detailsEl.addEventListener("pointerup", (e) => { if (sy !== null && e.clientY - sy > 70) closeSheet(); sy = null; });

/* ---------- save interactions ---------- */
savesEl.addEventListener("click", (e) => {
  const b = e.target.closest(".save"); if (!b) return;
  const i = +b.dataset.i;
  const same = i === sel;
  select(i, { quiet: true, force: true });
  sfx("select");
  if (phone.matches) openSheet();
  else if (same && e.detail >= 2 && !items()[i].empty && !items()[i].draft) load();
});
// hover selects, but only on real mouse movement (not when a closing modal reveals a tile under a still cursor)
let lastXY = "";
savesEl.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || modalOpen) return;
  const xy = e.screenX + "," + e.screenY;
  if (xy === lastXY) return;
  lastXY = xy;
  const b = e.target.closest(".save"); if (b) select(+b.dataset.i);
});
addEventListener("pointermove", (e) => { if (!savesEl.contains(e.target)) lastXY = e.screenX + "," + e.screenY; });
savesEl.addEventListener("focusin", (e) => {
  const b = e.target.closest(".save"); if (b) select(+b.dataset.i);
});
detInner.addEventListener("click", (e) => {
  const a = e.target.closest("[data-act]"); if (!a) return;
  ({ load, copy, del })[a.dataset.act]();
});
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => setSlot(+t.dataset.slot)));
document.querySelector(".back").addEventListener("click", (e) => { e.preventDefault(); toast("Placeholder: this would return to the benratkey.com home page."); sfx("close"); });

/* ---------- actions ---------- */
const modal = $("modal"), box = $("modalBox");
let modalOpen = false, lastFocus = null;
function showModal(html) {
  lastFocus = document.activeElement;
  box.className = "modal-box"; box.innerHTML = html;
  modal.hidden = false; modalOpen = true;
  (box.querySelector("[data-default]") || box.querySelector("button"))?.focus();
}
function hideModal() {
  modal.hidden = true; modalOpen = false;
  lastFocus?.focus?.({ preventScroll: true });
}
modal.addEventListener("click", (e) => { if (e.target === modal) { hideModal(); sfx("close"); } });

function load() {
  const it = items()[sel]; if (!it || it.empty || it.draft) return;
  sfx("load");
  showModal(`<div class="det-no">LOADING SAVE ${String(sel + 1).padStart(2, "0")}</div>
    <h2 id="modalTitle">${it.title}</h2>
    <div class="progress"><i></i></div><p class="pct">Reading memory card…</p>
    <div class="row"><button class="act" data-x>CANCEL</button></div>`);
  const bar = box.querySelector(".progress i");
  requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = "100%"; }));
  const done = () => {
    if (!modalOpen || !box.contains(bar)) return;
    box.classList.add("loaded");
    box.querySelector(".pct").textContent = "Loaded.";
    box.querySelector(".row").outerHTML = `<div class="placeholder">Placeholder: the post page opens here<br><small>${link(it)}</small></div>
      <div class="row" style="margin-top:16px"><button class="act load" data-x data-default>← BACK TO CARD</button></div>`;
    box.querySelector("[data-default]").focus();
    sfx("select");
  };
  setTimeout(done, matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 1100);
}

async function copy() {
  const it = items()[sel]; if (!it || it.empty || it.draft) return;
  const url = link(it);
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {
    const ta = document.createElement("textarea"); ta.value = url; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
  }
  sfx(ok ? "copy" : "deny");
  toast(ok ? `Link copied · ${url.replace("https://", "")}` : `Couldn't copy: ${url}`);
}

function del() {
  const it = items()[sel]; if (!it || it.empty) return;
  sfx("ask");
  const name = it.draft ? "this draft" : `“${it.title}”`;
  showModal(`<div class="det-no">DELETE</div><h2 id="modalTitle">Delete ${name}?</h2>
    <p>Deleted saves can't be recovered.</p>
    <div class="row"><button class="act del" data-yes>YES</button><button class="act" data-x data-default>NO</button></div>`);
  box.querySelector("[data-yes]").addEventListener("click", () => {
    sfx("deny");
    box.innerHTML = `<svg class="lock" viewBox="0 0 48 48" aria-hidden="true"><path d="M15 21 v-5 a9 9 0 0 1 18 0 v5" fill="none" stroke="${PURPLE}" stroke-width="4"/><rect x="10" y="21" width="28" height="21" rx="4" fill="${RED}"/><circle cx="24" cy="30" r="3" fill="${CREAM}"/><path d="M24 31 v5" stroke="${CREAM}" stroke-width="2.6" stroke-linecap="round"/></svg>
      <h2 id="modalTitle">This save is protected.</h2><p>Nothing on this card gets deleted.</p>
      <div class="row"><button class="act load" data-x data-default>OK</button></div>`;
    box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    box.querySelector("[data-default]").focus();
  });
}
box.addEventListener("click", (e) => { if (e.target.closest("[data-x]")) { hideModal(); sfx("close"); } });

let toastT;
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2400);
}

/* ---------- keyboard: d-pad style ---------- */
function cols() {
  return getComputedStyle(savesEl).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
}
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (modalOpen) {
    if (e.key === "Escape") { hideModal(); sfx("close"); }
    return;
  }
  const c = cols();
  const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -c, ArrowDown: c };
  if (e.key in moves) {
    e.preventDefault();
    const n = sel + moves[e.key];
    if (n >= 0 && n < items().length) select(n, { focus: true });
    return;
  }
  const k = e.key.toLowerCase();
  if (e.key === "Enter" && e.target.closest?.(".save")) {
    e.preventDefault();
    if (phone.matches) { openSheet(); sfx("select"); } else load();
  } else if (k === "c") copy();
  else if (e.key === "Delete" || e.key === "Backspace") { if (!e.target.closest?.("input,textarea")) del(); }
  else if (e.key === "[") setSlot(1);
  else if (e.key === "]") setSlot(2);
  else if (k === "m") soundBtn.click();
  else if (e.key === "Escape") closeSheet();
});
phone.addEventListener("change", () => { if (!phone.matches) closeSheet(true); });

renderSlot();
