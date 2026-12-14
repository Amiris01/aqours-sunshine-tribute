import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { sharedPublic } from '../shared/vite/sharedPublic.js'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://<user>.github.io/aqours-sunshine-tribute/, so assets
  // must resolve under that subpath. Use '/' for a custom domain or a
  // <user>.github.io root repo.
  base: '/aqours-sunshine-tribute/',
  // Logos, banners, emblems and favicons shared with V2/V3 come from ../shared/public.
  plugins: [
    react(),
    // V1 shows its own PNG portraits and the PNG logo, not V2/V3's WebP versions.
    sharedPublic({ exclude: [/^assets\/members\/\d\d-[a-z]+\.webp$/, 'assets/logo/aqours-logo.webp'] }),
  ],
})
