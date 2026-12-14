import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { sharedPublic } from '../shared/vite/sharedPublic.js'

// Code and assets shared by V2 and V3 live in ../shared (see shared/README.md).
const shared = fileURLToPath(new URL('../shared', import.meta.url))

// V2 is served beside V1 at https://amiris01.github.io/aqours-sunshine-tribute/v2/
export default defineConfig({
  base: '/aqours-sunshine-tribute/v2/',
  plugins: [react(), tailwindcss(), sharedPublic()],
  resolve: { alias: { '@shared': `${shared}/src` } },
  // Let the dev server read ../shared (outside this app's root).
  server: { fs: { allow: ['.', shared] } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
