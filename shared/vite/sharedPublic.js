// Serve and ship shared/public alongside an app's own public/ folder.
//
// Vite has one publicDir per app. This plugin layers shared/public under it:
// - dev: a request under the app's base that is not in the app's public/ is
//   answered from shared/public;
// - build: every shared file is copied into the output, unless the app's own
//   public/ already put a file at that path (the app always wins).
// URLs are unchanged, so code keeps writing asset('assets/logo/…').
import { createReadStream, copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SHARED_PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../public')

const TYPES = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
}

function listFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) listFiles(path, out)
    else out.push(path)
  }
  return out
}

const isFile = (path) => existsSync(path) && statSync(path).isFile()

/**
 * @param {{ exclude?: (string | RegExp)[] }} [options] shared paths this app does not use
 *   (relative to public/, a string is a path prefix); they are neither served nor shipped.
 */
export function sharedPublic(options = {}) {
  const exclude = options.exclude ?? []
  const skipped = (rel) =>
    exclude.some((rule) => (typeof rule === 'string' ? rel.startsWith(rule) : rule.test(rel)))
  let config
  return {
    name: 'aqours-shared-public',
    configResolved(resolved) {
      config = resolved
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0])
        if (!url.startsWith(config.base)) return next()
        const rel = url.slice(config.base.length)
        if (!rel || rel.includes('..') || skipped(rel)) return next()
        if (config.publicDir && isFile(join(config.publicDir, rel))) return next()
        const file = join(SHARED_PUBLIC, rel)
        if (!isFile(file)) return next()
        res.setHeader('Content-Type', TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        createReadStream(file).pipe(res)
      })
    },
    closeBundle() {
      if (config.command !== 'build') return
      const outDir = resolve(config.root, config.build.outDir)
      for (const file of listFiles(SHARED_PUBLIC)) {
        const rel = relative(SHARED_PUBLIC, file).split(sep).join('/')
        const dest = join(outDir, rel)
        if (skipped(rel) || existsSync(dest)) continue
        mkdirSync(dirname(dest), { recursive: true })
        copyFileSync(file, dest)
      }
    },
  }
}

/** True when `rel` (a path relative to public/) exists in the app's public/ or in shared/public. */
export function publicFileExists(appRoot, rel) {
  return isFile(join(appRoot, 'public', rel)) || isFile(join(SHARED_PUBLIC, rel.split('/').join(sep)))
}
