// GLSL for r2-bench-webgl (r2-10: plus two more flip styles, peel and scan; see FRONT below). Every material is an unlit ShaderMaterial: colours are r1-03's exact
// sRGB values, blended in sRGB like the SVG (no colour management, no lighting).
//
// The paper-to-dev flip is driven by a handful of shared uniforms (the wavefront's origin, its
// sweep time, the camera at the moment of the flip, and the time since it started). Each vertex
// works out its own delay from its face centre exactly the way r1-03 set its per-element --dl,
// then evaluates r1-03's CSS transition curves (cubic-bezier) itself: zero JavaScript per face.

export const COMMON = /* glsl */ `
uniform float uFlipT;    // ms since the flip started; < 0 when settled
uniform float uFlipOn;   // 1 = going under (dev), 0 = surfacing (paper)
uniform vec3 uFlipCam;   // camera (x, y, zoom) when the flip started
uniform vec4 uFlipGeo;   // switch origin (css px), farthest corner distance, sweep ms
uniform vec2 uView;      // viewport, css px
uniform vec2 uRes;       // drawing buffer, device px
uniform float uDpr;
uniform float uTime;     // seconds (frozen in the lite tier)
uniform float uPaperAlpha; // reduced-motion crossfade

float flipDelay(vec2 P) {
  vec2 s = (P - uFlipCam.xy) * uFlipCam.z + uView * 0.5;
  vec2 d = s - uFlipGeo.xy;
  return clamp(length(vec2(d.x, d.y * 1.7320508)) / uFlipGeo.z, 0.0, 1.05) * uFlipGeo.w;
}
float k01(float t, float d, float dur) { return clamp((t - d) / dur, 0.0, 1.0); }

// CSS cubic-bezier(c.x, c.y, c.z, c.w) at x (Newton steps on the x curve)
float bez(float x, vec4 c) {
  float t = x;
  for (int i = 0; i < 5; i++) {
    float u = 1.0 - t;
    float fx = 3.0 * c.x * u * u * t + 3.0 * c.z * u * t * t + t * t * t - x;
    float dx = 3.0 * c.x * u * u + 6.0 * (c.z - c.x) * u * t + 3.0 * (1.0 - c.z) * t * t;
    if (abs(dx) > 1e-5) t -= fx / dx;
    t = clamp(t, 0.0, 1.0);
  }
  float u = 1.0 - t;
  return 3.0 * c.y * u * u * t + 3.0 * c.w * u * t * t + t * t * t;
}

// ---- r2-10: flip styles ----
// uStyle 0 = wavefront (r1-03's, per-face timing above), 1 = peel, 2 = scan. Peel and scan are a
// straight front in screen space: s = dot(css - C, n); everything with s < pos is already dev.
// Each fragment decides its own side, so the cut is exact and costs one dot product.
uniform float uStyle;
uniform vec4 uFront;   // C.xy (css px), n.xy (unit)
uniform vec4 uFront2;  // pos (css px along n), curl radius (peel), unused, hot (0..1)
bool waveFlip() { return uFlipT >= 0.0 && uStyle < 0.5; }
bool frontFlip() { return uFlipT >= 0.0 && uStyle > 0.5; }
float frontSAt(vec2 dev) { vec2 css = vec2(dev.x, uRes.y - dev.y) / uDpr; return dot(css - uFront.xy, uFront.zw); }
// wire fragments freshly uncovered by the front burn hot, then cool with distance
float hotAt(float e) {
  if (uStyle > 1.5) return uFront2.w * exp(-e / 90.0);                              // scan: a short trail
  float r = uFront2.y;                                                             // peel: past the curl's shadow
  return uFront2.w * smoothstep(r, r + 26.0, e) * exp(-max(e - r - 26.0, 0.0) / 120.0);
}
// peel: the curl stands over [pos - r, pos] and shades the ground just past it
float curlShade(float e) {
  if (uStyle < 0.5 || uStyle > 1.5) return 0.0;
  float r = uFront2.y, k = (e - r) / 34.0;
  return k < 0.0 || k > 1.0 ? 0.0 : 0.5 * (1.0 - k) * (1.0 - k);
}
`;

