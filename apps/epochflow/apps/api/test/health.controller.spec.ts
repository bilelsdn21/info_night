import { describe, expect, it } from '@jest/globals';
import { ServiceUnavailableException } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { HealthController } from '../src/modules/health/health.controller.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

/** Tests unitaires sans infrastructure : PostgreSQL et Redis sont simulés. */
function buildController(options: { dbUp: boolean; redisUp: boolean }): HealthController {
  const prisma = {
    $queryRaw: () =>
      options.dbUp ? Promise.resolve([{ '?column?': 1 }]) : Promise.reject(new Error('db down')),
  } as unknown as PrismaService;
  const queue = {
    getBackend: () => ({
      client: Promise.resolve({
        info: () =>
          options.redisUp
            ? Promise.resolve('redis_version:8')
            : Promise.reject(new Error('redis down')),
      }),
    }),
  } as unknown as Queue;
  return new HealthController(prisma, queue);
}

describe('HealthController', () => {
  it('répond ok quand PostgreSQL et Redis sont joignables', async () => {
    const report = await buildController({ dbUp: true, redisUp: true }).check();
    expect(report.status).toBe('ok');
    expect(report.checks).toEqual({ database: 'up', redis: 'up' });
    expect(new Date(report.timestamp).toISOString()).toBe(report.timestamp);
  });

  it('lève une 503 détaillée quand une dépendance est indisponible', async () => {
    const controller = buildController({ dbUp: true, redisUp: false });
    await expect(controller.check()).rejects.toBeInstanceOf(ServiceUnavailableException);
    await controller.check().catch((error: ServiceUnavailableException) => {
      expect(error.getStatus()).toBe(503);
      expect(error.getResponse()).toMatchObject({ checks: { database: 'up', redis: 'down' } });
    });
  });
});
