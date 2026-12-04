import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

// Un seul fichier .env, à la racine du monorepo (partagé avec docker compose).
loadEnv({ path: path.resolve(import.meta.dirname, '../../.env'), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // `prisma generate` n'ouvre pas de connexion : la variable n'est exigée que pour migrate/seed.
    url: process.env.DATABASE_URL ?? '',
  },
});
