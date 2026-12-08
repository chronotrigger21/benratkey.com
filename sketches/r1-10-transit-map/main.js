// r1-10 Transit map. Plain SVG + pointer events, no libraries.
const NS = "http://www.w3.org/2000/svg";
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SHEET = { x: 0, y: 40, w: 1720, h: 920 };
const SHEET_FILL = "#f4ecda";

// ---------------------------------------------------------------- data
// Lines: schematic polylines (only 0/45/90° segments). Bends are rounded at draw time.
const LINES = {
  w: { name: "Writing", color: "#2f3b26", w: 9, pts: [[80, 720], [490, 720], [570, 640], [1430, 640], [1510, 720], [1600, 720]] },
  l: { name: "Life", color: "#8f9c74", w: 5, pts: [[610, 470], [610, 780], [1030, 780], [1030, 470]] },
  t: { name: "Tools", color: "#7a2e28", w: 9, pts: [[90, 314], [730, 314], [900, 484], [900, 640]] },
  g: { name: "Games", color: "#6f7446", w: 9, pts: [[440, 100], [440, 300], [1200, 300], [1200, 880]] },
  a: { name: "AI", color: "#6c5a8e", w: 9, pts: [[1580, 120], [1370, 330], [1370, 740], [1470, 840]] },
};
const LEGEND_ORDER = ["g", "a", "t", "w", "l"];

// kind: project | post | section. lab: label side. tick: tick side (plain stations).
// term: line terminus. y2: second line runs parallel (capsule interchange).
const STATIONS = [
  { id: "mosswick", name: "Mosswick", kind: "project", lines: ["g"], x: 440, y: 100, term: true, lab: "n" },
  { id: "flight", name: "Flight award tracker", label: ["Flight award", "tracker"], kind: "project", lines: ["t"], x: 90, y: 314, term: true, lab: "n" },
  { id: "lumiere", name: "Lumiere", kind: "project", lines: ["t"], x: 210, y: 314, tick: "s", lab: "s" },
  { id: "monoco", name: "Monoco", kind: "project", lines: ["t"], x: 320, y: 314, tick: "s", lab: "s" },
  { id: "unciv", name: "Unciv controller support", label: ["Unciv controller", "support"], kind: "project", lines: ["g", "t"], x: 540, y: 300, y2: 314, lab: "s" },
  { id: "hard17", name: "Hard 17", kind: "project", lines: ["g", "t"], x: 660, y: 300, y2: 314, lab: "s" },
  { id: "memex", name: "Memex", kind: "project", lines: ["t", "w"], x: 900, y: 640, lab: "s" },
  { id: "timetravel", name: "Time Travel", kind: "project", lines: ["a"], x: 1370, y: 440, tick: "e", lab: "e" },
  { id: "agent", name: "Personal AI agent", kind: "project", lines: ["a"], x: 1470, y: 840, term: true, lab: "e" },

  { id: "beast", name: "worldview interview with BEAST", label: ["worldview", "interview with", "BEAST"], kind: "post", date: "Oct 30, 2021", lines: ["w"], x: 190, y: 720, tick: "n", lab: "n" },
  { id: "deepfates", name: "worldview interview with deepfates", label: ["worldview", "interview with", "deepfates"], kind: "post", date: "Dec 15, 2021", lines: ["w"], x: 300, y: 720, tick: "n", lab: "n" },
  { id: "letter", name: "an open letter to jesus christ", label: ["an open letter", "to jesus christ"], kind: "post", date: "Jan 30, 2022", lines: ["w"], x: 410, y: 720, tick: "n", lab: "n" },
  { id: "philly", name: "Philadelphia and Vibecamp", label: ["Philadelphia and", "Vibecamp"], kind: "post", date: "Jun 12, 2023", lines: ["w", "l"], x: 610, y: 640, lab: "nw" },
  { id: "advice", name: "advice to my past self", label: ["advice to", "my past self"], kind: "post", date: "Jul 13, 2023", lines: ["w"], x: 710, y: 640, tick: "n", lab: "n" },
  { id: "books", name: "books I read in 2023", label: ["books I read", "in 2023"], kind: "post", date: "Jan 17, 2024", lines: ["w"], x: 810, y: 640, tick: "s", lab: "s" },
  { id: "wr01", name: "Weekly round up #01: Personal updates from Oregon", label: ["Weekly round up #01", "Personal updates", "from Oregon"], kind: "post", date: "May 27, 2026", lines: ["w", "l"], x: 1030, y: 640, lab: "ne" },
  { id: "wr02", name: "Weekly round up #02: Games and emulation", label: ["Weekly round up #02", "Games and emulation"], kind: "post", date: "Jun 11, 2026", lines: ["w", "g"], x: 1200, y: 640, lab: "ne" },
  { id: "wr03", name: "Weekly round up #03: AI and tech", label: ["Weekly round up #03", "AI and tech"], kind: "post", date: "Jun 24, 2026", lines: ["w", "a"], x: 1370, y: 640, lab: "ne" },

  { id: "friends", name: "Friends", kind: "section", lines: ["w"], x: 80, y: 720, term: true, lab: "n" },
  { id: "whgw", name: "What Hath God Wrought", kind: "section", sub: "Writing", lines: ["w"], x: 1600, y: 720, term: true, lab: "s" },
  { id: "about", name: "About", kind: "section", lines: ["l"], x: 610, y: 470, term: true, lab: "n" },
  { id: "contact", name: "Contact", kind: "section", lines: ["l"], x: 1030, y: 470, term: true, lab: "n" },
  { id: "guestbook", name: "Guestbook", kind: "section", lines: ["g"], x: 1200, y: 880, term: true, lab: "s" },
  { id: "colophon", name: "Colophon", kind: "section", lines: ["a"], x: 1580, y: 120, term: true, lab: "e" },
];
const byId = Object.fromEntries(STATIONS.map((s) => [s.id, s]));

