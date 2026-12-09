// r2-04 Evening edition: router, ambience hookup, masthead fitting, dev panel.
import { BY_SLUG, POSTS } from "./data.js";
import { frontPage, postPage, issuesPage, morguePage, wirePage, notFound, ICONS, stars, starsFor, fmtDate } from "./views.js";
import { apply, current, setHour, setWeather, goLive, editionOf, weatherWord, PRESET_HOURS } from "./edition.js";
import { runWire, stopWire, getSeen, unseenCount, markAllBut, resetSeen } from "./wire.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $("#view");
apply();
let route = { name: "front" };

// ---------- routing (hash routes survive a reload; back button works) ----------
function parseRoute() {
  const h = location.hash.replace(/^#\/?/, "");
  const [a, b] = h.split("/");
  if (!a) return { name: "front" };
  if (a === "wire") return { name: "wire" };
  if (a === "post") return { name: "post", slug: b };
  if (a === "issues") return { name: "issues", ym: b };
  if (a === "edition" && /^\d{4}-\d{2}-\d{2}$/.test(b || "") && POSTS.some((p) => p.date === b)) return { name: "edition", date: b };
  if (a === "morgue") return { name: "morgue" };
  return { name: "missing" };
}

function render() {
  stopWire();
  route = parseRoute();
  const ed = editionOf(current().hour);
  const navKey = { front: "front", edition: "issues", issues: "issues", wire: "wire", morgue: "morgue" }[route.name];
  document.body.dataset.view = route.name === "wire" ? "wire" : route.name;
  $$("[data-nav]").forEach((a) => (a.dataset.nav === navKey ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));

  let html, title;
  switch (route.name) {
    case "front": html = frontPage({ seen: getSeen(), edition: ed }); title = "What Hath God Wrought"; break;
    case "edition": html = frontPage({ asOf: route.date, edition: ed }); title = `Back issue, ${fmtDate(route.date)}`; break;
    case "post": html = postPage(route.slug, ed); title = BY_SLUG[route.slug]?.title || "Not found"; break;
    case "issues": html = issuesPage(route.ym); title = "Back issues"; break;
    case "morgue": html = morguePage(); title = "The morgue"; break;
    case "wire": html = wirePage(); title = "The Wire"; break;
    default: html = notFound(); title = "Not found";
  }
  document.title = `${title} · What Hath God Wrought · benratkey.com`;
  view.innerHTML = html;
  scrollTo({ top: 0, behavior: "instant" });
  view.focus({ preventScroll: true });
  syncAmb();
  if ($(".masthead", view)) fitMasthead();
  if (route.name === "wire") {
    runWire();
    $("#replay")?.addEventListener("click", () => { resetSeen(); runWire(); });
  }
}
addEventListener("hashchange", render);

// ---------- the ambience shows up in the ears, dateline and running heads ----------
function syncAmb() {
  const st = current();
  const ed = editionOf(st.hour);
  const H = Math.floor(st.hour), M = Math.floor((st.hour - H) * 60);
  const time = `${((H + 11) % 12) + 1}:${String(M).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`;
  $$('[data-amb="edition"]').forEach((el) => (el.textContent = ed.name));
  $$('[data-amb="edition-lc"]').forEach((el) => (el.textContent = ed.name.toLowerCase()));
  $$('[data-amb="time"]').forEach((el) => (el.textContent = `Set at ${time}`));
  $$('[data-amb="weather"]').forEach((el) => (el.textContent = weatherWord(st.weather, st.hour)));
  $$('[data-amb="icon"]').forEach((el) => (el.innerHTML = ICONS[ed.id]));
  $$('[data-amb="stars"]').forEach((el) => { el.innerHTML = stars(starsFor(ed.id)); el.title = `${starsFor(ed.id)}-star edition`; });
  // dev panel readout
  $("#devEdition").textContent = ed.name;
  $("#devTime").textContent = `${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")} · ${st.weather}${st.weatherOverride ? "" : " (of the day)"}`;
  $("#devLive").textContent = st.live ? "live" : "scrubbing";
  const sl = $("#devHour"); if (document.activeElement !== sl) sl.value = st.hour.toFixed(2);
  $("#devWeather").value = st.weatherOverride ? st.weather : "";
  $$("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === ed.id)));
}
addEventListener("ambience", syncAmb);

function syncBadge() {
  const n = unseenCount();
  const b = $("#navNew");
  b.hidden = !n; b.textContent = n;
  b.title = `${n} unseen telegram${n === 1 ? "" : "s"}`;
}
addEventListener("wire-seen", syncBadge);

// ---------- masthead fit (from r1-26) ----------
const SCALE = 1.18;
function fitMasthead() {
  const mast = $(".masthead", view), line = $(".mh-line", view);
  if (!mast || !line) return;
  mast.classList.toggle("stack", innerWidth < 640);
  mast.style.fontSize = "100px";
  const avail = mast.clientWidth, natural = line.offsetWidth;
  if (!avail || !natural) return;
  mast.style.fontSize = Math.min(150, (100 * avail) / (natural * SCALE)).toFixed(2) + "px";
}
document.fonts.ready.then(fitMasthead);
document.fonts.addEventListener("loadingdone", fitMasthead);
addEventListener("resize", fitMasthead);

// ---------- placeholders ----------
const toastEl = $("#toast"); let toastT;
function toast(html) {
  toastEl.hidden = true; void toastEl.offsetWidth;
  toastEl.innerHTML = html; toastEl.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2600);
}
document.addEventListener("click", (e) => {
  const ph = e.target.closest("[data-placeholder]");
  if (ph) { e.preventDefault(); toast(`<b>${ph.dataset.placeholder}</b> · not in this prototype`); }
});

// ---------- dev panel: scrub the time of day and weather ----------
const pill = $("#devPill"), panel = $("#devPanel");
pill.addEventListener("click", () => {
  panel.hidden = !panel.hidden;
  pill.setAttribute("aria-expanded", String(!panel.hidden));
});
$("#devHour").addEventListener("input", (e) => setHour(+e.target.value));
$$("[data-preset]").forEach((b) => b.addEventListener("click", () => setHour(PRESET_HOURS[b.dataset.preset], true)));
$("#devWeather").addEventListener("change", (e) => setWeather(e.target.value));
$("#devLiveBtn").addEventListener("click", goLive);
$("#devTwoNew").addEventListener("click", () => {
  markAllBut(2);
  toast("Wire: the two newest telegrams are <b>unseen</b> again");
  if (route.name === "wire") runWire(); else if (route.name === "front") render();
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; pill.setAttribute("aria-expanded", "false"); } });

syncBadge();
render();
