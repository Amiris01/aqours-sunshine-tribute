import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderer, RepeatWrapping, WebGLRenderTarget, type IUniform } from 'three'
import { HORIZON, MOON, moonAt, SUN, sunAt, track } from '../dusk/evening'
import { MOON as MOON_PX, moonTile, NOISE, noiseTile } from './bake'
import { MORNING_SUN } from './morning'
import { createHall } from '../rainbow/hall3d'
import type { HallFrame } from '../rainbow/hallFrame'
import { bufferDpr, gpuTier, type Tier } from '../rainbow/resolution'

// Suruga Bay in three.js: the morning at the top of the page and the evening before the live.
// Everything comes from one model of the sky: the dome draws it, and every point of the sea
// mirrors it along its own wave, so the light on the water belongs to the sun and moon above it.
// Units are metres; the viewer stands 2.2 m over the water.
//
// Directions are handled as (x, y) on a screen one metre away ("gnomonic"), in which the sun and
// moon are true circles and sit exactly where the layout puts them.

/** Half the height of that screen: tan of half the field of view. */
const T = 0.36
const EYE = 2.2

const COMMON = /* glsl */ `
precision highp float;
uniform vec3 uTop, uMid, uHor, uSunCol, uMoonCol;
uniform vec4 uSun, uMoon;   // x, y, radius, strength of its glow
uniform vec2 uRes;
uniform float uTime, uSpan, uFade, uGold;
uniform sampler2D uNoise;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float fbm(vec2 p) { return texture2D(uNoise, p / 8.0).r; }
vec2 gnom(vec3 d) { return d.xy / max(-d.z, 1e-3); }

/** The air: the evening's colours from horizon to top, and the light the sun and moon spread in it. */
vec3 air(vec3 d) {
  float h = clamp(max(d.y, 0.0) / max(length(d.xz), 1e-3) / uSpan, 0.0, 1.0);
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.42, h));
  c = mix(c, uTop, smoothstep(0.22, 1.0, h));
  vec2 g = gnom(d);
  float ds = length((g - uSun.xy) * vec2(0.5, 1.0));
  float rim = max(length(g - uSun.xy) - uSun.z, 0.0);
  c += uSunCol * uSun.w * (0.26 * exp(-rim * 20.0) + 0.2 * exp(-ds * 7.0) + 0.28 * exp(-ds * 2.6) * exp(-h * 3.5));
  float dm = max(length(g - uMoon.xy) - uMoon.z, 0.0);
  // Close to the moon its own light; further out the blue that air scatters.
  c += uMoon.w * (uMoonCol * vec3(0.8, 0.9, 1.0) * 0.1 * exp(-dm * 40.0) + uMoonCol * vec3(0.25, 0.46, 1.0) * (0.07 * exp(-dm * 9.0) + 0.016 * exp(-dm * 2.6)));
  return c;
}

/** To the screen. Colours it can show pass unchanged (the page above and below must meet them); brighter ones burn towards white. */
vec4 show(vec3 c) {
  float sy = gl_FragCoord.y / uRes.y;
  c *= mix(1.0, smoothstep(0.0, 0.24, sy), uFade); // the near water sinks into the night section below
  float m = max(c.r, max(c.g, c.b));
  if (m > 1.0) c = mix(c / m, mix(vec3(1.0), vec3(1.0, 0.9, 0.62), uGold), (m - 1.0) / (m + 0.9)); // gold by the sun, white by the moon
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  return vec4(c + (hash(gl_FragCoord.xy) - 0.5) / 200.0, 1.0); // a grain finer than one step, so long gradients don't band
}`

const DOME_VERT = /* glsl */ `
varying vec2 vG;
uniform float uAspect, uLine;
void main() {
  // The full screen, behind everything; each corner knows its direction.
  vG = vec2(position.x * uAspect, position.y + uLine) * ${T.toFixed(4)};
  gl_Position = vec4(position.xy, 0.99999, 1.0);
}`

