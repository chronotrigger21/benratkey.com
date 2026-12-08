import { Stage } from "./scene.js";
import {
  computeLook, presetName, presetState, PRESETS, WEATHER, weatherOfDay, liveHour, weatherName, timeName, hh, smooth,
} from "./ambience.js";

const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const stage = new Stage($("#stage"), { animated: !RM });
const todayWeather = weatherOfDay();

// ---------- state ----------
let mode = "live"; // live | manual | demo
let manual = { hour: 12, weather: "clear" };
let demoT = 0;
const cur = { hour: liveHour(), ...WEATHER[todayWeather] };
let lastKey = "";

const DEMO_SEG = 5, DEMO_HOLD = 1.5;
const circ = (a, b, t) => { const d = ((b - a + 36) % 24) - 12; return (a + d * t + 24) % 24; };
function demoState(t) {
  const i = Math.min(PRESETS.length - 1, Math.floor(t / DEMO_SEG));
  const a = presetState(PRESETS[i]), b = presetState(PRESETS[(i + 1) % PRESETS.length]);
  const u = smooth(0, 1, (t - i * DEMO_SEG - DEMO_HOLD) / (DEMO_SEG - DEMO_HOLD));
  return {
    hour: circ(a.hour, b.hour, u),
    overcast: a.overcast + (b.overcast - a.overcast) * u,
    rain: a.rain + (b.rain - a.rain) * u,
    fog: a.fog + (b.fog - a.fog) * u,
  };
}
function target() {
  if (mode === "demo") return demoState(demoT);
  if (mode === "manual") return { hour: manual.hour, ...WEATHER[manual.weather] };
  return { hour: liveHour(), ...WEATHER[todayWeather] };
}

// ---------- loop ----------
function render(force) {
  const key = [cur.hour, cur.overcast, cur.rain, cur.fog].map((v) => v.toFixed(4)).join("|");
  if (!force && key === lastKey) return;
  lastKey = key;
  stage.apply(computeLook(cur));
  updateReadout();
}
function step(dt) {
  const tg = target();
  if (RM || mode === "demo") {
    Object.assign(cur, tg);
  } else {
    const k = 1 - Math.exp(-dt / 1.1);
    for (const w of ["overcast", "rain", "fog"]) cur[w] += (tg[w] - cur[w]) * k;
    const d = ((tg.hour - cur.hour + 36) % 24) - 12;
    cur.hour = Math.abs(d) < 0.002 ? tg.hour : (cur.hour + d * k + 24) % 24;
  }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === "demo") {
    demoT += dt;
    if (demoT >= DEMO_SEG * PRESETS.length) stopDemo(true);
  }
  step(dt);
  render();
  stage.tick(dt);
  requestAnimationFrame(frame);
}
if (RM) {
  render(true);
  setInterval(() => { step(0); render(); }, 30000);
} else {
  requestAnimationFrame(frame);
}
addEventListener("resize", () => { stage.resize(); fitThumbs(); });

// ---------- debug panel ----------
const dbg = $("#debug");
const slider = $("#hour"), sel = $("#weather"), cycleBtn = $("#cycle"), liveBtn = $("#live");
$("#dbg-toggle").addEventListener("click", () => {
  const open = dbg.classList.toggle("open");
  $("#dbg-toggle").setAttribute("aria-expanded", open);
});
function setManual(h, w) {
  if (mode === "demo") stopDemo(false);
  mode = "manual";
  manual = { hour: h, weather: w };
  if (RM) { step(0); render(); }
  syncControls();
}
slider.addEventListener("input", () => {
  setManual(+slider.value, sel.value);
  cur.hour = +slider.value; // scrubbing is direct, weather still eases
  render();
});
sel.addEventListener("change", () => setManual(+slider.value, sel.value));
liveBtn.addEventListener("click", () => { if (mode === "demo") stopDemo(false); mode = "live"; if (RM) { step(0); render(); } syncControls(); });
function stopDemo(finished) {
  mode = "manual";
  const p = PRESETS[0];
  manual = finished ? { hour: p.hour, weather: p.weather } : { hour: cur.hour, weather: weatherName(cur) };
  cycleBtn.textContent = "Cycle demo (30 s)";
  syncControls();
}
cycleBtn.addEventListener("click", () => {
  if (RM) return;
  if (mode === "demo") return stopDemo(false);
  mode = "demo"; demoT = 0;
  cycleBtn.textContent = "Stop demo";
  syncControls();
});
if (RM) {
  cycleBtn.disabled = true;
  cycleBtn.title = "Off: reduced motion is on";
  $("#rm-note").hidden = false;
}
function syncControls() {
  $("#mode").textContent = mode === "live" ? `live · your local time · today's weather: ${todayWeather}` : mode === "demo" ? "demo · sweeping six presets" : "manual · tap Live to go back";
  liveBtn.disabled = mode === "live";
  if (mode !== "demo") { slider.value = manual.hour; sel.value = manual.weather; }
  if (mode === "live") { slider.value = liveHour().toFixed(2); sel.value = todayWeather; }
}
function updateReadout() {
  const name = presetName(cur);
  $("#preset").textContent = name;
  $("#detail").textContent = `${hh(cur.hour)} · ${weatherName(cur)} · ${timeName(cur.hour).toLowerCase()}`;
  if (mode === "demo") { slider.value = cur.hour.toFixed(2); sel.value = weatherName(cur); }
  $("#hour-out").textContent = hh(cur.hour);
  stage.q(".amb-label").textContent = `${hh(cur.hour)} · ${name.toLowerCase()}`;
}
syncControls();

