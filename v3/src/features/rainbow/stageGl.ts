import { ARENA_DEPTH, crowdTop, rowRadii } from './arena'
import { colourUniforms } from './arenaGl'
import { linkProgram } from './linkProgram'
import { gpuTier, type Tier } from './resolution'

// Everything behind the nine and around the crowd, drawn by one full-screen shader at
// half resolution (it is all soft light): the roof truss and its lamps, the main screen
// (waves, as in the Finale's opening), moving-head beams in the haze, and the penlights'
// glow on the air above the crowd.

export interface StageFrame {
  /** Seconds, for drifting motion. */
  time: number
  /** 0..1: the hall lights are up. */
  light: number
  /** 0..1: the arena has turned mikan. */
  arena: number
  /** 0..8: stand colours lit. */
  stands: number
  focus: number
  /** 0..1, peaks on each beat while a song plays. */
  beatPulse: number
}

export interface GlStage {
  tier: Tier
  gl: WebGLRenderingContext | WebGL2RenderingContext
  resize(w: number, h: number, stageY: number, narrow: boolean, bounds: number[]): void
  draw(f: StageFrame): void
  dispose(): void
}

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`

const FRAG = `
precision mediump float;
uniform vec2 uCanvas;   // drawing buffer, px
uniform vec2 uSize;     // CSS px
uniform float uStageY;
uniform float uCrowdY;
uniform float uNarrow;
uniform float uTime;
uniform float uLight;
uniform float uArena;
uniform float uStands;
uniform float uFocus;
uniform float uBeatPulse;
uniform float uBounds[7];   // stand sector edges, as screen angles about the stage centre, left to right
uniform vec2 uArenaR;       // the arena floor's edge (ellipse radii, CSS px)
uniform vec3 uColours[9];

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec3 band(int k) {
  vec3 c = uColours[0];
  for (int i = 1; i < 9; i++) if (i == k) c = uColours[i];
  return c;
}
float focusDim(int k) { return uFocus < 0.0 || abs(uFocus - float(k)) < 0.5 ? 1.0 : 0.2; }

