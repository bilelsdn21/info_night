import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import type { AppEnv } from '../config/env.js';

/**
 * Schéma PostgreSQL lu dans l'URL (`?schema=...`, `public` par défaut), appliqué aux requêtes
 * générées ET au search_path (requêtes SQL brutes : verrous, séquence). Les tests d'API utilisent
 * ainsi un schéma isolé (`e2e`) sans toucher aux données de démonstration.
 */
type PoolConfig = Exclude<ConstructorParameters<typeof PrismaPg>[0], string>;

export function pgConfig(databaseUrl: string): { pool: PoolConfig; schema: string } {
  const schema = new URL(databaseUrl).searchParams.get('schema') ?? 'public';
  if (!/^[a-z_][a-z0-9_]*$/i.test(schema)) {
    throw new Error(`Nom de schéma PostgreSQL invalide : ${schema}`);
  }
  return { pool: { connectionString: databaseUrl, options: `-c search_path=${schema}` }, schema };
}

/** Client Prisma 7 (adaptateur pg) partagé par toute l'API. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService<AppEnv, true>) {
    const { pool, schema } = pgConfig(config.get('DATABASE_URL', { infer: true }));
    super({ adapter: new PrismaPg(pool, { schema }) });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch (error) {
      // On ne bloque pas le démarrage : /health signalera la base comme indisponible.
      this.logger.error(`Connexion PostgreSQL impossible : ${String(error)}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