const DOME_FRAG = /* glsl */ `${COMMON}
varying vec2 vG;
uniform vec3 uCloudLit, uCloudDark, uSunHot;
uniform sampler2D uFace;
uniform float uCloud, uSunDisc;

void main() {
  vec3 d = normalize(vec3(vG, -1.0));
  float px = 2.0 * ${T.toFixed(4)} / uRes.y;
  vec3 c = air(d);
  float h = clamp(vG.y / uSpan, 0.0, 1.0);

  float ds = length(vG - uSun.xy);
  float sun = 1.0 - smoothstep(uSun.z - px, uSun.z + px, ds);
  if (sun > 0.0) {
    // White-gold in the middle, its own colour at the rim, redder towards the horizon's thick air.
    float rim = sqrt(max(1.0 - ds * ds / (uSun.z * uSun.z), 0.0));
    vec3 hot = mix(uSunCol, uSunHot, (0.35 + 0.65 * rim) * uSunDisc);
    c = mix(c, mix(hot, uSunCol, (1.0 - smoothstep(0.0, uSun.z * 1.3, vG.y)) * 0.3), sun);
  }
  float dm = length(vG - uMoon.xy);
  float mo = 1.0 - smoothstep(uMoon.z - px, uMoon.z + px, dm);
  if (mo > 0.0) c = mix(c, uMoonCol * texture2D(uFace, (vG - uMoon.xy) / uMoon.z * 0.5 + 0.5).r, mo);

  // Cloud in long banks, seen from below: drawn out near the horizon, lit on the side of the sun.
  if (vG.y > 0.0 && uCloud > 0.0) {
    vec2 q = vec2(vG.x, 1.0) / (vG.y + 0.13) * vec2(0.62, 1.25) + vec2(uTime * 0.008, 3.0);
    float n = fbm(q);
    float cover = smoothstep(0.5, 0.76, n) * uCloud * smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.62, 0.98, h));
    if (cover > 0.002) {
      vec2 to = normalize(uSun.xy + uMoon.xy * uMoon.w - vG + 1e-4);
      float lit = clamp(0.5 + 2.6 * (n - fbm(q + vec2(to.x, -to.y) * 0.22)), 0.0, 1.0);
      c = mix(c, mix(uCloudDark, uCloudLit, lit), cover * 0.82);
    }
  }
  gl_FragColor = show(c);
}`

// Five long swells move the mesh; the same five, with small waves from the tile, shape the light.
const WAVES = /* glsl */ `
const int NW = 5;
uniform vec4 uWave[NW]; // k.x, k.z, height, speed
vec3 wave(int i, vec2 p) { // height, slope
  vec4 w = uWave[i]; float a = dot(w.xy, p) - w.w * uTime;
  // Pointed crests, flat troughs.
  float s = exp(sin(a) - 1.0);
  return vec3(w.z * 2.0 * s - w.z * 0.9, w.z * 2.0 * s * cos(a) * w.xy);
}`

const SEA_VERT = /* glsl */ `
uniform float uTime;
varying vec3 vPos;
${WAVES}
void main() {
  vec3 p = position;
  float far = 1.0 - smoothstep(60.0, 220.0, -p.z); // further out the waves are smaller than the mesh
  float y = 0.0;
  if (far > 0.0) for (int i = 0; i < NW; i++) y += wave(i, p.xz).x;
  p.y += y * far;
  vPos = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`

