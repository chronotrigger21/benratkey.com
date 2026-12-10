// GLSL for r2-bench-webgl. Every material is an unlit ShaderMaterial: colours are r1-03's exact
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
`;

// fragment-side: the paper sea is cut away inside (going under) or outside (surfacing) the
// wavefront ellipse, which lies on the ground plane: rx = R, ry = R / sqrt(3), in screen px.
export const SEACUT = /* glsl */ `
uniform float uWaveR;
uniform float uWaveMode; // 0 none, 1 keep outside, 2 keep inside
bool seaCut() {
  if (uWaveMode < 0.5) return false;
  vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 d = css - uFlipGeo.xy;
  bool inside = length(vec2(d.x, d.y * 1.7320508)) < uWaveR;
  return uWaveMode < 1.5 ? inside : !inside;
}
`;

// ---------- r2-07: the ambience (a handful of uniforms; js/ambience.js computes them) ----------
export const AMB = /* glsl */ `
uniform vec3 uGrade;     // colour grade (multiply): time of day, weather, season
uniform vec3 uSkyT;      // the sky's colour reflected in the sea (multiply)
uniform vec3 uL;         // live light direction (world, z up)
uniform float uRelight;  // how far the side faces follow it
uniform vec2 uShK;       // shadow opacity multiplier, softness (mip bias)
uniform float uLights;   // windows and lamps: 0 off (day) .. 1 lit (night)
uniform vec4 uFogC;      // fog colour, uniform haze amount
uniform vec4 uSeason;    // spring, summer, autumn, winter weights
uniform float uSnowCover;
const vec3 L0 = vec3(-0.70105, -0.050075, 0.71107); // iso.js LIGHT: the baked face colours' light
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
// dev mode's fog: a slowly drifting scalar field over the projected plane, 0..1
// the sea keeps its own hue: it takes the grade's brightness but only some of its colour
vec3 seaGrade() { float l = dot(uGrade, vec3(0.3, 0.59, 0.11)); return mix(vec3(l), uGrade, 0.5) * uSkyT; }
float fogField(vec2 P, float t) {
  vec2 q = P / vec2(430.0, 250.0) + vec2(t * 0.011, t * 0.004);
  return smoothstep(0.3, 0.8, vnoise(q) * 0.65 + vnoise(q * 2.3 + 7.1) * 0.35);
}
`;

// ---------- paper islands ----------
export const PAPER_VS = COMMON + /* glsl */ `
attribute vec4 aCol;
attribute vec2 aUv;
attribute vec4 aMask;
attribute vec2 aCen;
attribute vec4 aExt; // zl (height above the tier floor), lamination limit, dev class, anim
attribute vec4 aNrm; // r2-07: world normal + 1 (sides), (0, 0, 2, 1) tops, 0 = never relit
uniform vec4 uRect;
varying vec4 vNrm;
varying vec2 vP;
varying vec4 vCol;
varying vec2 vUv;
varying vec4 vMask;
varying vec2 vLam;
varying float vAnim;
varying float vA;
void main() {
  float a = 1.0;
  if (uFlipT >= 0.0) {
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
  vNrm = aNrm;
  vP = vec2(position.x, -position.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const PAPER_FS = AMB + /* glsl */ `
uniform sampler2D uShadow;
uniform sampler2D uShadow2;
uniform float uTime;
varying vec4 vCol;
varying vec2 vUv;
varying vec4 vMask;
varying vec2 vLam;
varying float vAnim;
varying float vA;
varying vec4 vNrm;
varying vec2 vP;
const vec3 INK = vec3(0.1647, 0.1216, 0.0627); // #2a1f10
void main() {
  if (vA <= 0.003) discard;
  vec3 c = vCol.rgb;
  float lit = 0.0; // r2-07: how much of this face is a light source (it keeps its colour at night)
  if (vAnim > 2.5) { // a window or lamp glass: unlit glass by day, lamp-lit from dusk
    c = mix(vec3(0.43, 0.42, 0.37), c, uLights);
    lit = uLights;
  } else if (vAnim > 1.5) { // .flicker (lamp faces): to #f7c46d and back, 1.3 s ease-in-out, alternate
    float ph = mod(uTime, 2.6) / 1.3; float tri = ph < 1.0 ? ph : 2.0 - ph;
    c = mix(c, vec3(0.969, 0.769, 0.427), smoothstep(0.0, 1.0, tri));
    lit = 0.8;
  } else if (vAnim > 0.5 && mod(uTime, 2.6) >= 1.3) c = vec3(0.353, 0.345, 0.325); // .blink
  // r2-07: the season nudges the foliage (meadow, moss, olive, forest): fresher in spring, a little
  // deeper in summer, patchy ochre in autumn, faded and cool in winter
  float fol = smoothstep(0.005, 0.03, c.g - c.r) * smoothstep(0.1, 0.16, c.g - c.b) * (1.0 - lit);
  if (fol > 0.0) {
    float v = vnoise(vP * 0.035 + 11.0);
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    vec3 spr = c * vec3(0.97, 1.045, 0.95);
    vec3 sum = c * vec3(1.02, 1.01, 0.93);
    vec3 aut = mix(c, c * vec3(1.22, 0.97, 0.68), 0.3 + 0.55 * v);
    vec3 win = mix(c, vec3(l * 1.03, l * 1.06, l * 1.1), 0.25);
    c = mix(c, spr * uSeason.x + sum * uSeason.y + aut * uSeason.z + win * uSeason.w, fol);
  }
  // snow lying on the tops, in patches
  if (uSnowCover > 0.0 && vNrm.z > 1.5) {
    float p = vnoise(vP * 0.09 + 3.1);
    c = mix(c, vec3(0.955, 0.945, 0.92), smoothstep(0.62, 0.38, p - uSnowCover * 0.55 + 0.25) * min(1.0, uSnowCover * 1.6) * (1.0 - lit));
  }
  // side faces follow the live light: the same lo/hi ramp as palette.js faceFill, as a ratio
  if (vNrm.w > 0.5 && vNrm.z < 1.5) {
    float l0 = clamp((dot(vNrm.xyz, L0) + 0.75) / 1.3, 0.0, 1.0);
    float l1 = clamp((dot(vNrm.xyz, uL) + 0.75) / 1.3, 0.0, 1.0);
    c *= mix(1.0, clamp(1.0 + 0.5 * (l1 - l0), 0.72, 1.32), uRelight * (1.0 - lit));
  }
  // baked soft shadows (tier above + props), "printed" on this tier's top sheet.
  // r2-07: their strength and softness (a mip bias: no blur pass) follow the light
  float ch = vMask.x;
  if (ch > -0.5) {
    vec4 s = ch < 3.5 ? texture2D(uShadow, vUv, uShK.y) : texture2D(uShadow2, vUv, uShK.y);
    float k = mod(ch + 0.5, 4.0) - 0.5;
    c = mix(c, INK, min(1.0, (k < 0.5 ? s.r : k < 1.5 ? s.g : k < 2.5 ? s.b : s.a) * uShK.x));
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
  // the grade (lights mostly keep their own colour), then the fog's haze
  c = mix(c * uGrade, c, lit * 0.85);
  c = mix(c, uFogC.rgb, uFogC.a * (1.0 - lit * 0.7));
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
  if (uFlipT >= 0.0) {
    float d = flipDelay(aCen) + (uFlipOn > 0.5 ? 70.0 : 0.0);
    a = uFlipOn > 0.5 ? k01(uFlipT, d + 160.0, 500.0) : 1.0 - k01(uFlipT, d + 480.0, 220.0);
  }
  vA = a;
  vK = aExt.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const VOID_FS = /* glsl */ `
varying float vA;
varying float vK;
void main() {
  // a face only hides what's behind it once it has started to fill in (r1-03: fill-opacity 0 at first)
  if (vK > 2.5 || vA < 0.02) discard;
  if (vK > 1.5) gl_FragColor = vec4(0.933, 0.604, 0.259, vA);          // lamp faces
  else if (vK > 0.5) gl_FragColor = vec4(0.051, 0.078, 0.059, 0.95 * vA); // tier tops #0d140f
  else gl_FragColor = vec4(0.043, 0.063, 0.047, 0.95 * vA);               // #0b100c
}`;

// ---------- dev mode: wire edges as screen-space capsules (+ the glow) ----------
export const LINE_VS = COMMON + AMB + /* glsl */ `
attribute vec3 iA;
attribute vec3 iB;
attribute vec3 iCol;
attribute vec3 iMisc; // class, width (css px), blink
attribute vec4 iPath; // s0, s1 (position along the face outline), face centre
uniform float uSel;
uniform float uHov;
uniform float uGlow; // blur sigma per unit of zoom (r1-03: 2.2 user units), 0 = no glow
uniform float uZoom;
uniform vec3 uWireTint; // r2-07: the wire's temperature (cooler at night, warmer at golden hour)
uniform float uGlowK;   // r2-07: glow strength
uniform float uFogDev;  // r2-07: dev fog (a density field the edges fade into)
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
  col *= uWireTint;
  float alpha = isNode ? 0.55 : 1.0;
  if (uFogDev > 0.0) alpha *= 1.0 - uFogDev * 0.5 * fogField(vec2(iA.x + iB.x, -iA.y - iB.y) * 0.5, uTime);
  float f = 1.0;
  if (uFlipT >= 0.0) {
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
  vGA = sigCss > 0.0 ? 0.55 * uGlowK * min(1.0, 1.6 * 0.9 / (sigCss * 2.5066)) : 0.0;
  vF = f; vS = iPath.xy; vAlpha = alpha; vCol = col;
  gl_Position = vec4(p / uRes * 2.0 - 1.0, mix(A.z, B.z, u), 1.0);
}`;
export const LINE_FS = /* glsl */ `
uniform vec4 uGlowCol; // r2-07: the glow's colour shift (rgb, amount)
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
  float a0 = core + g * (1.0 - core);
  float a = a0 * vAlpha;
  if (a < 0.004) discard;
  vec3 gc = mix(vCol, uGlowCol.rgb, uGlowCol.a);
  gl_FragColor = vec4((vCol * core + gc * g * (1.0 - core)) / max(a0, 1e-4), a);
}`;

// ---------- lamp glows (paper: warm halos that breathe; dev: orange) ----------
export const GLOW_VS = COMMON + AMB + /* glsl */ `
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
    if (uFlipT >= 0.0) {
      float d = flipDelay(vec2(aC.x, -aC.y));
      a *= uFlipOn > 0.5 ? 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5)) : bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
    }
    a *= uPaperAlpha * (0.16 + 0.84 * uLights); // r2-07: barely there by day
  } else {
    a = 0.85 * (0.65 + 0.35 * uLights);
    if (uFlipT >= 0.0) {
      float d = flipDelay(vec2(aC.x, -aC.y)) + (uFlipOn > 0.5 ? 70.0 : 0.0);
      a *= uFlipOn > 0.5 ? k01(uFlipT, d + 300.0, 600.0) : 1.0 - k01(uFlipT, d, 300.0);
    }
  }
  vA = a; vQ = aQ;
  vec3 p = aC + vec3(aQ * aR, 0.0);
  p.y += uOff[int(aI + 0.5)];
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
export const GLOW_FS = /* glsl */ `
uniform float uKind;
varying vec2 vQ;
varying float vA;
void main() {
  float r = length(vQ);
  if (r >= 1.0) discard;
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
  if (uFlipT >= 0.0) {
    float d = flipDelay(uCen);
    if (uKind < 0.5) a = uFlipOn > 0.5 ? 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5)) : bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
    else a = uFlipOn > 0.5 ? k01(uFlipT, d + 70.0, 600.0) : 1.0 - k01(uFlipT, d, 300.0);
  }
  vA = uKind < 0.5 ? a * uPaperAlpha : a;
  vB = aBary;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const BEAM_FS = /* glsl */ `
