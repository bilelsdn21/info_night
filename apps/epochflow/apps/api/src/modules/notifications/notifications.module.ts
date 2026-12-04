import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import type { AppEnv } from '../../config/env.js';
import { AuditModule } from '../audit/audit.module.js';
import { WorkflowModule } from '../workflow/workflow.module.js';
import { LifecycleProcessor } from './lifecycle.processor.js';
import { LifecycleService } from './lifecycle.service.js';
import { MAIL_TRANSPORT, MailService } from './mail.service.js';
import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';

/**
 * Notifications et jobs temporisés : e-mails (Nodemailer, Mailpit en développement, rien n'est
 * réellement envoyé), rappels, échéances et purges (BullMQ).
 */
@Module({
  imports: [BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }), AuditModule, WorkflowModule],
  providers: [
    {
      provide: MAIL_TRANSPORT,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppEnv, true>) =>
        createTransport({
          host: config.get('SMTP_HOST', { infer: true }),
          port: config.get('SMTP_PORT', { infer: true }),
          secure: false,
        }),
    },
    MailService,
    LifecycleService,
    LifecycleProcessor,
  ],
  exports: [BullModule, LifecycleService],
})
export class NotificationsModule {}
