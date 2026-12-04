import { Injectable } from '@nestjs/common';
import type { Role } from '@epochflow/shared';
import type { DossierState, Prisma } from '../../generated/prisma/client.js';

export interface AuditRecord {
  dossierId: string;
  /** Utilisateur auteur ; null = le Système (jobs, relances). */
  actorId: string | null;
  actorRole: Role | null;
  event: string;
  fromState: DossierState;
  toState: DossierState;
  /** Motif de décision, le cas échéant. Jamais de donnée personnelle superflue. */
  reason?: string;
}

/**
 * Journal d'audit en ajout seul (qui, quoi, quand, état avant et après).
 * `record` s'utilise DANS la transaction du changement d'état : les deux réussissent ou échouent
 * ensemble, aucune transition ne peut exister sans sa ligne d'audit.
 */
@Injectable()
export class AuditService {
  async record(tx: Prisma.TransactionClient, entry: AuditRecord): Promise<void> {
    await tx.transitionAudit.create({
      data: {
        dossierId: entry.dossierId,
        actorType: entry.actorId ? 'USER' : 'SYSTEM',
        actorId: entry.actorId,
        actorRole: entry.actorRole,
        event: entry.event,
        fromState: entry.fromState,
        toState: entry.toState,
        metadata: entry.reason ? { reason: entry.reason } : undefined,
      },
    });
  }
}
