// r2-03 Gilded: the Wire, Ben's microblog as telegram forms.
// Telegrams the visitor hasn't seen print onto the tape as they scroll into view; seen ones are already printed.

import { TELEGRAMS, wireDate, monthName } from "./data.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "r2-03-wire-seen";
const PROMPT = "TELEGRAM: ONE THOUGHT, UNDER 200 WORDS";

export const seenMap = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const markSeen = (id) => { const m = seenMap(); if (!m[id]) { m[id] = new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(m)); } return m[id]; };
export const unseenCount = () => { const m = seenMap(); return TELEGRAMS.filter((t) => !m[t.id]).length; };
export const resetSeen = () => localStorage.removeItem(KEY);

const hhmm = (at) => at.slice(11, 16);
const stampDate = (iso) => { const d = new Date(iso); return wireDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); };

const stopify = (s) => s.replace(/,/g, '<span class="stop">,</span>');

function splitLines(text, max) {
  const words = text.split(" "), lines = []; let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > max) { lines.push(cur); cur = w; }
    else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
// Blank tape after the prompt hints at the telegram's length (its charge).
const blanks = (t) => {
  const n = Math.min(5, Math.ceil(t.words / 42));
  const seed = parseInt(t.id.slice(1), 10);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? 30 + ((seed * 37 + i * 11) % 40) : 72 + ((seed * 13 + i * 29) % 26)));
};

function slipHTML(t, n, seen) {
  return `
  <article class="tg ${seen ? "printed" : "fresh"}" data-id="${t.id}" id="tg-${t.id}">
    <div class="tg-top">
      <span class="tg-brand">TELEGRAM</span>
      <span class="tg-co">What Hath God Wrought<br>Wire service</span>
    </div>
    <div class="fields">
      <div><small>NO.</small>${String(n).padStart(3, "0")}</div>
      <div><small>CHARGE</small>${t.words} WDS</div>
      <div><small>FILED</small>${wireDate(t.at)}</div>
      <div><small>TIME</small>${hhmm(t.at)}</div>
    </div>
    <div class="copy-slot tg-slot"><div class="tape"></div></div>
    <div class="tg-foot"><span>To: Reader</span><span>Charge paid</span></div>
    <div class="stamp">Received<small>${seen ? stampDate(seen) : ""}</small></div>
    ${seen ? "" : '<span class="new-tab">New</span>'}
  </article>`;
}

