// Canvas art: pop-up card silhouettes (profiles), their printing, and the page plates.
import { SPREADS, POSTS } from "./content.js";

export const C = {
  parchment: "#efe6d2", parchmentDeep: "#e2d5b8", sage: "#a3ae8a", olive: "#6f7446",
  forest: "#2f3b26", oxblood: "#7a2e28", ink: "#2a2a22", kraft: "#c9a878",
  kraftLight: "#dcc199", kraftDark: "#a68456", moss2: "#879467", slate: "#7f8f86", lamp: "#e8963c",
};
const FONT = '"Space Grotesk", system-ui, sans-serif';

// Seeded random so the printing is stable between loads.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- silhouettes ----------
// Height of a feature's top edge at X, or -1 if X is outside it.
export function profile(f, X) {
  const hw = f.w / 2, dx = X - f.X, ax = Math.abs(dx);
  let t = dx / hw;
  if (f.flip) t = -t;
  const at = Math.abs(t), h = f.h;
  if (f.type === "wire") return wireProfile(f, X);
  if (at > 1) return -1;
  switch (f.type) {
    case "hill": return h * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 0.7);
    case "mountain": {
      const base = h * (1 - at);
      const jag = 0.05 * h * Math.sin(11 * t + f.X * 3) * (1 - at) * at;
      return Math.max(0.02, base + jag);
    }
    case "conifer": {
      const tri = h * (1 - at);
      const notch = ((1 - at) * 3) % 1;
      return Math.max(at < 0.2 ? 0.14 * h : 0, tri - 0.07 * h * notch);
    }
    case "roundtree": {
      const r = hw * 0.96, cy = h - r;
      const crown = ax < r ? cy + Math.sqrt(r * r - ax * ax) : -1;
      return Math.max(crown, at < 0.14 ? cy : -1);
    }
    case "house": case "inn": case "board": case "noticeboard": case "office": case "cottage": {
      const wall = f.type === "inn" ? 0.55 * h : f.type === "board" || f.type === "noticeboard" ? 0.78 * h : 0.6 * h;
      let y = wall + (h - wall) * (1 - at);
      if (f.type === "cottage" && t > 0.32 && t < 0.52) y = Math.max(y, 0.93 * h);
      if (f.type === "office" && at < 0.03) y = h * 1.12;
      if (f.type === "inn" && at < 0.06) y = Math.max(y, h * 1.02);
      return y;
    }
    case "library": {
      const ped = at <= 0.96 ? 0.72 * h + 0.28 * h * (1 - at / 0.96) : -1;
      return Math.max(0.72 * h, ped);
    }
    case "card": case "slip": {
      const r = f.type === "card" ? 0.1 : 0.05;
      const e = ax - (hw - r);
      let y = e > 0 ? h - r + Math.sqrt(Math.max(0, r * r - e * e)) : h;
      if (f.type === "slip" && ax < 0.06) y = h + 0.06; // a little pin tab
      return y;
    }
    case "lighthouse": {
      const cap = at <= 0.42 ? 0.9 * h + 0.1 * h * (1 - at / 0.42) : -1;
      const body = 0.84 * h * (1 - Math.max(0, at - 0.42) / 0.58) + 0.06 * h;
      return Math.max(cap, Math.min(0.84 * h, body));
    }
    case "mushroom": {
      const cap = 0.42 * h + 0.58 * h * Math.sqrt(Math.max(0, 1 - t * t));
      return Math.max(cap, at < 0.28 ? 0.5 * h : -1);
    }
    case "terminal": {
      if (at <= 0.27) return h;
      return 0.42 * h + 0.07 * h * (1 - t * t);
    }
    case "clocktower": {
      if (at <= 0.6) return 0.76 * h + 0.24 * h * (1 - at / 0.6);
      return 0.34 * h;
    }
    case "antenna": {
      const roof = 0.42 * h + 0.14 * h * (1 - at);
      return Math.max(roof, ax < 0.04 ? h : -1, Math.abs(t - 0.35) < 0.22 ? 0.66 * h : -1);
    }
    case "castle": {
      const cren = Math.floor((t + 1) * 7) % 2 === 0 ? 0.07 * h : 0;
      if (at <= 0.22) return h - (Math.floor((t + 1) * 20) % 2 ? 0.06 * h : 0);
      if (at >= 0.68) return 0.86 * h - (Math.floor((t + 1) * 14) % 2 ? 0.06 * h : 0);
      return 0.6 * h + cren;
    }
    case "hedge": return h * (0.62 + 0.38 * Math.sqrt(1 - t * t)) * (0.9 + 0.1 * Math.cos(t * 14));
    case "lamp": return h - 0.12 * at;
    case "person": {
      const r = f.w * 0.26, cy = h - r;
      const head = ax < r ? cy + Math.sqrt(r * r - ax * ax) : -1;
      return Math.max(head, 0.66 * h * (1 - 0.3 * t * t));
    }
    case "lectern": return 0.78 * h + 0.22 * h * at;
    case "fence": {
      const fr = (((X - f.X) / 0.14) % 1 + 1) % 1;
      return h * (0.72 + 0.28 * (1 - Math.abs(2 * fr - 1)));
    }
    case "signpost": {
      const bh = (0.86 * h) / 4;
      for (let i = 0; i < 4; i++) {
        const bw = (0.42 + 0.19 * i) * hw;
        if (ax <= bw) return h - 0.06 - i * bh;
      }
      return -1;
    }
    case "dog": {
      if (t > 0.5) return t < 0.86 ? h : 0.7 * h;
      if (t > -0.78) return 0.56 * h + 0.04 * h * Math.cos(t * 3);
      return 0.56 * h + 0.36 * h * ((-0.78 - t) / 0.22);
    }
    case "cat": {
      const body = 0.6 * h * Math.sqrt(Math.max(0, 1 - Math.pow(t / 1.0, 2)));
      const hx = t - 0.12;
      const head = Math.abs(hx) < 0.62 ? 0.62 * h + 0.22 * h * Math.sqrt(1 - Math.pow(hx / 0.62, 2)) : -1;
      const ear = Math.abs(hx) > 0.18 && Math.abs(hx) < 0.6 ? 0.84 * h + 0.16 * h * (1 - Math.abs(Math.abs(hx) - 0.4) / 0.2) : -1;
      return Math.max(body, head, ear);
    }
    case "snake": return 0.09 + 0.05 * Math.max(0, Math.sin(t * 8)) * (1 - at);
    case "grass": return h * Math.pow(Math.abs(Math.sin(t * 9)), 2) * (1 - 0.5 * at) + 0.06;
    case "compass": {
      const r = hw * 0.9, cy = h - r;
      const disc = ax < r ? cy + Math.sqrt(r * r - ax * ax) : -1;
      return Math.max(disc, at < 0.55 ? cy : -1, 0.16 * h);
    }
  }
  return -1;
}

