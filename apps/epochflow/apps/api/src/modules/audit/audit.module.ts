import { Module } from '@nestjs/common';
import { AuditService } from './audit.service.js';

/** Journal d'audit en ajout seul (qui, quoi, quand, état avant/après). */
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