// fragment-only helpers (gl_FragCoord)
export const FRONT_FS = /* glsl */ `
float frontS() { return frontSAt(gl_FragCoord.xy); }
// the paper side is gone where the front has passed; the wire side only exists there
bool paperGone() { return frontFlip() && frontS() < uFront2.x; }
bool wireGone() { return frontFlip() && frontS() >= uFront2.x; }
// how far behind the front (css px) this fragment is (>= 0 on the dev side)
float behind() { return uFront2.x - frontS(); }
// scan: the paper just ahead of the line overexposes
float exposeAhead() {
  if (!frontFlip() || uStyle < 1.5) return 0.0;
  float d = frontS() - uFront2.x;
  return d < 0.0 ? 0.0 : uFront2.w * (0.92 * exp(-d / 14.0) + 0.18 * exp(-d / 70.0));
}
// peel: the paper near the fold darkens a touch under the standing curl
float foldShade() {
  if (!frontFlip() || uStyle > 1.5) return 0.0;
  float d = frontS() - uFront2.x;
  return d < 0.0 ? 0.0 : 0.16 * exp(-d / max(uFront2.y * 0.6, 1.0));
}
`;

// fragment-side: the paper sea is cut away inside (going under) or outside (surfacing) the
// wavefront ellipse, which lies on the ground plane: rx = R, ry = R / sqrt(3), in screen px.
export const SEACUT = FRONT_FS + /* glsl */ `
uniform float uWaveR;
uniform float uWaveMode; // 0 none, 1 keep outside, 2 keep inside
bool seaCut() {
  if (paperGone()) return true;
  if (uWaveMode < 0.5 || uStyle > 0.5) return false;
  vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 d = css - uFlipGeo.xy;
  bool inside = length(vec2(d.x, d.y * 1.7320508)) < uWaveR;
  return uWaveMode < 1.5 ? inside : !inside;
}
`;

// ---------- paper islands ----------
export const PAPER_VS = COMMON + /* glsl */ `
attribute vec4 aCol;
attribute vec2 aUv;
attribute vec4 aMask;
attribute vec2 aCen;
attribute vec4 aExt; // zl (height above the tier floor), lamination limit, dev class, anim
uniform vec4 uRect;
varying vec4 vCol;
varying vec2 vUv;
varying vec4 vMask;
varying vec2 vLam;
varying float vAnim;
varying float vA;
void main() {
  float a = 1.0;
  if (waveFlip()) {
    float d = flipDelay(aCen);
    if (uFlipOn > 0.5) a = 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5));
    else a = bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
  }
  vA = a * uPaperAlpha;
  vCol = aCol;
  vUv = (aUv - uRect.xy) / uRect.zw;
  vMask = aMask;
  vLam = aExt.xy;
  vAnim = aExt.w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const PAPER_FS = COMMON + FRONT_FS + /* glsl */ `