function wireProfile(f, X) {
  const P = f.poles, h = f.h, ax = Math.abs(X);
  const top = 0.86 * h, end = P[P.length - 1];
  for (const p of P) {
    if (Math.abs(X - p) < 0.045) return h;
    if (Math.abs(X - p) < 0.2) return Math.max(0.9 * h, top);
  }
  if (ax > end) return ax > end + 0.32 ? -1 : top * (1 - (ax - end) / 0.32) + 0.1;
  for (let i = 0; i < P.length - 1; i++) {
    if (X >= P[i] && X <= P[i + 1]) {
      const m = (P[i] + P[i + 1]) / 2, s = (P[i + 1] - P[i]) / 2;
      return top - 0.13 * h * (1 - ((X - m) / s) ** 2);
    }
  }
  return -1;
}

export const GROUND = 0.1;
// Union of all features plus a connecting ground strip.
export function skyline(flat, X) {
  const ax = Math.abs(X);
  let y = ax <= flat.wmax ? GROUND * Math.min(1, (flat.wmax - ax) / 0.08 + 0.2) : -1;
  for (const f of flat.features) y = Math.max(y, profile(f, X));
  return y;
}
export function flatHeight(flat) {
  let m = 0;
  for (let X = -flat.wmax; X <= flat.wmax; X += 0.01) m = Math.max(m, skyline(flat, X));
  return m + 0.02;
}

// ---------- printing the cards ----------
const CARD_GROUND = { moss: C.olive, kraft: C.kraft, parchment: C.parchmentDeep, sage: C.sage };

export function drawFlat(flat, vmax, S) {
  const W = Math.ceil(flat.wmax * 2 * S), H = Math.ceil(vmax * S);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const cx = (X) => (X + flat.wmax) * S, cy = (v) => (vmax - v) * S;
  const ctx = { g, S, cx, cy, flat, vmax };

  g.fillStyle = CARD_GROUND[flat.card];
  g.fillRect(0, 0, W, H);
  // ground strip texture
  g.fillStyle = "rgba(0,0,0,.08)";
  g.fillRect(0, cy(GROUND * 0.5), W, H);

  for (const f of flat.features) drawFeature(ctx, f);

  // die-cut edge: a thin darker line along the top contour
  g.beginPath();
  for (let X = -flat.wmax; X <= flat.wmax; X += 0.01) {
    const y = skyline(flat, X);
    if (y < 0) continue;
    g.lineTo(cx(X), cy(y) + 1.2);
  }
  g.strokeStyle = "rgba(40,30,15,.45)"; g.lineWidth = 2.2; g.stroke();
  fibres(g, W, H, 11 + Math.round(flat.z * 10));
  return cv;
}

function fibres(g, W, H, seed) {
  const r = rng(seed);
  g.save();
  for (let i = 0; i < (W * H) / 900; i++) {
    const x = r() * W, y = r() * H, a = r() * Math.PI, l = 2 + r() * 6;
    g.strokeStyle = r() < 0.5 ? "rgba(255,250,235,.10)" : "rgba(60,40,20,.08)";
    g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}

function silPath(ctx, f, x0, x1) {
  const { g, cx, cy } = ctx;
  const a = x0 ?? f.X - f.w / 2 - 0.001, b = x1 ?? f.X + f.w / 2 + 0.001;
  g.beginPath();
  g.moveTo(cx(a), cy(0));
  for (let X = a; X <= b; X += 0.006) {
    const y = profile(f, X);
    if (y >= 0) g.lineTo(cx(X), cy(y));
  }
  g.lineTo(cx(b), cy(0));
  g.closePath();
}

function fillSil(ctx, f, fill, edge) {
  const { g } = ctx;
  silPath(ctx, f);
  g.fillStyle = fill; g.fill();
  if (edge) { g.strokeStyle = edge; g.lineWidth = 2; g.stroke(); }
}

function rect(ctx, X, v, w, h, fill) {
  const { g, cx, cy, S } = ctx;
  g.fillStyle = fill;
  g.fillRect(cx(X - w / 2), cy(v + h), w * S, h * S);
}

function label(ctx, text, X, v, maxW, opts = {}) {
  const { g, cx, cy, S } = ctx;
  let px = (opts.size ?? 0.15) * S;
  g.font = `${opts.weight ?? 700} ${px}px ${FONT}`;
  while (g.measureText(text).width > maxW * S - 12 && px > 9) {
    px -= 1; g.font = `${opts.weight ?? 700} ${px}px ${FONT}`;
  }
  const tw = g.measureText(text).width;
  if (opts.plate !== false) {
    const pw = tw + px * 0.9, ph = px * 1.45;
    g.fillStyle = opts.plateFill ?? C.parchment;
    g.beginPath();
    g.roundRect(cx(X) - pw / 2, cy(v) - ph / 2, pw, ph, 3);
    g.fill();
    g.strokeStyle = opts.plateEdge ?? "rgba(42,42,34,.55)"; g.lineWidth = 1.5; g.stroke();
  }
  g.fillStyle = opts.color ?? C.ink;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, cx(X), cy(v) + px * 0.04);
}