const SEA_FRAG = /* glsl */ `${COMMON}
varying vec3 vPos;
uniform vec3 uDeep;
uniform float uSunShine, uMoonShine;
${WAVES}

/**
 * A light mirrored in rough water: how much of this patch is tilted just so as to throw it at the
 * viewer (slopes spread around \`s\` by \`v\`, after Cox and Munk). Calm water gives the disc itself.
 */
float glitter(vec4 light, vec3 V, vec2 s, float v) {
  float up = smoothstep(-light.z, light.z * 0.6, light.y);
  if (up <= 0.0) return 0.0;
  // The disc is wide: each patch answers to the part of it straight ahead, so the path starts as broad as what shows.
  float half_ = 0.62 * sqrt(max(light.z * light.z - min(light.y, 0.0) * min(light.y, 0.0), 0.0));
  float x = light.x + clamp(vPos.x / max(-vPos.z, 1.0) - light.x, -half_, half_);
  vec3 H = normalize(normalize(vec3(x, max(light.y, 0.004), -1.0)) + V);
  vec2 d = -H.xz / H.y - s;
  float disc = light.z * light.z * 0.2, w = v + disc;
  return up * exp(-dot(d, d) / (2.0 * w)) * disc / w;
}

void main() {
  vec3 toEye = vec3(0.0, ${EYE.toFixed(2)}, 0.0) - vPos;
  float dist = length(toEye);
  vec3 V = toEye / dist;
  vec2 p = vPos.xz;
  // How much water one pixel covers, across and away; waves finer than that become roughness.
  vec2 foot = vec2(length(vec2(dFdx(p.x), dFdy(p.x))), length(vec2(dFdx(p.y), dFdy(p.y))));
  vec2 s = vec2(0.0);
  float v = 0.00035;
  for (int i = 0; i < NW; i++) {
    float f = dot(abs(uWave[i].xy), foot);
    float keep = exp(-f * f * 0.3);
    s += wave(i, p).yz * keep;
    v += (1.0 - keep * keep) * 0.5 * pow(uWave[i].z * length(uWave[i].xy), 2.0);
  }
  // Small waves from the tile at three sizes, running different ways; the mipmaps smooth what a
  // pixel can't show, and that much roughness is added back.
  float f = foot.x + 0.3 * foot.y;
  vec3 tile = vec3(11.0, 3.9, 1.35), a = vec3(0.06, 0.066, 0.06);
  s += a.x * 8.0 * (texture2D(uNoise, (p + vec2(0.5, 1.1) * uTime) / tile.x).gb - 0.502);
  s += a.y * 8.0 * (texture2D(uNoise, (mat2(0.8, 0.6, -0.6, 0.8) * p + vec2(-0.6, 0.7) * uTime) / tile.y).gb - 0.502);
  s += a.z * 8.0 * (texture2D(uNoise, (mat2(0.5, -0.87, 0.87, 0.5) * p + vec2(0.35, 0.45) * uTime) / tile.z).gb - 0.502);
  vec3 lost = f * f * 900.0 / (tile * tile);
  v += dot(a * a * 0.8, lost / (1.0 + lost));
  vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
  float nv = max(dot(N, V), 0.0);
  float sd = sqrt(v);
  float F = 0.02 + 0.98 * pow(1.0 - nv, 5.0 * exp(-2.69 * sd)) / (1.0 + 22.7 * pow(sd, 1.5));
  vec3 R = reflect(-V, N);
  R.y = abs(R.y) + 0.9 * sd; // rough water mirrors the sky higher up
  vec3 c = mix(uDeep * (0.75 + 0.5 * clamp(vPos.y * 2.0 + 0.4, 0.0, 1.0)), air(normalize(R)), F);
  c += uSunCol * uSunShine * F * glitter(uSun, V, s, v);
  c += uMoonCol * uMoonShine * F * glitter(uMoon, V, s, v);
  // Haze: far water takes on the colour of the air at the horizon.
  c = mix(c, air(normalize(vec3(vPos.x, 0.0, vPos.z))), 1.0 - exp(-dist / 1400.0));
  gl_FragColor = show(c);
}`

const STAR_VERT = /* glsl */ `
attribute vec3 aStar; // size, phase, warmth
uniform vec4 uMoon;
uniform float uTime, uStars, uPx;
varying float vA, vW;
void main() {
  vec2 g = position.xy;
  // Fainter low down, where the air is thick, and near the moon; none in front of it.
  float low = smoothstep(0.0, 0.16, g.y), d = length(g - uMoon.xy);
  float glare = mix(1.0, smoothstep(uMoon.z * 1.02, uMoon.z * 3.2, d), step(-uMoon.z, uMoon.y));
  vA = uStars * low * glare * (0.72 + 0.28 * sin(uTime * (1.2 + aStar.y * 0.5) + aStar.y * 6.0)) * min(1.0, aStar.x);
  vW = aStar.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position * 1500.0 + vec3(0.0, ${EYE.toFixed(2)}, 0.0), 1.0);
  gl_PointSize = (1.7 + 1.5 * max(aStar.x - 0.7, 0.0)) * uPx;
}`
const STAR_FRAG = /* glsl */ `
precision highp float;
varying float vA, vW;
void main() {
  float d = length(gl_PointCoord * 2.0 - 1.0);
  gl_FragColor = vec4(mix(vec3(0.78, 0.87, 1.0), vec3(1.0, 0.88, 0.72), vW), exp(-d * d * 2.2) * vA);
}`

