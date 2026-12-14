import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Points, Quaternion, Scene, ShaderMaterial, Vector2, Vector3, Vector4, type DataTexture, type IUniform } from 'three'
import { ARENA_DEPTH, arenaLights, BAND_COLOURS, BAND_SLUGS, crowdTop, rowRadii, sectorBounds, STAGE_FOOT, type ArenaLight } from './arena'
import { stagePlan } from './stagePlan'
import type { HallFrame } from './hallFrame'
import { BACK, BEAM_FRAG, BEAM_VERT, FAN_FRAG, FAN_VERT, FASCIA_FRAG, FRONT, RIG, ROOM_FRAG, ROOM_VERT, SCREEN_FRAG, SOLID_VERT, STEEL_FRAG, T } from './hallShaders'

// The dome, in the page's three.js canvas: roof and far stands, the rig and its beams, the big
// screen with its light on the glossy floor, and the people holding the penlights (the penlights
// themselves stay in ArenaCanvas, over this). The viewer sits in the stands, eyes a little above
// the deck. Everything is placed from shares of the hall's box, so it fits the nine, who are
// images on the page.

const BARS = 260
const LAMPS = 12

const lin = (hex: string) => {
  const c = new Color(hex)
  return new Vector3(c.r, c.g, c.b)
}

export interface Hall {
  scene: Scene
  camera: PerspectiveCamera
  /** What the scene is made of, for getting the GPU ready a piece at a time. */
  parts: { visible: boolean }[]
  resize(w: number, h: number, dpr: number, frame: HallFrame): void
  set(frame: HallFrame): void
  dispose(): void
}

