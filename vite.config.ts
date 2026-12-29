import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
  // Single stylesheet, inlined into the HTML by scripts/prerender.mjs.
  build: {
    cssCodeSplit: false,
    // Photos stay files: inlined, they would travel in both the HTML and the script.
    assetsInlineLimit: (file) => (file.endsWith('.svg') ? undefined : false),
  },
  // The prerender bundle runs once in Node, so it carries its own dependencies.
  ssr: { noExternal: true },
})
