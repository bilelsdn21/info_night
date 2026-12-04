import { InjectQueue } from '@nestjs/bullmq';
import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Queue } from 'bullmq';
import {
  DossierEvent,
  DossierState,
  RetentionLevel,
  Role,
  ScheduledJob,
  SystemAuditEvent,
  type ScheduledItem,
} from '@epochflow/shared';
import type { AppEnv } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { WorkflowService } from '../workflow/workflow.service.js';
import { MailService } from './mail.service.js';
import { activationEmail, departureReminderEmail } from './mail.templates.js';
import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LifecycleJobData {
  dossierId: string;
}

/** Date calendaire AAAA-MM-JJ d'une colonne @db.Date (stockée à minuit UTC). */
function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Actions du Système après une transition (éléments 3 et 4) et jobs temporisés BullMQ :
 * récapitulatif d'activation, planification du départ, rappel, échéance, purge RGPD.
 * Chaque action est inscrite au journal d'audit sous l'acteur « Système ».
 */
@Injectable()
export class LifecycleService {
  private readonly logger = new Logger(LifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly workflow: WorkflowService,
    private readonly mail: MailService,
    private readonly config: ConfigService<AppEnv, true>,
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue<LifecycleJobData>,
  ) {}

  private get appUrl(): string {
    return this.config.get('WEB_ORIGIN', { infer: true }).replace(/\/+$/, '');
  }

  retentionDays(level: RetentionLevel): number {
    return level === RetentionLevel.LONGUE
      ? this.config.get('RETENTION_LONGUE_DAYS', { infer: true })
      : this.config.get('RETENTION_STANDARD_DAYS', { infer: true });
  }

  /** Dates prévues, calculées depuis le dossier (affichées dans « Horizon »). */
  scheduledFor(row: {
    state: string;
    departureDate: Date | null;
    purgeAt: Date | null;
  }): ScheduledItem[] {
    const items: ScheduledItem[] = [];
    if (row.departureDate && row.state === DossierState.BOITE_MAIL_SURVEILLEE) {
      const deadline = row.departureDate.getTime();
      const reminder = deadline - this.config.get('REMINDER_DAYS_BEFORE', { infer: true }) * DAY_MS;
      if (reminder > Date.now()) {
        items.push({ job: ScheduledJob.RAPPEL, at: new Date(reminder).toISOString() });
      }
      items.push({ job: ScheduledJob.ECHEANCE, at: new Date(deadline).toISOString() });
    }
    if (row.purgeAt && row.state === DossierState.COMPTE_CLOTURE) {
      items.push({ job: ScheduledJob.PURGE, at: row.purgeAt.toISOString() });
    }
    return items;
  }

  /** Appelée après chaque transition réussie déclenchée par un utilisateur. */
  async afterTransition(dossierId: string, event: DossierEvent): Promise<void> {
    if (event === DossierEvent.COMPTE_ACTIVE) await this.sendActivationSummary(dossierId);
    if (event === DossierEvent.DEPART_NOTIFIE) await this.planDeparture(dossierId);
    if (event === DossierEvent.CLOTURE_CONFIRMEE) await this.planPurge(dossierId);
  }

  /** Élément 3 : récapitulatif au collaborateur, au manager et aux RH (sans secret, FR et EN). */
  private async sendActivationSummary(dossierId: string): Promise<void> {
    const d = await this.prisma.dossier.findUniqueOrThrow({
      where: { id: dossierId },
      include: { manager: true, createdBy: true },
    });
    if (!d.accountEmail) return;
    const context = {
      reference: d.reference,
      collaboratorName: `${d.collaboratorFirstName} ${d.collaboratorLastName}`,
      jobTitle: d.jobTitle,
      startDate: isoDay(d.startDate),
      accountEmail: d.accountEmail,
      managerName: d.manager?.displayName ?? '—',
      appUrl: this.appUrl,
    };
    const recipients = [
      { to: d.accountEmail, kind: 'COLLABORATEUR' as const },
      ...(d.manager ? [{ to: d.manager.email, kind: 'MANAGER' as const }] : []),
      { to: d.createdBy.email, kind: 'RH' as const },
    ];
    const sent = await Promise.all(
      recipients.map((r) => this.mail.send(r.to, activationEmail(r.kind, context))),
    );
    if (sent.some(Boolean))
      await this.systemAudit(dossierId, SystemAuditEvent.RECAPITULATIF_ENVOYE);
  }

  /** Élément 4 : le Système planifie la surveillance, le rappel et l'échéance. */
  private async planDeparture(dossierId: string): Promise<void> {
    await this.workflow.apply({
      dossierId,
      event: DossierEvent.PLANIFICATION_EFFECTUEE,
      actor: 'SYSTEM',
    });
    const d = await this.prisma.dossier.findUniqueOrThrow({ where: { id: dossierId } });
    if (!d.departureDate) return;
    const deadline = d.departureDate.getTime();
    const reminder = deadline - this.config.get('REMINDER_DAYS_BEFORE', { infer: true }) * DAY_MS;
    await this.schedule(ScheduledJob.RAPPEL, dossierId, reminder);
    await this.schedule(ScheduledJob.ECHEANCE, dossierId, deadline);
  }

