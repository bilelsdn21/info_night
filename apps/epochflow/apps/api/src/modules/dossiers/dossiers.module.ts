import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { WorkflowModule } from '../workflow/workflow.module.js';
import { DossiersController } from './dossiers.controller.js';
import { DossiersService } from './dossiers.service.js';

/** Dossiers du cycle de vie : demande d'arrivée, consultation, transitions. */
@Module({
  imports: [AuditModule, WorkflowModule, NotificationsModule],
  controllers: [DossiersController],
  providers: [DossiersService],
})
export class DossiersModule {}
