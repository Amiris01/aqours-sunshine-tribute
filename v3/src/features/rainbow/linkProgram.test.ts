import { vi } from 'vitest'
import { linkProgram } from './linkProgram'

/** Just enough of a WebGL context to watch when the (blocking) status queries happen. */
function fakeGl({ parallel, links = true }: { parallel: boolean; links?: boolean }) {
  const state = { done: false }
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS: 3,
    getExtension: () => (parallel ? { COMPLETION_STATUS_KHR: 9 } : null),
    createShader: () => ({}), shaderSource: vi.fn(), compileShader: vi.fn(), deleteShader: vi.fn(),
    createProgram: () => ({}), attachShader: vi.fn(), linkProgram: vi.fn(), deleteProgram: vi.fn(),
    isContextLost: () => false,
    getProgramParameter: vi.fn((_p: unknown, q: number) => (q === 9 ? state.done : links)),
  }
  return { gl: gl as unknown as WebGLRenderingContext, spy: gl, state }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

it('never asks for the link result (which blocks) until the driver has finished', async () => {
  const { gl, spy, state } = fakeGl({ parallel: true })
  const done = vi.fn()
  void linkProgram(gl, 'v', 'f').then(done)
  await vi.advanceTimersByTimeAsync(200)
  expect(done).not.toHaveBeenCalled()
  expect(spy.getProgramParameter).not.toHaveBeenCalledWith(expect.anything(), gl.LINK_STATUS)
  state.done = true
  await vi.advanceTimersByTimeAsync(50)
  expect(done).toHaveBeenCalledWith(expect.any(Object))
})

it('reads the result straight away where parallel compiling is missing', async () => {
  await expect(linkProgram(fakeGl({ parallel: false }).gl, 'v', 'f')).resolves.toBeTruthy()
})

it('gives null when the program does not link', async () => {
  await expect(linkProgram(fakeGl({ parallel: false, links: false }).gl, 'v', 'f')).resolves.toBeNull()
})

it('stops waiting and frees the program when cancelled', async () => {
  const { gl, spy } = fakeGl({ parallel: true })
  const abort = new AbortController()
  const p = linkProgram(gl, 'v', 'f', abort.signal)
  abort.abort()
  await vi.advanceTimersByTimeAsync(50)
  await expect(p).resolves.toBeNull()
  expect(spy.deleteProgram).toHaveBeenCalled()
})