function windows(ctx, X, v, w, h, cols, rows, fill = "rgba(42,42,34,.55)") {
  const cw = w / cols, rh = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    rect(ctx, X - w / 2 + cw * (i + 0.5), v + rh * j + rh * 0.2, cw * 0.5, rh * 0.6, fill);
  }
}

function drawFeature(ctx, f) {
  const { g, cx, cy, S } = ctx;
  const h = f.h, w = f.w, X = f.X;
  switch (f.type) {
    case "hill": {
      const grd = g.createLinearGradient(0, cy(h), 0, cy(0));
      grd.addColorStop(0, C.moss2); grd.addColorStop(1, C.olive);
      fillSil(ctx, f, grd);
      // printed hedgerows
      g.save(); silPath(ctx, f); g.clip();
      g.strokeStyle = "rgba(47,59,38,.35)"; g.lineWidth = 2;
      for (let k = 1; k < 5; k++) {
        g.beginPath();
        for (let x = X - w / 2; x <= X + w / 2; x += 0.02) g.lineTo(cx(x), cy(profile(f, x) - k * 0.16 * h));
        g.stroke();
      }
      g.restore();
      break;
    }
    case "mountain": {
      const grd = g.createLinearGradient(cx(X - w / 2), 0, cx(X + w / 2), 0);
      grd.addColorStop(0, C.moss2); grd.addColorStop(0.5, C.sage); grd.addColorStop(0.5, C.olive); grd.addColorStop(1, "#5d6239");
      fillSil(ctx, f, grd);
      g.save(); silPath(ctx, f); g.clip();
      g.strokeStyle = "rgba(239,230,210,.35)"; g.lineWidth = 1.5;
      for (let k = 1; k < 6; k++) {
        g.beginPath();
        g.moveTo(cx(X), cy(h - k * 0.07 * h));
        g.lineTo(cx(X - w * 0.12 * k), cy(h - k * 0.17 * h));
        g.moveTo(cx(X), cy(h - k * 0.07 * h));
        g.lineTo(cx(X + w * 0.1 * k), cy(h - k * 0.19 * h));
        g.stroke();
      }
      g.restore();
      if (f.label) {
        label(ctx, f.label, X, h * 0.4, w * 0.75, { size: 0.17 });
        if (f.plate) label(ctx, `Plate ${f.plate}`, X, h * 0.4 - 0.2, w * 0.6, { size: 0.09, plate: false, color: C.parchment, weight: 600 });
        // a tiny summit flag
        g.strokeStyle = C.ink; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx(X), cy(h * 0.97)); g.lineTo(cx(X), cy(h * 0.97) + 0.0001); g.stroke();
      }
      break;
    }
    case "conifer": {
      fillSil(ctx, f, C.forest);
      g.save(); silPath(ctx, f); g.clip();
      g.fillStyle = "rgba(163,174,138,.25)";
      g.fillRect(cx(X), 0, cx(X + w) - cx(X), ctx.vmax * S);
      g.restore();
      rect(ctx, X, 0, w * 0.14, h * 0.16, "#5a4126");
      break;
    }
    case "roundtree": {
      fillSil(ctx, f, C.moss2);
      const r = (w / 2) * 0.96;
      g.fillStyle = "rgba(47,59,38,.28)";
      g.beginPath(); g.arc(cx(X + r * 0.25), cy(h - r * 1.1), r * S * 0.75, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(239,230,210,.18)";
      g.beginPath(); g.arc(cx(X - r * 0.3), cy(h - r * 0.75), r * S * 0.35, 0, Math.PI * 2); g.fill();
      rect(ctx, X, 0, w * 0.18, h - 2 * r + 0.05, "#5a4126");
      break;
    }
    case "house": case "inn": case "cottage": case "office": {
      const wall = f.type === "inn" ? 0.55 * h : 0.6 * h;
      fillSil(ctx, f, f.type === "office" ? C.kraftLight : C.parchment);
      // roof
      g.save(); silPath(ctx, f); g.clip();
      g.fillStyle = f.type === "inn" ? C.oxblood : f.type === "office" ? C.forest : C.olive;
      g.fillRect(0, 0, g.canvas.width, cy(wall));
      g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1.5;
      for (let y = wall; y < h * 1.1; y += 0.06) { g.beginPath(); g.moveTo(cx(X - w / 2), cy(y)); g.lineTo(cx(X + w / 2), cy(y)); g.stroke(); }
      g.restore();
      if (f.type === "cottage") rect(ctx, X + w * 0.21, wall + 0.1, w * 0.09, h * 0.32, C.oxblood);
      rect(ctx, X, 0, w * 0.16, wall * 0.55, C.forest);
      windows(ctx, X - w * 0.27, wall * 0.25, w * 0.22, wall * 0.5, 2, 1, C.lamp);
      windows(ctx, X + w * 0.27, wall * 0.25, w * 0.22, wall * 0.5, 2, 1, C.lamp);
      if (f.type === "office") {
        label(ctx, "TELEGRAPH", X, wall * 0.82, w * 0.85, { size: 0.12, plateFill: C.forest, color: C.parchment, plateEdge: C.forest });
        // morse key under the eaves
        label(ctx, "· – –   · · · ·   · –   –", X, h * 0.82, w * 0.6, { size: 0.07, plate: false, color: C.parchment, weight: 600 });
      }
      if (f.type === "inn") {
        label(ctx, "The Guestbook", X, wall * 0.84, w * 0.85, { size: 0.13, plateFill: C.kraftLight });
        // hanging sign with a quill
        g.strokeStyle = C.ink; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx(X), cy(h)); g.lineTo(cx(X), cy(h * 0.9)); g.stroke();
      }
      if (f.type === "cottage") label(ctx, f.label, X, wall * 0.86, w * 0.5, { size: 0.12 });
      break;
    }
    case "library": {
      fillSil(ctx, f, C.parchment);
      const base = 0.72 * h;
      g.save(); silPath(ctx, f); g.clip();
      g.fillStyle = C.kraftDark; g.fillRect(0, 0, g.canvas.width, cy(base));
      g.restore();
      for (let i = 0; i < 5; i++) rect(ctx, X - w * 0.36 + i * w * 0.18, 0.08, w * 0.07, base - 0.16, C.kraftLight);
      rect(ctx, X, 0, w, 0.08, C.kraftDark);
      rect(ctx, X, base - 0.08, w, 0.08, C.kraftDark);
      label(ctx, f.label, X, base * 0.55, w * 0.9);
      break;
    }
    case "card": {
      fillSil(ctx, f, "#f6f0e2", "rgba(42,42,34,.5)");
      g.fillStyle = C.oxblood; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `700 ${0.36 * S}px ${FONT}`;
      g.fillText("17", cx(X), cy(h * 0.62));
      g.font = `700 ${0.13 * S}px ${FONT}`;
      g.fillText("A ♠ 6", cx(X), cy(h * 0.9));
      label(ctx, f.label, X, h * 0.25, w * 0.95);
      break;
    }
    case "board": case "noticeboard": {
      fillSil(ctx, f, C.kraftDark);
      const bw = w * 0.8, bh = h * 0.62;
      rect(ctx, X, 0.08, bw, bh, C.parchment);
      g.strokeStyle = C.ink; g.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const y = 0.08 + bh - 0.12 - i * 0.12;
        if (y < 0.3) break;
        g.strokeRect(cx(X - bw / 2 + 0.07), cy(y + 0.035), 0.07 * S, 0.07 * S);
        if (f.type === "board" && i < 2) { g.beginPath(); g.moveTo(cx(X - bw / 2 + 0.075), cy(y)); g.lineTo(cx(X - bw / 2 + 0.1), cy(y - 0.02)); g.lineTo(cx(X - bw / 2 + 0.15), cy(y + 0.06)); g.stroke(); }
        g.beginPath(); g.moveTo(cx(X - bw / 2 + 0.19), cy(y)); g.lineTo(cx(X + bw / 2 - 0.08), cy(y)); g.stroke();
      }
      label(ctx, f.label, X, 0.17, w * 0.95);
      break;
    }
    case "slip": {
      fillSil(ctx, f, "#f4ecd8", "rgba(42,42,34,.45)");
      rect(ctx, X, h - 0.13, w, 0.1, C.forest);
      g.fillStyle = C.parchment; g.font = `600 ${0.058 * S}px ${FONT}`; g.textAlign = "left"; g.textBaseline = "middle";
      g.fillText(`DISPATCH No. ${f.n}`, cx(X - w / 2 + 0.06), cy(h - 0.08));
      wrapText(ctx, f.label, X - w / 2 + 0.06, h - 0.24, w - 0.12, 0.092, 5);
      g.fillStyle = C.oxblood; g.font = `600 ${0.066 * S}px ${FONT}`; g.textAlign = "left";
      g.fillText(f.date, cx(X - w / 2 + 0.06), cy(0.13));
      g.fillStyle = C.ink; g.beginPath(); g.arc(cx(X), cy(h + 0.02), 0.025 * S, 0, Math.PI * 2); g.fill();
      break;
    }
    case "lighthouse": {
      fillSil(ctx, f, C.parchment, "rgba(42,42,34,.4)");
      g.save(); silPath(ctx, f); g.clip();
      for (let i = 0; i < 4; i++) rect(ctx, X, 0.12 + i * 0.32 * h * 0.7, w, 0.11 * h, C.oxblood);
      rect(ctx, X, 0.84 * h, w, 0.07 * h, C.lamp);
      g.fillStyle = C.forest; g.fillRect(0, 0, g.canvas.width, cy(0.91 * h));
      g.restore();
      label(ctx, f.label, X, h * 0.3, w * 1.05, { size: 0.105 });
      break;
    }
    case "mushroom": {
      fillSil(ctx, f, "#efe2c4");
      g.save(); silPath(ctx, f); g.clip();
      g.fillStyle = C.oxblood; g.fillRect(0, 0, g.canvas.width, cy(0.47 * h));
      g.fillStyle = C.parchment;
      for (const [dx, dv, r] of [[-0.25, 0.8, 0.07], [0.12, 0.9, 0.06], [0.3, 0.66, 0.05], [-0.05, 0.62, 0.045]]) {
        g.beginPath(); g.arc(cx(X + dx * w), cy(dv * h), r * S, 0, Math.PI * 2); g.fill();
      }
      g.restore();
      rect(ctx, X, 0, 0.12, 0.2, C.forest);
      rect(ctx, X - 0.17, 0.2, 0.08, 0.08, C.lamp);
      label(ctx, f.label, X, 0.36 * h, w * 0.85, { size: 0.13 });
      break;
    }
    case "terminal": {
      fillSil(ctx, f, C.parchment, "rgba(42,42,34,.4)");
      rect(ctx, X, h * 0.82, w * 0.5, h * 0.12, C.slate);
      windows(ctx, X, 0.08, w * 0.9, 0.42 * h - 0.14, 6, 1, C.slate);
      // windsock
      g.fillStyle = C.oxblood; g.beginPath();
      g.moveTo(cx(X + 0.13), cy(h * 0.98)); g.lineTo(cx(X + 0.4), cy(h * 0.95)); g.lineTo(cx(X + 0.13), cy(h * 0.9)); g.fill();
      label(ctx, f.label, X, 0.2, w, { size: 0.105 });
      break;
    }
    case "clocktower": {
      fillSil(ctx, f, C.kraftLight, "rgba(42,42,34,.4)");
      g.save(); silPath(ctx, f); g.clip();
      g.fillStyle = C.forest; g.fillRect(0, 0, g.canvas.width, cy(0.76 * h));
      g.restore();
      const r = w * 0.24;
      g.fillStyle = C.parchment; g.strokeStyle = C.ink; g.lineWidth = 2;
      g.beginPath(); g.arc(cx(X), cy(0.6 * h), r * S, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx(X), cy(0.6 * h)); g.lineTo(cx(X), cy(0.6 * h + r * 0.75));
      g.moveTo(cx(X), cy(0.6 * h)); g.lineTo(cx(X - r * 0.5), cy(0.6 * h + r * 0.2)); g.stroke();
      label(ctx, f.label, X, 0.17, w * 1.6, { size: 0.11 });
      break;
    }
    case "antenna": {
      fillSil(ctx, f, C.parchment, "rgba(42,42,34,.4)");
      g.strokeStyle = C.ink; g.lineWidth = 2;
      g.beginPath();
      for (let y = 0.5 * h; y < h; y += 0.08) { g.moveTo(cx(X - 0.03), cy(y)); g.lineTo(cx(X + 0.03), cy(y + 0.08)); }
      g.stroke();
      g.fillStyle = C.oxblood; g.beginPath(); g.arc(cx(X), cy(h), 0.035 * S, 0, Math.PI * 2); g.fill();
      // dish
      g.fillStyle = C.kraftDark; g.beginPath(); g.ellipse(cx(X + 0.35 * w / 2 * 2 * 0.5), cy(0.62 * h), 0.08 * S, 0.06 * S, -0.5, 0, Math.PI * 2); g.fill();
      windows(ctx, X, 0.08, w * 0.8, 0.22, 4, 1, "#7fa07f");
      label(ctx, f.label, X, 0.42 * h * 0.62, w * 1.05, { size: 0.105 });
      break;
    }
    case "castle": {
      fillSil(ctx, f, "#bfb39a", "rgba(42,42,34,.4)");
      g.strokeStyle = "rgba(42,42,34,.25)"; g.lineWidth = 1;
      g.save(); silPath(ctx, f); g.clip();
      for (let y = 0; y < h; y += 0.07) { g.beginPath(); g.moveTo(cx(X - w / 2), cy(y)); g.lineTo(cx(X + w / 2), cy(y)); g.stroke(); }
      g.restore();
      g.fillStyle = C.forest; g.beginPath(); g.arc(cx(X), cy(0.2), 0.11 * S, Math.PI, 0); g.rect(cx(X - 0.11), cy(0.2), 0.22 * S, 0.2 * S); g.fill();
      // a little d-pad banner on the keep
      rect(ctx, X, 0.7 * h, 0.12, 0.04, C.oxblood); rect(ctx, X, 0.65 * h, 0.04, 0.14, C.oxblood);
      label(ctx, f.label, X, 0.47 * h, w * 1.1, { size: 0.1 });
      break;
    }
    case "hedge": case "grass": {
      fillSil(ctx, f, C.olive);
      break;
    }
    case "lamp": {
      fillSil(ctx, f, C.forest);
      rect(ctx, X, h * 0.72, w * 0.7, h * 0.16, C.lamp);
      break;
    }
    case "person": {
      const tones = [C.oxblood, C.olive, C.slate];
      fillSil(ctx, f, tones[f.tone ?? 0]);
      const r = f.w * 0.26;
      g.fillStyle = C.kraftLight; g.beginPath(); g.arc(cx(X), cy(h - r), r * S * 0.92, 0, Math.PI * 2); g.fill();
      break;
    }
    case "lectern": {
      fillSil(ctx, f, C.kraftDark);
      g.fillStyle = C.parchment;
      g.beginPath();
      g.moveTo(cx(X), cy(0.8 * h)); g.lineTo(cx(X - w * 0.46), cy(0.97 * h)); g.lineTo(cx(X - w * 0.46), cy(0.84 * h)); g.lineTo(cx(X), cy(0.68 * h));
      g.lineTo(cx(X + w * 0.46), cy(0.84 * h)); g.lineTo(cx(X + w * 0.46), cy(0.97 * h)); g.closePath(); g.fill();
      g.strokeStyle = "rgba(42,42,34,.4)"; g.lineWidth = 1; g.stroke();
      label(ctx, f.label, X, 0.36 * h, w * 1.05, { size: 0.11 });
      break;
    }
    case "fence": {
      fillSil(ctx, f, C.parchment, "rgba(42,42,34,.35)");
      rect(ctx, X, h * 0.4, w, 0.03, C.kraftDark);
      break;
    }
    case "signpost": {
      g.save(); silPath(ctx, f); g.clip();
      g.fillStyle = C.olive; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      g.restore();
      rect(ctx, X, 0, 0.07, h, "#5a4126");
      const bh = (0.86 * h) / 4, hw = w / 2;
      f.boards.forEach((b, i) => {
        const bw = (0.42 + 0.19 * i) * hw;
        const top = h - 0.06 - i * bh;
        const fill = [C.parchment, C.kraftLight, C.parchment, C.kraftLight][i];
        rect(ctx, X, top - bh + 0.015, bw * 2 - 0.02, bh - 0.03, fill);
        const dir = i % 2 ? -1 : 1;
        label(ctx, `${dir < 0 ? "← " : ""}${b}${dir > 0 ? " →" : ""}`, X, top - bh / 2, bw * 2, { size: 0.1, plate: false });
      });
      break;
    }
    case "dog": {
      fillSil(ctx, f, "#5a3a22");
      const d = f.flip ? -1 : 1;
      g.fillStyle = "#3e2716";
      g.beginPath(); g.ellipse(cx(X + d * w * 0.3), cy(h * 0.7), 0.05 * S, 0.11 * S, 0.3 * d, 0, Math.PI * 2); g.fill();
      g.fillStyle = C.parchment; g.beginPath(); g.arc(cx(X + d * w * 0.38), cy(h * 0.85), 0.017 * S, 0, Math.PI * 2); g.fill();
      label(ctx, "Pepper", X - d * 0.05, h * 0.3, w * 0.7, { size: 0.085, plate: false, color: C.parchment });
      break;
    }
    case "cat": {
      fillSil(ctx, f, f.flip ? "#3a3a36" : "#8a7a64");
      g.strokeStyle = f.flip ? "#3a3a36" : "#8a7a64"; g.lineWidth = 0.05 * S; g.lineCap = "round";
      g.beginPath(); g.moveTo(cx(X - w * 0.45), cy(0.08)); g.quadraticCurveTo(cx(X - w * 0.9), cy(0.05), cx(X - w * 0.75), cy(0.3)); g.stroke();
      g.fillStyle = C.lamp;
      g.beginPath(); g.arc(cx(X + w * 0.02), cy(h * 0.74), 0.016 * S, 0, 7); g.arc(cx(X + w * 0.22), cy(h * 0.74), 0.016 * S, 0, 7); g.fill();
      break;
    }
    case "snake": {
      g.strokeStyle = "#3f5a33"; g.lineWidth = 0.035 * S; g.lineCap = "round";
      g.beginPath();
      for (let x = X - w / 2 + 0.03; x <= X + w / 2 - 0.03; x += 0.01) g.lineTo(cx(x), cy(0.07 + 0.025 * Math.sin((x - X) * 30)));
      g.stroke();
      g.strokeStyle = "#d8c35a"; g.lineWidth = 0.008 * S; g.stroke();
      break;
    }
    case "compass": {
      fillSil(ctx, f, C.kraftDark);
      const r = (w / 2) * 0.9, cyv = h - r;
      g.fillStyle = C.parchment; g.strokeStyle = C.ink; g.lineWidth = 2;
      g.beginPath(); g.arc(cx(X), cy(cyv), r * S * 0.9, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(cx(X), cy(cyv), r * S * 0.72, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, L = (i % 2 ? 0.45 : 0.82) * r;
        g.fillStyle = i % 2 ? C.olive : i === 0 ? C.oxblood : C.forest;
        g.beginPath();
        g.moveTo(cx(X + Math.sin(a) * L), cy(cyv + Math.cos(a) * L));
        g.lineTo(cx(X + Math.sin(a + 0.5) * r * 0.12), cy(cyv + Math.cos(a + 0.5) * r * 0.12));
        g.lineTo(cx(X + Math.sin(a - 0.5) * r * 0.12), cy(cyv + Math.cos(a - 0.5) * r * 0.12));
        g.fill();
      }
      g.fillStyle = C.ink; g.font = `700 ${0.075 * S}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("N", cx(X), cy(cyv + r * 0.92));
      label(ctx, f.label, X, 0.13, w * 1.1, { size: 0.085 });
      break;
    }
    case "wire": {
      fillSil(ctx, f, C.sage);
      g.save(); silPath(ctx, f); g.clip();
      const grd = g.createLinearGradient(0, cy(h), 0, cy(0));
      grd.addColorStop(0, "#c9cdb0"); grd.addColorStop(0.6, C.sage); grd.addColorStop(1, C.moss2);
      g.fillStyle = grd; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      // printed distant fields
      g.fillStyle = "rgba(111,116,70,.45)";
      g.beginPath(); g.moveTo(0, cy(0));
      for (let x = -3.6; x <= 3.6; x += 0.05) g.lineTo(cx(x), cy(0.55 + 0.18 * Math.sin(x * 1.3) + 0.08 * Math.sin(x * 3.1)));
      g.lineTo(g.canvas.width, cy(0)); g.fill();
      g.restore();
      // poles
      for (const p of f.poles) {
        rect(ctx, p, 0, 0.07, h, "#5a4126");
        rect(ctx, p, 0.86 * h, 0.4, 0.05, "#5a4126");
        for (const o of [-0.15, 0, 0.15]) { g.fillStyle = C.parchment; g.beginPath(); g.arc(cx(p + o), cy(0.9 * h), 0.022 * S, 0, 7); g.fill(); }
      }
      // morse for WHAT HATH GOD WROUGHT along the wire
      const morse = ".-- .... .- -   .... .- - ....   --. --- -..   .-- .-. --- ..- --. .... -";
      g.fillStyle = C.forest;
      let x = -3.15;
      for (const ch of morse) {
        const y = wireProfile(f, x) - 0.07;
        if (ch === ".") { g.beginPath(); g.arc(cx(x), cy(y), 0.016 * S, 0, 7); g.fill(); x += 0.055; }
        else if (ch === "-") { g.fillRect(cx(x - 0.01), cy(y) - 0.012 * S, 0.06 * S, 0.024 * S); x += 0.09; }
        else x += 0.06;
      }
      label(ctx, "WHAT HATH GOD WROUGHT", 0, 0.35, 3, { size: 0.12, plate: false, color: C.parchment, weight: 600 });
      break;
    }
  }
}

function wrapText(ctx, text, X0, vTop, maxW, size, maxLines) {
  const { g, cx, cy, S } = ctx;
  g.fillStyle = C.ink; g.font = `600 ${size * S}px ${FONT}`; g.textAlign = "left"; g.textBaseline = "top";
  const words = text.split(" ");
  let line = "", lines = [];
  for (const wd of words) {
    const t = line ? line + " " + wd : wd;
    if (g.measureText(t).width > maxW * S && line) { lines.push(line); line = wd; } else line = t;
  }
  if (line) lines.push(line);
  lines = lines.slice(0, maxLines);
  lines.forEach((l, i) => g.fillText(l, cx(X0), cy(vTop - i * size * 1.18)));
}

// ---------- page plates ----------
export const PAGE_PX = { w: 1024, h: 1434 }; // 4 x 5.6 units at 256 px per unit
const PU = 256;

function paper(g, W, H, seed, gutterRight) {
  g.fillStyle = C.parchment; g.fillRect(0, 0, W, H);
  // laid lines and chain lines
  g.strokeStyle = "rgba(120,100,60,.05)"; g.lineWidth = 1;
  for (let y = 0; y < H; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = "rgba(120,100,60,.07)";
  for (let x = 30; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  fibres(g, W, H, seed);
  // fold shading at the gutter
  const gx = gutterRight ? W : 0;
  const grd = g.createLinearGradient(gx, 0, gutterRight ? W - 90 : 90, 0);
  grd.addColorStop(0, "rgba(80,60,30,.28)"); grd.addColorStop(1, "rgba(80,60,30,0)");
  g.fillStyle = grd; g.fillRect(gutterRight ? W - 90 : 0, 0, 90, H);
}

function mapArt(g, W, H, seed, gutterRight) {
  const r = rng(seed);
  const m = 70;
  // frame
  g.strokeStyle = C.forest; g.lineWidth = 2.5; g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  g.lineWidth = 1; g.strokeRect(m + 8, m + 8, W - 2 * m - 16, H - 2 * m - 16);
  // degree ticks
  g.fillStyle = C.forest;
  for (let x = m + 8; x < W - m; x += 32) g.fillRect(x, m, 1.2, x % 128 < 32 ? 8 : 4);
  for (let y = m + 8; y < H - m; y += 32) g.fillRect(gutterRight ? m : W - m - 8, y, y % 128 < 32 ? 8 : 4, 1.2);
  // graticule
  g.setLineDash([3, 7]); g.strokeStyle = "rgba(47,59,38,.25)";
  for (let x = m + 160; x < W - m; x += 200) { g.beginPath(); g.moveTo(x, m + 8); g.lineTo(x, H - m - 8); g.stroke(); }
  for (let y = m + 180; y < H - m; y += 220) { g.beginPath(); g.moveTo(m + 8, y); g.lineTo(W - m - 8, y); g.stroke(); }
  g.setLineDash([]);
  // contour rings
  g.save(); g.beginPath(); g.rect(m + 9, m + 9, W - 2 * m - 18, H - 2 * m - 18); g.clip();
  for (let k = 0; k < 3; k++) {
    const ox = m + 120 + r() * (W - 2 * m - 240), oy = m + 120 + r() * (H * 0.62);
    const phase = r() * 10;
    for (let ring = 1; ring < 7; ring++) {
      g.strokeStyle = ring % 3 === 0 ? "rgba(111,116,70,.45)" : "rgba(111,116,70,.22)";
      g.lineWidth = ring % 3 === 0 ? 1.6 : 1;
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
        const rr = ring * 26 * (1 + 0.22 * Math.sin(3 * a + phase) + 0.1 * Math.sin(5 * a + phase * 2));
        g.lineTo(ox + Math.cos(a) * rr * 1.3, oy + Math.sin(a) * rr);
      }
      g.stroke();
    }
  }
  // a river
  g.strokeStyle = "rgba(127,143,134,.7)"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath();
  let x = gutterRight ? m : W - m, y = m + 160 + r() * 300;
  g.moveTo(x, y);
  for (let i = 0; i < 12; i++) { x += (gutterRight ? 1 : -1) * 70; y += (r() - 0.35) * 90; g.lineTo(x, y); }
  g.stroke();
  // dotted trail
  g.setLineDash([2, 9]); g.strokeStyle = C.oxblood; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(W * 0.5, H - m - 10);
  g.bezierCurveTo(W * (0.2 + r() * 0.6), H * 0.7, W * (0.2 + r() * 0.6), H * 0.45, W * 0.5, m + 40);
  g.stroke(); g.setLineDash([]);
  g.restore();
}

function clearZone(g, x, y, w, h) {
  g.fillStyle = "rgba(239,230,210,.92)";
  g.fillRect(x, y, w, h);
}

function slotBox(g, x, y, w, h, prompt) {
  g.save();
  g.strokeStyle = C.olive; g.setLineDash([10, 7]); g.lineWidth = 3;
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.stroke();
  g.setLineDash([]);
  g.fillStyle = C.olive; g.globalAlpha = 0.85;
  g.font = `600 17px ${FONT}`; g.textAlign = "left"; g.textBaseline = "top";
  g.fillText("COPY SLOT ·", x + 18, y + 16);
  g.font = `500 27px ${FONT}`;
  g.fillText(prompt, x + 18, y + 42);
  g.restore();
}

// Returns { canvas, hits: [{x0,y0,x1,y1,action}] } in canvas px.
export function drawPage(spreadIndex, side) {
  const s = SPREADS[spreadIndex];
  const W = PAGE_PX.w, H = PAGE_PX.h;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const gutterRight = side === "left";
  const hits = [];
  paper(g, W, H, 100 + spreadIndex * 7 + (side === "left" ? 1 : 2), gutterRight);
  mapArt(g, W, H, 300 + spreadIndex * 13 + (side === "left" ? 5 : 9), gutterRight);

  const m = 70;
  const outerX = gutterRight ? m + 34 : W - m - 34;
  // running head
  g.fillStyle = C.forest; g.font = `600 20px ${FONT}`; g.textBaseline = "middle";
  g.textAlign = gutterRight ? "left" : "right";
  const head = side === "left" ? s.leftHead : s.rightHead;
  clearZone(g, gutterRight ? m + 20 : W - m - 20 - g.measureText(head.toUpperCase()).width * 1.25 - 20, m + 20, g.measureText(head.toUpperCase()).width * 1.25 + 20, 40);
  g.save(); g.letterSpacing = "4px"; g.fillText(head.toUpperCase(), outerX, m + 40); g.restore();
  // folio
  const folio = spreadIndex * 2 + (side === "left" ? 0 : 1);
  g.font = `500 22px ${FONT}`; g.fillStyle = C.olive;
  g.fillText(folio === 0 ? "" : String(folio), outerX, H - m - 30);

  // near zone: printed content in front of the pop-ups
  const zx = m + 34, zw = W - 2 * m - 68, zy = 1040;
  clearZone(g, m + 10, zy - 20, W - 2 * m - 20, H - m - 10 - (zy - 20) - 50);

  if (spreadIndex === 0 && side === "left") {
    g.fillStyle = C.oxblood; g.font = `600 22px ${FONT}`; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.save(); g.letterSpacing = "8px"; g.fillText("FRONTISPIECE", zx, zy + 20); g.restore();
    g.fillStyle = C.forest; g.font = `700 92px ${FONT}`;
    g.save(); g.letterSpacing = "-2px"; g.fillText("benratkey.com", zx - 4, zy + 110); g.restore();
    slotBox(g, zx, zy + 140, zw, 96, s.slot);
  } else if (spreadIndex === 0) {
    g.fillStyle = C.oxblood; g.font = `600 22px ${FONT}`; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.save(); g.letterSpacing = "8px"; g.fillText("CONTENTS", zx, zy + 20); g.restore();
    const rows = [["I", "Projects", 1], ["II", "What Hath God Wrought", 2], ["III", "Guestbook", 3], ["IV", "About", 4]];
    rows.forEach(([n, t, sp], i) => {
      const y = zy + 80 + i * 58;
      g.fillStyle = C.olive; g.font = `600 24px ${FONT}`; g.fillText(n, zx, y);
      g.fillStyle = C.forest; g.font = `700 34px ${FONT}`; g.fillText(t, zx + 70, y);
      const tw = g.measureText(t).width;
      g.fillStyle = C.olive; g.font = `500 24px ${FONT}`;
      const fol = String(sp * 2);
      g.textAlign = "right"; g.fillText(fol, zx + zw, y); g.textAlign = "left";
      g.setLineDash([2, 8]); g.strokeStyle = C.olive; g.lineWidth = 2;
      g.beginPath(); g.moveTo(zx + 84 + tw, y - 6); g.lineTo(zx + zw - 40, y - 6); g.stroke(); g.setLineDash([]);
      hits.push({ x0: zx - 10, y0: y - 42, x1: zx + zw + 10, y1: y + 14, action: { kind: "goto", spread: sp } });
    });
  } else if (side === "left") {
    g.fillStyle = C.oxblood; g.font = `600 22px ${FONT}`; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.save(); g.letterSpacing = "8px"; g.fillText(s.kicker.toUpperCase(), zx, zy + 20); g.restore();
    g.fillStyle = C.forest;
    let px = 76; g.font = `700 ${px}px ${FONT}`;
    while (g.measureText(s.title).width > zw && px > 30) { px -= 2; g.font = `700 ${px}px ${FONT}`; }
    g.fillText(s.title, zx - 3, zy + 100);
    slotBox(g, zx, zy + 136, zw, 96, s.slot);
  } else {
    g.fillStyle = C.oxblood; g.font = `600 22px ${FONT}`; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.save(); g.letterSpacing = "8px"; g.fillText("KEY TO THE PLATE", zx, zy + 20); g.restore();
    const items = s.chips;
    const twoCol = items.length > 5 && s.id !== "writing";
    const rowH = s.id === "writing" ? 27 : twoCol ? 46 : 52;
    items.forEach((it, i) => {
      const col = twoCol ? Math.floor(i / Math.ceil(items.length / 2)) : 0;
      const row = twoCol ? i % Math.ceil(items.length / 2) : i;
      const x = zx + col * (zw / 2), y = zy + (s.id === "writing" ? 54 : 64) + row * rowH;
      g.fillStyle = C.olive; g.font = `600 ${s.id === "writing" ? 17 : 20}px ${FONT}`;
      g.fillText(String(i + 1).padStart(2, "0"), x, y);
      g.fillStyle = C.forest; g.font = `${s.id === "writing" ? 600 : 700} ${s.id === "writing" ? 21 : 28}px ${FONT}`;
      g.fillText(it.label, x + 40, y);
      if (it.action.date) {
        g.fillStyle = C.olive; g.font = `500 17px ${FONT}`; g.textAlign = "right";
        g.fillText(it.action.date, zx + zw, y); g.textAlign = "left";
      }
      hits.push({ x0: x - 6, y0: y - rowH + 6, x1: twoCol ? x + zw / 2 - 10 : zx + zw, y1: y + 8, action: it.action });
    });
  }
  return { canvas: cv, hits };
}

export function drawBlankPage() {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 717;
  const g = cv.getContext("2d");
  paper(g, 512, 717, 999, false);
  return cv;
}

export function drawCloth(color, seed) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d");
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  const r = rng(seed);
  for (let i = 0; i < 256; i += 2) {
    g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; g.fillRect(i, 0, 1, 256);
    g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`; g.fillRect(0, i, 256, 1);
  }
  return cv;
}

export function drawTable() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  g.fillStyle = "#6a5440"; g.fillRect(0, 0, 512, 512);
  const r = rng(77);
  for (let i = 0; i < 90; i++) {
    const y = r() * 512;
    g.strokeStyle = `rgba(${r() < 0.5 ? "40,26,14" : "140,110,80"},${0.05 + r() * 0.1})`;
    g.lineWidth = 1 + r() * 3;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 4);
    g.stroke();
  }
  return cv;
}

export { POSTS };