uniform float uKind;
uniform float uLights;
uniform float uDpr;
varying vec3 vB;
varying float vA;
void main() {
  if (uKind < 0.5) { gl_FragColor = vec4(1.0, 0.965, 0.863, 0.2 * vA * (0.45 + 0.9 * uLights)); return; }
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
export const SEA_FS = COMMON + SEACUT + AMB + /* glsl */ `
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
  c *= seaGrade(); // r2-07: the light, and the sky reflected
  c = mix(c, uFogC.rgb, min(1.0, uFogC.a * 1.4));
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
export const WATER_FS = COMMON + SEACUT + AMB + /* glsl */ `
uniform sampler2D uTex;
uniform vec4 uRect;
uniform float uUseTex;
varying vec4 vCol;
varying vec2 vP;
void main() {
  if (seaCut()) discard;
  vec4 c = vCol;
  if (uUseTex > 0.5) { vec2 uv = (vP - uRect.xy) / uRect.zw; c = texture2D(uTex, vec2(uv.x, 1.0 - uv.y), uShK.y); c.a *= min(1.2, uShK.x); }
  else { c.rgb = mix(c.rgb * seaGrade(), uFogC.rgb, min(1.0, uFogC.a * 1.4)); }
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
export const BLOB_FS = COMMON + SEACUT + AMB + /* glsl */ `
varying vec2 vQ;
varying vec4 vCol;
varying float vSoft;
void main() {
  if (seaCut()) discard;
  float r = length(vQ);
  float a;
  if (vSoft > 0.0) a = exp(-r * r * 3.0) * (1.0 - smoothstep(0.85, 1.0, r));
  else { float fw = fwidth(r); a = 1.0 - smoothstep(1.0 - fw, 1.0, r); }
  if (vSoft > 0.0) a *= min(1.2, uShK.x);
  if (a <= 0.003) discard;
  gl_FragColor = vec4(vSoft > 0.0 ? vCol.rgb : vCol.rgb * uGrade, vCol.a * a * uPaperAlpha);
}`;

// ---------- dev floor: the isometric grid (+ the sonar pulse from the Projects node) ----------
export const FLOOR_FS = AMB + /* glsl */ `
uniform float uPx;     // device px per projected unit (zoom * dpr)
uniform vec4 uPulse;   // centre (projected), radius (projected), on
uniform float uTime;
uniform vec3 uDevBase; // r2-07: the floor's tone follows the hour
uniform vec4 uDevGrid; // r2-07: grid colour, strength
uniform float uFogDev; // r2-07: fog as a density field, sampled at the grid's intersections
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
  vec3 c = uDevBase; // r2-06: #070a08
  vec3 sage = uDevGrid.rgb;
  c = mix(c, sage, minor * 0.09 * uDevGrid.a);
  c = mix(c, sage, major * 0.2 * uDevGrid.a);
  if (uFogDev > 0.0) {
    // the field's value at the nearest intersection sets the size of a dot there
    vec2 g = floor(vec2(x, y) / 40.0 + 0.5) * 40.0;
    vec2 gp = vec2((g.x - g.y) * 0.8660254, (g.x + g.y) * 0.5);
    float f = fogField(gp, uTime) * uFogDev;
    float dd = length(vP - gp) * uPx;
    float r = (0.35 + 2.1 * f) * min(uPx, 1.4); // dots stay small when zoomed in
    c = mix(c, vec3(0.86, 0.88, 0.8), clamp(r + 0.5 - dd, 0.0, 1.0) * (0.12 + 0.5 * f) * step(0.04, f));
    c += vec3(0.012, 0.016, 0.014) * fogField(vP, uTime) * uFogDev;
  }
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
  if (uFlipT >= 0.0) {
    float d = flipDelay(aCen);
    if (uFlipOn > 0.5) a = 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5));
    else a = bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
  }
  vA = a * uPaperAlpha;
  vT = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const CARD_FS = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uGrade;
varying vec2 vT;
varying float vA;
void main() {
  vec4 c = texture2D(uMap, vT);
  if (vA <= 0.003 || c.a < 0.01) discard;
  gl_FragColor = vec4(c.rgb * uGrade, c.a * vA);
}`;

// ---------- r2-07: weather ----------
// Precipitation: one instanced draw of small screen-space quads whose positions come from uTime
// in the vertex shader (no JavaScript per frame; frozen with uTime in the lite tier). An instance
// shows only while its threshold (aSeed.w) is under the amount, so rain thickens and thins smoothly.
//   kind 0 paper rain: pale slanted slivers      kind 1 paper snow: small drifting paper flakes
//   kind 2 dev rain: falling columns of glyphs   kind 3 dev snow: slow * + . glyphs
export const WX_VS = COMMON + /* glsl */ `
attribute vec4 aSeed; // x, y, depth (0 far .. 1 near), threshold
uniform float uKind;
uniform float uAmt;
varying vec2 vQ;
varying float vD;
varying float vS;
void main() {
  vD = aSeed.z; vS = aSeed.w; vQ = position.xy;
  if (aSeed.w >= uAmt) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 V = uView;
  float t = uTime, d = aSeed.z;
  vec2 c, dir = vec2(0.0, 1.0), hs;
  if (uKind < 0.5) {
    float sp = mix(380.0, 760.0, d), H = V.y + 80.0, W = V.x + 200.0;
    float y = mod(aSeed.y * H + t * sp, H) - 40.0;
    c = vec2(mod(aSeed.x * W + y * 0.21, W) - 100.0, y);
    dir = normalize(vec2(0.21, 1.0));
    hs = vec2(mix(5.0, 11.0, d), mix(0.55, 1.0, d));
  } else if (uKind < 1.5) {
    float sp = mix(18.0, 46.0, d), H = V.y + 20.0, W = V.x + 60.0;
    float y = mod(aSeed.y * H + t * sp, H) - 10.0;
    c = vec2(mod(aSeed.x * W + t * 7.0 + sin(t * 0.6 + aSeed.y * 40.0) * 16.0 * d, W) - 30.0, y);
    float a = t * (0.6 + d) + aSeed.x * 20.0;
    dir = vec2(cos(a), sin(a));
    hs = vec2(mix(1.3, 2.9, d), mix(1.0, 2.2, d));
  } else if (uKind < 2.5) {
    float cw = mix(6.0, 8.5, d), sp = mix(70.0, 170.0, d), H = V.y + 60.0;
    float y = mod(aSeed.y * H + t * sp, H) - 30.0;
    c = vec2(floor(aSeed.x * V.x / 10.0) * 10.0 + 5.0, y);
    hs = vec2(cw * 1.5 * 1.4, cw * 0.5 * 1.2); // a column of 3 glyph cells, along the fall
  } else {
    float cw = mix(8.0, 12.0, d), sp = mix(10.0, 28.0, d), H = V.y + 30.0, W = V.x + 40.0;
    float y = mod(aSeed.y * H + t * sp, H) - 15.0;
    c = vec2(mod(aSeed.x * W + sin(t * 0.4 + aSeed.y * 30.0) * 10.0, W) - 20.0, y);
    hs = vec2(cw * 0.5 * 1.4, cw * 0.5 * 1.0);
  }
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 p = c + dir * position.x * hs.x + nrm * position.y * hs.y;
  gl_Position = vec4(p.x / V.x * 2.0 - 1.0, 1.0 - p.y / V.y * 2.0, 0.0, 1.0);
}`;
export const WX_FS = COMMON + SEACUT + AMB + /* glsl */ `
uniform float uKind;
uniform float uStill;   // 1 = frozen (lite tier / reduced motion): fainter, since nothing moves
uniform sampler2D uGlyphs; // 16 cells in a row: 8 rain glyphs, then 8 snow glyphs
uniform vec3 uWireTint;
varying vec2 vQ;
varying float vD;
varying float vS;
void main() {
  bool devK = uKind > 1.5;
  if (devK ? (uWaveMode > 0.5 && !seaCut()) : seaCut()) discard;
  float fade = mix(1.0, 0.6, uStill);
  if (uKind < 0.5) {
    float u = vQ.x * 0.5 + 0.5;
    float a = (1.0 - vQ.y * vQ.y) * smoothstep(0.0, 0.35, u) * smoothstep(1.0, 0.75, u);
    vec3 col = mix(vec3(0.94, 0.95, 0.93), vec3(0.94, 0.95, 0.93) * uGrade, 0.5);
    gl_FragColor = vec4(col, a * mix(0.22, 0.5, vD) * fade * uPaperAlpha);
  } else if (uKind < 1.5) {
    // a small cut-paper flake: a soft-cornered square
    vec2 q = abs(vQ);
    float m = max(q.x, q.y);
    float a = 1.0 - smoothstep(0.75, 1.0, m);
    vec3 col = mix(vec3(0.97, 0.96, 0.93), vec3(0.97, 0.96, 0.93) * uGrade, 0.35) * (q.y > 0.6 ? 0.92 : 1.0);
    gl_FragColor = vec4(col, a * mix(0.55, 0.95, vD) * fade * uPaperAlpha);
  } else {
    float rows = uKind < 2.5 ? 3.0 : 1.0;
    float gx = 0.5 - vQ.y * 0.5;               // across the column, left to right
    float along = (vQ.x * 0.5 + 0.5) * rows;   // 0 = top of the column
    float row = floor(along);
    float gy = fract(along);
    float tick = floor(uTime * (uKind < 2.5 ? 3.0 : 0.7) + vS * 37.0 + row * 1.7);
    float gi = floor(hash12(vec2(vS * 91.0 + row, tick)) * 8.0) + (uKind < 2.5 ? 0.0 : 8.0);
    float m = texture2D(uGlyphs, vec2((gi + gx) / 16.0, 1.0 - gy)).a;
    float headK = uKind < 2.5 ? (row > 1.5 ? 1.0 : row > 0.5 ? 0.5 : 0.22) : 1.25;
    vec3 col = mix(vec3(0.643, 0.706, 0.557), vec3(0.94, 0.92, 0.84), uKind < 2.5 && row > 1.5 ? 1.0 : 0.25) * uWireTint;
    gl_FragColor = vec4(col, m * headK * mix(0.4, 0.8, vD) * fade);
  }
}`;

// Fog in paper mode: a few long strips of translucent paper with torn edges, drifting slowly
// across the world in projected space (r1-13's fog bands). One draw, about 6 quads.
export const BAND_VS = /* glsl */ `
attribute vec4 aBand;  // centre x, centre y, half width, half height (projected units)
attribute vec2 aSeedB; // phase, speed
uniform float uTime;
uniform vec2 uSpan;    // world left edge, width the bands wrap over
varying vec2 vQ;
varying float vPh;
void main() {
  vQ = position.xy; vPh = aSeedB.x;
  float x = uSpan.x + mod(aBand.x - uSpan.x + uTime * aSeedB.y, uSpan.y);
  vec2 p = vec2(x, aBand.y) + position.xy * aBand.zw;
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, -p.y, 0.0, 1.0);
}`;
export const BAND_FS = COMMON + SEACUT + AMB + /* glsl */ `
uniform float uBandAmt;
varying vec2 vQ;
varying float vPh;
void main() {
  if (seaCut()) discard;
  float x = vQ.x * 9.0 + vPh * 10.0;
  float top = -0.62 + 0.13 * sin(x * 0.9) + 0.07 * sin(x * 2.3 + 1.3) + 0.03 * sin(x * 7.1);
  float bot = 0.6 + 0.1 * sin(x * 0.7 + 2.0) + 0.05 * sin(x * 2.9);
  float fwT = fwidth(vQ.y - top), fwB = fwidth(bot - vQ.y);
  float inT = clamp((vQ.y - top) / max(fwT, 1e-4) + 0.5, 0.0, 1.0);
  float inB = clamp((bot - vQ.y) / max(fwB, 1e-4) + 0.5, 0.0, 1.0);
  float ends = smoothstep(1.0, 0.72, abs(vQ.x));
  float a = inT * inB * ends;
  // a lighter cut edge along the top
  float edge = clamp(1.6 - (vQ.y - top) / max(fwT, 1e-4), 0.0, 1.0) * inT;
  vec3 col = mix(uFogC.rgb, vec3(1.0, 0.99, 0.96), edge * 0.5);
  if (a * uBandAmt <= 0.003) discard;
  gl_FragColor = vec4(col, a * uBandAmt * (0.2 + 0.1 * edge) * uPaperAlpha);
}`;
