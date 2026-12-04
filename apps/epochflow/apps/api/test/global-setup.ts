import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

/**
 * Recrée le schéma `e2e` puis y applique toutes les migrations (comme en production).
 * Fichier autonome : Jest le charge directement avec Node, sans transformation des imports.
 * L'URL du schéma est transmise aux tests par E2E_DATABASE_URL (lue dans support/test-env.ts).
 */
const E2E_SCHEMA = 'e2e';

export default function globalSetup(): void {
  loadEnv({ path: path.resolve(import.meta.dirname, '../../../.env'), quiet: true });
  const base = process.env.DATABASE_URL;
  if (!base) {
    throw new Error('DATABASE_URL absente : copiez .env.example en .env et lancez docker compose.');
  }
  const url = new URL(base);
  url.searchParams.set('schema', E2E_SCHEMA);
  process.env.E2E_DATABASE_URL = url.toString();

  // Le CLI Prisma (déjà présent) exécute le SQL : aucun pilote ni type supplémentaire requis.
  const prisma = (args: string[], databaseUrl: string, input?: string) =>
    execFileSync('pnpm', ['exec', 'prisma', ...args], {
      cwd: path.resolve(import.meta.dirname, '..'),
      env: { ...process.env, DATABASE_URL: databaseUrl },
      input,
      stdio: 'pipe',
    });
  prisma(['db', 'execute', '--stdin'], base, `DROP SCHEMA IF EXISTS "${E2E_SCHEMA}" CASCADE;`);
  prisma(['migrate', 'deploy'], url.toString());
}
