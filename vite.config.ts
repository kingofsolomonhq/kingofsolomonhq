import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

const here = import.meta.dirname

// Dua halaman terpisah: landing (index.html) dan dashboard (app.html).
// Hasil build = file statis murni, siap di-upload ke shared hosting.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        landing: resolve(here,'index.html'),
        app: resolve(here,'app.html'),
        tasks: resolve(here,'tasks.html'),
        docs: resolve(here,'docs.html'),
      },
    },
  },
  server: { port: 9090, host: true },
  preview: { port: 9090 },
})
