// r1-23 Unweaving: a 2/2 twill cloth of individual warp and weft threads on Canvas 2D,
// laid over the real home page. Pointer/finger/focus opens holes (threads part with a spring),
// scrolling or "unravel all" unweaves the whole cloth from the top down.

const canvas = document.getElementById("cloth");
const ctx = canvas.getContext("2d");
const stage = document.getElementById("stage");
const hint = document.getElementById("hint");
const toastEl = document.getElementById("toast");
const btn = document.getElementById("unravel");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- palette ----------
const PAL = [
  { base: "#e6dbc0", hi: "#f8f1e0" }, // 0 linen
  { base: "#d8caa8", hi: "#eee3c8" }, // 1 linen deep
  { base: "#a3ae8a", hi: "#c6cdae" }, // 2 sage
  { base: "#929d78", hi: "#b6bf9b" }, // 3 sage deep
  { base: "#6f7446", hi: "#929865" }, // 4 olive
  { base: "#3d4930", hi: "#5f6c4c" }, // 5 forest
  { base: "#7a2e28", hi: "#a5503f" }, // 6 oxblood
];
const OX = 6;
const SHADOW = "rgba(38, 32, 16, 0.34)";

const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (t) => t * t * (3 - 2 * t);
// smooth ragged-edge noise along a row/column index
const rag = (n, seed) => 0.6 * Math.sin(n * 0.29 + seed * 2.3) + 0.4 * Math.sin(n * 0.71 + seed * 5.1);

// ---------- grid state ----------
let W = 0, H = 0, dpr = 1, s = 9, cols = 0, rows = 0;
let X, Y, dWarp, vWarp, dWeft, vWeft, rowMax, colMax, motif, warpCol, weftCol, topCut, slide, qRow, fringe;
const CS = 8; // nodes per spatial-grid cell side
let cellCols = 0, cellRows = 0, cellActive, cellMark;
let rowIv, rowIvFrame, colIv, colIvFrame, frame = 0;
let prevDirty = null;
let coarse = matchMedia("(hover: none)").matches;