// ---------- contact sheet ----------
const sheet = $("#sheet");
let thumbs = null;
function buildThumbs() {
  thumbs = PRESETS.map((p) => {
    const btn = document.createElement("button");
    btn.className = "thumb";
    btn.innerHTML = `<div class="thumb-frame"><div class="thumb-stage"></div></div><span class="thumb-label"><b>${p.name}</b> ${hh(p.hour)} · ${p.weather}</span>`;
    $(".sheet-grid").appendChild(btn);
    const st = new Stage($(".thumb-stage", btn), { animated: false });
    const s = presetState(p);
    st.apply(computeLook(s));
    st.q(".amb-label").textContent = `${hh(p.hour)} · ${presetName(s).toLowerCase()}`;
    btn.addEventListener("click", () => { setManual(p.hour, p.weather); closeSheet(); });
    return btn;
  });
}
function fitThumbs() {
  if (!thumbs) return;
  for (const b of thumbs) {
    const fr = $(".thumb-frame", b);
    fr.style.setProperty("--k", (fr.clientWidth / 960).toFixed(4));
  }
}
function closeSheet() { sheet.hidden = true; $("#sheet-btn").setAttribute("aria-pressed", "false"); }
$("#sheet-btn").addEventListener("click", () => {
  if (!sheet.hidden) return closeSheet();
  sheet.hidden = false;
  dbg.classList.remove("open");
  $("#dbg-toggle").setAttribute("aria-expanded", "false");
  $("#sheet-btn").setAttribute("aria-pressed", "true");
  if (!thumbs) buildThumbs();
  fitThumbs();
});
$("#sheet-close").addEventListener("click", closeSheet);
addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSheet(); closePanel(); } });

// ---------- nav placeholder panels ----------
const PROJECTS = ["Memex", "Hard 17", "Mosswick", "Monoco", "Lumiere", "Flight award tracker", "Personal AI agent", "Time Travel", "Unciv controller support"];
const POSTS = [
  ["Weekly round up #03: AI and tech", "Jun 24, 2026"],
  ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
  ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"],
  ["books I read in 2023", "Jan 17, 2024"],
  ["advice to my past self", "Jul 13, 2023"],
];
const SECTIONS = {
  projects: `<h2>Projects</h2><ul class="chips">${PROJECTS.map((p) => `<li><a href="#">${p}</a></li>`).join("")}</ul>`,
  writing: `<h2>What Hath God Wrought</h2><ul class="posts">${POSTS.map(([t, d]) => `<li><a href="#">${t}</a><time>${d}</time></li>`).join("")}</ul>`,
  guestbook: `<h2>Guestbook</h2><div class="copy-slot">One line inviting visitors to sign</div><button class="sign">Sign the book</button>`,
  about: `<h2>About</h2><div class="copy-slot">A few lines: about you</div>`,
};
const ui = stage.q(".ui");
const panel = document.createElement("section");
panel.className = "card panel";
panel.hidden = true;
ui.appendChild(panel);
function closePanel() {
  panel.hidden = true;
  ui.querySelectorAll(".tab").forEach((t) => t.classList.remove("on"));
}
ui.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
  const was = t.classList.contains("on");
  closePanel();
  if (was) return;
  t.classList.add("on");
  panel.innerHTML = `<button class="x" aria-label="Close">×</button>${SECTIONS[t.dataset.sec]}<p class="ph">Placeholder: the real page lives here.</p>`;
  panel.hidden = false;
  $(".x", panel).addEventListener("click", closePanel);
  const s = $(".sign", panel);
  if (s) s.addEventListener("click", () => { s.textContent = "Signed (placeholder)"; s.disabled = true; });
}));
