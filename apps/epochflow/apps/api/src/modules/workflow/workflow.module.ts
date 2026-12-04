import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { WorkflowService } from './workflow.service.js';

/** Application des transitions via packages/workflow (XState), avec écriture d'audit. */
@Module({
  imports: [AuditModule],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
