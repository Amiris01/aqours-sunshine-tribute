import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { sharedPublic } from '../shared/vite/sharedPublic.js'

// Code and assets shared by V2 and V3 live in ../shared (see shared/README.md).
const shared = fileURLToPath(new URL('../shared', import.meta.url))

// V3 is served beside V1/V2 at https://amiris01.github.io/aqours-sunshine-tribute/v3/
export default defineConfig({
  base: '/aqours-sunshine-tribute/v3/',
  plugins: [
    react(),
    tailwindcss(),
    // V3 draws signatures from its own sign/ink/, not the glowing originals V1/V2 use.
    sharedPublic({ exclude: ['assets/sign/0'] }),
  ],
  resolve: { alias: { '@shared': `${shared}/src` } },
  // Let the dev server read ../shared (outside this app's root).
  server: { fs: { allow: ['.', shared] } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // The shared modules' tests run here, once (V3 is the app in active development).
    include: ['src/**/*.test.{ts,tsx}', '../shared/src/**/*.test.ts'],
    css: false,
    // Above the 5 s findBy/waitFor timeout in setup.ts, so a slow lazy load under
    // full-suite load waits instead of being cut off by the 5 s default.
    testTimeout: 15000,
  },
})
