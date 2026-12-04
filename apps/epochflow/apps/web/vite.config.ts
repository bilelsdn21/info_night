import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

// Un seul .env à la racine du monorepo ; seules les variables VITE_* sont exposées au navigateur.
const envDir = path.resolve(import.meta.dirname, '../..');

// Codespaces sert la SPA sur https://<codespace>-5173.<domaine> : Vite doit accepter cet hôte.
const codespacesDomain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
const allowedHosts = codespacesDomain ? [`.${codespacesDomain}`] : undefined;

/**
 * Origine unique : le navigateur ne parle qu'au port 5173.
 *  - /api  -> API NestJS (http://localhost:API_PORT), préfixe /api retiré ;
 *  - /auth -> Keycloak (http://localhost:KEYCLOAK_PORT/auth, servi sous KC_HTTP_RELATIVE_PATH=/auth).
 * Les ports 3000 et 8080 restent privés dans Codespaces. Même relais en dev et en preview.
 */
function sameOriginProxy(mode: string): Record<string, ProxyOptions> {
  // Préfixe vide : lit aussi API_PORT et KEYCLOAK_PORT (jamais exposés au navigateur).
  const env = loadEnv(mode, envDir, '');
  const apiPort = env.API_PORT ?? '3000';
  const keycloakPort = env.KEYCLOAK_PORT ?? '8080';
  const webOrigin = (env.WEB_ORIGIN ?? 'http://localhost:5173').replace(/\/+$/, '');
  const ownHosts = new Set([new URL(webOrigin).hostname, 'localhost', '127.0.0.1']);
  let logged = false;
  return {
    '/api': {
      target: `http://localhost:${apiPort}`,
      rewrite: (p) => p.replace(/^\/api/, ''),
      xfwd: true,
    },
    '/auth': {
      target: `http://localhost:${keycloakPort}`,
      xfwd: true,
      // Le tunnel de ports Codespaces modifie l'en-tête Origin des requêtes POST (schéma ou port).
      // Keycloak refuse alors l'échange du code (403 « Invalid origin ») car l'origine ne figure
      // plus parmi les web origins du client. La page étant servie par WEB_ORIGIN, on rétablit
      // cette origine, uniquement si l'en-tête désigne déjà notre propre hôte.
      configure: (proxy) => {
        proxy.on('proxyReq', (proxyReq, req) => {
          const origin = req.headers.origin;
          if (!origin || origin === webOrigin) return;
          let host: string;
          try {
            host = new URL(origin).hostname;
          } catch {
            return;
          }
          if (!ownHosts.has(host)) return;
          proxyReq.setHeader('origin', webOrigin);
          if (!logged) {
            logged = true;
            console.info(`[relais /auth] Origin « ${origin} » rétablie en « ${webOrigin} ».`);
          }
        });
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const proxy = sameOriginProxy(mode);
  return {
    base: '/c/epochflow/',
    plugins: [react(), tailwindcss()],
    envDir,
    resolve: {
      alias: { '@epochflow/shared': path.resolve(import.meta.dirname, '../../packages/shared/src/index.ts'), '@epochflow/workflow': path.resolve(import.meta.dirname, '../../packages/workflow/src/index.ts'), '@': path.resolve(import.meta.dirname, './src') },
    },
    server: { port: 5173, strictPort: true, allowedHosts, proxy },
    preview: { port: 4173, strictPort: true, allowedHosts, proxy },
  };
});
