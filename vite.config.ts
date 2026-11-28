import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/rasika/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Rasika — Carnatic Music',
        short_name: 'Rasika',
        description: 'Explore and listen to Carnatic music: artists, ragas, composers, talas and a guided listening journey.',
        theme_color: '#0f0c1f',
        background_color: '#0f0c1f',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/rasika/',
        start_url: '/rasika/',
        categories: ['music', 'education'],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/fraunces-vietnamese*', '**/inter-cyrillic*', '**/inter-greek*', '**/inter-vietnamese*'],
        navigateFallback: '/rasika/index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/i\.ytimg\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'yt-thumbs',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: { outDir: 'site', chunkSizeWarningLimit: 900 },
  server: { host: true },
})
