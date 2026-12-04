import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from '@jest/globals';

/**
 * Non-régression de la configuration Keycloak (élément 1).
 * Symptôme d'origine : avec KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true, la découverte OIDC publiait
 * token_endpoint et jwks_uri en http://localhost:5173 (hôte relayé) ; le navigateur du Codespace
 * échouait sur l'échange du code (« Failed to fetch ») après une connexion pourtant réussie.
 */
const repoRoot = path.resolve(import.meta.dirname, '../../..');
const compose = readFileSync(path.join(repoRoot, 'docker-compose.yml'), 'utf8');
const realm = JSON.parse(
  readFileSync(path.join(repoRoot, 'infra/keycloak/realm-export.json'), 'utf8'),
) as {
  clients: {
    clientId: string;
    protocolMappers?: { protocolMapper: string; config: Record<string, string> }[];
  }[];
};

/** Lignes actives (hors commentaires) de docker-compose.yml. */
const activeLines = compose
  .split('\n')
  .map((line) => line.replace(/#.*$/, '').trim())
  .filter(Boolean);

describe('Keycloak : URLs publiées et audience', () => {
  it("n'active pas le backchannel dynamique (endpoints publiés sur l'URL publique)", () => {
    expect(activeLines.some((line) => line.startsWith('KC_HOSTNAME_BACKCHANNEL_DYNAMIC'))).toBe(
      false,
    );
    expect(activeLines).toContain(
      'KC_HOSTNAME: ${KEYCLOAK_PUBLIC_URL:-http://localhost:5173/auth}',
    );
    expect(activeLines).toContain('KC_HTTP_RELATIVE_PATH: /auth');
  });

  it("le client SPA place l'API dans l'audience du jeton d'accès", () => {
    const web = realm.clients.find((client) => client.clientId === 'epochflow-web');
    const audience = web?.protocolMappers?.find((m) => m.protocolMapper === 'oidc-audience-mapper');
    expect(audience?.config['included.client.audience']).toBe('epochflow-api');
    expect(audience?.config['access.token.claim']).toBe('true');
  });

  it("le relais Vite /auth rétablit l'origine publique (tunnel Codespaces, 403 « Invalid origin »)", () => {
    const vite = readFileSync(path.join(repoRoot, 'apps/web/vite.config.ts'), 'utf8');
    expect(vite).toMatch(/proxy\.on\('proxyReq'/);
    expect(vite).toMatch(/proxyReq\.setHeader\('origin', webOrigin\)/);
    // Seules les origines désignant notre propre hôte sont rétablies.
    expect(vite).toMatch(/if \(!ownHosts\.has\(host\)\) return;/);
  });
});
