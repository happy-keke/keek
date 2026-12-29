import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Relative base works for any GitHub Pages repository name.
export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
})
