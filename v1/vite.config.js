import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://<user>.github.io/aqours-sunshine-tribute/, so assets
  // must resolve under that subpath. Use '/' for a custom domain or a
  // <user>.github.io root repo.
  base: '/aqours-sunshine-tribute/',
  plugins: [react()],
})
