// Detail made once and looked up, instead of worked out for every pixel of every frame: a tiling
// noise (for cloud) with the slopes of small waves beside it, and the face of the moon.
// Small shaders also matter to the driver: the first version froze built-in graphics for 0.8 s
// the moment it came on screen.

export const NOISE = 256
export const MOON = 384

function lattice(seed: number) {
  return (x: number, y: number) => {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695040) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
}
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** Value noise over a size × size tile, `cells` across, adding `amp` of itself to `out`. */
function addNoise(out: Float32Array, size: number, cells: number, amp: number, seed: number) {
  const at = lattice(seed)
  const step = cells / size
  for (let y = 0; y < size; y++) {
    const fy = y * step, j = Math.floor(fy), v = ease(fy - j), j1 = (j + 1) % cells
    for (let x = 0; x < size; x++) {
      const fx = x * step, i = Math.floor(fx), u = ease(fx - i), i1 = (i + 1) % cells
      const a = at(i, j), b = at(i1, j), c = at(i, j1), d = at(i1, j1)
      out[y * size + x]! += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v)
    }
  }
}

/** RGBA tile: R layered noise (0..1), G and B the slopes of small waves around 0.5 (their spread is 1/8 of the range). */
export function noiseTile(): Uint8Array {
  const n = NOISE, cloud = new Float32Array(n * n), water = new Float32Array(n * n)
  ;[8, 16, 32, 64, 128].forEach((c, i) => addNoise(cloud, n, c, 0.5 ** (i + 1), i + 1))
  // Each finer layer is as steep as the last, so there is glitter at every distance.
  ;[8, 16, 32, 64].forEach((c, i) => addNoise(water, n, c, 8 / c, i + 11))
  const sx = new Float32Array(n * n), sy = new Float32Array(n * n)
  let sum = 0
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x
    sx[i] = water[y * n + ((x + 1) % n)]! - water[y * n + ((x + n - 1) % n)]!
    sy[i] = water[((y + 1) % n) * n + x]! - water[((y + n - 1) % n) * n + x]!
    sum += sx[i]! ** 2 + sy[i]! ** 2
  }
  const k = 32 / Math.sqrt(sum / (2 * n * n))
  const out = new Uint8Array(n * n * 4)
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  for (let i = 0; i < n * n; i++) out.set([byte(cloud[i]! * 255), byte(128 + sx[i]! * k), byte(128 + sy[i]! * k), 255], i * 4)
  return out
}

// The seas of the near side, where they are: centre, radii, weight (disc from -1 to 1, north up).
const SEAS = [
  [-0.3, 0.44, 0.42, 0.34, 1], // Imbrium
  [0.26, 0.4, 0.27, 0.25, 1], // Serenitatis
  [0.42, 0.13, 0.34, 0.25, 1], // Tranquillitatis
  [0.77, 0.29, 0.13, 0.14, 0.9], // Crisium
  [-0.62, 0.12, 0.34, 0.5, 1], // Procellarum
  [-0.24, -0.3, 0.38, 0.25, 1], // Nubium
  [-0.52, -0.38, 0.19, 0.18, 0.9], // Humorum
  [0.66, -0.1, 0.2, 0.25, 0.9], // Fecunditatis
  [0.42, -0.26, 0.17, 0.16, 0.8], // Nectaris
] as const

/** The moon's brightness over her disc, as an RGBA tile (grey). */
export function moonTile(noise: Uint8Array): Uint8Array {
  const look = (x: number, y: number) => {
    const w = (v: number) => ((v % NOISE) + NOISE) % NOISE
    const fx = w((x * NOISE) / 8), fy = w((y * NOISE) / 8)
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j
    const at = (a: number, b: number) => noise[((b % NOISE) * NOISE + (a % NOISE)) * 4]! / 255
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const out = new Uint8Array(MOON * MOON * 4)
  for (let j = 0; j < MOON; j++) for (let i = 0; i < MOON; i++) {
    const x = ((i + 0.5) / MOON) * 2 - 1, y = ((j + 0.5) / MOON) * 2 - 1, r2 = x * x + y * y
    const wx = x + 0.09 * (look(x * 4, y * 4) - 0.5), wy = y + 0.09 * (look(x * 4 + 3.3, y * 4 + 5.1) - 0.5)
    let m = 0
    for (const [cx, cy, rx, ry, k] of SEAS) m += k * Math.exp(-1.5 * (((wx - cx) / rx) ** 2 + ((wy - cy) / ry) ** 2))
    m = smooth(0.3, 0.95, m + 0.55 * (look(x * 5 + 1.7, y * 5) - 0.5))
    // Tycho, in the south, with its bright rays.
    const tx = x + 0.13, ty = y + 0.69, d = Math.hypot(tx, ty)
    const ray = smooth(0.35, 0.8, look(Math.atan2(ty, tx) * 2.6 + 4, d * 0.8 + 4)) * Math.exp(-d * 1.9) * smooth(0.02, 0.1, d) + 0.9 * Math.exp(-d * d * 500)
    const edge = 0.7 + 0.3 * Math.max(0, 1 - Math.min(1, r2)) ** 0.25
    const v = Math.max(0, Math.min(255, 255 * (0.93 - 0.41 * m + 0.2 * (look(x * 11, y * 11) - 0.5) + 0.13 * ray) * edge))
    out.set([v, v, v, 255], (j * MOON + i) * 4)
  }
  return out
}
