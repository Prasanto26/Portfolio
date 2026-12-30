import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` -> normal multi-file build in dist/
// `npm run build:single` -> one self-contained HTML file in dist-single/
export default defineConfig(({ mode }) => ({
  base: './',
  assetsInclude: ["**/*.glb", "**/*.hdr"],
  plugins: [react(), mode === "single" && viteSingleFile()],
  build: mode === 'single'
    ? { outDir: 'dist-single', copyPublicDir: false }
    : { outDir: 'dist', chunkSizeWarningLimit: 800 },
}))
