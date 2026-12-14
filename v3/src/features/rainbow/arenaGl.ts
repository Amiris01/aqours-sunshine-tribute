import { linkProgram } from './linkProgram'
import { gpuTier, type Tier } from './resolution'
import { BAND_COLOURS, type ArenaLight } from './arena'
import { ENCORE, switchAt } from './encore'

// The arena drawn on the GPU: every penlight is one point sprite; sway, the switch-on
// wave, the colour change on its roll-call number and the focus highlight are computed
// in the shaders, so a frame costs the main thread a handful of uniform updates and one
// draw call, whatever the crowd size.

export const STRIDE = 8 // x, y, size, band, depth, phase, onAt, colourAt

/** When a light switches on (white), in ms after the hall comes into view. */
export const onAt = (l: ArenaLight) => l.depth * ENCORE.wave + l.phase * 18

export function vertexData(lights: ArenaLight[]): Float32Array {
  const d = new Float32Array(lights.length * STRIDE)
  // A little scatter in when each fan switches colour, so a sector floods rather than snaps.
  lights.forEach((l, i) => d.set([l.x, l.y, l.size, l.band, l.depth, l.phase, onAt(l), switchAt(l.band, l.depth) + l.phase * 22], i * STRIDE))
  return d
}

/** Band colours as 27 floats (9 × RGB, 0..1), each mixed `k` of the way to white. */
export function colourUniforms(k: number): number[] {
  return BAND_COLOURS.flatMap((hex) => {
    const n = parseInt(hex.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v + (255 - v) * k) / 255)
  })
}

const VERT = `
attribute vec2 aPos;
attribute float aSize;
attribute float aBand;
attribute float aDepth;
attribute float aPhase;
attribute float aOnAt;
attribute float aColourAt;
uniform vec2 uRes;
uniform float uT;       // ms since the hall came into view; < 0 while dark
uniform float uFade;
uniform float uFocus;   // focused band, < 0 for none
uniform float uSwing;   // sway amplitude, radians
uniform float uBeat;    // sway phase, radians (locked to the song's beat while it plays)
uniform float uPulse;   // 0..1: penlights pushed up on a call
uniform float uOld;     // 1 → 0: the previous rainbow fading out on a replay
uniform float uDpr;
uniform vec3 uColours[9];
varying vec3 vColour;
varying float vAlpha;
varying float vOn;
varying vec2 vRot;      // cos, sin of the blade's tilt
varying float vLen;     // blade half-length, in sprite units
varying float vSoft;    // near rows are out of focus
void main() {
  float on = uT < 0.0 ? 0.0 : clamp((uT - aOnAt) / 220.0, 0.0, 1.0);
  float coloured = clamp((uT - aColourAt) / uFade, 0.0, 1.0);
  // A crowd keeping time: nearly in step, each fan a touch late or early.
  // Everyone holds theirs at their own angle, and keeps time a little in their own way.
  float own = (fract(aPhase * 7.31) - 0.5) * 0.36;
  float a = own + uSwing * (0.8 + 0.4 * fract(aPhase * 3.7)) * sin(uBeat - aDepth * 0.7 + aPhase * 0.45);
  float lift = uPulse * on * (1.0 + aPhase * 0.08);
  float len = aSize * (1.25 + 0.35 * lift);
  // The hand stays put; the blade pivots about it.
  vec2 hand = vec2(aPos.x, aPos.y - lift * aSize * 1.4);
  vec2 pos = hand + vec2(sin(a), -cos(a)) * len;
  vec2 clip = pos / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  vec3 c = uColours[0];
  for (int i = 1; i < 9; i++) if (abs(aBand - float(i)) < 0.5) c = uColours[i];
  // Before its number is called, every penlight shows white.
  vec3 white = vec3(0.86, 0.9, 1.0);
  bool hasFocus = uFocus >= 0.0;
  bool mine = abs(aBand - uFocus) < 0.5;
  float dim = hasFocus && !mine ? 0.18 : 1.0;
  float boost = hasFocus && mine ? 1.25 : 1.0;
  float own2 = 0.72 + 0.4 * fract(aPhase * 5.13); // some are brighter, some held further off
  // On a replay, the finished rainbow (uOld = 1) gives way to the new encore.
  vColour = mix(mix(white * 0.55, c, coloured), c, uOld);
  vOn = max(on, uOld);
  vAlpha = mix(mix(0.4, (0.62 + 0.38 * coloured + 0.35 * lift) * dim * own2, on), dim * own2, uOld);
  vSoft = smoothstep(0.7, 1.0, aDepth);
  float px = aSize * (7.0 + 3.0 * vSoft) * boost * (1.0 + 0.25 * lift);
  gl_PointSize = px * uDpr;
  vRot = vec2(cos(a), sin(a));
  vLen = len / px; // the sprite spans 2 units, so the blade's half-length is 2 * vLen units
}`

