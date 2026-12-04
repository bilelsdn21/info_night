import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const base = process.env.BASE || "/";

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      manifest: {
        name: "DESERT GUARD 2040",
        short_name: "Desert Guard",
        lang: "fr",
        theme_color: "#07101f",
        background_color: "#07101f",
        display: "standalone",
        icons: []
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,jpg,png,svg}"],
        globIgnores: ["**/intro.*"],
        navigateFallback: base + "index.html",
        navigateFallbackDenylist: [/^\/api\//],
        // Take control of the page on first visit, so the app works offline without a reload.
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // Map tiles: cache-first so previously viewed / prepared areas work offline.
            urlPattern: ({ url }) => /tile|\/\d+\/\d+\/\d+\.(png|jpg|webp)$/.test(url.href),
            handler: "CacheFirst",
            options: {
              cacheName: "dg-tiles",
              expiration: { maxEntries: 5000, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith("/resources"),
            handler: "NetworkFirst",
            options: { cacheName: "dg-api-resources", networkTimeoutSeconds: 4 }
          }
        ]
      }
    })
  ],
  server: { proxy: { "/api": "http://localhost:8787" } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node"
  }
} as any);
