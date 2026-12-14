// The GLSL of the 3D hall (hall3d.ts places the things these draw).
import { PIT } from './arena'

/** Half the height of the picture at one unit away. */
export const T = 0.36
/** Depths: the stage's front edge, the rig over it, the screen behind it. */
export const FRONT = 10
export const RIG = 10.3
export const BACK = 12

const COMMON = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform vec3 uColours[9];
uniform float uTime, uLight, uArena, uStands, uFocus, uBeatPulse, uAspect, uEyeLine, uFloor, uCrowdY;
vec3 band(int k) { return uColours[k]; }
float focusDim(int k) { return uFocus < 0.0 || abs(uFocus - float(k)) < 0.5 ? 1.0 : 0.2; }
float fbm(vec2 p) { return texture2D(uNoise, p / 8.0).r; }
/** What the LED screen shows, u and v from 0 (left, top) to 1: the sea, as in the Finale's opening. It stays the sea: the rainbow is the crowd's. */
vec3 led(vec2 s) {
  float hz = 0.38, d = (s.y - hz) / (1.0 - hz), t = uTime;
  vec3 sky = mix(vec3(0.02, 0.05, 0.2), vec3(0.08, 0.26, 0.62), smoothstep(0.0, hz, s.y));
  float swell = sin(s.x * 9.0 / (0.25 + max(d, 0.0)) + t * 0.9 - d * 8.0) * 0.5 + 0.5;
  vec3 water = mix(vec3(0.03, 0.26, 0.6), vec3(0.01, 0.06, 0.22), d) + smoothstep(0.8, 1.0, swell) * smoothstep(0.0, 0.5, d) * vec3(0.4, 0.6, 0.75);
  vec3 waves = mix(sky, water, smoothstep(hz - 0.01, hz + 0.01, s.y));
  return waves * (0.3 + 0.7 * uLight) * (1.0 + 0.25 * uBeatPulse);
}
/** The same, out of focus: for the air it lights and the floor that mirrors it. */
vec3 glow() { return vec3(0.04, 0.2, 0.52) * (0.3 + 0.7 * uLight) * (1.0 + 0.25 * uBeatPulse); }
vec4 show(vec3 c) {
  float m = max(c.r, max(c.g, c.b));
  if (m > 1.0) c = mix(c / m, vec3(1.0), (m - 1.0) / (m + 1.2));
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  return vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5) - 0.5) / 180.0, 1.0);
}`

export const ROOM_VERT = /* glsl */ `
varying vec2 vG, vS;
uniform float uAspect, uEyeLine;
void main() {
  vS = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
  vG = vec2(position.x * uAspect, (uEyeLine - vS.y) * 2.0) * ${T.toFixed(3)};
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}`

export const ROOM_FRAG = /* glsl */ `${COMMON}
varying vec2 vG, vS;   // direction (x, y at one unit); share of the hall, y down
uniform vec4 uScreen;  // half width, bottom, top (units at its depth)
uniform vec2 uSector[8]; // from and to which angle each stand colour reaches, left to right
uniform vec2 uSize, uArenaR;

/** A line at every whole x, w wide, kept from shimmering when it is finer than a pixel. */
float rule(float x, float w) {
  float d = abs(fract(x - 0.5) - 0.5), a = fwidth(x);
  return (1.0 - smoothstep(w, w + a * 1.2, d)) * clamp(w * 2.5 / max(a, 1e-5), 0.0, 1.0);
}

