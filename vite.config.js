import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import { seo } from './vite-plugins/seo.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    // SEO: etiquetas por página, robots.txt, sitemap.xml y llms.txt
    seo(),
  ],
  server: {
    // El asistente corre en server/index.js; en desarrollo Vite le pasa /api/*
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
})
