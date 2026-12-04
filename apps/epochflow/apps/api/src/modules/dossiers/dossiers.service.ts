import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ALL_ONBOARDING_STEPS,
  DOSSIER_CREATED_EVENT,
  DossierState as State,
  type OnboardingStep,
  type RetentionLevel,
  Role,
  SEPARATION_OF_DUTIES_EVENTS,
  STATE_OWNER,
  STATE_STEP,
  canRolesTrigger,
  toDisplayStatus,
  type AuditEntry,
  type DossierDetail,
  type DossierEvent,
  type DossierState,
  type DossierSummary,
  type PersonRef,
} from '@epochflow/shared';
import { allowedEvents } from '@epochflow/workflow';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { LifecycleService } from '../notifications/lifecycle.service.js';
import { WorkflowService } from '../workflow/workflow.service.js';
import {
  validateCreateDossier,
  validateTransitionFields,
  validationError,
} from './dossier.validation.js';

const PERSON = { select: { id: true, displayName: true } } as const;

const SUMMARY_INCLUDE = {
  createdBy: PERSON,
  manager: PERSON,
  transitions: { orderBy: { occurredAt: 'desc' }, take: 1, select: { occurredAt: true } },
} satisfies Prisma.DossierInclude;

type SummaryRow = Prisma.DossierGetPayload<{ include: typeof SUMMARY_INCLUDE }>;

