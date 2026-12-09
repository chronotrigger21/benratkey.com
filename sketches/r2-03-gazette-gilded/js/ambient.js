// r2-03 Gilded: the live-ambience layer, using r1-13's model (js/ambience.js, copied unchanged).
// It shifts the newsprint, the shadows, the desk green and the gold's sheen a little between day and night.
// A small debug pill (bottom right) scrubs the hour and weather, and switches the initial's style.

import { computeLook, weatherOfDay, liveHour, WEATHER, timeName, weatherName, hh, hex, mix, css, lerp } from "./ambience.js";
import { setLightBase, initialStyle, setInitialStyle } from "./gild.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
let override = null; // { hour, weather } when scrubbing
let look;

const season = (d = new Date()) => ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer", "Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter"][d.getMonth()];

function stateNow() {
  const hour = override?.hour ?? liveHour();
  const w = override?.weather ?? weatherOfDay();
  return { hour, ...WEATHER[w], w };
}

export function ambienceLabel() {
  const st = stateNow();
  const w = weatherName(st), t = timeName(st.hour);
  const wl = { clear: "Fair", overcast: "Overcast", rain: "Rain", fog: "Fog" }[w];
  return `${season()} · ${wl} · ${t === "Lamplit night" ? "Night" : t}`;
}

function apply() {
  const st = stateNow();
  look = computeLook(st);
  const base = hex("#efe6d2");
  const paper = mix(base, look.ui.paper, 0.55);
  const night = 1 - look.day;
  root.style.setProperty("--paper", css(paper));
  root.style.setProperty("--paper-2", css(paper.map((v) => v * 0.955)));
  root.style.setProperty("--desk", css(mix(hex("#26301f"), hex("#192017"), night)));
  root.style.setProperty("--shx", look.ui.shx.toFixed(2) + "px");
  root.style.setProperty("--shy", look.ui.shy.toFixed(2) + "px");
  root.style.setProperty("--sh-blur", look.ui.blur.toFixed(1) + "px");
  root.style.setProperty("--sh-a", look.ui.alpha.toFixed(3));
  root.style.setProperty("--glow-a", (night * 0.16 + look.warm * 0.06).toFixed(3));
  root.style.setProperty("--sheen-hi", css(mix(hex("#fff6dc"), hex("#ffd08e"), Math.min(1, night * 0.85 + look.warm * 0.6))));
  root.style.setProperty("--sheen-lo", css(mix(hex("#f6e2ae"), hex("#e9a75a"), Math.min(1, night * 0.7 + look.warm * 0.5))));
  root.style.setProperty("--sheen-a", lerp(0.72, 0.9, look.day * (1 - look.oc * 0.4)).toFixed(3));
  // the idle light rests where the sun (or the moon) is
  const src = look.sun.opacity > 0.15 || look.day > 0.5 ? look.sun : look.moon;
  setLightBase(0.12 + (src.x / 100) * 0.76, Math.max(0.05, Math.min(0.6, src.y / 100 * 0.7)));
  document.querySelectorAll("[data-weather]").forEach((el) => (el.textContent = ambienceLabel()));
  const pill = document.getElementById("ambPill");
  if (pill) pill.querySelector("span").textContent = `${hh(st.hour)} · ${ambienceLabel().split(" · ")[1]}${override ? " · scrubbed" : ""}`;
  const slider = document.getElementById("ambHour");
  if (slider && !override) slider.value = st.hour.toFixed(2);
}

export function startAmbience() {
  buildPanel();
  apply();
  setInterval(() => { if (!override) apply(); }, reduce ? 60000 : 30000);
}

function buildPanel() {
  const pill = document.createElement("button");
  pill.type = "button"; pill.id = "ambPill"; pill.className = "amb-pill";
  pill.setAttribute("aria-expanded", "false"); pill.setAttribute("aria-controls", "ambPanel");
  pill.innerHTML = `<b>dev · ambience</b><span></span>`;
  const panel = document.createElement("div");
  panel.id = "ambPanel"; panel.className = "amb-panel"; panel.hidden = true;
  panel.innerHTML = `
    <p class="amb-h">Ambience <button type="button" class="amb-x" aria-label="Close">×</button></p>
    <label>Hour <output id="ambOut"></output><input type="range" id="ambHour" min="0" max="24" step="0.05"></label>
    <label>Weather <select id="ambW"><option value="">of the day</option>${Object.keys(WEATHER).map((w) => `<option>${w}</option>`).join("")}</select></label>
    <div class="amb-row"><button type="button" id="ambLive">Live</button><span id="ambName"></span></div>
    <p class="amb-h2">Gilded initial</p>
    <div class="amb-row seg" role="group" aria-label="Initial style">
      <button type="button" data-style="boxed">Boxed</button><button type="button" data-style="bare">Bare</button>
    </div>`;
  document.body.append(pill, panel);
  const hour = panel.querySelector("#ambHour"), out = panel.querySelector("#ambOut"), sel = panel.querySelector("#ambW"), name = panel.querySelector("#ambName");
  const sync = () => {
    out.textContent = hh(+hour.value);
    name.textContent = ambienceLabel();
    panel.querySelectorAll("[data-style]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.style === initialStyle())));
  };
  const toggle = (open) => { panel.hidden = !open; pill.setAttribute("aria-expanded", String(open)); if (open) { hour.value = stateNow().hour; sync(); } };
  pill.addEventListener("click", () => toggle(panel.hidden));
  panel.querySelector(".amb-x").addEventListener("click", () => toggle(false));
  hour.addEventListener("input", () => { override = { hour: +hour.value, weather: sel.value || undefined }; apply(); sync(); });
  sel.addEventListener("change", () => { override = { hour: +hour.value, weather: sel.value || undefined }; apply(); sync(); });
  panel.querySelector("#ambLive").addEventListener("click", () => { override = null; sel.value = ""; apply(); hour.value = stateNow().hour; sync(); });
  panel.querySelectorAll("[data-style]").forEach((b) => b.addEventListener("click", () => { setInitialStyle(b.dataset.style); sync(); }));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) toggle(false); });
}