type Stops = readonly (readonly [number, string])[]
/** A colour over the evening, blended in linear light. */
function tone(stops: Stops) {
  const cs = stops.map(([p, hex]) => [p, new Color(hex)] as const)
  return (p: number, out: Color) => {
    let i = cs.findIndex(([at]) => p <= at)
    if (i === -1) i = cs.length - 1
    if (i === 0) return out.copy(cs[0]![1])
    const [a, x] = cs[i - 1]!, [b, y] = cs[i]!
    return out.lerpColors(x, y, Math.min(1, (p - a) / (b - a)))
  }
}
const TOP = tone([[0, '#ffd9a3'], [0.1, '#f3c09a'], [0.2, '#9a7fa8'], [0.3, '#574a86'], [0.42, '#231f4e'], [0.55, '#0a1026'], [0.78, '#050b1d'], [1, '#03060f']])
const MID = tone([[0, '#ffdfb2'], [0.1, '#ffc584'], [0.2, '#f09a70'], [0.3, '#b25a78'], [0.42, '#43305f'], [0.55, '#111936'], [0.78, '#0b1530'], [1, '#070d1e']])
const HOR = tone([[0, '#ffeac8'], [0.1, '#ffd48f'], [0.2, '#ffab5c'], [0.3, '#f5764a'], [0.42, '#8a4560'], [0.55, '#222a48'], [0.78, '#1a2a4c'], [1, '#111c36']])
const DEEP = tone([[0, '#3f9cc4'], [0.12, '#2f7f9f'], [0.26, '#34567c'], [0.42, '#171c3c'], [0.55, '#050b1a'], [1, '#030713']])
const SUNC = tone([[0, '#ffd98c'], [0.15, '#ffb85c'], [0.28, '#ff8436'], [0.42, '#ff5526']])
const MOONC = tone([[MOON.rise, '#ffa25e'], [0.58, '#ffd3a4'], [0.7, '#fff3e2'], [MOON.up, '#f2f5ff']])


/** Pixels: built-in graphics get fewer; the sky and sea cost more each than the Rainbow's lights, and the hall shares its turn with them. */
const PIXELS: Record<Tier, number> = { low: 0, mid: 1_800_000, high: 8_300_000 }
const HALL_PIXELS: Record<Tier, number> = { low: 0, mid: 1_300_000, high: 8_300_000 }

