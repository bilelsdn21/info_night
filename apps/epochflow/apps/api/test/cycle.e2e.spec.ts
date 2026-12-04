import { getQueueToken } from '@nestjs/bullmq';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { Queue } from 'bullmq';
import request from 'supertest';
import {
  DossierEvent as E,
  DossierState as S,
  OnboardingStep,
  RetentionLevel,
  Role,
  ScheduledJob,
  SystemAuditEvent,
  UiStatus,
  type DossierDetail,
  type DossierSummary,
} from '@epochflow/shared';
import { LifecycleService } from '../src/modules/notifications/lifecycle.service.js';
import { NOTIFICATIONS_QUEUE } from '../src/modules/notifications/notifications.constants.js';
import { createTestApp, type TestApp, type TestIdentity } from './support/test-app.js';

/**
 * Éléments 2, 3 et 4 : « Mes demandes », récapitulatif d'activation et prise en main guidée,
 * départ maîtrisé (échéance, rétention, rappel, jobs BullMQ, purge, audit).
 */
const RH: TestIdentity = { email: 'rh.cycle.e2e@example.com', name: 'RH Cycle', roles: [Role.RH] };
const IT: TestIdentity = { email: 'it.cycle.e2e@example.com', name: 'IT Cycle', roles: [Role.IT] };
const MANAGER: TestIdentity = {
  email: 'manager.cycle.e2e@example.com',
  name: 'Manager Cycle',
  roles: [Role.MANAGER],
};
const COLLAB: TestIdentity = {
  email: 'lina.cycle.e2e@example.com',
  name: 'Lina Cycle',
  roles: [Role.COLLABORATEUR],
};
const OTHER_COLLAB: TestIdentity = {
  email: 'autre.cycle.e2e@example.com',
  name: 'Autre',
  roles: [Role.COLLABORATEUR],
};

let t: TestApp;
let managerId: string;