uniform sampler2D uShadow;
uniform sampler2D uShadow2;
varying vec4 vCol;
varying vec2 vUv;
varying vec4 vMask;
varying vec2 vLam;
varying float vAnim;
varying float vA;
const vec3 INK = vec3(0.1647, 0.1216, 0.0627); // #2a1f10
void main() {
  if (vA <= 0.003 || paperGone()) discard;
  vec3 c = vCol.rgb;
  if (vAnim > 1.5) { // .flicker (lamp faces): to #f7c46d and back, 1.3 s ease-in-out, alternate
    float ph = mod(uTime, 2.6) / 1.3; float tri = ph < 1.0 ? ph : 2.0 - ph;
    c = mix(c, vec3(0.969, 0.769, 0.427), smoothstep(0.0, 1.0, tri));
  } else if (vAnim > 0.5 && mod(uTime, 2.6) >= 1.3) c = vec3(0.353, 0.345, 0.325); // .blink
  // baked soft shadows (tier above + props), "printed" on this tier's top sheet
  float ch = vMask.x;
  if (ch > -0.5) {
    vec4 s = ch < 3.5 ? texture2D(uShadow, vUv) : texture2D(uShadow2, vUv);
    float k = mod(ch + 0.5, 4.0) - 0.5;
    c = mix(c, INK, k < 0.5 ? s.r : k < 1.5 ? s.g : k < 2.5 ? s.b : s.a);
  }
  // lamination lines on the side walls, every 2.4 units of card
  if (vLam.y > 0.0) {
    float k = floor(vLam.x / 2.4 + 0.5);
    if (k >= 1.0 && k * 2.4 < vLam.y) {
      float d = abs(vLam.x - k * 2.4);
      float fw = max(fwidth(vLam.x), 1e-4);
      float cov = max(0.0, min(d + 0.5 * fw, 0.26) - max(d - 0.5 * fw, -0.26)) / fw;
      c = mix(c, INK, 0.17 * clamp(cov, 0.0, 1.0));
    }
  }
  c *= 1.0 - foldShade();
  c = mix(c, vec3(1.0, 0.985, 0.94), clamp(exposeAhead(), 0.0, 1.0));
  gl_FragColor = vec4(c, vCol.a * vA);
}`;

// ---------- dev mode: the island faces filled with the void (hidden-line) ----------
export const VOID_VS = COMMON + /* glsl */ `
attribute vec2 aCen;
attribute vec4 aExt;
varying float vA;
varying float vK;
void main() {
  float a = 1.0;
  if (waveFlip()) {
    float d = flipDelay(aCen) + (uFlipOn > 0.5 ? 70.0 : 0.0);
    a = uFlipOn > 0.5 ? k01(uFlipT, d + 160.0, 500.0) : 1.0 - k01(uFlipT, d + 480.0, 220.0);
  }
  vA = a;
  vK = aExt.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const VOID_FS = COMMON + FRONT_FS + /* glsl */ `
varying float vA;
varying float vK;
void main() {
  // a face only hides what's behind it once it has started to fill in (r1-03: fill-opacity 0 at first)
  if (vK > 2.5 || vA < 0.02 || wireGone()) discard;
  if (vK > 1.5) gl_FragColor = vec4(0.933, 0.604, 0.259, vA);          // lamp faces
  else if (vK > 0.5) gl_FragColor = vec4(0.051, 0.078, 0.059, 0.95 * vA); // tier tops #0d140f
  else gl_FragColor = vec4(0.043, 0.063, 0.047, 0.95 * vA);               // #0b100c
}`;

// ---------- dev mode: wire edges as screen-space capsules (+ the glow) ----------
export const LINE_VS = COMMON + /* glsl */ `
attribute vec3 iA;
attribute vec3 iB;
attribute vec3 iCol;
attribute vec3 iMisc; // class, width (css px), blink
attribute vec4 iPath; // s0, s1 (position along the face outline), face centre
uniform float uSel;
uniform float uHov;
uniform float uGlow; // blur sigma per unit of zoom (r1-03: 2.2 user units), 0 = no glow
uniform float uZoom;
varying vec3 vCol;
varying vec2 vSeg;
varying float vLen;
varying float vHW;
varying float vSig;
varying float vGA;
varying float vF;
varying vec2 vS;
varying float vAlpha;
const vec3 LAMP = vec3(0.933, 0.604, 0.259);
void main() {
  float cls = iMisc.x;
  float w = iMisc.y;
  vec3 col = iCol;
  bool isT = cls < 0.5, isK = abs(cls - 2.0) < 0.5, isNode = cls > 5.5;
  if (uSel > 0.5) { if (isT || isNode) col = LAMP; else if (isK) col = vec3(1.0, 0.827, 0.627); }
  else if (uHov > 0.5) { if (isT) col = vec3(0.659, 0.592, 0.831); else if (isK) col = vec3(0.851, 0.812, 0.961); }
  if (iMisc.z > 0.5 && mod(uTime, 2.6) >= 1.3) col = LAMP;
  float alpha = isNode ? 0.55 : 1.0;
  float f = 1.0;
  if (waveFlip()) {
    float d = flipDelay(iPath.zw) + (uFlipOn > 0.5 ? 70.0 : 0.0);
    if (isNode) alpha *= uFlipOn > 0.5 ? k01(uFlipT, d + 380.0, 500.0) : 1.0 - k01(uFlipT, d, 300.0);
    else if (uFlipOn > 0.5) {
      f = bez(k01(uFlipT, d, 720.0), vec4(0.25, 0.7, 0.3, 1.0));           // stroke draws on
      float k = (uFlipT - d) / 1100.0;                                     // ignite: white-hot, cools
      if (k < 1.0) {
        vec4 ig = vec4(0.2, 0.6, 0.3, 1.0);
        vec3 hot = vec3(1.0, 0.973, 0.918), warm = vec3(1.0, 0.843, 0.651);
        if (k < 0.35) { float e = bez(clamp(k / 0.35, 0.0, 1.0), ig); col = mix(hot, warm, e); w = mix(2.6, 1.5, e); }
        else { float e = bez((k - 0.35) / 0.65, ig); col = mix(warm, col, e); w = mix(1.5, w, e); }
      }
    } else f = 1.0 - bez(k01(uFlipT, d, 380.0), vec4(0.6, 0.0, 0.8, 0.4)); // edges retract
  }
  vec4 A = projectionMatrix * modelViewMatrix * vec4(iA.xy, iA.z + 1.2, 1.0);
  vec4 B = projectionMatrix * modelViewMatrix * vec4(iB.xy, iB.z + 1.2, 1.0);
  vec2 sa = (A.xy * 0.5 + 0.5) * uRes, sb = (B.xy * 0.5 + 0.5) * uRes;
  if (frontFlip() && !isNode) { // r2-10: edges right behind the front swell while they're hot
    float e = uFront2.x - frontSAt((sa + sb) * 0.5);
    if (e > 0.0) w = mix(w, max(w, 2.4), hotAt(e));
  }
  vec2 dd = sb - sa;
  float len = length(dd);
  vec2 dir = len > 1e-3 ? dd / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float hw = 0.5 * w * uDpr;
  float sigCss = uGlow * uZoom;
  float sig = sigCss * uDpr;
  float ext = hw + 1.0 + 3.0 * sig;
  float u = position.x;
  vec2 p = mix(sa, sb, u) + dir * (u * 2.0 - 1.0) * ext + nrm * position.y * ext;
  vSeg = vec2(u * len + (u * 2.0 - 1.0) * ext, position.y * ext);
  vLen = len; vHW = hw; vSig = sig;
  vGA = sigCss > 0.0 ? 0.55 * min(1.0, 1.6 * 0.9 / (sigCss * 2.5066)) : 0.0;
  vF = f; vS = iPath.xy; vAlpha = alpha; vCol = col;
  gl_Position = vec4(p / uRes * 2.0 - 1.0, mix(A.z, B.z, u), 1.0);
}`;
export const LINE_FS = COMMON + FRONT_FS + /* glsl */ `
varying vec3 vCol;
varying vec2 vSeg;
varying float vLen;
varying float vHW;
varying float vSig;
varying float vGA;
varying float vF;
varying vec2 vS;
varying float vAlpha;
void main() {
  if (vF <= 0.0) discard;
  float along = vSeg.x;
  if (vF < 0.999 && mix(vS.x, vS.y, clamp(along / max(vLen, 1e-3), 0.0, 1.0)) > vF) discard;
  float dist = length(vec2(max(-along, 0.0) + max(along - vLen, 0.0), vSeg.y));
  float core = clamp(vHW + 0.5 - dist, 0.0, 1.0) * min(1.0, 2.0 * vHW);
  float g = vSig > 0.0 ? vGA * exp(-dist * dist / (2.0 * vSig * vSig)) : 0.0;
  vec3 col = vCol;
  if (frontFlip()) {
    if (wireGone()) discard;
    float e = behind(), h = hotAt(e);
    // white-hot right at the front, warm (r1-03's ignite colours) as it cools
    vec3 heat = mix(vec3(1.0, 0.843, 0.651), vec3(1.0, 0.973, 0.918), clamp(h * 1.4 - 0.4, 0.0, 1.0));
    col = mix(col, heat, clamp(h, 0.0, 1.0) * 0.85);
    g = min(1.0, g * (1.0 + 1.4 * h) + 0.16 * h * exp(-dist * dist / 18.0));
    col *= 1.0 - curlShade(e);
  }
  float a = (core + g * (1.0 - core)) * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}`;

// ---------- lamp glows (paper: warm halos that breathe; dev: orange) ----------
export const GLOW_VS = COMMON + /* glsl */ `
attribute vec3 aC;   // centre (projected space)
attribute vec2 aQ;   // quad corner, -1..1
attribute float aR;  // radius
attribute float aI;  // island index
uniform float uOff[24];
uniform float uKind; // 0 paper, 1 dev
varying vec2 vQ;
varying float vA;
void main() {
  float a;
  if (uKind < 0.5) {
    a = 0.55 + 0.45 * (0.5 - 0.5 * cos(3.14159265 * uTime / 4.5));
    if (waveFlip()) {
      float d = flipDelay(vec2(aC.x, -aC.y));
      a *= uFlipOn > 0.5 ? 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5)) : bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
    }
    a *= uPaperAlpha;
  } else {
    a = 0.85;
    if (waveFlip()) {
      float d = flipDelay(vec2(aC.x, -aC.y)) + (uFlipOn > 0.5 ? 70.0 : 0.0);
      a *= uFlipOn > 0.5 ? k01(uFlipT, d + 300.0, 600.0) : 1.0 - k01(uFlipT, d, 300.0);
    }
  }
  vA = a; vQ = aQ;
  vec3 p = aC + vec3(aQ * aR, 0.0);
  p.y += uOff[int(aI + 0.5)];
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
export const GLOW_FS = COMMON + FRONT_FS + /* glsl */ `
uniform float uKind;
varying vec2 vQ;
varying float vA;
void main() {
  float r = length(vQ);
  if (r >= 1.0 || (uKind < 0.5 ? paperGone() : wireGone())) discard;
  vec4 c;
  if (uKind < 0.5) c = r < 0.4 ? mix(vec4(1.0, 0.816, 0.541, 0.75), vec4(0.941, 0.635, 0.29, 0.25), r / 0.4) : mix(vec4(0.941, 0.635, 0.29, 0.25), vec4(0.941, 0.635, 0.29, 0.0), (r - 0.4) / 0.6);
  else c = r < 0.35 ? mix(vec4(1.0, 0.722, 0.404, 0.9), vec4(0.91, 0.588, 0.235, 0.3), r / 0.35) : mix(vec4(0.91, 0.588, 0.235, 0.3), vec4(0.91, 0.588, 0.235, 0.0), (r - 0.35) / 0.65);
  gl_FragColor = vec4(c.rgb, c.a * vA);
}`;

// ---------- the lighthouse beam (a flat wedge; dev: an outlined orange wedge) ----------
export const BEAM_VS = COMMON + /* glsl */ `
attribute vec3 aBary;
uniform float uKind;
uniform vec2 uCen;
varying vec3 vB;
varying float vA;
void main() {
  float a = 1.0;
  if (waveFlip()) {
    float d = flipDelay(uCen);
    if (uKind < 0.5) a = uFlipOn > 0.5 ? 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5)) : bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
    else a = uFlipOn > 0.5 ? k01(uFlipT, d + 70.0, 600.0) : 1.0 - k01(uFlipT, d, 300.0);
  }
  vA = uKind < 0.5 ? a * uPaperAlpha : a;
  vB = aBary;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const BEAM_FS = COMMON + FRONT_FS + /* glsl */ `
uniform float uKind;
varying vec3 vB;
varying float vA;
void main() {
  if (uKind < 0.5 ? paperGone() : wireGone()) discard;
  if (uKind < 0.5) { gl_FragColor = vec4(1.0, 0.965, 0.863, 0.2 * vA); return; }
  vec3 fw = fwidth(vB);
  vec3 e = vB / max(fw, vec3(1e-5));      // distance to each edge, in device px
  float m = min(min(e.x, e.y), e.z);
  float edge = clamp(0.4 * uDpr + 0.5 - m, 0.0, 1.0);
  float a = mix(0.05, 0.35, edge);
  gl_FragColor = vec4(0.933, 0.604, 0.259, a * vA);
}`;