function toSummary(row: SummaryRow): DossierSummary {
  const state = row.state as DossierState;
  return {
    id: row.id,
    reference: row.reference,
    state,
    status: toDisplayStatus(state),
    step: STATE_STEP[state],
    owner: STATE_OWNER[state],
    collaboratorName: `${row.collaboratorFirstName} ${row.collaboratorLastName}`,
    jobTitle: row.jobTitle,
    countryCode: row.countryCode,
    startDate: row.startDate.toISOString().slice(0, 10),
    createdBy: row.createdBy,
    manager: row.manager,
    lastActionAt: (row.transitions[0]?.occurredAt ?? row.createdAt).toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

function reasonOf(metadata: Prisma.JsonValue): string | null {
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const reason = metadata.reason;
    return typeof reason === 'string' ? reason : null;
  }
  return null;
}

@Injectable()
export class DossiersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly workflow: WorkflowService,
    private readonly lifecycle: LifecycleService,
  ) {}

  /** Le collaborateur du dossier : lié par son compte, ou par l'adresse saisie à l'activation. */
  private isCollaborator(
    user: AuthenticatedUser,
    row: { collaboratorId: string | null; accountEmail: string | null },
  ): boolean {
    return (
      user.roles.includes(Role.COLLABORATEUR) &&
      (row.collaboratorId === user.id || row.accountEmail === user.email.toLowerCase())
    );
  }

  /**
   * Ce que chaque rôle peut voir : RH et IT, tous les dossiers ; le Manager, ceux de son équipe ;
   * le Collaborateur, le sien. L'administrateur technique n'a aucun accès métier.
   */
  private visibility(user: AuthenticatedUser): Prisma.DossierWhereInput {
    if (user.roles.includes(Role.RH) || user.roles.includes(Role.IT)) {
      return {};
    }
    const scopes: Prisma.DossierWhereInput[] = [];
    if (user.roles.includes(Role.MANAGER)) scopes.push({ managerId: user.id });
    if (user.roles.includes(Role.COLLABORATEUR)) {
      scopes.push({ collaboratorId: user.id }, { accountEmail: user.email.toLowerCase() });
    }
    // Aucun périmètre : condition impossible, la liste est vide.
    return scopes.length > 0 ? { OR: scopes } : { id: { in: [] } };
  }

  /** « Mes demandes » : dossiers que j'ai créés, qui me concernent ou dont je suis le manager. */
  private concerning(user: AuthenticatedUser): Prisma.DossierWhereInput {
    return {
      OR: [
        { createdById: user.id },
        { managerId: user.id },
        { collaboratorId: user.id },
        { accountEmail: user.email.toLowerCase() },
      ],
    };
  }

  async list(user: AuthenticatedUser, options: { mine?: boolean } = {}): Promise<DossierSummary[]> {
    const rows = await this.prisma.dossier.findMany({
      where: {
        AND: [this.visibility(user), options.mine ? this.concerning(user) : {}],
      },
      include: SUMMARY_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(toSummary);
  }

  /** Détail d'un dossier visible ; 404 s'il n'existe pas OU n'est pas visible (aucune fuite). */
  async get(user: AuthenticatedUser, id: string): Promise<DossierDetail> {
    const row = await this.prisma.dossier.findFirst({
      where: { AND: [{ id }, this.visibility(user)] },
      include: {
        ...SUMMARY_INCLUDE,
        transitions: {
          orderBy: { occurredAt: 'desc' },
          include: { actor: PERSON },
        },
        onboarding: true,
      },
    });
    if (!row) {
      throw new NotFoundException('Dossier introuvable.');
    }
    const state = row.state as DossierState;
    const audit: AuditEntry[] = row.transitions.map((t) => ({
      id: t.id,
      event: t.event as AuditEntry['event'],
      fromState: t.fromState as DossierState,
      toState: t.toState as DossierState,
      actorType: t.actorType,
      actor: t.actor,
      actorRole: t.actorRole as Role | null,
      occurredAt: t.occurredAt.toISOString(),
      reason: reasonOf(t.metadata),
    }));
    return {
      ...toSummary(row),
      equipmentNeeds: row.equipmentNeeds,
      allowedEvents: this.allowedFor(user, state, row.createdById),
      lastReason: audit.find((entry) => entry.reason)?.reason ?? null,
      audit,
      accountEmail: row.accountEmail,
      departureDate: row.departureDate ? row.departureDate.toISOString().slice(0, 10) : null,
      retentionLevel: row.retentionLevel as RetentionLevel | null,
      onboarding: row.activatedAt
        ? ALL_ONBOARDING_STEPS.map((step) => ({
            step,
            completedAt:
              row.onboarding.find((o) => o.step === step)?.completedAt.toISOString() ?? null,
          }))
        : null,
      canEditOnboarding: state === State.ACTIF && this.isCollaborator(user, row),
      scheduled: this.lifecycle.scheduledFor(row),
    };
  }

  /** Actions proposées à l'utilisateur : machine XState, puis rôle, puis séparation des rôles. */
  private allowedFor(user: AuthenticatedUser, state: DossierState, createdById: string) {
    return allowedEvents(state).filter(
      (event) =>
        canRolesTrigger(user.roles, event) &&
        !(SEPARATION_OF_DUTIES_EVENTS.includes(event) && createdById === user.id),
    );
  }

  /** Demande d'arrivée par les RH : dossier créé en INITIALISE (statut Envoyée), audité. */
  async create(user: AuthenticatedUser, body: unknown): Promise<DossierDetail> {
    const input = validateCreateDossier(body);
    const manager = await this.prisma.user.findFirst({
      where: { id: input.managerId, roles: { some: { code: Role.MANAGER } } },
      select: { id: true },
    });
    if (!manager) {
      throw validationError({ managerId: 'unknownManager' });
    }

    const id = await this.prisma.$transaction(async (tx) => {
      const [row] = await tx.$queryRaw<Array<{ n: bigint }>>`
        SELECT nextval('dossier_reference_seq') AS n`;
      if (!row) throw new Error('Séquence dossier_reference_seq indisponible.');
      const reference = `DOS-${new Date().getUTCFullYear()}-${String(row.n).padStart(4, '0')}`;
      const dossier = await tx.dossier.create({
        data: {
          reference,
          countryCode: input.countryCode,
          collaboratorFirstName: input.collaboratorFirstName,
          collaboratorLastName: input.collaboratorLastName,
          jobTitle: input.jobTitle,
          startDate: new Date(`${input.startDate}T00:00:00Z`),
          equipmentNeeds: input.equipmentNeeds,
          createdById: user.id,
          managerId: manager.id,
        },
      });
      await this.audit.record(tx, {
        dossierId: dossier.id,
        actorId: user.id,
        actorRole: Role.RH,
        event: DOSSIER_CREATED_EVENT,
        fromState: dossier.state,
        toState: dossier.state,
      });
      return dossier.id;
    });
    return this.get(user, id);
  }

  /** Transition demandée par un utilisateur sur un dossier qu'il peut voir. */
  async transition(
    user: AuthenticatedUser,
    id: string,
    event: DossierEvent,
    raw: Record<string, unknown>,
  ): Promise<DossierDetail> {
    const current = await this.get(user, id);
    await this.workflow.apply({
      dossierId: id,
      event,
      actor: user,
      reason: raw.reason as string | undefined,
      prepare: async (tx) => {
        const fields = validateTransitionFields(event, raw, current.countryCode);
        const data: Prisma.DossierUpdateInput = {};
        if (fields.accountEmail) {
          const account = await tx.user.findUnique({ where: { email: fields.accountEmail } });
          Object.assign(data, {
            accountEmail: fields.accountEmail,
            activatedAt: new Date(),
            ...(account ? { collaborator: { connect: { id: account.id } } } : {}),
          });
        }
        if (fields.departureDate && fields.retentionLevel) {
          Object.assign(data, {
            departureDate: new Date(`${fields.departureDate}T00:00:00Z`),
            retentionLevel: fields.retentionLevel,
          });
        }
        return data;
      },
    });
    await this.lifecycle.afterTransition(id, event);
    return this.get(user, id);
  }

  /** Élément 3 : le collaborateur coche ou décoche une étape de sa prise en main (reprise possible). */
  async setOnboarding(
    user: AuthenticatedUser,
    id: string,
    step: string,
    done: unknown,
  ): Promise<DossierDetail> {
    const current = await this.get(user, id);
    if (!(ALL_ONBOARDING_STEPS as readonly string[]).includes(step)) {
      throw validationError({ step: 'invalid' });
    }
    if (typeof done !== 'boolean') throw validationError({ done: 'invalid' });
    if (current.state !== State.ACTIF) {
      throw new ConflictException("La prise en main n'est disponible que pendant l'activité.");
    }
    if (!current.canEditOnboarding) {
      throw new ForbiddenException('Seul le collaborateur peut suivre sa prise en main.');
    }
    const key = { dossierId_step: { dossierId: id, step: step as OnboardingStep } };
    if (done) {
      await this.prisma.onboardingProgress.upsert({
        where: key,
        create: { dossierId: id, step },
        update: {},
      });
    } else {
      await this.prisma.onboardingProgress.deleteMany({ where: { dossierId: id, step } });
    }
    return this.get(user, id);
  }

  /** Managers proposés dans le formulaire de demande. */
  async managers(): Promise<PersonRef[]> {
    return this.prisma.user.findMany({
      where: { roles: { some: { code: Role.MANAGER } } },
      select: { id: true, displayName: true },
      orderBy: { displayName: 'asc' },
    });
  }
}