// ---------------------------------------------------------------- svg helpers
const svg = document.getElementById("map");
const world = document.getElementById("world");
function el(tag, attrs = {}, parent = world) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent && parent.appendChild(n);
  return n;
}
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; };

function roundedPath(pts, r = 30) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay, la] = unit(pts[i - 1], pts[i]);
    const [bx, by, lb] = unit(pts[i], pts[i + 1]);
    const rr = Math.min(r, la / 2, lb / 2);
    const [vx, vy] = pts[i];
    d += ` L${vx - ax * rr} ${vy - ay * rr} Q${vx} ${vy} ${vx + bx * rr} ${vy + by * rr}`;
  }
  const z = pts[pts.length - 1];
  return d + ` L${z[0]} ${z[1]}`;
}

// ---------------------------------------------------------------- build
const DIRS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const lineGroups = {};
const linePaths = {};
const stationEls = {}; // id -> {nodes: [], lbl}

function build() {
  // sheet
  const sheet = el("g", { class: "sheet" });
  el("rect", { x: SHEET.x, y: SHEET.y, width: SHEET.w, height: SHEET.h, rx: 4, fill: SHEET_FILL, filter: "url(#sheet-shadow)" }, sheet);
  el("rect", { x: SHEET.x + 12, y: SHEET.y + 12, width: SHEET.w - 24, height: SHEET.h - 24, fill: "none", stroke: "#2a2a22", "stroke-width": 1.5, opacity: 0.55 }, sheet);
  el("rect", { x: SHEET.x + 17, y: SHEET.y + 17, width: SHEET.w - 34, height: SHEET.h - 34, fill: "none", stroke: "#2a2a22", "stroke-width": 0.6, opacity: 0.4 }, sheet);

  // river (cosmetic geography), clipped to the sheet
  const river = el("g", { "clip-path": "url(#sheet-clip)" });
  const rd = roundedPath([[-40, 214], [376, 214], [446, 144], [770, 144], [850, 224], [1104, 224], [1236, 92], [1236, -40]], 46);
  el("path", { d: rd, fill: "none", stroke: "#c9cdbb", "stroke-width": 40, "stroke-linejoin": "round" }, river);
  el("path", { d: rd, fill: "none", stroke: "#d7d9c6", "stroke-width": 32, "stroke-linejoin": "round" }, river);

  // compass + scale note, bottom right of sheet
  const cx = 1664, cy = 872;
  const comp = el("g", { opacity: 0.7 });
  el("circle", { cx, cy, r: 22, fill: "none", stroke: "#8a7d5e", "stroke-width": 1.2 }, comp);
  el("path", { d: `M${cx} ${cy - 30} L${cx + 6} ${cy} L${cx} ${cy + 4} L${cx - 6} ${cy} Z`, fill: "#7a2e28" }, comp);
  el("path", { d: `M${cx} ${cy + 30} L${cx + 6} ${cy} L${cx - 6} ${cy} Z`, fill: "#8a7d5e" }, comp);
  const nT = el("text", { x: cx, y: cy - 36, "text-anchor": "middle", class: "sheet-note" }, comp); nT.textContent = "N";
  const nt = el("text", { x: SHEET.x + SHEET.w - 32, y: SHEET.y + SHEET.h - 30, "text-anchor": "end", class: "sheet-note" }); nt.textContent = "Diagram not to scale";

  // lines, with their ticks and terminus bars inside the line's group
  for (const id of ["l", "w", "t", "g", "a"]) {
    const L = LINES[id];
    const g = el("g", { class: "linegrp", "data-lines": id });
    lineGroups[id] = g;
    const d = roundedPath(L.pts);
    el("path", { d, fill: "none", stroke: SHEET_FILL, "stroke-width": L.w + 7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    linePaths[id] = el("path", { d, fill: "none", stroke: L.color, "stroke-width": L.w, "stroke-linecap": "butt", "stroke-linejoin": "round" }, g);
  }

  const stG = el("g", { class: "stations" });
  const lblG = el("g", { class: "labels" });
  trainG = el("g", { class: "trains" });
  const hitG = el("g", { class: "hits" });

  for (const s of STATIONS) {
    const nodes = [];
    const lines = s.lines.join(" ");
    const L = LINES[s.lines[0]];
    if (s.lines.length > 1) {
      if (s.y2 != null) {
        nodes.push(el("rect", { class: "st", "data-lines": lines, x: s.x - 10, y: s.y - 10, width: 20, height: s.y2 - s.y + 20, rx: 10, fill: SHEET_FILL, stroke: "#2a2a22", "stroke-width": 3.5 }, stG));
      } else {
        nodes.push(el("circle", { class: "st", "data-lines": lines, cx: s.x, cy: s.y, r: 10, fill: SHEET_FILL, stroke: "#2a2a22", "stroke-width": 3.5 }, stG));
      }
    } else if (s.term) {
      // perpendicular bar at the end of the line
      const pts = L.pts;
      const atStart = pts[0][0] === s.x && pts[0][1] === s.y;
      const [dx, dy] = atStart ? unit(pts[1], pts[0]) : unit(pts[pts.length - 2], pts[pts.length - 1]);
      const half = L.w / 2 + 9;
      nodes.push(el("line", { class: "st", "data-lines": lines, x1: s.x - dy * half, y1: s.y + dx * half, x2: s.x + dy * half, y2: s.y - dx * half, stroke: L.color, "stroke-width": L.w }, lineGroups[s.lines[0]]));
      s._out = [dx, dy];
    } else if (s.tick) {
      const [dx, dy] = DIRS[s.tick];
      const len = L.w / 2 + 7;
      nodes.push(el("line", { class: "st", "data-lines": lines, x1: s.x, y1: s.y, x2: s.x + dx * len, y2: s.y + dy * len, stroke: L.color, "stroke-width": L.w * 0.95 }, lineGroups[s.lines[0]]));
    }
    const lbl = drawLabel(s, lblG);
    const hit = el("circle", { class: "hit", "data-station": s.id, cx: s.x, cy: s.y2 ? (s.y + s.y2) / 2 : s.y, r: 22, fill: "transparent" }, hitG);
    hit.setAttribute("role", "button");
    hit.setAttribute("aria-label", s.name);
    lbl.setAttribute("data-station", s.id);
    lbl.classList.add("hit");
    stationEls[s.id] = { nodes, lbl, hit };
    for (const h of [hit, lbl]) {
      h.addEventListener("pointerenter", () => lbl.classList.add("hover"));
      h.addEventListener("pointerleave", () => lbl.classList.remove("hover"));
    }
  }
  haloG = el("g", { class: "halo" });
  world.insertBefore(haloG, stG);
}
let trainG, haloG;

function drawLabel(s, parent) {
  const lines = s.label || [s.name];
  const n = lines.length;
  const isPlate = s.kind === "section";
  const lh = isPlate ? 15 : s.kind === "project" ? 17 : 15.5;
  const off = s.lines.length > 1 ? 16 : s.term ? 20 : 17;
  const yTop = s.y, yBot = s.y2 ?? s.y;
  let x = s.x, y0, anchor = "middle";
  switch (s.lab) {
    case "n": y0 = yTop - off - (isPlate ? 6 : 2) - (n - 1) * lh; break;
    case "s": y0 = yBot + off + (isPlate ? 16 : 10); break;
    case "e": x = s.x + off + (isPlate ? 4 : 0); anchor = "start"; y0 = s.y + 5 - ((n - 1) * lh) / 2; break;
    case "w": x = s.x - off; anchor = "end"; y0 = s.y + 5 - ((n - 1) * lh) / 2; break;
    case "ne": x = s.x + 13; anchor = "start"; y0 = s.y - 16 - (n - 1) * lh; break;
    case "nw": x = s.x - 13; anchor = "end"; y0 = s.y - 16 - (n - 1) * lh; break;
  }
  const g = el("g", { class: `${isPlate ? "plate" : "lbl"} ${s.kind}`, "data-lines": s.lines.join(" ") }, parent);
  const t = el("text", { x, y: y0, "text-anchor": anchor }, g);
  lines.forEach((line, i) => {
    const ts = el("tspan", { x, dy: i ? lh : 0 }, t);
    if (s.kind === "post" && i > 0 && /^Weekly/.test(lines[0])) ts.setAttribute("class", "sub");
    ts.textContent = line;
  });
  if (isPlate) {
    s._plateText = t;
    s._plateG = g;
  }
  return g;
}

function sizePlates() {
  for (const s of STATIONS) {
    if (!s._plateText) continue;
    s._plateG.querySelector("rect")?.remove();
    const b = s._plateText.getBBox();
    const r = el("rect", { x: b.x - 9, y: b.y - 5, width: b.width + 18, height: b.height + 10, rx: 5 }, null);
    s._plateG.insertBefore(r, s._plateText);
  }
}

// ---------------------------------------------------------------- line order (for neighbours and trains)
const lineStops = {}; // line -> [{id, len}]
function measureLines() {
  for (const [id, path] of Object.entries(linePaths)) {
    const total = path.getTotalLength();
    const samples = [];
    for (let l = 0; l <= total; l += 2) { const p = path.getPointAtLength(l); samples.push([l, p.x, p.y]); }
    const stops = STATIONS.filter((s) => s.lines.includes(id)).map((s) => {
      let best = Infinity, bl = 0;
      for (const [l, x, y] of samples) {
        const d = Math.min(Math.hypot(x - s.x, y - s.y), s.y2 != null ? Math.hypot(x - s.x, y - s.y2) : Infinity);
        if (d < best) { best = d; bl = l; }
      }
      return { id: s.id, len: bl };
    });
    stops.sort((a, b) => a.len - b.len);
    lineStops[id] = stops;
    LINES[id].total = total;
  }
}

// ---------------------------------------------------------------- view (pan / zoom / glide)
const view = { s: 1, tx: 0, ty: 0 };
let minS = 0.2, maxS = 2.6;
const isPhone = () => innerWidth <= 700;
function apply() { world.setAttribute("transform", `translate(${view.tx.toFixed(2)} ${view.ty.toFixed(2)}) scale(${view.s.toFixed(4)})`); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function safeRect() {
  // the part of the screen not covered by the panel/card (phone stacks them vertically)
  let top = 0, bottom = innerHeight, left = 0, right = innerWidth;
  if (isPhone()) {
    top = document.getElementById("panel").getBoundingClientRect().bottom;
    const card = document.getElementById("card");
    if (!card.hidden) bottom = card.getBoundingClientRect().top;
  } else {
    const card = document.getElementById("card");
    if (!card.hidden) right = card.getBoundingClientRect().left;
  }
  return { left, top, right, bottom, w: right - left, h: bottom - top };
}

function fitBox(x, y, w, h, pad = 24, rect = safeRect(), cap = maxS) {
  const s = Math.min(cap, (rect.w - pad * 2) / w, (rect.h - pad * 2) / h);
  return { s, tx: rect.left + rect.w / 2 - (x + w / 2) * s, ty: rect.top + rect.h / 2 - (y + h / 2) * s };
}
function wholeMap() {
  const r = { left: 0, top: isPhone() ? document.getElementById("panel").getBoundingClientRect().bottom : 0, right: innerWidth, bottom: innerHeight };
  r.w = r.right - r.left; r.h = r.bottom - r.top;
  return fitBox(SHEET.x, SHEET.y, SHEET.w, SHEET.h, isPhone() ? 8 : 22, r);
}
function initialView() {
  if (!isPhone()) return wholeMap();
  const r = safeRect();
  const s = 0.74;
  return { s, tx: r.left + r.w / 2 - 900 * s, ty: r.top + r.h / 2 - 540 * s };
}

let glideRaf = 0;
function glideTo(target, ms = 1100) {
  cancelAnimationFrame(glideRaf);
  if (REDUCED || ms === 0) { Object.assign(view, target); apply(); return; }
  const from = { ...view }, t0 = performance.now();
  // zoom in log space so it feels even
  const ls0 = Math.log(from.s), ls1 = Math.log(target.s);
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const s = Math.exp(ls0 + (ls1 - ls0) * e);
    // interpolate the screen position of the target centre to avoid swing
    const cxW0 = (innerWidth / 2 - from.tx) / from.s, cyW0 = (innerHeight / 2 - from.ty) / from.s;
    const cxW1 = (innerWidth / 2 - target.tx) / target.s, cyW1 = (innerHeight / 2 - target.ty) / target.s;
    const cx = cxW0 + (cxW1 - cxW0) * e, cy = cyW0 + (cyW1 - cyW0) * e;
    view.s = s; view.tx = innerWidth / 2 - cx * s; view.ty = innerHeight / 2 - cy * s;
    apply();
    if (k < 1) glideRaf = requestAnimationFrame(step);
  };
  glideRaf = requestAnimationFrame(step);
}
function zoomAt(px, py, factor) {
  const ns = clamp(view.s * factor, minS, maxS);
  const wx = (px - view.tx) / view.s, wy = (py - view.ty) / view.s;
  view.s = ns; view.tx = px - wx * ns; view.ty = py - wy * ns;
  apply();
}

// pointers
const pointers = new Map();
let gesture = null, down = null;
function startGesture() {
  const pts = [...pointers.values()];
  if (pts.length === 1) gesture = { type: "pan", x: pts[0].x, y: pts[0].y, tx: view.tx, ty: view.ty };
  else if (pts.length >= 2) {
    const [a, b] = pts;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    gesture = { type: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y) || 1, wx: (mx - view.tx) / view.s, wy: (my - view.ty) / view.s, s: view.s };
  } else gesture = null;
}
svg.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  cancelAnimationFrame(glideRaf);
  svg.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, target: e.target, moved: false };
  else if (down) down.moved = true;
  startGesture();
});
svg.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gesture) return;
  if (gesture.type === "pan") {
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (down && Math.hypot(dx, dy) > 7) { down.moved = true; svg.classList.add("dragging"); }
    if (down && !down.moved) return;
    view.tx = gesture.tx + dx; view.ty = gesture.ty + dy;
  } else {
    const [a, b] = [...pointers.values()];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const ns = clamp(gesture.s * (Math.hypot(a.x - b.x, a.y - b.y) / gesture.d), minS, maxS);
    view.s = ns; view.tx = mx - gesture.wx * ns; view.ty = my - gesture.wy * ns;
  }
  apply();
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size === 0) {
    svg.classList.remove("dragging");
    if (e.type === "pointerup" && down && !down.moved) tap(down.target);
    down = null;
  }
  startGesture();
}
svg.addEventListener("pointerup", endPointer);
svg.addEventListener("pointercancel", endPointer);
svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  cancelAnimationFrame(glideRaf);
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
}, { passive: false });

