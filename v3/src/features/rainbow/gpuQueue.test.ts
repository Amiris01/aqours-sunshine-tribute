import { gpuQueue } from './gpuQueue'

function fakeGl() {
  const done = new Set<object>()
  const made: object[] = []
  const gl = {
    SYNC_STATUS: 1, UNSIGNALED: 2, SIGNALED: 3, SYNC_GPU_COMMANDS_COMPLETE: 4,
    fenceSync: () => { const s = {}; made.push(s); return s },
    getSyncParameter: (s: object) => (done.has(s) ? 3 : 2),
    deleteSync: () => {}, flush: () => {}, isContextLost: () => false,
  }
  return { gl: gl as unknown as WebGL2RenderingContext, finish: (n: number) => made.slice(0, n).forEach((s) => done.add(s)) }
}

it('holds the next frame while the GPU has three to finish, and goes on once it has caught up', () => {
  const { gl, finish } = fakeGl()
  const q = gpuQueue(gl)
  for (let i = 0; i < 3; i++) {
    expect(q.behind()).toBe(false)
    q.drawn()
  }
  expect(q.behind()).toBe(true)
  finish(1)
  expect(q.behind()).toBe(false)
})

it('never waits without WebGL 2', () => {
  const q = gpuQueue({} as WebGLRenderingContext)
  for (let i = 0; i < 9; i++) q.drawn()
  expect(q.behind()).toBe(false)
})