function build() {
  const r = canvas.getBoundingClientRect();
  W = Math.round(r.width); H = Math.round(r.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const phone = W < 760;
  s = phone ? 8 : 9;
  const maxCross = phone ? 7000 : 22000; // thread-count cap
  if ((W / s) * (H / s) > maxCross) s = Math.sqrt((W * H) / maxCross);
  cols = Math.ceil(W / s) + 1; rows = Math.ceil(H / s) + 1;
  const ox = (W - (cols - 1) * s) / 2, oy = (H - (rows - 1) * s) / 2;
  X = new Float32Array(cols); Y = new Float32Array(rows);
  for (let i = 0; i < cols; i++) X[i] = ox + i * s;
  for (let j = 0; j < rows; j++) Y[j] = oy + j * s;
  const n = cols * rows;
  dWarp = new Float32Array(n); vWarp = new Float32Array(n);
  dWeft = new Float32Array(n); vWeft = new Float32Array(n);
  rowMax = new Float32Array(rows); colMax = new Float32Array(cols);
  topCut = new Float32Array(cols); fringe = new Float32Array(cols);
  slide = new Float32Array(rows); qRow = new Float32Array(rows);
  rowIv = new Array(rows); rowIvFrame = new Int32Array(rows).fill(-1);
  colIv = new Array(cols); colIvFrame = new Int32Array(cols).fill(-1);
  cellCols = Math.ceil(cols / CS); cellRows = Math.ceil(rows / CS);
  cellActive = new Uint8Array(cellCols * cellRows); cellMark = new Uint8Array(cellCols * cellRows);

  // thread colours: linen warp, sage weft (twill gives a soft diagonal rib),
  // olive/forest selvedge bands and an oxblood pinstripe frame.
  warpCol = new Uint8Array(cols); weftCol = new Uint8Array(rows);
  const band = phone ? 3 : 5;
  for (let i = 0; i < cols; i++) {
    const e = Math.min(i, cols - 1 - i);
    let c = hash(i, 3) < 0.55 ? 0 : 1;
    if (e < band) c = e % 2 ? 4 : 5;
    else if (e === band + 1) c = OX;
    else if (e === band + 3) c = 4;
    warpCol[i] = c;
  }
  for (let j = 0; j < rows; j++) {
    const e = Math.min(j, rows - 1 - j);
    let c = hash(j, 7) < 0.6 ? 2 : 3;
    if (e < band) c = e % 2 ? 4 : 5;
    else if (e === band + 1) c = OX;
    else if (e === band + 3) c = 4;
    weftCol[j] = c;
  }
  for (let i = 0; i < cols; i++) fringe[i] = hash(i, 11) * 16;
  buildMotif(phone);
  prevDirty = null;
  pDisp = reduced ? 0 : pTarget();
  lastFront = updateFront();
  if (reduced && revealed) renderBorder(); else render(null);
}

// The site name woven in as an oxblood brocade (weft floats forced over the warp).
function buildMotif(phone) {
  motif = new Uint8Array(cols * rows);
  const oc = document.createElement("canvas");
  oc.width = cols; oc.height = rows;
  const o = oc.getContext("2d");
  o.fillStyle = "#000"; o.textAlign = "center"; o.textBaseline = "middle";
  const lines = phone ? ["BEN", "RATKEY"] : ["BEN RATKEY"];
  let size = 40;
  const target = cols * (phone ? 0.62 : 0.5);
  const fit = () => { o.font = `700 ${size}px "Space Grotesk", sans-serif`; if ("letterSpacing" in o) o.letterSpacing = `${Math.round(size * 0.12)}px`; };
  fit();
  const widest = () => Math.max(...lines.map((l) => o.measureText(l).width));
  size = Math.floor(size * target / widest()); fit();
  const lh = size * 1.05;
  const cy = rows * (phone ? 0.5 : 0.5);
  lines.forEach((l, k) => o.fillText(l, cols / 2, cy + (k - (lines.length - 1) / 2) * lh));
  const img = o.getImageData(0, 0, cols, rows).data;
  for (let k = 0; k < cols * rows; k++) motif[k] = img[k * 4 + 3] > 110 ? 1 : 0;
}

const warpOver = (i, j) => ((i + j) & 3) < 2; // 2/2 twill

// ---------- sources (holes) ----------
const pointer = { x: -999, y: -999, tx: -999, ty: -999, r: 64, str: 0, present: false, seed: 1, kind: "circle", rEff: 0 };
const stamps = []; // {x,y,r,age,hold,fade,ramp,seed}
const focusSrcs = new Map(); // el -> {x,y,hw,hh,str,target,seed}
let seedN = 10;

function activeSources() {
  const out = [];
  if (pointer.str > 0.01) out.push(pointer);
  for (const st of stamps) if (st.str > 0.01) out.push(st);
  for (const f of focusSrcs.values()) if (f.str > 0.01) out.push(f);
  return out;
}
let sources = [];

function updateSources(dt) {
  const k = 1 - Math.pow(1 - 0.16, dt * 60);
  pointer.str += ((pointer.present ? 1 : 0) - pointer.str) * k;
  pointer.x += (pointer.tx - pointer.x) * Math.min(1, k * 2.4);
  pointer.y += (pointer.ty - pointer.y) * Math.min(1, k * 2.4);
  pointer.rEff = pointer.r * Math.pow(pointer.str, 0.6);
  for (let n = stamps.length - 1; n >= 0; n--) {
    const st = stamps[n];
    st.age += dt;
    let v = st.age < st.ramp ? st.age / st.ramp : st.age < st.ramp + st.hold ? 1 : 1 - (st.age - st.ramp - st.hold) / st.fade;
    st.str = ease(clamp(v, 0, 1));
    st.rEff = st.r * Math.pow(st.str, 0.6);
    if (st.age > st.ramp + st.hold + st.fade) stamps.splice(n, 1);
  }
  for (const [el, f] of focusSrcs) {
    f.str += (f.target - f.str) * k;
    if (f.target === 0 && f.str < 0.01) focusSrcs.delete(el);
  }
  sources = activeSources();
}

function addStamp(x, y, r, hold, fade, ramp = 0) {
  stamps.push({ x, y, r, age: 0, hold, fade, ramp, seed: seedN++, str: ramp ? 0 : 1, rEff: ramp ? 0 : r, kind: "circle" });
  if (stamps.length > 90) stamps.shift();
}

// merged open intervals along row j (for warps, which part sideways)
function rowIntervals(j) {
  if (rowIvFrame[j] === frame) return rowIv[j];
  const y = Y[j], list = [];
  for (const src of sources) {
    if (src.kind === "circle") {
      const rr = src.rEff, dy = y - src.y;
      if (Math.abs(dy) < rr) { const w = Math.sqrt(rr * rr - dy * dy) * (1 + 0.16 * rag(j, src.seed)); list.push(src.x - w, src.x + w); }
    } else {
      const f = Math.pow(src.str, 0.6), hh = src.hh * f, hw = src.hw * f;
      const dy = Math.abs(y - src.y);
      if (dy < hh) { const w = hw * Math.pow(1 - Math.pow(dy / hh, 4), 0.25) * (1 + 0.08 * rag(j, src.seed)); list.push(src.x - w, src.x + w); }
    }
  }
  rowIvFrame[j] = frame;
  return (rowIv[j] = merge(list));
}
function colIntervals(i) {
  if (colIvFrame[i] === frame) return colIv[i];
  const x = X[i], list = [];
  for (const src of sources) {
    if (src.kind === "circle") {
      const rr = src.rEff, dx = x - src.x;
      if (Math.abs(dx) < rr) { const h = Math.sqrt(rr * rr - dx * dx) * (1 + 0.16 * rag(i + 97, src.seed)); list.push(src.y - h, src.y + h); }
    } else {
      const f = Math.pow(src.str, 0.6), hh = src.hh * f, hw = src.hw * f;
      const dx = Math.abs(x - src.x);
      if (dx < hw) { const h = hh * Math.pow(1 - Math.pow(dx / hw, 4), 0.25) * (1 + 0.08 * rag(i + 97, src.seed)); list.push(src.y - h, src.y + h); }
    }
  }
  colIvFrame[i] = frame;
  return (colIv[i] = merge(list));
}
function merge(flat) {
  if (flat.length <= 2) return flat;
  const pairs = [];
  for (let k = 0; k < flat.length; k += 2) pairs.push([flat[k], flat[k + 1]]);
  pairs.sort((a, b) => a[0] - b[0]);
  const out = [pairs[0][0], pairs[0][1]];
  for (let k = 1; k < pairs.length; k++) {
    const [a, b] = pairs[k];
    if (a <= out[out.length - 1]) out[out.length - 1] = Math.max(out[out.length - 1], b);
    else out.push(a, b);
  }
  return out;
}
// Where a thread at rest position p should go: threads inside an open interval are pushed out
// and compressed (order-preserving) into a bunched band beside it, neighbours included.
// The split line is the anchor (the live pointer or newest hole) when it lies inside the interval,
// so every thread parts away from the same point instead of flipping sides along a trail.
function targetFor(p, iv, anchor) {
  for (let k = 0; k < iv.length; k += 2) {
    const a = iv[k], b = iv[k + 1];
    const mid = anchor > a + 2 && anchor < b - 2 ? anchor : (a + b) / 2;
    const m1 = Math.max(1.6 * s, 0.5 * (mid - a)), m2 = Math.max(1.6 * s, 0.5 * (b - mid));
    if (p <= a - m1 || p >= b + m2) continue;
    if (p < mid) { const lo = a - m1; return lo + (p - lo) * (m1 / (mid - lo)) - p; }
    const hi = b + m2; return hi - (hi - p) * (m2 / (hi - mid)) - p;
  }
  return 0;
}
let anchorX = 0, anchorY = 0;
function pickAnchor() {
  let a = pointer.str > 0.3 ? pointer : null;
  if (!a) for (const st of stamps) if (st.str > 0.05) a = st; // newest wins
  if (!a) for (const f of focusSrcs.values()) if (f.str > 0.05) a = f;
  anchorX = a ? a.x : -1e9; anchorY = a ? a.y : -1e9;
}

// ---------- simulation (only cells of the spatial grid near a hole) ----------
let dirtyBox = null, maxD = 0, simMoving = false;
function simulate(dt) {
  frame++;
  simMoving = false;
  pickAnchor();
  cellMark.fill(0);
  const margin = 2.2;
  for (const src of sources) {
    const rx = (src.kind === "circle" ? src.rEff : src.hw) * margin + 3 * s;
    const ry = (src.kind === "circle" ? src.rEff : src.hh) * margin + 3 * s;
    markRect(src.x - rx, src.y - ry, src.x + rx, src.y + ry);
  }
  for (let c = 0; c < cellActive.length; c++) if (cellActive[c]) cellMark[c] = 1;

  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  maxD = 0;
  // reset row/col maxima for touched rows/cols
  for (let cy = 0; cy < cellRows; cy++) for (let cx = 0; cx < cellCols; cx++) {
    if (!cellMark[cy * cellCols + cx]) continue;
    for (let j = cy * CS; j < Math.min(rows, cy * CS + CS); j++) rowMax[j] = 0;
    for (let i = cx * CS; i < Math.min(cols, cx * CS + CS); i++) colMax[i] = 0;
  }
  const step = Math.min(2, dt * 60);
  for (let cy = 0; cy < cellRows; cy++) for (let cx = 0; cx < cellCols; cx++) {
    const c = cy * cellCols + cx;
    if (!cellMark[c]) continue;
    let alive = 0;
    const j0 = cy * CS, j1 = Math.min(rows, j0 + CS), i0 = cx * CS, i1 = Math.min(cols, i0 + CS);
    for (let j = j0; j < j1; j++) {
      const riv = sources.length ? rowIntervals(j) : [];
      for (let i = i0; i < i1; i++) {
        const idx = j * cols + i;
        // warp node: displaced in x
        let t = riv.length ? targetFor(X[i], riv, anchorX) : 0;
        let d = dWarp[idx], v = vWarp[idx];
        if (t !== 0 || d !== 0 || v !== 0) {
          const opening = Math.abs(t) > Math.abs(d) + 0.4;
          const k = opening ? 0.2 : 0.05, damp = opening ? 0.5 : 0.87;
          v = v * Math.pow(damp, step) + (t - d) * k * step;
          d += v * step;
          if (Math.abs(t - d) < 0.08 && Math.abs(v) < 0.04) { d = t; v = 0; } else simMoving = true;
          dWarp[idx] = d; vWarp[idx] = v;
          if (d !== 0) {
            alive = 1;
            const a = Math.abs(d);
            if (a > colMax[i]) colMax[i] = a;
            if (a > maxD) maxD = a;
            const xa = X[i] + d;
            if (xa < bx0) bx0 = xa; if (xa > bx1) bx1 = xa;
            if (X[i] < bx0) bx0 = X[i]; if (X[i] > bx1) bx1 = X[i];
            if (Y[j] < by0) by0 = Y[j]; if (Y[j] > by1) by1 = Y[j];
          }
        }
        // weft node: displaced in y (with a little gravity sag)
        const civ = sources.length ? colIntervals(i) : [];
        t = civ.length ? targetFor(Y[j], civ, anchorY) : 0;
        if (t !== 0) t += Math.abs(t) * 0.12;
        d = dWeft[idx]; v = vWeft[idx];
        if (t !== 0 || d !== 0 || v !== 0) {
          const opening = Math.abs(t) > Math.abs(d) + 0.4;
          const k = opening ? 0.2 : 0.05, damp = opening ? 0.5 : 0.87;
          v = v * Math.pow(damp, step) + (t - d) * k * step;
          d += v * step;
          if (Math.abs(t - d) < 0.08 && Math.abs(v) < 0.04) { d = t; v = 0; } else simMoving = true;
          dWeft[idx] = d; vWeft[idx] = v;
          if (d !== 0) {
            alive = 1;
            const a = Math.abs(d);
            if (a > rowMax[j]) rowMax[j] = a;
            if (a > maxD) maxD = a;
            const ya = Y[j] + d;
            if (ya < by0) by0 = ya; if (ya > by1) by1 = ya;
            if (Y[j] < by0) by0 = Y[j]; if (Y[j] > by1) by1 = Y[j];
            if (X[i] < bx0) bx0 = X[i]; if (X[i] > bx1) bx1 = X[i];
          }
        }
      }
    }
    cellActive[c] = alive;
  }
  for (const src of sources) {
    const rx = src.kind === "circle" ? src.rEff : src.hw, ry = src.kind === "circle" ? src.rEff : src.hh;
    bx0 = Math.min(bx0, src.x - rx); bx1 = Math.max(bx1, src.x + rx);
    by0 = Math.min(by0, src.y - ry); by1 = Math.max(by1, src.y + ry);
  }
  dirtyBox = bx0 === Infinity ? null : { x0: bx0 - 3 * s, y0: by0 - 3 * s, x1: bx1 + 3 * s, y1: by1 + 3 * s };
}
function markRect(x0, y0, x1, y1) {
  const i0 = clamp(Math.floor((x0 - X[0]) / s / CS), 0, cellCols - 1), i1 = clamp(Math.floor((x1 - X[0]) / s / CS), 0, cellCols - 1);
  const j0 = clamp(Math.floor((y0 - Y[0]) / s / CS), 0, cellRows - 1), j1 = clamp(Math.floor((y1 - Y[0]) / s / CS), 0, cellRows - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cellMark[j * cellCols + i] = 1;
}

// ---------- scroll / unravel-all front ----------
let scrollP = 0, toggleTarget = 0, toggleP = 0, pDisp = 0, lastFront = -1;
const ZONE = () => Math.max(110, H * 0.16);
function pTarget() { return Math.max(scrollP, ease(toggleP)); }
function frontY() { return pDisp * (H + ZONE() + 40); }
function updateFront() {
  const F = frontY(), z = ZONE();
  for (let j = 0; j < rows; j++) {
    const q = clamp((F - Y[j]) / z, 0, 1);
    qRow[j] = q;
    const dir = (j * 7 + (j >> 2)) % 2 ? 1 : -1;
    slide[j] = q > 0 ? Math.pow(q, 1.6) * (W + 60) * dir * (0.8 + 0.4 * hash(j, 5)) : 0;
  }
  const top = F - z * 0.55;
  for (let i = 0; i < cols; i++) topCut[i] = top + fringe[i];
  return F;
}

// ---------- rendering ----------
// wobble: loosened threads kink a little, like slack yarn
const wob = (d, a, b) => (d === 0 ? 0 : Math.sin(a * 0.55 + b * 1.7) * Math.min(Math.abs(d), 26) * 0.1);

function render(rect) {
  const R = rect
    ? { x0: Math.max(0, Math.floor(rect.x0)), y0: Math.max(0, Math.floor(rect.y0)), x1: Math.min(W, Math.ceil(rect.x1)), y1: Math.min(H, Math.ceil(rect.y1)) }
    : { x0: 0, y0: 0, x1: W, y1: H };
  if (R.x1 <= R.x0 || R.y1 <= R.y0) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0); ctx.clip();
  ctx.clearRect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);

  // soft shadow the cloth casts into each hole
  const clothTop = frontY() - ZONE() * 0.2;
  for (const src of sources) {
    if (src !== pointer || src.rEff < 6 || src.y < clothTop) continue; // only the live hole casts a shadow
    const g = ctx.createRadialGradient(src.x, src.y + 3, src.rEff * 0.45, src.x, src.y + 3, src.rEff * 1.05);
    g.addColorStop(0, "rgba(40,30,15,0)");
    g.addColorStop(1, `rgba(40,30,15,${0.16 * src.str})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(src.x, src.y + 3, src.rEff * 1.05, 0, Math.PI * 2); ctx.fill();
  }

  const lw = s * 0.97;
  const rowVis = (j) => {
    if (qRow[j] >= 1) return false;
    const m = rowMax[j] + s * 1.5 + (qRow[j] > 0 ? 10 : 0);
    return Y[j] + m > R.y0 && Y[j] - m < R.y1;
  };
  const colVis = (i) => { const m = colMax[i] + s * 1.5 + 6; return X[i] + m > R.x0 && X[i] - m < R.x1 && topCut[i] < R.y1; };
  const wy = (i, j) => { const k = j * cols + i, d = dWeft[k]; return Y[j] + d + wob(d, i, j) + (qRow[j] > 0 ? Math.sin(i * 0.31 + j) * qRow[j] * 7 : 0); };
  const wx = (i, j) => { const k = j * cols + i, d = dWarp[k]; return X[i] + d + wob(d, j, i); };
  const firstRow = (i) => { const t = topCut[i]; return t <= Y[0] ? 0 : Math.min(rows, Math.ceil((t - Y[0]) / s)); };

  // 1. weft base
  const P = PAL.length;
  let paths = Array.from({ length: P }, () => new Path2D());
  for (let j = 0; j < rows; j++) {
    if (!rowVis(j)) continue;
    const p = paths[weftCol[j]], sl = slide[j];
    p.moveTo(X[0] - s + sl, wy(0, j));
    for (let i = 0; i < cols; i++) p.lineTo(X[i] + sl, wy(i, j));
    p.lineTo(X[cols - 1] + s + sl, wy(cols - 1, j));
  }
  ctx.lineCap = "butt"; ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  for (let c = 0; c < P; c++) { ctx.strokeStyle = PAL[c].base; ctx.stroke(paths[c]); }

  // 2-4. warps: shadow, base, highlight on floats
  const shadow = new Path2D();
  paths = Array.from({ length: P }, () => new Path2D());
  const hiPaths = Array.from({ length: P }, () => new Path2D());
  for (let i = 0; i < cols; i++) {
    if (!colVis(i)) continue;
    const j0 = firstRow(i);
    if (j0 >= rows) continue;
    const p = paths[warpCol[i]];
    const startY = j0 === 0 && topCut[i] <= Y[0] ? Y[0] - s : topCut[i];
    const fx = wx(i, j0) + (startY > Y[0] ? Math.sin(i * 2.1) * 4 : 0);
    p.moveTo(fx, startY); shadow.moveTo(fx, startY);
    for (let j = j0; j < rows; j++) { const x = wx(i, j); p.lineTo(x, Y[j]); shadow.lineTo(x, Y[j]); }
    p.lineTo(wx(i, rows - 1), Y[rows - 1] + s); shadow.lineTo(wx(i, rows - 1), Y[rows - 1] + s);
    // highlight runs where warp floats over weft
    const hp = hiPaths[warpCol[i]];
    let j = j0;
    while (j < rows) {
      if (!(warpOver(i, j) && !motif[j * cols + i] && qRow[j] === 0)) { j++; continue; }
      let e = j;
      while (e + 1 < rows && warpOver(i, e + 1) && !motif[(e + 1) * cols + i] && qRow[e + 1] === 0) e++;
      const ya = Y[j] - s * 0.18, yb = Y[e] + s * 0.18;
      hp.moveTo(wx(i, j) - s * 0.1, ya);
      for (let k = j; k <= e; k++) hp.lineTo(wx(i, k) - s * 0.1, Y[k]);
      hp.lineTo(wx(i, e) - s * 0.1, yb);
      j = e + 1;
    }
  }
  ctx.lineWidth = lw + 2.6; ctx.strokeStyle = SHADOW; ctx.stroke(shadow);
  ctx.lineWidth = lw;
  for (let c = 0; c < P; c++) { ctx.strokeStyle = PAL[c].base; ctx.stroke(paths[c]); }
  ctx.lineWidth = s * 0.24; ctx.globalAlpha = 0.75;
  for (let c = 0; c < P; c++) { ctx.strokeStyle = PAL[c].hi; ctx.stroke(hiPaths[c]); }
  ctx.globalAlpha = 1;

  // 5. weft floats over the warp (including the oxblood brocade motif)
  const wShadow = new Path2D();
  paths = Array.from({ length: P }, () => new Path2D());
  const wHi = Array.from({ length: P }, () => new Path2D());
  for (let j = 0; j < rows; j++) {
    if (!rowVis(j)) continue;
    const sl = slide[j];
    const overAt = (i) => Y[j] >= topCut[i] && (motif[j * cols + i] || !warpOver(i, j));
    const colAt = (i) => (motif[j * cols + i] ? OX : weftCol[j]);
    let i = 0;
    while (i < cols) {
      if (!overAt(i)) { i++; continue; }
      const c = colAt(i);
      const maxLen = c === OX ? 3 : 99;
      let e = i;
      while (e + 1 < cols && e - i + 1 < maxLen && overAt(e + 1) && colAt(e + 1) === c) e++;
      const xa = X[i] - s / 2 + sl, xb = X[e] + s / 2 + sl;
      const ya = i > 0 ? (wy(i - 1, j) + wy(i, j)) / 2 : wy(i, j);
      const yb = e < cols - 1 ? (wy(e, j) + wy(e + 1, j)) / 2 : wy(e, j);
      const p = paths[c], h = wHi[c];
      wShadow.moveTo(xa - 1.4, ya); p.moveTo(xa, ya);
      for (let k = i; k <= e; k++) { const yy = wy(k, j); wShadow.lineTo(X[k] + sl, yy); p.lineTo(X[k] + sl, yy); }
      wShadow.lineTo(xb + 1.4, yb); p.lineTo(xb, yb);
      h.moveTo(xa + s * 0.28, ya - s * 0.1);
      for (let k = i; k <= e; k++) h.lineTo(X[k] + sl, wy(k, j) - s * 0.1);
      h.lineTo(xb - s * 0.28, yb - s * 0.1);
      i = e + 1;
    }
  }
  ctx.lineWidth = lw + 1.8; ctx.strokeStyle = SHADOW; ctx.stroke(wShadow);
  ctx.lineWidth = lw;
  for (let c = 0; c < P; c++) { ctx.strokeStyle = PAL[c].base; ctx.stroke(paths[c]); }
  ctx.lineWidth = s * 0.22; ctx.globalAlpha = 0.8; ctx.lineCap = "round";
  for (let c = 0; c < P; c++) { ctx.strokeStyle = PAL[c].hi; ctx.stroke(wHi[c]); }
  ctx.globalAlpha = 1; ctx.lineCap = "butt";
  ctx.restore();
}

// ---------- reduced motion: no physics; the cloth fades away and leaves a woven border ----------
let revealed = false;
function renderBorder() {
  render(null);
  const b = Math.round(s * 2.5);
  ctx.clearRect(b, b, W - 2 * b, H - 2 * b);
  ctx.strokeStyle = PAL[4].base; ctx.lineWidth = 2;
  ctx.strokeRect(b - 1, b - 1, W - 2 * b + 2, H - 2 * b + 2);
}
function setReveal(on) {
  if (revealed === on) return;
  revealed = on;
  hint.classList.toggle("gone", on);
  btn.setAttribute("aria-pressed", String(on));
  btn.querySelector(".lbl").textContent = on ? "re-knit" : "unravel all";
  canvas.style.opacity = "0";
  setTimeout(() => {
    if (revealed) renderBorder(); else render(null);
    canvas.style.opacity = "1";
  }, 360);
}

// ---------- main loop: only runs while something moves ----------
let running = false, lastT = 0;
function kick() { if (reduced || running || !cols) return; running = true; lastT = performance.now(); requestAnimationFrame(tick); }
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  // toggle animation (about 2.6 s end to end)
  if (toggleP !== toggleTarget) {
    toggleP += Math.sign(toggleTarget - toggleP) * dt / 2.6;
    toggleP = clamp(toggleP, 0, 1);
    if (Math.abs(toggleP - toggleTarget) < 0.002) toggleP = toggleTarget;
  }
  const pt = pTarget();
  const frontMoving = Math.abs(pt - pDisp) > 0.0004;
  pDisp = frontMoving ? pDisp + (pt - pDisp) * (1 - Math.pow(0.82, dt * 60)) : pt;

  updateSources(dt);
  simulate(dt);
  const prevF = lastFront;
  const F = updateFront();
  let rect = dirtyBox;
  if (prevDirty) rect = rect ? union(rect, prevDirty) : prevDirty;
  if (F !== prevF) rect = union(rect || { x0: 0, y0: 0, x1: W, y1: 0 }, { x0: 0, y0: -10, x1: W, y1: Math.max(F, prevF) + 40 });
  lastFront = F;
  hint.classList.toggle("gone", pDisp > 0.85);
  if (rect) render(rect);
  prevDirty = dirtyBox;

  const pointerChanging = pointer.present
    ? Math.abs(1 - pointer.str) > 0.004 || Math.abs(pointer.tx - pointer.x) > 0.2 || Math.abs(pointer.ty - pointer.y) > 0.2
    : pointer.str > 0.01;
  let focusChanging = false;
  for (const f of focusSrcs.values()) if (Math.abs(f.target - f.str) > 0.004) focusChanging = true;
  const busy = frontMoving || toggleP !== toggleTarget || stamps.length > 0 || pointerChanging || focusChanging || simMoving;
  // requestAnimationFrame only while something moves
  if (busy) requestAnimationFrame(tick); else running = false;
}
function union(a, b) { return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }; }

// ---------- is the cloth open at a point? (gates clicks on links) ----------
function openAt(x, y) {
  if (reduced) return revealed;
  if (y < frontY() - ZONE() * 0.6) return true;
  for (const src of sources) {
    if (src.kind === "circle") { if (src.str > 0.5 && Math.hypot(x - src.x, y - src.y) < src.rEff * 0.85) return true; }
    else if (src.str > 0.6 && Math.abs(x - src.x) < src.hw && Math.abs(y - src.y) < src.hh) return true;
  }
  return false;
}

// ---------- input ----------
let lastStamp = null, interacted = false, downOpen = true;
function quietHint() { if (!interacted) { interacted = true; setTimeout(() => hint.classList.add("quiet"), 2500); } }

addEventListener("pointerdown", (e) => {
  downOpen = openAt(e.clientX, e.clientY);
  if (e.target.closest && e.target.closest(".ui")) return;
  quietHint();
  if (reduced) { setReveal(true); return; }
  const touch = e.pointerType !== "mouse";
  pointer.r = touch ? 58 : 64;
  pointer.tx = pointer.x = e.clientX; pointer.ty = pointer.y = e.clientY;
  if (touch) pointer.present = true;
  // a press plucks a slightly bigger hole that lingers long enough to tap a link inside it
  addStamp(e.clientX, e.clientY, pointer.r * 1.25, touch ? 2.4 : 1.0, 1.8, 0.18);
  lastStamp = { x: e.clientX, y: e.clientY };
  kick();
}, true);

addEventListener("pointermove", (e) => {
  if (reduced) return;
  const touch = e.pointerType !== "mouse";
  if (touch && !pointer.present) return;
  if (!touch) {
    pointer.present = true; pointer.r = 64;
    const a = e.target.closest && e.target.closest("#content a");
    stage.classList.toggle("covered", !!a && !openAt(e.clientX, e.clientY));
  }
  pointer.tx = e.clientX; pointer.ty = e.clientY;
  if (pointer.str < 0.05) { pointer.x = e.clientX; pointer.y = e.clientY; }
  if (!lastStamp || Math.hypot(e.clientX - lastStamp.x, e.clientY - lastStamp.y) > pointer.r * 0.32) {
    addStamp(e.clientX, e.clientY, pointer.r * (touch ? 0.95 : 0.8), touch ? 1.6 : 0.15, touch ? 1.6 : 1.5);
    lastStamp = { x: e.clientX, y: e.clientY };
  }
  if (!touch) quietHint();
  kick();
}, { passive: true });

const release = (e) => { if (e.pointerType !== "mouse") { pointer.present = false; lastStamp = null; kick(); } };
addEventListener("pointerup", release);
addEventListener("pointercancel", release);
document.addEventListener("pointerout", (e) => { if (!e.relatedTarget && e.pointerType === "mouse") { pointer.present = false; lastStamp = null; kick(); } });

// Links only work where the cloth is open (keyboard activation always works).
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("#content a");
  if (!a) return;
  e.preventDefault();
  if (e.detail !== 0 && !downOpen) return; // first tap opened the cloth; tap again inside the hole
  const name = a.querySelector(".name")?.textContent || a.textContent.trim();
  toast(`“${name}”: placeholder. This sketch is the home page only.`);
}, true);

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

// Keyboard focus on any link unweaves around it.
document.addEventListener("focusin", (e) => {
  const a = e.target.closest && e.target.closest("#content a");
  if (!a) return;
  quietHint();
  if (reduced) { setReveal(true); return; }
  if (!a.matches(":focus-visible")) return; // mouse/tap focus: the pointer hole already does the work
  const r = a.getBoundingClientRect();
  const pad = 18;
  const f = focusSrcs.get(a) || { kind: "rect", str: 0, seed: seedN++ };
  Object.assign(f, { x: r.left + r.width / 2, y: r.top + r.height / 2, hw: r.width / 2 + pad, hh: r.height / 2 + pad, target: 1 });
  focusSrcs.set(a, f);
  kick();
});
document.addEventListener("focusout", (e) => {
  const f = focusSrcs.get(e.target.closest && e.target.closest("#content a"));
  if (f) { f.target = 0; kick(); }
});

// Scrolling unweaves the whole cloth from the top down (the accessible fallback path).
function readScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  scrollP = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
}
addEventListener("scroll", () => {
  readScroll();
  if (reduced) { if (scrollY > 8) setReveal(true); return; }
  if (scrollP > 0.02) quietHint();
  kick();
}, { passive: true });

btn.addEventListener("click", () => {
  quietHint();
  if (reduced) { setReveal(!revealed); return; }
  toggleTarget = toggleTarget ? 0 : 1;
  btn.setAttribute("aria-pressed", String(!!toggleTarget));
  btn.querySelector(".lbl").textContent = toggleTarget ? "re-knit" : "unravel all";
  kick();
});

let resizeTimer, lastW = 0, lastH = 0;
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const r = canvas.getBoundingClientRect();
    if (Math.round(r.width) !== lastW || Math.abs(Math.round(r.height) - lastH) > 150) start();
  }, 150);
});

function start() {
  coarse = matchMedia("(hover: none)").matches;
  build();
  const r = canvas.getBoundingClientRect();
  lastW = Math.round(r.width); lastH = Math.round(r.height);
  lastFront = -1;
  if (!reduced) kick();
}

// ---------- boot ----------
readScroll();
const fontReady = document.fonts ? Promise.race([document.fonts.load('700 40px "Space Grotesk"'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.then(() => {
  start();
  // a small demonstration: one hole opens over the name and re-knits, to teach the gesture
  if (!reduced && scrollP === 0) {
    setTimeout(() => {
      if (interacted) return;
      const h1 = document.querySelector("h1").getBoundingClientRect();
      addStamp(h1.left + Math.min(h1.width, 260) * 0.45, h1.top + h1.height * 0.5, coarse ? 70 : 90, 1.3, 2.2, 0.6);
      kick();
    }, 700);
  }
});
