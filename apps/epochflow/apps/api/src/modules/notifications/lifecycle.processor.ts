import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { LifecycleService, type LifecycleJobData } from './lifecycle.service.js';
import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';

/** Worker BullMQ : rappels, échéances et purges programmés (élément 4). */
@Processor(NOTIFICATIONS_QUEUE)
export class LifecycleProcessor extends WorkerHost {
  constructor(private readonly lifecycle: LifecycleService) {
    super();
  }

  async process(job: Job<LifecycleJobData>): Promise<void> {
    await this.lifecycle.run(job.name, job.data.dossierId);
  }
}