const FRAG = `
precision mediump float;
varying vec3 vColour;
varying float vAlpha;
varying float vOn;
varying vec2 vRot;
varying float vLen;
varying float vSoft;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  // Into the blade's frame: x across, y along (up is -y on screen).
  vec2 q = vec2(vRot.x * p.x + vRot.y * p.y, -vRot.y * p.x + vRot.x * p.y);
  float hl = vLen * 2.0;
  // Distance to the blade's centre line (a capsule).
  float dy = max(abs(q.y) - hl, 0.0);
  float d = length(vec2(q.x, dy));
  float core = (1.0 - smoothstep(0.03 + 0.04 * vSoft, 0.07 + 0.1 * vSoft, d)) * (1.0 - 0.35 * vSoft);
  float glow = exp(-d * d * 16.0) * 0.85 + exp(-d * d * 3.2) * 0.3;
  float r = length(p);
  glow *= 1.0 - smoothstep(0.8, 1.0, r);
  vec3 offBlade = vec3(0.1, 0.12, 0.16);
  vec3 coreColour = mix(offBlade, mix(vColour, vec3(1.0), 0.45), vOn);
  vec3 col = vColour * glow * vOn + coreColour * core;
  float a = max(glow * vOn, core);
  if (a < 0.003) discard;
  gl_FragColor = vec4(col * vAlpha, a * vAlpha);
}`

export interface ArenaFrame {
  /** ms since the hall came into view; < 0 while dark. */
  t: number
  focus: number
  swing: number
  beat: number
  pulse: number
  /** 1 → 0 while the previous rainbow fades on a replay. */
  old: number
}

export interface GlArena {
  tier: Tier
  gl: WebGLRenderingContext | WebGL2RenderingContext
  setLights(lights: ArenaLight[], w: number, h: number, dpr: number): void
  draw(f: ArenaFrame): void
  dispose(): void
}

/** A WebGL renderer for the arena, or null when WebGL isn't available (the caller falls back to 2D). */
export async function createGlArena(canvas: HTMLCanvasElement, signal?: AbortSignal): Promise<GlArena | null> {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  try {
    const how = { premultipliedAlpha: true, antialias: false, alpha: true }
    // WebGL 2 for its fences (gpuQueue.ts); the shaders are the same.
    gl = (canvas.getContext('webgl2', how) ?? canvas.getContext('webgl', how)) as WebGLRenderingContext | WebGL2RenderingContext | null
  } catch {
    gl = null
  }
  if (!gl) return null
  try {
    const prog = await linkProgram(gl, VERT, FRAG, signal)
    if (!prog) return null
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    const attr = (name: string, size: number, offset: number) => {
      const loc = gl!.getAttribLocation(prog, name)
      if (loc < 0) return
      gl!.enableVertexAttribArray(loc)
      gl!.vertexAttribPointer(loc, size, gl!.FLOAT, false, STRIDE * 4, offset * 4)
    }
    attr('aPos', 2, 0)
    attr('aSize', 1, 2)
    attr('aBand', 1, 3)
    attr('aDepth', 1, 4)
    attr('aPhase', 1, 5)
    attr('aOnAt', 1, 6)
    attr('aColourAt', 1, 7)
    const u = (n: string) => gl!.getUniformLocation(prog, n)
    const uRes = u('uRes'), uT = u('uT'), uFocus = u('uFocus'), uSwing = u('uSwing'), uBeat = u('uBeat'), uPulse = u('uPulse'), uOld = u('uOld'), uDpr = u('uDpr')
    gl.uniform3fv(u('uColours'), colourUniforms(0.22))
    gl.uniform1f(u('uFade'), ENCORE.fade)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE) // additive: light adds up, like a crowd of penlights
    let count = 0
    return {
      tier: gpuTier(gl),
      gl,
      setLights(lights, w, h, dpr) {
        gl!.viewport(0, 0, canvas.width, canvas.height)
        gl!.bufferData(gl!.ARRAY_BUFFER, vertexData(lights), gl!.STATIC_DRAW)
        gl!.uniform2f(uRes, w, h)
        gl!.uniform1f(uDpr, dpr)
        count = lights.length
      },
      draw({ t, focus, swing, beat, pulse, old }) {
        gl!.clearColor(0, 0, 0, 0)
        gl!.clear(gl!.COLOR_BUFFER_BIT)
        gl!.uniform1f(uT, t)
        gl!.uniform1f(uFocus, focus)
        gl!.uniform1f(uSwing, swing)
        gl!.uniform1f(uBeat, beat)
        gl!.uniform1f(uPulse, pulse)
        gl!.uniform1f(uOld, old)
        gl!.drawArrays(gl!.POINTS, 0, count)
      },
      dispose() {
        gl!.deleteBuffer(buf)
        gl!.deleteProgram(prog)
      },
    }
  } catch {
    return null
  }
}
