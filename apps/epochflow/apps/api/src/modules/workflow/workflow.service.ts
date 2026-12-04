import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EVENT_ACTORS,
  REASON_ALLOWED_EVENTS,
  REASON_MAX_LENGTH,
  REASON_MIN_LENGTH,
  REASON_REQUIRED_EVENTS,
  SEPARATION_OF_DUTIES_EVENTS,
  SYSTEM_ACTOR,
  canRolesTrigger,
  type DossierEvent,
  type DossierState,
  type Role,
  type ValidationCode,
  type ValidationErrorBody,
} from '@epochflow/shared';
import { ForbiddenTransitionError, nextState } from '@epochflow/workflow';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';

export interface TransitionCommand {
  dossierId: string;
  event: DossierEvent;
  /** Utilisateur, ou 'SYSTEM' pour les jobs (relances, échéances). */
  actor: AuthenticatedUser | 'SYSTEM';
  reason?: string;
  /**
   * Valide et prépare les données écrites avec le changement d'état (même transaction).
   * Appelée APRÈS les contrôles de rôle, d'état et de séparation : 403 et 409 priment sur 400.
   */
  prepare?: (tx: Prisma.TransactionClient) => Promise<Prisma.DossierUpdateInput>;
}

/** Valide le motif selon l'événement ; renvoie le motif nettoyé ou lève une 400 par champ. */
export function validateReason(event: DossierEvent, raw: unknown): string | undefined {
  const reason = typeof raw === 'string' ? raw.trim() : undefined;
  let code: ValidationCode | undefined;
  if (raw !== undefined && raw !== null && typeof raw !== 'string') {
    code = 'invalid';
  } else if (!reason) {
    code = REASON_REQUIRED_EVENTS.includes(event) ? 'required' : undefined;
  } else if (!REASON_ALLOWED_EVENTS.includes(event)) {
    code = 'notAllowed';
  } else if (reason.length < REASON_MIN_LENGTH) {
    code = 'tooShort';
  } else if (reason.length > REASON_MAX_LENGTH) {
    code = 'tooLong';
  }
  if (code) {
    const body: ValidationErrorBody = {
      statusCode: 400,
      message: 'Le motif est invalide.',
      errors: { reason: code },
    };
    throw new BadRequestException(body);
  }
  return reason || undefined;
}

/**
 * Seul point d'entrée des changements d'état. Toute transition passe par la machine XState
 * partagée (packages/workflow) et écrit sa ligne d'audit dans la MÊME transaction.
 *
 * Contrôles, dans l'ordre : rôle (403), transition autorisée par la machine (409),
 * séparation des rôles (403), motif (400).
 */
@Injectable()
export class WorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async apply(command: TransitionCommand): Promise<DossierState> {
    const { dossierId, event, actor } = command;
    const actorRole = this.authorize(actor, event);

    return this.prisma.$transaction(async (tx) => {
      // Verrou de ligne : deux décisions simultanées ne peuvent pas partir du même état.
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "Dossier" WHERE id = ${dossierId}::uuid FOR UPDATE`;
      if (locked.length === 0) {
        throw new NotFoundException('Dossier introuvable.');
      }
      const dossier = await tx.dossier.findUniqueOrThrow({ where: { id: dossierId } });
      const from = dossier.state as DossierState;

      let to: DossierState;
      try {
        to = nextState(from, event);
      } catch (error) {
        if (error instanceof ForbiddenTransitionError) {
          throw new ConflictException(
            `Action impossible : « ${event} » n'est pas autorisé depuis l'état ${from}.`,
          );
        }
        throw error;
      }

      if (
        actor !== 'SYSTEM' &&
        SEPARATION_OF_DUTIES_EVENTS.includes(event) &&
        dossier.createdById === actor.id
      ) {
        throw new ForbiddenException(
          "Séparation des rôles : l'auteur d'une demande ne peut pas la valider lui-même.",
        );
      }

      const reason = validateReason(event, command.reason);
      const data = command.prepare ? await command.prepare(tx) : {};

      await tx.dossier.update({ where: { id: dossierId }, data: { ...data, state: to } });
      await this.audit.record(tx, {
        dossierId,
        actorId: actor === 'SYSTEM' ? null : actor.id,
        actorRole,
        event,
        fromState: from,
        toState: to,
        reason,
      });
      return to;
    });
  }

  /** Vérifie que l'acteur peut déclencher l'événement ; renvoie le rôle sous lequel il agit. */
  private authorize(actor: AuthenticatedUser | 'SYSTEM', event: DossierEvent): Role | null {
    const allowed = EVENT_ACTORS[event];
    if (actor === 'SYSTEM') {
      if (!allowed.includes(SYSTEM_ACTOR)) {
        throw new Error(`Le Système ne peut pas déclencher ${event}.`);
      }
      return null;
    }
    if (!canRolesTrigger(actor.roles, event)) {
      throw new ForbiddenException("Votre rôle ne permet pas d'effectuer cette action.");
    }
    return actor.roles.find((role) => allowed.includes(role)) ?? null;
  }
}
