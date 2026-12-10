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

// r2-08: ambience (the console's `ambience` command). A few uniforms, applied per fragment at the end
// of the paper shaders (AMB) and the dev shaders (DEVAMB): a multiply + lift for the time of day, and
// a fog that thickens toward the top of the screen (the far side of the sea). No extra passes.
export const AMB = /* glsl */ `
uniform vec3 uAmbMul;
uniform vec3 uAmbAdd;
uniform vec4 uAmbFog;
uniform float uAmbH;
vec3 ambP(vec3 c) {
  c = c * uAmbMul + uAmbAdd;
  if (uAmbFog.a > 0.0) c = mix(c, uAmbFog.rgb, uAmbFog.a * (0.4 + 0.6 * smoothstep(0.05, 1.0, gl_FragCoord.y / max(uAmbH, 1.0))));
  return c;
}
`;
export const DEVAMB = /* glsl */ `
uniform vec3 uDevMul;
uniform vec4 uDevFog;
uniform float uAmbH;
vec3 ambD(vec3 c) {
  c *= uDevMul;
  if (uDevFog.a > 0.0) c = mix(c, uDevFog.rgb, uDevFog.a * (0.3 + 0.7 * smoothstep(0.05, 1.0, gl_FragCoord.y / max(uAmbH, 1.0))));
  return c;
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
const vec3 INK = vec3(0.1647, 0.1216, 0.0627); // #2a1f10
void main() {
  if (vA <= 0.003) discard;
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
  if (vAnim < 1.5) c = ambP(c); // r2-08: lamps keep their own light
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
export const VOID_FS = DEVAMB + /* glsl */ `
varying float vA;
varying float vK;
void main() {
  // a face only hides what's behind it once it has started to fill in (r1-03: fill-opacity 0 at first)
  if (vK > 2.5 || vA < 0.02) discard;
  if (vK > 1.5) gl_FragColor = vec4(0.933, 0.604, 0.259, vA);          // lamp faces
  else if (vK > 0.5) gl_FragColor = vec4(ambD(vec3(0.051, 0.078, 0.059)), 0.95 * vA); // tier tops #0d140f
  else gl_FragColor = vec4(ambD(vec3(0.043, 0.063, 0.047)), 0.95 * vA);               // #0b100c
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
  vGA = sigCss > 0.0 ? 0.55 * min(1.0, 1.6 * 0.9 / (sigCss * 2.5066)) : 0.0;
  vF = f; vS = iPath.xy; vAlpha = alpha; vCol = col;
  gl_Position = vec4(p / uRes * 2.0 - 1.0, mix(A.z, B.z, u), 1.0);
}`;
export const LINE_FS = DEVAMB + /* glsl */ `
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
  float a = (core + g * (1.0 - core)) * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(ambD(vCol), a);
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
    if (uFlipT >= 0.0) {
      float d = flipDelay(vec2(aC.x, -aC.y));
      a *= uFlipOn > 0.5 ? 1.0 - bez(k01(uFlipT, d + 80.0, 520.0), vec4(0.5, 0.0, 0.8, 0.5)) : bez(k01(uFlipT, d + 110.0, 420.0), vec4(0.0, 0.0, 0.58, 1.0));
    }
    a *= uPaperAlpha;
  } else {
    a = 0.85;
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
uniform float uAmbLamp; // r2-08: lamps glow brighter at dusk and night
varying vec2 vQ;
varying float vA;
void main() {
  float r = length(vQ);
  if (r >= 1.0) discard;
  vec4 c;
  if (uKind < 0.5) c = r < 0.4 ? mix(vec4(1.0, 0.816, 0.541, 0.75), vec4(0.941, 0.635, 0.29, 0.25), r / 0.4) : mix(vec4(0.941, 0.635, 0.29, 0.25), vec4(0.941, 0.635, 0.29, 0.0), (r - 0.4) / 0.6);
  else c = r < 0.35 ? mix(vec4(1.0, 0.722, 0.404, 0.9), vec4(0.91, 0.588, 0.235, 0.3), r / 0.35) : mix(vec4(0.91, 0.588, 0.235, 0.3), vec4(0.91, 0.588, 0.235, 0.0), (r - 0.35) / 0.65);
  gl_FragColor = vec4(c.rgb, min(1.0, c.a * vA * (uKind < 0.5 ? uAmbLamp : 1.0)));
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
uniform float uAmbLamp;
uniform float uDpr;
varying vec3 vB;
varying float vA;
void main() {
  if (uKind < 0.5) { gl_FragColor = vec4(1.0, 0.965, 0.863, min(0.6, 0.2 * vA * uAmbLamp)); return; }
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
  gl_FragColor = vec4(ambP(c), uPaperAlpha);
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
  if (uUseTex > 0.5) { vec2 uv = (vP - uRect.xy) / uRect.zw; c = texture2D(uTex, vec2(uv.x, 1.0 - uv.y)); }
  gl_FragColor = vec4(ambP(c.rgb), c.a * uPaperAlpha);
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
  if (a <= 0.003) discard;
  gl_FragColor = vec4(ambP(vCol.rgb), vCol.a * a * uPaperAlpha);
}`;

// ---------- dev floor: the isometric grid (+ the sonar pulse from the Projects node) ----------
export const FLOOR_FS = DEVAMB + /* glsl */ `
uniform vec3 uDevBase; // r2-08: the void's colour (ambience)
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
  vec3 c = uDevBase; // #070a08 by day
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
  gl_FragColor = vec4(ambD(c), 1.0);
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
export const CARD_FS = AMB + /* glsl */ `
uniform sampler2D uMap;
varying vec2 vT;
varying float vA;
void main() {
  vec4 c = texture2D(uMap, vT);
  if (vA <= 0.003 || c.a < 0.01) discard;
  gl_FragColor = vec4(ambP(c.rgb), c.a * vA);
}`;