void main() {
  vec2 uv = gl_FragCoord.xy / uCanvas;
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uSize;          // CSS px, y down
  float x = uv.x, y = 1.0 - uv.y;
  float W = uSize.x, H = uSize.y;
  float cy = uCrowdY * H;
  float t = uTime;
  vec3 col = vec3(0.0);
  float haze = 0.55 + 0.45 * noise(px / 140.0 + vec2(t * 0.05, -t * 0.03));

  // The roof truss: a shallow arc of lamps across the top.
  float trussY = 0.045 + 0.05 * pow(abs(2.0 * x - 1.0), 2.0);
  float dT = abs(y - trussY) * H;
  col += vec3(0.55, 0.6, 0.7) * exp(-dT * dT / 3.0) * 0.18 * (0.3 + 0.7 * uLight);
  float lampX = fract(x * (uNarrow > 0.5 ? 12.0 : 26.0));
  float lamp = exp(-pow((lampX - 0.5) * W / (uNarrow > 0.5 ? 12.0 : 26.0), 2.0) / 4.0) * exp(-dT * dT / 6.0);
  col += vec3(1.0, 0.86, 0.7) * lamp * 0.9 * uLight;

  // The main screen behind the nine.
  float sw = uNarrow > 0.5 ? 0.47 : 0.3;
  float top = 0.075, bottom = uStageY - 0.004;
  vec2 sp = vec2((x - (0.5 - sw)) / (2.0 * sw), (y - top) / (bottom - top));
  if (sp.x > 0.0 && sp.x < 1.0 && sp.y > 0.0 && sp.y < 1.0) {
    // Waves, as on the Finale's opening screen: a horizon, rolling swell, foam lines.
    float horizon = 0.38;
    vec3 sky = mix(vec3(0.05, 0.09, 0.22), vec3(0.16, 0.32, 0.6), smoothstep(0.0, horizon, sp.y));
    float sea = smoothstep(horizon - 0.004, horizon + 0.004, sp.y);
    float d = (sp.y - horizon) / (1.0 - horizon);
    float swell = sin(sp.x * 9.0 / (0.25 + d) + t * 0.9 - d * 8.0) * 0.5 + 0.5;
    float foam = smoothstep(0.82, 1.0, swell) * smoothstep(0.0, 0.5, d);
    vec3 water = mix(vec3(0.08, 0.36, 0.62), vec3(0.02, 0.12, 0.3), d) + foam * vec3(0.45, 0.62, 0.75) + swell * 0.04;
    vec3 waves = mix(sky, water, sea);
    float edge = smoothstep(0.0, 0.012, sp.x) * smoothstep(0.0, 0.012, 1.0 - sp.x) * smoothstep(0.0, 0.02, sp.y);
    col += waves * edge * (0.12 + 0.36 * uLight) * (1.0 + 0.25 * uBeatPulse);
  }

  // Moving heads on the truss, raking the hall.
  float beams = uNarrow > 0.5 ? 4.0 : 6.0;
  for (int i = 0; i < 6; i++) {
    if (float(i) >= beams) break;
    float fi = float(i);
    float ox = (fi + 0.5) / beams;
    vec2 o = vec2(ox * W, (0.045 + 0.05 * pow(abs(2.0 * ox - 1.0), 2.0)) * H);
    float th = (0.5 - ox) * 0.9 + 0.3 * sin(t * (0.23 + 0.05 * fi) + fi * 1.9);
    vec2 dir = vec2(sin(th), cos(th));
    vec2 r = px - o;
    float along = dot(r, dir) / H;
    float across = abs(r.x * dir.y - r.y * dir.x) / H;
    float w = 0.006 + along * 0.07;
    float beam = exp(-pow(across / w, 2.0)) * smoothstep(0.0, 0.04, along) * exp(-along * 1.1);
    vec3 bc = vec3(0.75, 0.82, 1.0);
    col += bc * beam * haze * uLight * (0.24 + 0.1 * uBeatPulse);
  }

  // The penlights' glow on the air above the crowd: mikan over the arena, the eight
  // stand colours by sector, white until each colour is called.
  if (y > uCrowdY - 0.02) {
    vec2 rel = vec2(px.x - W * 0.5, px.y - cy);
    float ang = atan(rel.y + 1.0, rel.x);
    float q = length(rel / uArenaR);
    float arenaW = 1.0 - smoothstep(0.85, 1.12, q);
    vec3 white = vec3(0.8, 0.85, 0.95) * 0.5;
    vec3 wash = mix(white, uColours[0], uArena) * arenaW * focusDim(0);
    vec3 stand = vec3(0.0);
    float hi = 4.0;
    for (int k = 0; k < 8; k++) {
      float lo = -4.0;
      for (int j = 0; j < 7; j++) if (j == k) lo = uBounds[j];
      float wk = smoothstep(lo - 0.05, lo + 0.05, ang) * (1.0 - smoothstep(hi - 0.05, hi + 0.05, ang));
      float lit = clamp(uStands - float(k), 0.0, 1.0);
      stand += mix(white, band(k + 1), lit) * wk * focusDim(k + 1);
      hi = lo;
    }
    wash += stand * (1.0 - arenaW);
    float rise = smoothstep(uCrowdY - 0.02, uCrowdY + 0.1, y);
    col += wash * rise * haze * uLight * 0.28;
  }

  // Warm light spilling off the stage's front edge.
  vec2 e = vec2((x - 0.5) / 0.42, (y - uStageY) / 0.11);
  col += mix(vec3(1.0, 0.78, 0.55), uColours[0], uArena * 0.6) * exp(-dot(e, e)) * 0.16 * uLight;

  float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}`

/** A WebGL renderer for the stage and hall, or null when WebGL isn't available. */
export async function createGlStage(canvas: HTMLCanvasElement, signal?: AbortSignal): Promise<GlStage | null> {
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
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = (n: string) => gl!.getUniformLocation(prog, n)
    const U = {
      canvas: u('uCanvas'), size: u('uSize'), stageY: u('uStageY'), crowdY: u('uCrowdY'), narrow: u('uNarrow'), time: u('uTime'), light: u('uLight'),
      arena: u('uArena'), stands: u('uStands'), focus: u('uFocus'), beat: u('uBeatPulse'),
      bounds: u('uBounds'), arenaR: u('uArenaR'),
    }
    gl.uniform3fv(u('uColours'), colourUniforms(0.15))
    return {
      tier: gpuTier(gl),
      gl,
      resize(w, h, stageY, narrow, bounds) {
        gl!.viewport(0, 0, canvas.width, canvas.height)
        gl!.uniform2f(U.canvas, canvas.width, canvas.height)
        gl!.uniform2f(U.size, w, h)
        gl!.uniform1f(U.stageY, stageY)
        gl!.uniform1f(U.crowdY, crowdTop(stageY))
        gl!.uniform1f(U.narrow, narrow ? 1 : 0)
        gl!.uniform1fv(U.bounds, bounds)
        gl!.uniform2f(U.arenaR, ...rowRadii(w, h, stageY, ARENA_DEPTH))
      },
      draw(f) {
        gl!.uniform1f(U.time, f.time)
        gl!.uniform1f(U.light, f.light)
        gl!.uniform1f(U.arena, f.arena)
        gl!.uniform1f(U.stands, f.stands)
        gl!.uniform1f(U.focus, f.focus)
        gl!.uniform1f(U.beat, f.beatPulse)
        gl!.clearColor(0, 0, 0, 0)
        gl!.clear(gl!.COLOR_BUFFER_BIT)
        gl!.drawArrays(gl!.TRIANGLES, 0, 3)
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
