import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], locale: 'fr-FR' } }],
  webServer: {
    // Build de production servi par `vite preview` : on teste ce qui sera livré.
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Autorité OIDC du build de test : même origine que la SPA servie, jamais jointe
    // (les tests simulent la session et interceptent /auth et /api, voir e2e/support/fake-api.ts).
    // Les variables du processus priment sur le fichier .env racine (URL du Codespace).
    env: {
      VITE_KEYCLOAK_URL: `http://localhost:${PORT}/auth`,
      VITE_API_URL: '/api',
      VITE_OIDC_AUTHORITY: '',
      // Suivi en temps réel : actualisation rapide pour des tests courts.
      VITE_POLL_INTERVAL_MS: '500',
    },
  },
});