function tap(target) {
  const hit = target.closest?.("[data-station]");
  if (hit) selectStation(hit.getAttribute("data-station"));
  else closeCard();
}

document.querySelector(".zoom").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const r = safeRect();
  const cx = r.left + r.w / 2, cy = r.top + r.h / 2;
  const z = b.dataset.zoom;
  if (z === "fit") return glideTo(wholeMap());
  const target = { ...view };
  const ns = clamp(view.s * (z === "in" ? 1.5 : 1 / 1.5), minS, maxS);
  const wx = (cx - view.tx) / view.s, wy = (cy - view.ty) / view.s;
  glideTo({ s: ns, tx: cx - wx * ns, ty: cy - wy * ns }, 450);
});

// ---------------------------------------------------------------- line focus
let focusLine = null;
function buildLegend() {
  const list = document.getElementById("line-list");
  for (const id of LEGEND_ORDER) {
    const L = LINES[id];
    const b = document.createElement("button");
    b.className = "line-btn" + (L.w < 8 ? " thin" : "");
    b.dataset.line = id;
    b.style.setProperty("--c", L.color);
    b.setAttribute("aria-pressed", "false");
    b.innerHTML = `<span class="sw"></span>${L.name}<span class="count">${lineStops[id].length} stops</span>`;
    b.addEventListener("click", () => setFocus(focusLine === id ? null : id, true));
    list.appendChild(b);
  }
}
function setFocus(id, move) {
  focusLine = id;
  const list = document.getElementById("line-list");
  list.classList.toggle("has-sel", !!id);
  list.querySelectorAll(".line-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.line === id)));
  world.querySelectorAll("[data-lines]").forEach((n) => {
    const ls = n.getAttribute("data-lines").split(" ");
    n.classList.toggle("dim", !!id && !ls.includes(id));
  });
  // lift the focused line above the others
  if (id) world.insertBefore(lineGroups[id], lineGroups.a.nextSibling);
  else for (const k of ["l", "w", "t", "g", "a"]) world.insertBefore(lineGroups[k], haloG);
  if (id && move) {
    const b = linePaths[id].getBBox();
    const pad = 90;
    const t = fitBox(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2, 10, safeRect(), isPhone() ? 1.0 : 1.15);
    glideTo(t);
  } else if (!id && move && !isPhone()) glideTo(wholeMap());
}

// ---------------------------------------------------------------- station card
const card = document.getElementById("card");
let selected = null;
const KIND = { project: "Project", post: "Post", section: "Section" };
function badge(id) {
  const L = LINES[id];
  return `<span class="badge" style="--c:${L.color}"><i>${L.name[0]}</i>${L.name} line</span>`;
}
function listNames(ids) {
  const n = ids.map((i) => LINES[i].name);
  return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0];
}
function selectStation(id) {
  const s = byId[id];
  selected = id;
  card.querySelector(".card-kind").textContent =
    s.kind === "post" ? `Post · ${s.date}` : s.kind === "section" ? `Section${s.sub ? " · " + s.sub : ""}` : KIND[s.kind];
  card.querySelector(".card-name").textContent = s.name;
  let lines = s.lines.map(badge).join("");
  if (s.lines.length > 1) lines += `<div class="change">Change here for the ${listNames(s.lines)} lines</div>`;
  else if (s.term) lines += `<div class="change">End of the line</div>`;
  card.querySelector(".card-lines").innerHTML = lines;
  card.querySelector(".card-copy").textContent =
    s.kind === "post" ? "One line: what this post is about" : s.kind === "section" ? `One line: what's at ${s.name}` : `One line: what ${s.name} is`;
  const rides = card.querySelector(".rides");
  rides.innerHTML = "";
  for (const lid of s.lines) {
    const stops = lineStops[lid];
    const i = stops.findIndex((x) => x.id === id);
    const prev = stops[i - 1], next = stops[i + 1];
    const row = document.createElement("div");
    row.className = "ride";
    row.style.setProperty("--c", LINES[lid].color);
    const mk = (st, cls, arrow) => {
      const b = document.createElement("button");
      b.className = cls;
      if (st) { b.textContent = cls === "prev" ? `‹ ${byId[st.id].name}` : `${byId[st.id].name} ›`; b.onclick = () => selectStation(st.id); }
      else { b.textContent = "terminus"; b.disabled = true; }
      return b;
    };
    row.append(mk(prev, "prev"), Object.assign(document.createElement("span"), { className: "rl", title: LINES[lid].name }), mk(next, "next"));
    rides.appendChild(row);
  }
  const a = card.querySelector(".alight");
  a.href = `#${id}`;
  card.querySelector(".alight-note").hidden = true;
  card.hidden = false;
  document.body.classList.add("card-open");
  // restart entrance animation
  card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";

  // halo
  haloG.innerHTML = "";
  const color = LINES[s.lines[0]].color;
  el("circle", { class: "sel-halo", cx: s.x, cy: s.y2 ? (s.y + s.y2) / 2 : s.y, r: 20, stroke: color }, haloG);

  // glide so the station sits in the clear part of the screen
  requestAnimationFrame(() => {
    const r = safeRect();
    const sx = view.s * s.x + view.tx, sy = view.s * (s.y2 ? (s.y + s.y2) / 2 : s.y) + view.ty;
    const margin = 70;
    const inside = sx > r.left + margin && sx < r.right - margin && sy > r.top + margin && sy < r.bottom - margin;
    const ns = isPhone() ? Math.max(view.s, 0.78) : view.s;
    if (!inside || ns !== view.s) {
      glideTo({ s: ns, tx: r.left + r.w / 2 - s.x * ns, ty: r.top + r.h / 2 - (s.y2 ? (s.y + s.y2) / 2 : s.y) * ns }, 900);
    }
  });
}
function closeCard() {
  if (card.hidden) return;
  card.hidden = true;
  selected = null;
  haloG.innerHTML = "";
  document.body.classList.remove("card-open");
}
card.querySelector(".close").addEventListener("click", closeCard);
card.querySelector(".alight").addEventListener("click", () => { card.querySelector(".alight-note").hidden = false; });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!card.hidden) closeCard(); else if (focusLine) setFocus(null, true); }
});