  /** Clôture confirmée : purge programmée à clôture + durée de rétention. */
  private async planPurge(dossierId: string): Promise<void> {
    const d = await this.prisma.dossier.findUniqueOrThrow({ where: { id: dossierId } });
    const closedAt = new Date();
    const purgeAt = new Date(
      closedAt.getTime() + this.retentionDays(d.retentionLevel ?? RetentionLevel.STANDARD) * DAY_MS,
    );
    await this.prisma.dossier.update({ where: { id: dossierId }, data: { closedAt, purgeAt } });
    await this.schedule(ScheduledJob.PURGE, dossierId, purgeAt.getTime());
  }

  private async schedule(job: ScheduledJob, dossierId: string, at: number): Promise<void> {
    // Identifiant déterministe : un seul job de chaque type par dossier (idempotent).
    await this.queue.add(
      job,
      { dossierId },
      { jobId: `${job}-${dossierId}`, delay: Math.max(0, at - Date.now()), removeOnComplete: 100 },
    );
  }

  /** Exécution d'un job (appelée par le worker BullMQ ; aussi par les tests). */
  async run(job: string, dossierId: string): Promise<void> {
    const d = await this.prisma.dossier.findUnique({ where: { id: dossierId } });
    if (!d) return; // dossier supprimé, ou job d'un autre environnement : rien à faire.
    if (job === ScheduledJob.RAPPEL && d.state === DossierState.BOITE_MAIL_SURVEILLEE) {
      await this.sendReminder(dossierId);
    } else if (job === ScheduledJob.ECHEANCE && d.state === DossierState.BOITE_MAIL_SURVEILLEE) {
      await this.applySystem(dossierId, DossierEvent.LIMITE_ATTEINTE);
    } else if (job === ScheduledJob.PURGE && d.state === DossierState.COMPTE_CLOTURE) {
      await this.purge(dossierId);
    }
  }

  private async sendReminder(dossierId: string): Promise<void> {
    const d = await this.prisma.dossier.findUniqueOrThrow({
      where: { id: dossierId },
      include: { manager: true },
    });
    const it = await this.prisma.user.findMany({
      where: { roles: { some: { code: Role.IT } } },
      select: { email: true },
    });
    const content = departureReminderEmail({
      reference: d.reference,
      collaboratorName: `${d.collaboratorFirstName} ${d.collaboratorLastName}`,
      departureDate: d.departureDate ? isoDay(d.departureDate) : '—',
      appUrl: this.appUrl,
      dossierId,
    });
    const to = [...it.map((u) => u.email), ...(d.manager ? [d.manager.email] : [])];
    await Promise.all(to.map((address) => this.mail.send(address, content)));
    await this.systemAudit(dossierId, SystemAuditEvent.RAPPEL_ENVOYE);
  }

  /** Purge RGPD : données personnelles effacées, puis archivage (FIN). Le journal est conservé. */
  private async purge(dossierId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.dossier.update({
        where: { id: dossierId },
        data: {
          collaboratorFirstName: 'Données',
          collaboratorLastName: 'effacées',
          jobTitle: '—',
          equipmentNeeds: '—',
          accountEmail: null,
          collaboratorId: null,
        },
      });
      await tx.onboardingProgress.deleteMany({ where: { dossierId } });
      const d = await tx.dossier.findUniqueOrThrow({ where: { id: dossierId } });
      await this.audit.record(tx, {
        dossierId,
        actorId: null,
        actorRole: null,
        event: SystemAuditEvent.DONNEES_PURGEES,
        fromState: d.state,
        toState: d.state,
      });
    });
    await this.applySystem(dossierId, DossierEvent.ARCHIVAGE_TERMINE);
  }

  private async applySystem(dossierId: string, event: DossierEvent): Promise<void> {
    try {
      await this.workflow.apply({ dossierId, event, actor: 'SYSTEM' });
    } catch (error) {
      // Déjà traité (job rejoué) : la machine refuse la transition, rien d'autre à faire.
      if (!(error instanceof ConflictException)) throw error;
      this.logger.warn(`Job ignoré : ${event} déjà appliqué sur ${dossierId}.`);
    }
  }

  private async systemAudit(dossierId: string, event: SystemAuditEvent) {
    await this.prisma.$transaction(async (tx) => {
      const d = await tx.dossier.findUniqueOrThrow({ where: { id: dossierId } });
      await this.audit.record(tx, {
        dossierId,
        actorId: null,
        actorRole: null,
        event,
        fromState: d.state,
        toState: d.state,
      });
    });
  }
}
