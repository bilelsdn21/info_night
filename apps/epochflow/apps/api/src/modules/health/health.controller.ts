import { InjectQueue } from '@nestjs/bullmq';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Public } from '../auth/decorators.js';
import { NOTIFICATIONS_QUEUE } from '../notifications/notifications.constants.js';

type CheckStatus = 'up' | 'down';

export interface HealthReport {
  status: 'ok' | 'error';
  checks: { database: CheckStatus; redis: CheckStatus };
  /** Horodatage UTC (ISO 8601). */
  timestamp: string;
}

const CHECK_TIMEOUT_MS = 2000;

async function probe(check: () => Promise<unknown>): Promise<CheckStatus> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), CHECK_TIMEOUT_MS);
  });
  try {
    await Promise.race([check(), timeout]);
    return 'up';
  } catch {
    return 'down';
  } finally {
    clearTimeout(timer);
  }
}

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
  ) {}

  /** 200 si PostgreSQL et Redis (via la connexion BullMQ) répondent, 503 sinon. */
  @Get()
  async check(): Promise<HealthReport> {
    const [database, redis] = await Promise.all([
      probe(() => this.prisma.$queryRaw`SELECT 1`),
      // BullMQ 6 : le client Redis brut est exposé par le backend (aller-retour réel via INFO).
      probe(async () => (await this.queue.getBackend().client).info()),
    ]);
    const report: HealthReport = {
      status: database === 'up' && redis === 'up' ? 'ok' : 'error',
      checks: { database, redis },
      timestamp: new Date().toISOString(),
    };
    if (report.status === 'error') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
