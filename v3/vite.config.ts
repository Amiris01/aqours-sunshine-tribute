import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// V3 is served beside V1/V2 at https://amiris01.github.io/aqours-sunshine-tribute/v3/
export default defineConfig({
  base: '/aqours-sunshine-tribute/v3/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Above the 5 s findBy/waitFor timeout in setup.ts, so a slow lazy load under
    // full-suite load waits instead of being cut off by the 5 s default.
    testTimeout: 15000,
  },
})