export function createHall(noise: DataTexture): Hall {
  const u = {
    uNoise: { value: noise }, uColours: { value: BAND_COLOURS.map(lin) }, uSector: { value: Array.from({ length: 8 }, () => new Vector2()) },
    uTime: { value: 0 }, uLight: { value: 0 }, uArena: { value: 0 }, uStands: { value: 0 }, uFocus: { value: -1 },
    uBeatPulse: { value: 0 }, uSwing: { value: 0 }, uBeat: { value: 0 }, uPulse: { value: 0 }, uAspect: { value: 1 }, uEyeLine: { value: 0.34 },
    uFloor: { value: 0.75 }, uCrowdY: { value: 0.48 }, uSize: { value: new Vector2(1, 1) }, uArenaR: { value: new Vector2(1, 1) },
    uScreen: { value: new Vector4(1, 0, 1, 1) }, uPx: { value: 1 },
    uPlaces: { value: new Array<number>(9).fill(0) }, uPlaceW: { value: 1 / 9 },
  } satisfies Record<string, IUniform>
  const mat = (vertexShader: string, fragmentShader: string, more: object = {}) =>
    new ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, ...more })

  const scene = new Scene()
  const camera = new PerspectiveCamera((2 * Math.atan(T) * 180) / Math.PI, 1, 0.5, 80)
  const room = new Mesh(new PlaneGeometry(2, 2), mat(ROOM_VERT, ROOM_FRAG))
  const screen = new Mesh(new PlaneGeometry(1, 1), mat(SOLID_VERT, SCREEN_FRAG))
  const fascia = new Mesh(new PlaneGeometry(1, 1), mat(SOLID_VERT, FASCIA_FRAG))
  const rig = new InstancedMesh(new BoxGeometry(1, 1, 1), mat(SOLID_VERT, STEEL_FRAG, { depthTest: true, depthWrite: true }), BARS)

  const strip = new PlaneGeometry(2, 1, 1, 12).translate(0, 0.5, 0)
  const beamGeo = new InstancedBufferGeometry()
  beamGeo.setAttribute('position', strip.getAttribute('position'))
  beamGeo.setIndex(strip.getIndex())
  const from = new InstancedBufferAttribute(new Float32Array(LAMPS * 3), 3)
  const beam = new InstancedBufferAttribute(new Float32Array(LAMPS * 2), 2)
  beamGeo.setAttribute('aFrom', from)
  beamGeo.setAttribute('aBeam', beam)
  const beams = new Mesh(beamGeo, mat(BEAM_VERT, BEAM_FRAG, { blending: AdditiveBlending, side: DoubleSide }))

  const fans = new Points(new BufferGeometry(), mat(FAN_VERT, FAN_FRAG))
  // Back to front; the beams pass over the heads of the crowd.
  const parts = [room, screen, rig, fascia, fans, beams]
  parts.forEach((o, i) => {
    o.frustumCulled = false
    o.renderOrder = i
    scene.add(o)
  })

  /** Far rows first, so each row stands in front of the one behind it. */
  const people = (lights: ArenaLight[]) => {
    const fan = new Float32Array(lights.length * 4)
    const who = new Float32Array(lights.length * 3)
    const rows = [...lights].sort((p, q) => p.y - q.y)
    rows.forEach((l, i) => {
      fan.set([l.x, l.y, l.size, l.phase], i * 4)
      who.set([l.band, l.depth, l.phase % 1 < 0.5 ? -1 : 1], i * 3)
    })
    fans.geometry.dispose()
    fans.geometry = new BufferGeometry()
    fans.geometry.setAttribute('position', new BufferAttribute(new Float32Array(lights.length * 3), 3))
    fans.geometry.setAttribute('aFan', new BufferAttribute(fan, 4))
    fans.geometry.setAttribute('aWho', new BufferAttribute(who, 3))
  }

  /** Place everything for this shape of hall. */
  const build = (w: number, h: number, f: HallFrame) => {
    const aspect = w / h
    const eye = f.stageY - 0.06
    u.uAspect.value = aspect
    u.uEyeLine.value = eye
    u.uCrowdY.value = crowdTop(f.stageY)
    u.uSize.value.set(w, h)
    // Looking level, with the picture shifted so eye level lies where the layout needs it.
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = 2 * eye - 1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const at = (share: number, z: number) => (eye - share) * 2 * T * z // a height on the picture, at a depth
    const wide = (share: number, z: number) => share * 2 * T * aspect * z
    u.uFloor.value = -at(f.stageY + STAGE_FOOT, FRONT)

    const sw = wide(f.narrow ? 0.47 : 0.3, BACK), top = at(0.075, BACK), bottom = at(f.stageY + 0.012, BACK) // down behind the stage's edge
    u.uScreen.value.set(sw, bottom, top, 1)
    screen.scale.set(2 * sw, top - bottom, 1)
    screen.position.set(0, (top + bottom) / 2, -BACK)
    const plan = stagePlan(f.narrow)
    u.uPlaces.value = plan.places.map((p) => BAND_SLUGS.indexOf(p.slug))
    u.uPlaceW.value = plan.step / (2 * plan.half)
    const fw = wide(plan.half, FRONT), ft = at(f.stageY + 0.004, FRONT)
    fascia.scale.set(2 * fw, ft + u.uFloor.value, 1)
    fascia.position.set(0, (ft - u.uFloor.value) / 2, -FRONT)

    // The rig: a lattice girder in a shallow arc over the stage, and the lamps under it.
    const half = wide(f.narrow ? 0.47 : 0.49, RIG)
    const y0 = at(0.052, RIG)
    const sag = Math.abs(at(0.045, RIG) - at(0.1, RIG)) * (f.narrow ? 0.4 : 0.75)
    const arc = (t: number) => y0 - sag * t * t
    const m = new Matrix4(), q = new Quaternion(), dir = new Vector3(), a = new Vector3(), b = new Vector3(), along = new Vector3(1, 0, 0)
    let n = 0
    const bar = (thick: number) => {
      if (n >= BARS) return
      dir.copy(b).sub(a)
      const len = dir.length()
      q.setFromUnitVectors(along, dir.normalize())
      rig.setMatrixAt(n++, m.compose(a.clone().add(b).multiplyScalar(0.5), q, new Vector3(len, thick, thick)))
    }
    const bays = f.narrow ? 18 : 30
    const depth = 0.15
    const node = (v: Vector3, i: number, corner: number) => {
      const t = (i / bays) * 2 - 1
      return v.set(t * half, arc(t) + (corner & 1 ? depth : 0), -RIG - (corner & 2 ? depth : 0))
    }
    for (let i = 0; i < bays; i++) {
      for (let c = 0; c < 4; c++) { node(a, i, c); node(b, i + 1, c); bar(0.024) }
      node(a, i, i % 2 ? 1 : 0); node(b, i + 1, i % 2 ? 0 : 1); bar(0.014)
      node(a, i, 0); node(b, i, 1); bar(0.014)
    }
    const lamps = f.narrow ? 7 : LAMPS
    for (let i = 0; i < lamps; i++) {
      const t = ((i + 0.5) / lamps) * 2 - 1
      const x = t * half * 0.94, y = arc(t * 0.94) - 0.13
      from.setXYZ(i, x, y, -RIG)
      beam.setXY(i, i * 1.37, t)
      a.set(x, y - 0.07, -RIG + 0.02)
      b.set(x, y + 0.1, -RIG + 0.02)
      bar(0.1)
    }
    beamGeo.instanceCount = lamps
    rig.count = n
    rig.instanceMatrix.needsUpdate = from.needsUpdate = beam.needsUpdate = true

    const lights = arenaLights(w, h, f.stageY)
    const edges = [4, ...sectorBounds(lights, w, h, f.stageY), -4]
    u.uSector.value.forEach((v, i) => v.set(edges[i + 1]!, edges[i]!))
    u.uArenaR.value.set(...rowRadii(w, h, f.stageY, ARENA_DEPTH)) // where the arena floor ends and the stands begin
    people(lights)
  }

  let built = ''
  return {
    scene,
    camera,
    parts,
    resize(w, h, dpr, f) {
      u.uPx.value = dpr
      const key = `${w}x${h}:${f.stageY}:${f.narrow}`
      if (key === built) return
      built = key
      build(w, h, f)
    },
    set(f) {
      u.uTime.value = f.time % 3600
      u.uLight.value = f.light
      u.uArena.value = f.arena
      u.uStands.value = f.stands
      u.uFocus.value = f.focus
      u.uBeatPulse.value = f.beatPulse
      u.uSwing.value = f.swing
      u.uBeat.value = f.beat
      u.uPulse.value = f.pulse
    },
    dispose() {
      for (const o of parts) {
        o.geometry.dispose()
        ;(o.material as ShaderMaterial).dispose()
      }
      strip.dispose()
    },
  }
}
