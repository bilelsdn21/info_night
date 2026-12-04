/**
 * URL du schéma PostgreSQL isolé `e2e`, préparé par test/global-setup.ts.
 * Les données de démonstration (`public`) ne sont jamais touchées par les tests.
 */
export function e2eDatabaseUrl(): string {
  const url = process.env.E2E_DATABASE_URL;
  if (!url) {
    throw new Error('E2E_DATABASE_URL absente : test/global-setup.ts ne s’est pas exécuté.');
  }
  return url;
}
