// r2-04 the Wire: Ben's microblog as telegram forms. Telegrams the visitor has already seen
// (localStorage) are printed; unseen ones arrive in order and print onto the tape.
import { TELEGRAMS } from "./data.js";
import { telTime, MON } from "./views.js";

const KEY = "r2-04:wire-seen";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PROMPT = "TELEGRAM: ONE THOUGHT, UNDER 200 WORDS STOP";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stampDate = () => { const n = new Date(); return `${MON[n.getMonth()]} ${n.getDate()} ${n.getFullYear()}`.toUpperCase(); };

export function getSeen() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function setSeen(s) { localStorage.setItem(KEY, JSON.stringify(s)); dispatchEvent(new Event("wire-seen")); }
export const unseenCount = () => { const s = getSeen(); return TELEGRAMS.filter((t) => !s[t.id]).length; };
export function markAllBut(n) { const s = {}; const d = stampDate(); TELEGRAMS.slice(n).forEach((t) => (s[t.id] = d)); setSeen(s); }
export function resetSeen() { setSeen({}); }

let gen = 0, fast = false;
export function stopWire() { gen++; }

function splitLines(text, max) {
  const words = text.split(" "), lines = []; let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > max) { lines.push(cur); cur = w; }
    else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
const stopify = (el, s) => (el.innerHTML = s.replace(/\bSTOP\b/g, '<span class="stop">STOP</span>'));
// Blank tape stands in for the length of the message: about one strip per 40 words.
function blanks(t) {
  const n = Math.max(1, Math.min(5, Math.round(t.words / 40)));
  let x = parseInt(t.id.slice(1), 10) * 7919;
  return Array.from({ length: n }, (_, i) => {
    x = (x * 16807) % 2147483647;
    return i === n - 1 ? 30 + (x % 45) : 72 + (x % 28);
  });
}

function slip(t) {
  const tt = telTime(t);
  const el = document.createElement("article");
  el.className = "slip";
  el.dataset.id = t.id;
  el.innerHTML = `
    <div class="slip-top"><span class="slip-brand">TELEGRAM</span><span class="slip-co">What Hath God Wrought<br>Wire service</span></div>
    <div class="fields">
      <div><small>NO.</small>${String(t.no).padStart(3, "0")}</div>
      <div><small>CHARGE</small>${t.words} WDS</div>
      <div><small>FILED</small>${tt.date.toUpperCase()} ${tt.year}</div>
      <div><small>TIME</small>${tt.time.toUpperCase()}</div>
    </div>
    <div class="msg copy-slot"></div>
    <div class="slip-foot"><span>To: Reader</span><span>Via benratkey.com</span></div>
    <div class="stamp">Received<small></small></div>`;
  return el;
}

function printNow(el, t, max, date) {
  const msg = el.querySelector(".msg");
  msg.innerHTML = "";
  for (const line of splitLines(PROMPT, max)) { const s = document.createElement("span"); s.className = "strip"; stopify(s, line); msg.append(s); }
  for (const w of blanks(t)) { const s = document.createElement("span"); s.className = "strip blank"; s.style.width = w + "%"; msg.append(s); }
  el.querySelector(".stamp small").textContent = date;
  el.classList.add("done");
}

async function printSlow(el, t, max, my) {
  const msg = el.querySelector(".msg"), lamp = document.getElementById("lamp");
  for (const line of splitLines(PROMPT, max)) {
    const strip = document.createElement("span");
    strip.className = "strip";
    msg.append(strip);
    if (fast) { stopify(strip, line); continue; }
    const txt = document.createTextNode(""), head = document.createElement("span");
    head.className = "head";
    strip.append(txt, head);
    for (const ch of line) {
      if (my !== gen) return false;
      if (fast) break;
      txt.data += ch;
      lamp?.classList.toggle("blink", ch !== " ");
      await sleep(ch === " " ? 60 : 28 + Math.random() * 22);
    }
    stopify(strip, line);
    if (!fast) await sleep(160);
  }
  for (const w of blanks(t)) {
    if (my !== gen) return false;
    const s = document.createElement("span");
    s.className = "strip blank";
    msg.append(s);
    if (fast) { s.style.width = w + "%"; continue; }
    s.innerHTML = `<span class="head"></span>`;
    const steps = 10;
    for (let k = 1; k <= steps; k++) {
      if (my !== gen) return false;
      if (fast) break;
      s.style.width = (w * k) / steps + "%";
      lamp?.classList.toggle("blink", k % 2 === 0);
      await sleep(32);
    }
    s.style.width = w + "%";
    s.innerHTML = "";
    if (!fast) await sleep(120);
  }
  return true;
}

export async function runWire() {
  const my = ++gen;
  fast = reduced;
  const slips = document.getElementById("slips");
  const lamp = document.getElementById("lamp"), status = document.getElementById("status"), btn = document.getElementById("receiveAll");
  if (!slips) return;
  slips.innerHTML = "";
  const max = Math.max(16, Math.min(34, Math.floor(((slips.clientWidth || 600) - 90) / 12.5)));
  const seen = getSeen();
  const els = new Map();
  for (const t of TELEGRAMS) {
    const el = slip(t);
    els.set(t.id, el);
    slips.append(el);
    if (seen[t.id]) printNow(el, t, max, seen[t.id]);
    else el.hidden = true;
  }
  // arrive in the order they were sent: oldest unseen first, each landing above the last
  const queue = TELEGRAMS.filter((t) => !seen[t.id]).reverse();
  btn.onclick = () => { fast = true; };
  if (!queue.length) { status.textContent = `Line idle · all ${TELEGRAMS.length} received`; return; }
  btn.hidden = reduced;
  lamp.classList.add("on");
  let i = 0;
  for (const t of queue) {
    if (my !== gen) return;
    i++;
    status.textContent = `Receiving ${i} of ${queue.length}`;
    const el = els.get(t.id);
    el.hidden = false;
    if (!fast) { el.classList.add("arriving"); await sleep(650); }
    const ok = await printSlow(el, t, max, my);
    if (!ok || my !== gen) return;
    const d = stampDate();
    el.querySelector(".stamp small").textContent = d;
    el.classList.add("done");
    if (!fast) el.classList.add("thump");
    const s = getSeen(); s[t.id] = d; setSeen(s);
    if (!fast) await sleep(420);
  }
  lamp.classList.remove("on", "blink");
  btn.hidden = true;
  status.textContent = `Line idle · ${queue.length} new received`;
}