// ---------- the paper sea: base colour + two drifting wave tiles ----------
export const SEA_VS = /* glsl */ `
varying vec2 vP;
void main() {
  vP = vec2(position.x, -position.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const SEA_FS = COMMON + SEACUT + /* glsl */ `
uniform sampler2D uWaveA;
uniform sampler2D uWaveB;
uniform vec2 uOffA;
uniform vec2 uOffB;
varying vec2 vP;
void main() {
  if (seaCut()) discard;
  vec3 c = vec3(0.612, 0.694, 0.678); // #9cb1ad
  vec2 ua = (vP - uOffA) / vec2(240.0, 140.0);
  vec4 A = texture2D(uWaveA, vec2(ua.x, 1.0 - ua.y));
  c = mix(c, A.rgb, A.a);
  vec2 ub = (vP - uOffB) / vec2(330.0, 190.0);
  vec4 B = texture2D(uWaveB, vec2(ub.x, 1.0 - ub.y));
  c = mix(c, B.rgb, B.a);
  c *= 1.0 - foldShade();
  c = mix(c, vec3(1.0, 0.985, 0.94), clamp(exposeAhead(), 0.0, 1.0));
  gl_FragColor = vec4(c, uPaperAlpha);
}`;

// foam rings (vertex colours) and the baked water shadows (one world texture)
export const WATER_VS = /* glsl */ `
attribute vec4 aCol;
varying vec4 vCol;
varying vec2 vP;
void main() {
  vCol = aCol;
  vP = vec2(position.x, -position.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const WATER_FS = COMMON + SEACUT + /* glsl */ `
uniform sampler2D uTex;
uniform vec4 uRect;
uniform float uUseTex;
varying vec4 vCol;
varying vec2 vP;
void main() {
  if (seaCut()) discard;
  vec4 c = vCol;
  if (uUseTex > 0.5) { vec2 uv = (vP - uRect.xy) / uRect.zw; c = texture2D(uTex, vec2(uv.x, 1.0 - uv.y)); }
  gl_FragColor = vec4(c.rgb, c.a * uPaperAlpha);
}`;

// soft blobs: the paper boat's foam ellipse and drop shadow
export const BLOB_VS = /* glsl */ `
attribute vec2 aQ;
attribute vec4 aCol;
attribute float aSoft;
varying vec2 vQ;
varying vec4 vCol;
varying float vSoft;
void main() {
  vQ = aQ; vCol = aCol; vSoft = aSoft;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const BLOB_FS = COMMON + SEACUT + /* glsl */ `
varying vec2 vQ;
varying vec4 vCol;
varying float vSoft;
void main() {
  if (seaCut()) discard;
  float r = length(vQ);
  float a;
  if (vSoft > 0.0) a = exp(-r * r * 3.0) * (1.0 - smoothstep(0.85, 1.0, r));
  else { float fw = fwidth(r); a = 1.0 - smoothstep(1.0 - fw, 1.0, r); }
  if (a <= 0.003) discard;
  gl_FragColor = vec4(vCol.rgb, vCol.a * a * uPaperAlpha);
}`;

// ---------- dev floor: the isometric grid (+ the sonar pulse from the Projects node) ----------
export const FLOOR_FS = COMMON + FRONT_FS + /* glsl */ `
uniform float uPx;     // device px per projected unit (zoom * dpr)
uniform vec4 uPulse;   // centre (projected), radius (projected), on
varying vec2 vP;
const float GW = 346.4101615; // tile: 5 x 5 cells of 40 (r1-03's GRID)
const float GH = 200.0;
float cover(float d, float hw) { // box-filtered coverage of a stroke of half width hw at distance d (device px)
  return clamp(min(d + 0.5, hw) - max(d - 0.5, -hw), 0.0, 1.0);
}
void main() {
  // world ground coordinates: lines of constant x and y, 40 apart (majors every 200)
  float x = vP.y + vP.x / 1.7320508, y = vP.y - vP.x / 1.7320508;
  float k = 1.0 / 1.1547005;            // |grad| of x and y in projected space
  float dxm = abs(fract(x / 40.0 + 0.5) - 0.5) * 40.0 * k * uPx;
  float dym = abs(fract(y / 40.0 + 0.5) - 0.5) * 40.0 * k * uPx;
  float dxM = abs(fract(x / 200.0 + 0.5) - 0.5) * 200.0 * k * uPx;
  float dyM = abs(fract(y / 200.0 + 0.5) - 0.5) * 200.0 * k * uPx;
  float minor = max(cover(dxm, 0.35 * uPx), cover(dym, 0.35 * uPx));
  float major = max(cover(dxM, 0.45 * uPx), cover(dyM, 0.45 * uPx));
  vec3 c = vec3(0.027, 0.039, 0.031); // #070a08
  vec3 sage = vec3(0.643, 0.706, 0.557);
  c = mix(c, sage, minor * 0.09);
  c = mix(c, sage, major * 0.2);
  // small "+" marks at the tile centres
  vec2 l = mod(vP, vec2(GW, GH)) - vec2(GW, GH) * 0.5;
  float plus = max(abs(l.x) <= 3.0 ? cover(abs(l.y) * uPx, 0.45 * uPx) : 0.0, abs(l.y) <= 3.0 ? cover(abs(l.x) * uPx, 0.45 * uPx) : 0.0);
  c = mix(c, vec3(0.937, 0.902, 0.812), plus * 0.35);
  if (uPulse.w > 0.5) {
    vec2 d = (vP - uPulse.xy) / vec2(uPulse.z, uPulse.z / 1.7320508);
    float e = length(d);
    float m = e < 0.72 ? 0.0 : e < 0.94 ? (e - 0.72) / 0.22 : e < 1.0 ? 1.0 - (e - 0.94) / 0.06 : 0.0;
    if (m > 0.0) {
      float hm = max(cover(dxm, 0.35 * uPx), cover(dym, 0.35 * uPx));
      float hM = max(cover(dxM, 0.65 * uPx), cover(dyM, 0.65 * uPx));
      c = mix(c, vec3(0.937, 0.902, 0.812), hm * 0.4 * m);
      c = mix(c, vec3(0.933, 0.604, 0.259), hM * 0.75 * m);
    }
  }
  if (frontFlip()) { // r2-10: the grid prints hot right behind the front, and sits in the curl's shadow
    float e = behind();
    if (e >= 0.0) {
      float h = hotAt(e);
      c = mix(c, vec3(1.0, 0.92, 0.78), max(minor * 0.45, major * 0.6) * h * 0.7);
      c *= 1.0 - curlShade(e);
    }
  }
  gl_FragColor = vec4(c, 1.0);
}`;

// ---------- the wavefront ring over everything (screen space) ----------
export const RING_VS = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const RING_FS = COMMON + /* glsl */ `
uniform float uWaveR;
uniform float uRingOpacity;
uniform float uBack;
vec4 over(vec4 dst, vec3 c, float a) { return vec4(mix(dst.rgb, c, a), a + dst.a * (1.0 - a)); }
void main() {
  vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 d = css - uFlipGeo.xy;
  float e = length(vec2(d.x, d.y * 1.7320508));
  float g = length(vec2(d.x, d.y * 3.0)) / max(e, 1e-3); // |grad e|: px to the ellipse
  float dist = abs(e - uWaveR) / max(g, 1e-3);
  float R = max(uWaveR, 1e-3);
  vec3 lamp = vec3(0.933, 0.604, 0.259), sage = vec3(0.561, 0.62, 0.478);
  vec3 halo = uBack > 0.5 ? sage : lamp;
  vec3 ringC = uBack > 0.5 ? vec3(0.937, 0.902, 0.824) : vec3(1.0, 0.957, 0.875);
  vec4 o = vec4(0.0);
  float r = e / R;
  float fill = r < 0.6 ? 0.0 : r < 0.97 ? 0.16 * (r - 0.6) / 0.37 : r < 1.0 ? 0.16 * (1.0 - (r - 0.97) / 0.03) : 0.0;
  o = over(o, lamp, fill);
  o = over(o, halo, 0.1 * clamp(7.0 + 0.5 - dist, 0.0, 1.0));
  o = over(o, halo, 0.28 * clamp(2.5 + 0.5 - dist, 0.0, 1.0));
  o = over(o, ringC, clamp(0.7 + 0.5 - dist, 0.0, 1.0));
  if (o.a <= 0.002) discard;
  gl_FragColor = vec4(o.rgb, o.a * uRingOpacity);
}`;

// ---------- r2-06: the Monoco diorama ----------
// the world behind the diorama dims (a flat full-screen tint: no blur, one draw)
export const DIM_VS = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const DIM_FS = /* glsl */ `
uniform vec4 uDimCol;
void main() { gl_FragColor = uDimCol; }`;
// the screenshot frames on the standees: a texture, fading with the paper during the flip
export const CARD_VS = COMMON + /* glsl */ `
attribute vec2 aCen;
varying vec2 vT;
varying float vA;
void main() {
  float a = 1.0;
  if (waveFlip()) {
    float d = flipDelay(aCen);
    if (uFlipOn > 0.5) a = 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5));
    else a = bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
  }
  vA = a * uPaperAlpha;
  vT = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const CARD_FS = COMMON + FRONT_FS + /* glsl */ `
uniform sampler2D uMap;
varying vec2 vT;
varying float vA;
void main() {
  vec4 c = texture2D(uMap, vT);
  if (vA <= 0.003 || c.a < 0.01 || paperGone()) discard;
  gl_FragColor = vec4(c.rgb, c.a * vA);
}`;

// ---------- r2-10: the scan line (a screen-space band around the front, not a full-screen pass) ----------
export const SCAN_VS = COMMON + /* glsl */ `
uniform float uBand; // half height of the band, css px
varying float vD;    // signed distance from the line (css px; > 0 on the paper side)
varying float vX;    // 0..1 along the line
void main() {
  vec2 n = uFront.zw, m = vec2(-n.y, n.x);
  float L = length(uView) * 1.2;
  vec2 p = uFront.xy + n * (uFront2.x + position.y * uBand) + m * (position.x - 0.5) * L
         + m * dot(uView * 0.5 - uFront.xy, m);
  vD = position.y * uBand; vX = position.x;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`;
export const SCAN_FS = COMMON + /* glsl */ `
uniform float uBand;
uniform float uBack;   // 1 when surfacing (sage halo), 0 going under (lamp halo)
uniform float uFlash;  // 0..1: the overexposed pop as the line lights up
varying float vD;
varying float vX;
void main() {
  float d = abs(vD);
  float fw = 1.0 / uDpr;
  vec3 core = vec3(1.0, 0.985, 0.94);
  vec3 halo = uBack > 0.5 ? vec3(0.643, 0.706, 0.557) : vec3(0.933, 0.604, 0.259);
  float c = clamp(1.1 + fw - d, 0.0, 1.0);                     // the 2 px line itself
  float g1 = exp(-d * d / 40.0);                                // tight bloom
  float g2 = exp(-d / 34.0) * (vD < 0.0 ? 0.55 : 0.3);         // wide wash, heavier on the dev side
  // a faint CRT raster in the wash, and a soft taper at the ends of the line
  float raster = 0.82 + 0.18 * step(1.5, mod(gl_FragCoord.y / uDpr, 3.0));
  float a = c + (1.0 - c) * (0.75 * g1 + 0.35 * g2 * raster) * (1.0 + 0.6 * uFlash);
  vec3 col = mix(halo, core, clamp(c + g1 * 0.8 + uFlash * 0.5, 0.0, 1.0));
  a *= uFront2.w * smoothstep(0.0, 0.04, vX) * smoothstep(1.0, 0.96, vX);
  a *= 1.0 - smoothstep(uBand * 0.7, uBand, d);
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
}`;

// ---------- r2-10: the peel. One strip mesh across the sheet (the deformation depends only on s,
// so straight lines along the fold stay straight: 2 vertices across, ~240 strips along). ----------
export const FLAP_VS = COMMON + /* glsl */ `
uniform vec4 uSheet;    // s range (min, max) and t range (min, max) of the screen rect in the front's frame
uniform vec2 uLift;     // shadow pass: css px offset at full curl height (0 for the flap itself)
varying vec2 vSrc;      // where this point sat on the screen before it peeled (css px)
varying float vTh;      // angle round the curl: 0 flat on the ground, pi lying face down
varying float vU;       // arc length from the fold (> 0: peeled)
const float PI = 3.14159265;
void main() {
  float s = mix(uSheet.x, uSheet.y, position.x);
  float t = mix(uSheet.z, uSheet.w, position.y);
  vec2 n = uFront.zw, m = vec2(-n.y, n.x);
  float f = uFront2.x, r = max(uFront2.y, 1.0);
  float u = f - s, along = s, h = 0.0, th = 0.0;
  if (u > 0.0) {
    if (u < PI * r) { th = u / r; along = f - r * sin(th); h = r * (1.0 - cos(th)); }
    else { th = PI; along = f + (u - PI * r); h = 2.0 * r; }
  }
  vSrc = uFront.xy + n * s + m * t;
  vTh = th; vU = u;
  vec2 p = uFront.xy + n * along + m * t + uLift * (h / (2.0 * r));
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.5 - 0.9 * h / (2.0 * r + 1.0), 1.0);
}`;
export const FLAP_FS = COMMON + /* glsl */ `
uniform float uKind;    // 0 shadow, 1 the paper
varying vec2 vSrc;
varying float vTh;
varying float vU;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  if (vU <= 0.0) discard;
  vec2 q = vSrc;
  if (q.x < 0.0 || q.y < 0.0 || q.x > uView.x || q.y > uView.y) discard;
  if (uKind < 0.5) { gl_FragColor = vec4(0.07, 0.06, 0.04, 0.2 * smoothstep(0.0, 1.2, vTh)); return; }
  float facing = -cos(vTh); // 1: the back faces us (flat on top), 0: on edge, < 0: the front, rising
  vec3 c;
  if (facing < 0.0) {
    c = vec3(0.937, 0.894, 0.80) * (0.78 + 0.22 * -facing); // the printed side, just lifting
  } else {
    // the back of the sheet: warm unprinted card with fibres, and a faint registration grid
    // (the same isometric grid as the wire world's floor: a hint of what was underneath)
    c = vec3(0.925, 0.886, 0.808);
    float fib = hash(floor(q * 0.5)) * 0.5 + hash(floor(q * vec2(0.12, 1.4))) * 0.5;
    c *= 0.975 + 0.05 * fib;
    float gx = q.y + q.x / 1.7320508, gy = q.y - q.x / 1.7320508;
    float lx = abs(fract(gx / 46.0 + 0.5) - 0.5) * 46.0 * 0.866, ly = abs(fract(gy / 46.0 + 0.5) - 0.5) * 46.0 * 0.866;
    float grid = max(clamp(0.9 - lx, 0.0, 1.0), clamp(0.9 - ly, 0.0, 1.0));
    c = mix(c, vec3(0.56, 0.62, 0.48), grid * 0.16);
    // shading round the curl: dark where it stands on edge, a soft sheen just past the top
    float light = 0.6 + 0.4 * facing + 0.07 * exp(-(vTh - 2.35) * (vTh - 2.35) / 0.06);
    c *= light;
  }
  // the cut edge of the sheet: a thin darker line where the screen's edge was
  float e = min(min(q.x, q.y), min(uView.x - q.x, uView.y - q.y));
  c *= 1.0 - 0.28 * clamp(1.6 - e, 0.0, 1.0);
  gl_FragColor = vec4(c, 1.0);
}`;