/** Rows of water crowding towards the horizon, each as wide as the view there. */
function seaGeometry(aspect: number): BufferGeometry {
  const rows = 150, cols = 96, near = 6, far = 6000
  const pos = new Float32Array((rows + 1) * (cols + 1) * 3)
  const idx: number[] = []
  let o = 0
  for (let r = 0; r <= rows; r++) {
    const z = near * (far / near) ** (r / rows)
    for (let c = 0; c <= cols; c++) {
      pos[o++] = (c / cols - 0.5) * 2 * (z * T * aspect * 1.12 + 1.5)
      pos[o++] = 0
      pos[o++] = -z
      if (r < rows && c < cols) {
        const a = r * (cols + 1) + c, b = a + cols + 1
        idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}

function starGeometry(count = 2400): BufferGeometry {
  let s = 20150630 // the day the group was named
  const rand = () => ((s = (s * 48271) % 2147483647) / 2147483647)
  const pos = new Float32Array(count * 3), star = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    pos.set([(rand() - 0.5) * 2.4, rand() * 2 * T * HORIZON, -1], i * 3)
    star.set([0.22 + rand() ** 9 * 1.9, rand() * 6.28, rand() ** 2], i * 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('aStar', new BufferAttribute(star, 3))
  return g
}

/** What to draw: the bay at some hour (the evening runs 0..1; the morning's sun sinks a little as you leave), or the hall. */
export type Look = { at: 'morning' | 'evening'; p: number } | { at: 'hall'; frame: HallFrame }

export interface Sea {
  canvas: HTMLCanvasElement
  tier: Tier
  gl: WebGLRenderingContext | WebGL2RenderingContext
  /**
   * Compile off the main thread where the browser can, then have the GPU really run each part
   * once, a moment apart: drivers finish their own share of the work only then.
   */
  ready(): Promise<unknown>
  resize(w: number, h: number, quality: number, at: Look['at']): void
  draw(look: Look, now: number): void
  dispose(): void
}

/** The scene on this canvas, or null where there is no GPU to draw it (the drawn version stays). */
export function createSea(): Sea | null {
  const canvas = document.createElement('canvas')
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false })
  } catch {
    return null
  }
  const tier = gpuTier(renderer.getContext() as WebGLRenderingContext)
  if (tier === 'low') {
    renderer.dispose()
    return null
  }
  const noise = noiseTile()
  const tile = (data: Uint8Array, size: number, repeat: boolean) => {
    const t = new DataTexture(data as Uint8Array<ArrayBuffer>, size, size)
    if (repeat) t.wrapS = t.wrapT = RepeatWrapping
    t.magFilter = LinearFilter
    t.minFilter = LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    t.needsUpdate = true
    return t
  }
  const g = 9.81
  // Wavelength (m), direction (0 = towards the viewer), height as a share of the length.
  const swells = [[11, 0.35, 0.0085], [6.7, -0.5, 0.009], [4.1, 0.9, 0.0095], [2.6, -0.15, 0.0095], [1.65, -1.1, 0.009]] as const
  const waves = swells.map(([len, dir, steep]) => {
    const k = (2 * Math.PI) / len
    return new Vector4(Math.sin(dir) * k, Math.cos(dir) * k, len * steep, Math.sqrt(g * k) * 0.62)
  })
  const u = {
    uTop: { value: new Color() }, uMid: { value: new Color() }, uHor: { value: new Color() }, uDeep: { value: new Color() },
    uSunCol: { value: new Color() }, uMoonCol: { value: new Color() }, uCloudLit: { value: new Color() }, uCloudDark: { value: new Color() },
    uSun: { value: new Vector4() }, uMoon: { value: new Vector4() }, uRes: { value: new Vector2(1, 1) }, uWave: { value: waves },
    uTime: { value: 0 }, uSpan: { value: 2 * T * HORIZON }, uFade: { value: 0 }, uAspect: { value: 1 }, uCloud: { value: 0 },
    uSunDisc: { value: 1 }, uSunShine: { value: 1 }, uMoonShine: { value: 1 }, uStars: { value: 0 }, uPx: { value: 1 },
    uNoise: { value: tile(noise, NOISE, true) }, uFace: { value: tile(moonTile(noise), MOON_PX, false) },
    uSunHot: { value: new Color() }, uGold: { value: 0 }, uLine: { value: 0 },
  } satisfies Record<string, IUniform>

  const scene = new Scene()
  const camera = new PerspectiveCamera((2 * Math.atan(T) * 180) / Math.PI, 1, 1, 8000)
  camera.position.set(0, EYE, 0)
  const dome = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: u, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, depthWrite: false, depthTest: false }))
  const sky = new Points(starGeometry(), new ShaderMaterial({ uniforms: u, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, depthWrite: false, depthTest: false, transparent: true, blending: AdditiveBlending }))
  const sea = new Mesh(seaGeometry(1), new ShaderMaterial({ uniforms: u, vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, transparent: true, depthWrite: true }))
  // Back to front: the dome, the stars on it, then the water over both.
  ;[dome, sky, sea].forEach((o, i) => {
    o.frustumCulled = false
    o.renderOrder = i
    scene.add(o)
  })
  dome.material.transparent = true // same queue as the others, so renderOrder decides
  let w = 1, h = 1

  const hall = createHall(u.uNoise.value)
  const LIT: HallFrame = { time: 0, light: 1, arena: 1, stands: 8, focus: -1, beatPulse: 0, swing: 0, beat: 0, pulse: 0, stageY: 0.4, narrow: false }

  const setHorizon = (line: number) => {
    u.uLine.value = 2 * line - 1
    u.uSpan.value = 2 * T * line
    // Looking level, with the picture shifted so the horizon lies where the layout has it.
    camera.projectionMatrix.elements[9] = 2 * line - 1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  /** A disc given in shares of the screen, as a direction and a radius. */
  const place = (v: Vector4, x: number, y: number, r: number, line: number, glow: number) => v.set((2 * x - 1) * T * (w / h), (line - y) * 2 * T, r * 2 * T, glow)

  const morning = (p: number) => {
    const line = w >= 768 && w > h ? 0.6 : 0.47 // as the drawn sea: lower on wide screens, behind their shoulders
    setHorizon(line)
    u.uTop.value.set('#a9d9f7'); u.uMid.value.set('#cdeafb'); u.uHor.value.set('#f4fbff'); u.uDeep.value.set('#1673bd')
    u.uSunCol.value.set('#ff9547'); u.uSunHot.value.set('#ffe6bd')
    const s = MORNING_SUN(p, w, h)
    place(u.uSun.value, s.x, s.y, s.r, line, 0.16)
    u.uMoon.value.set(0, -5, 0.01, 0)
    u.uCloudLit.value.set('#ffffff'); u.uCloudDark.value.set('#bcd9ec')
    u.uCloud.value = 0.85
    u.uSunDisc.value = 0.95; u.uSunShine.value = 5; u.uMoonShine.value = 0; u.uStars.value = 0; u.uFade.value = 0; u.uGold.value = 1
  }
  const evening = (p: number) => {
    setHorizon(HORIZON)
    TOP(p, u.uTop.value); MID(p, u.uMid.value); HOR(p, u.uHor.value); DEEP(p, u.uDeep.value)
    SUNC(p, u.uSunCol.value); MOONC(p, u.uMoonCol.value)
    u.uSunHot.value.setRGB(1, 0.9, 0.62)
    const sun = sunAt(p, w, h), moon = moonAt(p, w, h)
    const glow = track(p, [[0, 0.1], [0.12, 0.5], [0.3, 0.95], [SUN.down, 0.75], [0.54, 0]])
    place(u.uSun.value, 0.5, sun.y, sun.r, HORIZON, glow)
    place(u.uMoon.value, 0.5, moon.y, moon.r, HORIZON, track(p, [[MOON.rise - 0.02, 0], [0.56, 0.6], [MOON.up, 1]]))
    u.uGold.value = Math.min(1, glow * 2)
    u.uSunDisc.value = track(p, [[0, 0.9], [0.2, 1]])
    u.uSunShine.value = track(p, [[0, 4], [0.12, 14], [0.3, 22], [SUN.down, 16]])
    u.uMoonShine.value = track(p, [[MOON.rise, 3], [0.6, 12], [MOON.up, 18]])
    u.uStars.value = track(p, [[0.42, 0], [0.6, 1]])
    u.uCloud.value = track(p, [[0, 0], [0.1, 0.7], [0.3, 1], [0.5, 0.75], [0.7, 0.4], [1, 0.32]])
    u.uCloudLit.value.copy(u.uHor.value).lerp(u.uSunCol.value, track(p, [[0, 0.2], [0.28, 0.5], [0.5, 0]])).multiplyScalar(track(p, [[0, 1], [0.3, 1.12], [0.55, 1.5], [1, 1.6]]))
    u.uCloudDark.value.copy(u.uTop.value).lerp(u.uMid.value, 0.45).multiplyScalar(track(p, [[0, 0.95], [0.3, 0.72], [0.55, 0.8]]))
    u.uFade.value = track(p, [[0.8, 0], [0.96, 1]])
  }

  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))
  return {
    canvas,
    tier,
    gl: renderer.getContext(),
    async ready() {
      evening(0.6)
      await renderer.compileAsync(scene, camera)
      // A few pixels are enough to make the driver do its part.
      renderer.setSize(16, 16, false)
      u.uRes.value.set(16, 16)
      for (const only of [dome, sea, sky]) {
        for (const o of [dome, sea, sky]) o.visible = o === only
        renderer.render(scene, camera)
        renderer.getContext().flush()
        await pause(250)
      }
      for (const o of [dome, sea, sky]) o.visible = true
      // The hall is at the far end of the page: it compiles while the bay is already showing.
      void (async () => {
        await pause(1500)
        hall.resize(640, 360, 1, LIT)
        hall.set(LIT)
        await renderer.compileAsync(hall.scene, hall.camera)
        // Run each part once, off screen and between frames of the bay.
        const aside = new WebGLRenderTarget(16, 16)
        for (const only of hall.parts) {
          await pause(400)
          for (const o of hall.parts) o.visible = o === only
          renderer.setRenderTarget(aside)
          renderer.render(hall.scene, hall.camera)
          renderer.setRenderTarget(null)
          for (const o of hall.parts) o.visible = true
        }
        aside.dispose()
      })()
    },
    resize(cw, ch, quality, where) {
      w = Math.max(1, cw)
      h = Math.max(1, ch)
      const dpr = Math.min(bufferDpr(w, h, tier), Math.sqrt((where === 'hall' ? HALL_PIXELS : PIXELS)[tier] / (w * h))) * quality
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      renderer.getDrawingBufferSize(u.uRes.value)
      u.uPx.value = Math.max(1, dpr)
      const aspect = w / h
      if (aspect !== u.uAspect.value) {
        u.uAspect.value = aspect
        sea.geometry.dispose()
        sea.geometry = seaGeometry(aspect)
      }
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    },
    draw(look, now) {
      if (look.at === 'hall') {
        hall.resize(w, h, renderer.getPixelRatio(), look.frame)
        hall.set(look.frame)
        renderer.render(hall.scene, hall.camera)
        return
      }
      if (look.at === 'morning') morning(look.p)
      else evening(look.p)
      u.uTime.value = (now / 1000) % 3600
      renderer.render(scene, camera)
    },
    dispose() {
      for (const o of [dome, sky, sea]) {
        o.geometry.dispose()
        o.material.dispose()
      }
      hall.dispose()
      u.uNoise.value.dispose()
      u.uFace.value.dispose()
      renderer.dispose()
    },
  }
}