export function renderWire(root) {
  const seen = seenMap();
  let html = "", month = "";
  TELEGRAMS.forEach((t, i) => {
    const m = monthName(t.at);
    if (m !== month) { month = m; html += `<h2 class="month"><span>${m}</span></h2>`; }
    html += slipHTML(t, TELEGRAMS.length - i, seen[t.id]);
  });
  root.innerHTML = `
  <main class="wire view">
    <header class="wire-head">
      <a class="wire-kicker" href="#/">What Hath God Wrought</a>
      <h1 class="wire-title">The Wire</h1>
      <p class="wire-sub">Short dispatches · no titles · newest first</p>
      <div class="wire-status">
        <span class="lamp" id="lamp"></span>
        <span id="status"></span>
        <button type="button" class="skip" id="skip" hidden>Print all</button>
      </div>
    </header>
    <div class="slips">${html}</div>
    <footer class="wire-end">
      <p>END OF FILE · <a href="#/">back to the front page</a></p>
      <button type="button" class="replay" id="replay" title="Forget which telegrams you've seen, so their arrival plays again">↺ replay arrival</button>
    </footer>
  </main>`;

  const lamp = root.querySelector("#lamp"), status = root.querySelector("#status"), skipBtn = root.querySelector("#skip");
  let alive = true, fast = reduce, busy = false;
  const queue = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const maxChars = () => { const w = root.querySelector(".tape")?.clientWidth || 500; return Math.max(14, Math.min(40, Math.floor((w - 24) / 11.5))); };

  function setStatus() {
    const left = TELEGRAMS.length - Object.keys(seenMap()).filter((k) => TELEGRAMS.some((t) => t.id === k)).length;
    status.textContent = busy ? `Receiving · ${left} unread` : left ? `Line open · ${left} unread below` : `Line idle · ${TELEGRAMS.length} on file`;
    skipBtn.hidden = !left;
    lamp.classList.toggle("on", busy || left > 0);
  }

  // already-seen telegrams: tape is pasted in full
  root.querySelectorAll(".tg.printed").forEach((el) => fillTape(el, true));

  function fillTape(el, instant) {
    const t = TELEGRAMS.find((x) => x.id === el.dataset.id);
    const tape = el.querySelector(".tape");
    tape.innerHTML = "";
    const lines = splitLines(PROMPT, maxChars());
    const strips = [];
    for (const l of lines) {
      const s = document.createElement("span"); s.className = "strip"; tape.append(s);
      strips.push([s, l]);
      if (instant) s.innerHTML = stopify(l);
    }
    const bl = blanks(t).map((w) => {
      const s = document.createElement("span"); s.className = "strip blank"; s.style.setProperty("--w", w + "%");
      if (instant) s.classList.add("fed");
      tape.append(s); return s;
    });
    return { strips, bl };
  }

  async function print(el) {
    const { strips, bl } = fillTape(el, false);
    for (const [s, line] of strips) {
      const txt = document.createTextNode(""), head = document.createElement("span");
      head.className = "head"; s.append(txt, head);
      for (const ch of line) {
        if (!alive) return;
        if (fast) break;
        txt.data += ch;
        lamp.classList.toggle("blink", ch !== " ");
        await sleep(ch === " " ? 80 : 28 + Math.random() * 26);
      }
      s.innerHTML = stopify(line);
      if (!fast) await sleep(220);
    }
    for (const b of bl) { if (!alive) return; b.classList.add("fed"); if (!fast) await sleep(260); }
    const when = markSeen(el.dataset.id);
    el.querySelector(".stamp small").textContent = stampDate(when);
    el.classList.remove("fresh"); el.classList.add("printed", "just");
    el.querySelector(".new-tab")?.remove();
    if (!fast) await sleep(300);
  }

  async function pump() {
    if (busy) return;
    busy = true; setStatus();
    while (queue.length && alive) {
      const el = queue.shift();
      await print(el);
      setStatus();
    }
    busy = false;
    lamp.classList.remove("blink");
    if (alive) setStatus();
  }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      queue.push(e.target);
      queue.sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    }
    pump();
  }, { threshold: 0.35 });
  root.querySelectorAll(".tg.fresh").forEach((el) => io.observe(el));

  skipBtn.addEventListener("click", () => {
    fast = true;
    root.querySelectorAll(".tg.fresh").forEach((el) => { io.unobserve(el); if (!queue.includes(el)) queue.push(el); });
    pump();
  });
  root.querySelector("#replay").addEventListener("click", () => {
    resetSeen();
    alive = false; io.disconnect();
    scrollTo({ top: 0, behavior: "instant" });
    cleanup = renderWire(root);
  });
  setStatus();

  let cleanup = () => { alive = false; io.disconnect(); };
  return () => cleanup();
}

// Small static slips for the front page sidebar ("Latest from the Wire").
export function latestSlips(n = 3) {
  const seen = seenMap();
  return TELEGRAMS.slice(0, n).map((t, i) => `
    <a class="mini-tg ${seen[t.id] ? "" : "is-new"}" href="#/wire" style="--r:${[-0.6, 0.5, -0.25][i]}deg">
      <span class="mini-top"><b>TELEGRAM</b><span>${wireDate(t.at)} · ${hhmm(t.at)}</span></span>
      <span class="copy-slot mini-slot">Telegram: one thought, under 200 words</span>
      <span class="mini-foot"><span>Charge ${t.words} wds</span>${seen[t.id] ? "" : '<span class="mini-new">New</span>'}</span>
    </a>`).join("");
}