// keyboard access to stations
function makeFocusable() {
  for (const s of STATIONS) {
    const h = stationEls[s.id].hit;
    h.setAttribute("tabindex", "0");
    h.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectStation(s.id); } });
  }
}

// ---------------------------------------------------------------- trains
const trains = [];
function setupTrains() {
  if (REDUCED) return;
  for (const id of LEGEND_ORDER) {
    const stops = lineStops[id];
    const L = LINES[id];
    const start = (LEGEND_ORDER.indexOf(id) * 2) % stops.length;
    const g = el("g", { class: "train", "data-lines": id }, trainG);
    el("circle", { r: L.w < 8 ? 4.5 : 6, fill: SHEET_FILL, stroke: L.color, "stroke-width": L.w < 8 ? 2.5 : 3.2 }, g);
    trains.push({ id, g, stops, i: start, dir: start === stops.length - 1 ? -1 : 1, phase: "dwell", t0: performance.now() - Math.random() * 1500, len: stops[start].len });
  }
  requestAnimationFrame(runTrains);
}
const DWELL = 1800, SPEED = 42; // map units per second: slow
function runTrains(now) {
  if (!document.hidden) {
    for (const tr of trains) {
      if (tr.phase === "dwell") {
        if (now - tr.t0 > DWELL) {
          if (tr.i + tr.dir < 0 || tr.i + tr.dir >= tr.stops.length) tr.dir *= -1;
          tr.from = tr.stops[tr.i].len; tr.i += tr.dir; tr.to = tr.stops[tr.i].len;
          tr.dur = Math.max(1600, (Math.abs(tr.to - tr.from) / SPEED) * 1000);
          tr.phase = "move"; tr.t0 = now;
        }
      } else {
        const k = Math.min(1, (now - tr.t0) / tr.dur);
        const e = 0.5 - Math.cos(Math.PI * k) / 2;
        tr.len = tr.from + (tr.to - tr.from) * e;
        if (k >= 1) { tr.phase = "dwell"; tr.t0 = now; }
      }
      const p = linePaths[tr.id].getPointAtLength(tr.len);
      tr.g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    }
  }
  requestAnimationFrame(runTrains);
}

// ---------------------------------------------------------------- go
async function init() {
  build();
  try { await document.fonts.load('600 12px "Space Grotesk"'); await document.fonts.ready; } catch {}
  sizePlates();
  measureLines();
  buildLegend();
  makeFocusable();
  const w = wholeMap();
  minS = w.s * 0.8;
  Object.assign(view, initialView());
  apply();
  setupTrains();
  const hash = location.hash.slice(1);
  if (byId[hash]) selectStation(hash);
}
let lastW = innerWidth;
addEventListener("resize", () => {
  const w = wholeMap();
  minS = w.s * 0.8;
  if (Math.abs(innerWidth - lastW) > 80) { Object.assign(view, initialView()); apply(); }
  lastW = innerWidth;
});
init();
