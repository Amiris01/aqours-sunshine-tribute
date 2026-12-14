const POLL_MS = 16

/**
 * Compile and link a WebGL program without holding up the page. Asking a driver for the
 * result blocks until it has finished (100 ms and more on a slow machine), so where the
 * browser can compile in parallel we wait until it says it is done, and only then ask.
 * Null when it doesn't link, the context is lost, or `signal` is aborted meanwhile.
 */
export async function linkProgram(gl: WebGLRenderingContext, vert: string, frag: string, signal?: AbortSignal): Promise<WebGLProgram | null> {
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
  const prog = gl.createProgram()
  if (!prog) return null
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(prog, s)
    gl.deleteShader(s) // freed along with the program
  }
  gl.linkProgram(prog)
  if (parallel) {
    while (!signal?.aborted && !gl.isContextLost() && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) {
      await new Promise((r) => setTimeout(r, POLL_MS))
    }
  }
  if (signal?.aborted || gl.isContextLost() || !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}