function inDays(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function auth(identity: TestIdentity): Promise<string> {
  return `Bearer ${await t.tokenFor(identity)}`;
}

async function fire(identity: TestIdentity, id: string, body: Record<string, unknown>) {
  return request(t.app.getHttpServer())
    .post(`/dossiers/${id}/transitions`)
    .set('Authorization', await auth(identity))
    .send(body);
}

async function get(identity: TestIdentity, id: string) {
  return request(t.app.getHttpServer())
    .get(`/dossiers/${id}`)
    .set('Authorization', await auth(identity));
}

/** Dossier amené jusqu'à COMPTE_EN_CREATION par les RH puis l'IT. */
async function dossierReadyForActivation(): Promise<string> {
  const res = await request(t.app.getHttpServer())
    .post('/dossiers')
    .set('Authorization', await auth(RH))
    .send({
      collaboratorFirstName: 'Lina',
      collaboratorLastName: 'Haddad',
      jobTitle: 'Technicienne',
      countryCode: 'ES',
      startDate: inDays(20),
      managerId,
      equipmentNeeds: 'Ordinateur portable',
    });
  expect(res.status).toBe(201);
  const id = (res.body as DossierDetail).id;
  expect((await fire(IT, id, { event: E.DEMANDE_SOUMISE })).status).toBe(200);
  expect((await fire(IT, id, { event: E.MATERIEL_DISPONIBLE })).status).toBe(200);
  return id;
}

async function activeDossier(): Promise<string> {
  const id = await dossierReadyForActivation();
  const res = await fire(IT, id, { event: E.COMPTE_ACTIVE, accountEmail: COLLAB.email });
  expect(res.status).toBe(200);
  return id;
}

beforeAll(async () => {
  t = await createTestApp();
  for (const code of Object.values(Role)) {
    await t.prisma.role.upsert({ where: { code }, update: {}, create: { code, label: code } });
  }
  for (const [identity, role] of [
    [MANAGER, Role.MANAGER],
    [COLLAB, Role.COLLABORATEUR],
    [IT, Role.IT],
  ] as const) {
    await t.prisma.user.create({
      data: {
        email: identity.email,
        displayName: identity.name,
        countryCode: 'ES',
        timezone: 'Europe/Madrid',
        roles: { connect: [{ code: role }] },
      },
    });
  }
  managerId = (await t.prisma.user.findUniqueOrThrow({ where: { email: MANAGER.email } })).id;
});

afterAll(async () => {
  await t.app.get<Queue>(getQueueToken(NOTIFICATIONS_QUEUE)).obliterate({ force: true });
  await t.close();
});

describe('Élément 3 : récapitulatif à l’activation', () => {
  it('adresse du compte obligatoire et valide', async () => {
    const id = await dossierReadyForActivation();
    expect((await fire(IT, id, { event: E.COMPTE_ACTIVE })).body.errors).toEqual({
      accountEmail: 'required',
    });
    expect(
      (await fire(IT, id, { event: E.COMPTE_ACTIVE, accountEmail: 'pas-une-adresse' })).body.errors,
    ).toEqual({ accountEmail: 'invalid' });
    const extra = await fire(IT, id, {
      event: E.COMPTE_ACTIVE,
      accountEmail: COLLAB.email,
      departureDate: inDays(40),
    });
    expect(extra.body.errors).toEqual({ departureDate: 'notAllowed' });
  });

  it('trois e-mails (collaborateur, manager, RH), FR et EN, sans mot de passe, audités', async () => {
    const before = t.mails.length;
    const id = await activeDossier();
    const sent = t.mails.slice(before);
    expect(sent.map((m) => m.to).sort()).toEqual([COLLAB.email, MANAGER.email, RH.email].sort());
    for (const mail of sent) {
      expect(mail.text).toContain('Dossier :'); // français
      expect(mail.text).toContain('Record:'); // anglais
      expect(mail.text).toContain(COLLAB.email);
      expect(mail.text).not.toMatch(/mot de passe|password|passwort|contraseña/i);
    }
    const detail = (await get(RH, id)).body as DossierDetail;
    expect(detail.state).toBe(S.ACTIF);
    expect(detail.status).toBe(UiStatus.VALIDEE);
    expect(detail.audit.map((a) => a.event)).toContain(SystemAuditEvent.RECAPITULATIF_ENVOYE);
    const summary = detail.audit.find((a) => a.event === SystemAuditEvent.RECAPITULATIF_ENVOYE);
    expect(summary?.actorType).toBe('SYSTEM');
  });
});

describe('Élément 3 : prise en main guidée', () => {
  it('le collaborateur coche ses étapes ; la progression est enregistrée et reprise', async () => {
    const id = await activeDossier();
    const put = async (who: TestIdentity, step: string, done: unknown) =>
      request(t.app.getHttpServer())
        .put(`/dossiers/${id}/onboarding/${step}`)
        .set('Authorization', await auth(who))
        .send({ done });

    const initial = (await get(COLLAB, id)).body as DossierDetail;
    expect(initial.canEditOnboarding).toBe(true);
    expect(initial.onboarding?.every((s) => s.completedAt === null)).toBe(true);

    expect((await put(COLLAB, OnboardingStep.COMPTE, true)).status).toBe(200);
    expect((await put(COLLAB, OnboardingStep.MATERIEL, true)).status).toBe(200);
    expect((await put(COLLAB, OnboardingStep.MATERIEL, false)).status).toBe(200);

    // Reprise : une nouvelle lecture (autre session) retrouve la progression.
    const resumed = (await get(COLLAB, id)).body as DossierDetail;
    const done = resumed.onboarding?.filter((s) => s.completedAt).map((s) => s.step);
    expect(done).toEqual([OnboardingStep.COMPTE]);

    expect((await put(RH, OnboardingStep.OUTILS, true)).status).toBe(403);
    expect((await put(OTHER_COLLAB, OnboardingStep.OUTILS, true)).status).toBe(404);
    expect((await put(COLLAB, 'INCONNUE', true)).status).toBe(400);
    expect((await put(COLLAB, OnboardingStep.OUTILS, 'oui')).status).toBe(400);
  });

  it('indisponible avant l’activation (409)', async () => {
    const id = await dossierReadyForActivation();
    const res = await request(t.app.getHttpServer())
      .put(`/dossiers/${id}/onboarding/${OnboardingStep.COMPTE}`)
      .set('Authorization', await auth(RH))
      .send({ done: true });
    expect(res.status).toBe(409);
  });
});

describe('Élément 2 : « Mes demandes »', () => {
  it('le collaborateur et le manager retrouvent le dossier qui les concerne', async () => {
    const id = await activeDossier();
    for (const who of [COLLAB, MANAGER, RH]) {
      const res = await request(t.app.getHttpServer())
        .get('/dossiers?mine=true')
        .set('Authorization', await auth(who));
      expect(res.status).toBe(200);
      const row = (res.body as DossierSummary[]).find((d) => d.id === id);
      expect(row).toBeDefined();
      expect(row?.status).toBe(UiStatus.VALIDEE);
      expect(row?.owner).toBe(Role.RH);
      expect(row?.lastActionAt).toBeTruthy();
    }
    const other = await request(t.app.getHttpServer())
      .get('/dossiers?mine=true')
      .set('Authorization', await auth(OTHER_COLLAB));
    expect((other.body as DossierSummary[]).some((d) => d.id === id)).toBe(false);
  });
});

describe('Élément 4 : départ maîtrisé', () => {
  it('échéance obligatoire et future, rétention obligatoire', async () => {
    const id = await activeDossier();
    expect((await fire(RH, id, { event: E.DEPART_NOTIFIE })).body.errors).toEqual({
      departureDate: 'required',
      retentionLevel: 'required',
    });
    const past = await fire(RH, id, {
      event: E.DEPART_NOTIFIE,
      departureDate: inDays(0),
      retentionLevel: 'ETERNELLE',
    });
    expect(past.body.errors).toEqual({ departureDate: 'notFuture', retentionLevel: 'invalid' });
    expect((await fire(IT, id, { event: E.DEPART_NOTIFIE })).status).toBe(403);
    expect(((await get(RH, id)).body as DossierDetail).state).toBe(S.ACTIF);
  });

  it('planification, jobs BullMQ, rappel, échéance, clôture puis purge : tout est audité', async () => {
    const id = await activeDossier();
    const queue = t.app.get<Queue>(getQueueToken(NOTIFICATIONS_QUEUE));
    const lifecycle = t.app.get(LifecycleService);

    const res = await fire(RH, id, {
      event: E.DEPART_NOTIFIE,
      departureDate: inDays(30),
      retentionLevel: RetentionLevel.LONGUE,
    });
    expect(res.status).toBe(200);
    const planned = res.body as DossierDetail;
    expect(planned.state).toBe(S.BOITE_MAIL_SURVEILLEE);
    expect(planned.retentionLevel).toBe(RetentionLevel.LONGUE);
    expect(planned.scheduled.map((s) => s.job)).toEqual([
      ScheduledJob.RAPPEL,
      ScheduledJob.ECHEANCE,
    ]);

    // Jobs différés réellement enregistrés dans Redis.
    const reminder = await queue.getJob(`${ScheduledJob.RAPPEL}-${id}`);
    const deadline = await queue.getJob(`${ScheduledJob.ECHEANCE}-${id}`);
    expect(reminder?.opts.delay).toBeGreaterThan(22 * 86_400_000);
    expect(deadline?.opts.delay).toBeGreaterThan(29 * 86_400_000);

    // Exécution des jobs (ce que fait le worker à l'heure dite).
    const before = t.mails.length;
    await lifecycle.run(ScheduledJob.RAPPEL, id);
    expect(
      t.mails
        .slice(before)
        .map((m) => m.to)
        .sort(),
    ).toEqual([IT.email, MANAGER.email].sort());
    await lifecycle.run(ScheduledJob.ECHEANCE, id);
    await lifecycle.run(ScheduledJob.ECHEANCE, id); // rejoué : sans effet
    expect(((await get(IT, id)).body as DossierDetail).state).toBe(S.RELANCES_ALERTES);

    const closed = await fire(IT, id, { event: E.CLOTURE_CONFIRMEE });
    expect(closed.status).toBe(200);
    const closedBody = closed.body as DossierDetail;
    expect(closedBody.state).toBe(S.COMPTE_CLOTURE);
    const purge = closedBody.scheduled.find((s) => s.job === ScheduledJob.PURGE);
    const days = (new Date(purge?.at ?? 0).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(1824); // rétention Longue [HYPOTHÈSE] 1825 jours
    expect(await queue.getJob(`${ScheduledJob.PURGE}-${id}`)).toBeDefined();

    await lifecycle.run(ScheduledJob.PURGE, id);
    const final = (await get(RH, id)).body as DossierDetail;
    expect(final.state).toBe(S.FIN);
    expect(final.status).toBe(UiStatus.CLOTUREE);
    expect(final.collaboratorName).toBe('Données effacées');
    expect(final.accountEmail).toBeNull();
    expect(final.audit.map((a) => a.event)).toEqual(
      expect.arrayContaining([
        E.DEPART_NOTIFIE,
        E.PLANIFICATION_EFFECTUEE,
        SystemAuditEvent.RAPPEL_ENVOYE,
        E.LIMITE_ATTEINTE,
        E.CLOTURE_CONFIRMEE,
        SystemAuditEvent.DONNEES_PURGEES,
        E.ARCHIVAGE_TERMINE,
      ]),
    );
    expect(final.audit.filter((a) => a.event === E.LIMITE_ATTEINTE).length).toBe(1);
  });
});
