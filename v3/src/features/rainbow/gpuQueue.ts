/** Frames the GPU may still be working on before the next one waits. */
const MAX_WAITING = 3

/**
 * Keeps a canvas from drawing faster than the GPU finishes. The browser only paces a canvas it is
 * showing: with a thin strip of it on screen, frames pile up unseen, and scrolling on then froze
 * the page for up to two seconds while the GPU caught up. Needs WebGL 2; without it, never waits.
 */
export function gpuQueue(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  if (!('fenceSync' in gl)) return { behind: () => false, drawn: () => {} }
  let waiting: WebGLSync[] = []
  return {
    /** True while the GPU still has enough to do. */
    behind(): boolean {
      waiting = waiting.filter((s) => {
        if (!gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.UNSIGNALED) return true
        gl.deleteSync(s)
        return false
      })
      return waiting.length >= MAX_WAITING
    },
    /** Call after each frame. */
    drawn() {
      const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (s) waiting.push(s)
      gl.flush()
    },
  }
}