void main() {
  vec3 d = normalize(vec3(vG, -1.0));
  vec3 c = vec3(0.0);
  vec3 wash = mix(vec3(0.42, 0.5, 0.75), vec3(1.0, 0.62, 0.36), uArena);
  float haze = 0.45 + 0.75 * fbm(vS * vec2(uAspect, 1.0) * 3.2 + vec2(uTime * 0.05, -uTime * 0.02));

  // The dome: a shallow shell of panels between steel ribs that meet high over the floor.
  vec3 o = vec3(0.0, 4.0, 6.0); // the viewer, from the middle of the dome's floor
  vec3 size = vec3(46.0, 24.0, 46.0), q = o / size, e = d / size;
  float A = dot(e, e), B = dot(q, e), C = dot(q, q) - 1.0;
  vec3 P = o + d * ((-B + sqrt(B * B - A * C)) / A);
  float az = atan(P.x, -P.z), up = P.y / size.y;
  if (up > 0.0) {
    float ribs = rule(az * 11.459, 0.02), rings = rule(sqrt(max(1.0 - up * up, 0.0)) * 16.0, 0.018);
    vec3 roof = vec3(0.004, 0.005, 0.009) * (0.5 + fbm(vec2(az * 6.0, up * 9.0)));
    // Lit from below by the stage and the arena; gone in the dark overhead.
    float reach = (exp(-abs(az) * 1.6) * 0.8 + 0.25) * exp(-max(up - 0.2, 0.0) * 4.2);
    roof += wash * uLight * reach * (0.016 + 0.075 * (ribs + 0.6 * rings));
    // The far stands under it: tiers, with their own small lights, down to the floor.
    float tier = smoothstep(0.222, 0.21, up);
    if (tier > 0.0) {
      float row = floor(up * 120.0), n = az * 105.0 + fract(row * 0.37) * 3.0;
      vec2 cell = vec2(fract(n) - 0.5, (fract(up * 120.0) - 0.5) * 0.8);
      float id = fract(sin(dot(vec2(floor(n), row), vec2(12.98, 78.23))) * 43758.5);
      float lamp = exp(-dot(cell, cell) * 30.0) * step(0.34, id) * step(vS.y, uCrowdY - ${PIT.toFixed(3)}) * (0.6 + 0.4 * sin(uTime * 2.0 + id * 40.0));
      int side = az < 0.0 ? 1 : 8;
      vec3 col = mix(vec3(0.5, 0.56, 0.72), band(side), clamp(uStands - float(side - 1), 0.0, 1.0)) * focusDim(side);
      roof = mix(roof, vec3(0.004, 0.005, 0.009) + col * (lamp * 0.8 + 0.035) * uLight, tier);
    }
    c = roof;
    // The screen's own light in the hazy air around it.
    vec2 s = vG * ${BACK.toFixed(1)};
    vec2 beyond = max(vec2(abs(s.x) - uScreen.x, max(uScreen.y - s.y, s.y - uScreen.z)), 0.0);
    c += glow() * uLight * 0.17 * exp(-length(beyond) * 1.9) * haze;
    c *= smoothstep(0.0, 0.13, vS.y); // no edge where the hall meets the page above
  } else {
    // The floor: dark and polished. It mirrors the screen over the stage, drawn out by its polish.
    float z = uFloor / max(-vG.y, 1e-4);
    float back = ${BACK.toFixed(1)} - z; // from here to the screen; the reflection climbs as steeply as the eye looked down
    float y = -uFloor + (uFloor / z) * back;
    float wob = (fbm(vec2(vG.x * z * 0.5, z * 1.2)) - 0.5) * 0.5;
    float x = (vG.x * (z + back) + wob) / uScreen.x, rise = clamp((y - uScreen.y) / (uScreen.z - uScreen.y), 0.0, 1.0);
    vec3 lamp = (glow() * (0.75 - 0.4 * rise) + 0.08 * wash) * (1.0 - smoothstep(0.7, 1.25, abs(x)));
    c = vec3(0.004, 0.005, 0.008) + lamp * uLight * smoothstep(${(FRONT + 0.02).toFixed(2)}, ${(FRONT - 0.05).toFixed(2)}, z) * smoothstep(3.0, 9.5, z) * 0.55;
  }

  // The penlights' colours on the air over the crowd: mikan over the arena, the eight stand
  // colours by sector, white until each is called.
  if (vS.y > uCrowdY - 0.02) {
    vec2 rel = vec2((vS.x - 0.5) * uSize.x, (vS.y - uCrowdY) * uSize.y);
    float ang = atan(rel.y + 1.0, rel.x), arenaW = 1.0 - smoothstep(0.85, 1.12, length(rel / uArenaR));
    vec3 white = vec3(0.3, 0.34, 0.45), w = mix(white, uColours[0], uArena) * arenaW * focusDim(0), st = vec3(0.0);
    if (arenaW < 1.0) for (int k = 0; k < 8; k++) {
      if (ang < uSector[k].x - 0.05 || ang > uSector[k].y + 0.05) continue;
      float wk = smoothstep(uSector[k].x - 0.05, uSector[k].x + 0.05, ang) * (1.0 - smoothstep(uSector[k].y - 0.05, uSector[k].y + 0.05, ang));
      st += mix(white, band(k + 1), clamp(uStands - float(k), 0.0, 1.0)) * wk * focusDim(k + 1);
    }
    c += (w + st * (1.0 - arenaW)) * smoothstep(uCrowdY, uCrowdY + 0.14, vS.y) * haze * uLight * 0.06;
  }

  gl_FragColor = show(c);
}`

export const SOLID_VERT = /* glsl */ `
varying vec3 vP, vN;
varying vec2 vUv;
void main() {
  vUv = uv;
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 p = m * vec4(position, 1.0);
  vP = p.xyz;
  vN = mat3(m) * (normal / vec3(dot(m[0].xyz, m[0].xyz), dot(m[1].xyz, m[1].xyz), dot(m[2].xyz, m[2].xyz)));
  gl_Position = projectionMatrix * viewMatrix * p;
}`

/** Steel: lit by the screen behind and the lamps that hang from it. */
export const STEEL_FRAG = /* glsl */ `${COMMON}
varying vec3 vP, vN;
void main() {
  vec3 n = normalize(vN);
  vec3 tint = led(vec2(clamp(vP.x / 9.0 + 0.5, 0.02, 0.98), 0.3));
  vec3 c = vec3(0.018, 0.02, 0.026)
    + tint * (0.1 + 0.28 * max(dot(n, normalize(vec3(0.0, -0.5, -1.0))), 0.0)) * uLight
    + vec3(0.5, 0.55, 0.7) * pow(max(dot(n, normalize(vec3(0.2, -0.3, 1.0))), 0.0), 3.0) * 0.1 * uLight;
  gl_FragColor = show(c);
}`

/** The LED wall: a grid of tiny lamps, as fine as the canvas can show, in panels. */
export const SCREEN_FRAG = /* glsl */ `${COMMON}
varying vec2 vUv;
void main() {
  vec2 s = vec2(vUv.x, 1.0 - vUv.y), g = s * vec2(300.0, 108.0), a = fwidth(g);
  vec2 q = abs(fract(g) - 0.5);
  float dots = mix(1.0, smoothstep(0.5, 0.2, max(q.x, q.y)) * 1.5, 1.0 - smoothstep(0.12, 0.22, max(a.x, a.y)));
  vec2 tile = abs(fract(s * vec2(15.0, 5.0) + 0.5) - 0.5) / vec2(15.0, 5.0);
  float seam = 1.0 - 0.14 * (1.0 - smoothstep(0.0, 0.0016, min(tile.x, tile.y * 0.36)));
  gl_FragColor = show(led(s) * dots * seam * 0.55);
}`

/** The front of the stage: black panels. Under each girl the edge's light runs down them in her colour, from when she is up. */
export const FASCIA_FRAG = /* glsl */ `${COMMON}
varying vec2 vUv;
uniform float uPlaces[9]; // whose colour, left to right
uniform float uPlaceW;    // how wide one place is, in shares of the front
void main() {
  float place = (vUv.x - 0.5) / uPlaceW + 4.5;
  int at = int(clamp(floor(place), 0.0, 8.0)), k = 0;
  for (int i = 0; i < 9; i++) if (i == at) k = int(uPlaces[i] + 0.5);
  float up = (k == 0 ? uArena : clamp(uStands - float(k - 1), 0.0, 1.0)) * step(0.0, place) * step(place, 9.0);
  float slat = 0.6 + 0.4 * smoothstep(0.42, 0.5, abs(fract(vUv.x * 54.0) - 0.5));
  gl_FragColor = show(vec3(0.005) + band(k) * up * uLight * (0.34 * exp(-(1.0 - vUv.y) * 4.0) * slat + 0.5 * smoothstep(0.07, 0.02, vUv.y)));
}`

/** Beams: a strip from each lamp along its aim, turned to face the viewer. */
export const BEAM_VERT = /* glsl */ `
attribute vec3 aFrom;
attribute vec2 aBeam; // phase, side (-1..1)
uniform float uTime, uFloor;
varying vec3 vB; // off the centre line and how wide the beam is there (in units), how far along
varying vec2 vA;
varying float vX;
void main() {
  float t = uTime * (0.3 + 0.07 * aBeam.x);
  vec3 to = normalize(vec3(-aBeam.y * 0.5 + 0.4 * sin(t + aBeam.x * 2.1), -0.5 + 0.16 * sin(t * 0.77 + aBeam.x), 0.62));
  float len = min((uFloor + aFrom.y) / -to.y, 8.6); // as far as the floor
  vec3 p = aFrom + to * len * position.y;
  float w = 0.04 + 0.075 * len * position.y;
  p += normalize(cross(to, aFrom)) * position.x * w * 2.2;
  vB = vec3(position.x * w * 2.2, w, position.y); // divided per pixel: across a widening strip the ratio itself would bend
  vA = aBeam;
  vX = p.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`

/** Light only where there is haze to show it. */
export const BEAM_FRAG = /* glsl */ `${COMMON}
varying vec3 vB; // off the centre line and how wide the beam is there (in units), how far along
varying vec2 vA;
varying float vX;
void main() {
  float off = vB.x / vB.y, way = vB.z;
  float core = exp(-off * off * 2.4) * 0.7 + exp(-off * off * 11.0) * 0.45;
  float haze = 0.55 + 0.8 * fbm(vec2(vX * 0.35 + uTime * 0.1, way * 1.3 - uTime * 0.07 + vA.x * 3.0));
  float along = smoothstep(0.0, 0.03, way) * exp(-way * 1.5) * (1.0 - smoothstep(0.6, 1.0, way));
  vec3 c = vec3(0.6, 0.74, 1.0);
  gl_FragColor = vec4(c * core * haze * along * uLight * uLight * (0.27 + 0.16 * uBeatPulse), 1.0);
}`

/** The crowd: head, shoulders and the arm that holds the penlight, dark against the haze, edged with their own light. */
export const FAN_VERT = /* glsl */ `
attribute vec4 aFan;  // x, y of the hand (hall px), size, phase
attribute vec3 aWho;  // band, depth, lean (-1 or 1)
uniform vec2 uSize;
uniform float uPx, uPulse, uSwing, uBeat;
varying vec3 vWho;
varying float vTall;
void main() {
  float s = aFan.z, box = s * 12.4;
  // The hand is where ArenaCanvas draws the penlight: up on a call, swaying on the beat.
  vec2 hand = aFan.xy - vec2(0.0, uPulse * (1.0 + aFan.w * 0.08) * s * 1.4);
  float sway = uSwing * sin(uBeat - aWho.y * 0.7 + aFan.w * 0.45);
  vec2 p = hand + vec2(aWho.z * s * 2.1 + sway * s * 1.5, box * 0.5 - s * 0.6);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
  gl_PointSize = box * uPx;
  vWho = aWho;
  vTall = fract(aFan.w * 3.17);
}`

export const FAN_FRAG = /* glsl */ `${COMMON}
varying vec3 vWho;
varying float vTall;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)); }
void main() {
  // In sizes of the light: the sprite is 12.4 across, the hand at the top on the leaning side.
  // It ends at the shoulders; the row in front hides the rest.
  vec2 p = (gl_PointCoord - 0.5) * 12.4 + vec2(0.0, -1.1);
  p.x *= vWho.z;
  vec2 hand = vec2(-2.1, -6.7), elbow = vec2(-2.5, -2.9);
  float d = length((p - vec2(0.4, -2.6 - vTall * 0.7)) * vec2(1.08, 0.94)) - 1.25;          // head
  d = min(d, length((p - vec2(0.5, 4.3)) * vec2(0.72, 0.62)) - 2.35);                       // shoulders and back
  d = min(d, min(seg(p, vec2(-1.2, 0.8), elbow) - 0.5, seg(p, elbow, hand) - 0.36));        // arm
  float a = (1.0 - smoothstep(-0.12, 0.14, d)) * (1.0 - smoothstep(3.2, 5.0, p.y));
  if (a < 0.01) discard;
  int k = int(vWho.x + 0.5);
  vec3 own = mix(vec3(0.45, 0.5, 0.62), band(k), k == 0 ? uArena : clamp(uStands - float(k - 1), 0.0, 1.0)) * focusDim(k);
  float rim = smoothstep(-0.75, 0.0, d) * exp(-length(p - hand) * 0.28);
  vec3 c = vec3(0.004, 0.005, 0.008) + own * uLight * (rim * 0.36 + 0.012) * (1.0 - 0.35 * vWho.y);
  gl_FragColor = vec4(show(c).rgb, a * smoothstep(0.02, 0.2, vWho.y + 0.1));
}`
