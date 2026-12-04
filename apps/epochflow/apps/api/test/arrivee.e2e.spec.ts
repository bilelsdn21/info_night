import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import {
  DossierEvent as E,
  DossierState as S,
  REFUSEE,
  Role,
  UiStatus,
  type CreateDossierInput,
  type DossierDetail,
} from '@epochflow/shared';
import { createTestApp, type TestApp, type TestIdentity } from './support/test-app.js';

/**
 * Élément attendu n° 1 : arrivée en plusieurs étapes.
 * Vraie base (schéma `e2e`), vraies gardes, vraie machine XState, vrai journal d'audit.
 */

const RH: TestIdentity = { email: 'rh.e2e@example.com', name: 'RH E2E', roles: [Role.RH] };
const IT: TestIdentity = { email: 'it.e2e@example.com', name: 'IT E2E', roles: [Role.IT] };
const MANAGER: TestIdentity = {
  email: 'manager.e2e@example.com',
  name: 'Manager E2E',
  roles: [Role.MANAGER],
};
const OTHER_MANAGER: TestIdentity = {
  email: 'manager2.e2e@example.com',
  name: 'Autre manager',
  roles: [Role.MANAGER],
};
const ADMIN: TestIdentity = { email: 'admin.e2e@example.com', name: 'Admin', roles: [Role.ADMIN] };
const COLLAB: TestIdentity = {
  email: 'collab.e2e@example.com',
  name: 'Collab',
  roles: [Role.COLLABORATEUR],
};
/** Cumul de rôles : la séparation doit l'empêcher de valider SA propre demande. */
const RH_ET_IT: TestIdentity = {
  email: 'cumul.e2e@example.com',
  name: 'Cumul RH et IT',
  roles: [Role.RH, Role.IT],
};

let t: TestApp;
let managerId: string;

function inDays(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function validInput(overrides: Partial<CreateDossierInput> = {}): CreateDossierInput {
  return {
    collaboratorFirstName: 'Elena',
    collaboratorLastName: 'Novak',
    jobTitle: 'Ingénieure HVAC',
    countryCode: 'DE',
    startDate: inDays(30),
    managerId,
    equipmentNeeds: 'Ordinateur portable, écran 27 pouces',
    ...overrides,
  };
}

async function auth(identity: TestIdentity): Promise<string> {
  return `Bearer ${await t.tokenFor(identity)}`;
}

async function createDossier(
  identity: TestIdentity = RH,
  overrides: Partial<CreateDossierInput> = {},
): Promise<DossierDetail> {
  const res = await request(t.app.getHttpServer())
    .post('/dossiers')
    .set('Authorization', await auth(identity))
    .send(validInput(overrides));
  expect(res.status).toBe(201);
  return res.body as DossierDetail;
}

async function fire(identity: TestIdentity, id: string, event: E, reason?: string) {
  return request(t.app.getHttpServer())
    .post(`/dossiers/${id}/transitions`)
    .set('Authorization', await auth(identity))
    .send(reason === undefined ? { event } : { event, reason });
}

async function getDossier(identity: TestIdentity, id: string) {
  return request(t.app.getHttpServer())
    .get(`/dossiers/${id}`)
    .set('Authorization', await auth(identity));
}

async function auditCount(dossierId: string): Promise<number> {
  return t.prisma.transitionAudit.count({ where: { dossierId } });
}

beforeAll(async () => {
  t = await createTestApp();
  for (const code of Object.values(Role)) {
    await t.prisma.role.upsert({ where: { code }, update: {}, create: { code, label: code } });
  }
  // Les managers doivent exister en base pour être sélectionnables (comme après le seed).
  for (const identity of [MANAGER, OTHER_MANAGER]) {
    await t.prisma.user.create({
      data: {
        email: identity.email,
        displayName: identity.name,
        countryCode: 'IT',
        timezone: 'Europe/Rome',
        roles: { connect: [{ code: Role.MANAGER }] },
      },
    });
  }
  managerId = (await t.prisma.user.findUniqueOrThrow({ where: { email: MANAGER.email } })).id;
});

afterAll(async () => {
  await t.close();
});

describe('Authentification (401)', () => {
  it('refuse une requête sans jeton', async () => {
    const res = await request(t.app.getHttpServer()).get('/dossiers');
    expect(res.status).toBe(401);
  });

  it('refuse un jeton signé par une autre clé', async () => {
    const res = await request(t.app.getHttpServer())
      .get('/dossiers')
      .set('Authorization', `Bearer ${await t.forgedToken(RH)}`);
    expect(res.status).toBe(401);
  });

  it('refuse un jeton destiné à une autre audience', async () => {
    const token = await t.tokenFor(RH, { audience: 'autre-application' });
    const res = await request(t.app.getHttpServer())
      .get('/dossiers')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it("refuse un jeton d'un autre émetteur", async () => {
    const token = await t.tokenFor(RH, { issuer: 'http://pirate.test/realms/epochflow' });
    const res = await request(t.app.getHttpServer())
      .get('/dossiers')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('GET /me renvoie les rôles reconnus du jeton', async () => {
    const res = await request(t.app.getHttpServer())
      .get('/me')
      .set('Authorization', await auth(RH_ET_IT));
    expect(res.status).toBe(200);
    expect(res.body.roles).toEqual([Role.RH, Role.IT]);
  });
});

describe('Contrôle par rôle (403)', () => {
  it("l'administrateur technique n'a aucun accès aux dossiers", async () => {
    const res = await request(t.app.getHttpServer())
      .get('/dossiers')
      .set('Authorization', await auth(ADMIN));
    expect(res.status).toBe(403);
  });

  it.each([
    ['IT', IT],
    ['Manager', MANAGER],
    ['Collaborateur', COLLAB],
  ])('%s ne peut pas créer de demande d’arrivée', async (_label, identity) => {
    const res = await request(t.app.getHttpServer())
      .post('/dossiers')
      .set('Authorization', await auth(identity))
      .send(validInput());
    expect(res.status).toBe(403);
  });
});

describe('Demande d’arrivée par les RH', () => {
  it('crée un dossier Envoyé, avec étape, responsable IT et ligne d’audit de création', async () => {
    const dossier = await createDossier();
    expect(dossier.state).toBe(S.INITIALISE);
    expect(dossier.status).toBe(UiStatus.ENVOYEE);
    expect(dossier.step).toBe('DEMANDE_ARRIVEE');
    expect(dossier.owner).toBe(Role.IT);
    expect(dossier.reference).toMatch(/^DOS-\d{4}-\d{4}$/);
    expect(dossier.audit).toHaveLength(1);
    expect(dossier.audit[0]).toMatchObject({ event: 'DOSSIER_CREE', actorRole: Role.RH });
    // Le demandeur ne se voit proposer aucune action de validation.
    expect(dossier.allowedEvents).toEqual([]);
  });

  it('refuse une saisie incomplète avec un code d’erreur par champ', async () => {
    const res = await request(t.app.getHttpServer())
      .post('/dossiers')
      .set('Authorization', await auth(RH))
      .send({ countryCode: 'XX', startDate: '2026-02-30' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      collaboratorFirstName: 'required',
      collaboratorLastName: 'required',
      jobTitle: 'required',
      equipmentNeeds: 'required',
      countryCode: 'invalid',
      startDate: 'invalid',
      managerId: 'required',
    });
  });

  it('refuse une date d’arrivée passée', async () => {
    const res = await request(t.app.getHttpServer())
      .post('/dossiers')
      .set('Authorization', await auth(RH))
      .send(validInput({ startDate: inDays(-2) }));
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({ startDate: 'pastDate' });
  });

  it('refuse un manager qui n’a pas le rôle Manager', async () => {
    const rhUser = await t.prisma.user.findUniqueOrThrow({ where: { email: RH.email } });
    const res = await request(t.app.getHttpServer())
      .post('/dossiers')
      .set('Authorization', await auth(RH))
      .send(validInput({ managerId: rhUser.id }));
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({ managerId: 'unknownManager' });
  });
});

describe('Séparation des rôles : le demandeur ne valide pas sa propre demande', () => {
  it('les RH ne peuvent ni prendre en charge ni décider (403)', async () => {
    const dossier = await createDossier();
    expect((await fire(RH, dossier.id, E.DEMANDE_SOUMISE)).status).toBe(403);
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    expect((await fire(RH, dossier.id, E.MATERIEL_DISPONIBLE)).status).toBe(403);
  });

  it('un utilisateur RH et IT ne peut pas valider la demande qu’il a créée (403)', async () => {
    const dossier = await createDossier(RH_ET_IT);
    expect(dossier.allowedEvents).toEqual([]);

    const res = await fire(RH_ET_IT, dossier.id, E.DEMANDE_SOUMISE);
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/Séparation des rôles/);

    // Un autre membre de l'IT peut, lui, la traiter.
    expect((await fire(IT, dossier.id, E.DEMANDE_SOUMISE)).status).toBe(200);
    expect((await fire(RH_ET_IT, dossier.id, E.MATERIEL_DISPONIBLE)).status).toBe(403);
  });

  it('l’IT se voit proposer la prise en charge, puis les trois décisions', async () => {
    const dossier = await createDossier();
    expect((await getDossier(IT, dossier.id)).body.allowedEvents).toEqual([E.DEMANDE_SOUMISE]);
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    expect([...(await getDossier(IT, dossier.id)).body.allowedEvents].sort()).toEqual(
      [E.MATERIEL_DISPONIBLE, E.MATERIEL_INDISPONIBLE, E.MATERIEL_REFUSE].sort(),
    );
  });
});

describe('Décision de l’IT : Accepté, En attente (pause puis reprise), Refusé', () => {
  it('Accepté : le dossier passe en création de compte', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    const res = await fire(IT, dossier.id, E.MATERIEL_DISPONIBLE);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ state: S.COMPTE_EN_CREATION, status: UiStatus.EN_COURS });
  });

  it('En attente : pause, puis reprise à réception du matériel, sans perte de données', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);

    const paused = await fire(IT, dossier.id, E.MATERIEL_INDISPONIBLE, 'Écran en rupture de stock');
    expect(paused.status).toBe(200);
    expect(paused.body).toMatchObject({
      state: S.EN_PAUSE,
      status: UiStatus.EN_PAUSE,
      lastReason: 'Écran en rupture de stock',
    });
    expect(paused.body.allowedEvents).toEqual([E.MATERIEL_RECU]);

    const resumed = await fire(IT, dossier.id, E.MATERIEL_RECU);
    expect(resumed.status).toBe(200);
    expect(resumed.body.state).toBe(S.COMPTE_EN_CREATION);

    // Aucune donnée perdue pendant la pause.
    const kept: DossierDetail = resumed.body;
    for (const key of [
      'reference',
      'collaboratorName',
      'jobTitle',
      'countryCode',
      'startDate',
      'equipmentNeeds',
      'createdBy',
      'manager',
    ] as const) {
      expect(kept[key]).toEqual(dossier[key]);
    }
    expect(kept.audit.map((a) => a.event).reverse()).toEqual([
      'DOSSIER_CREE',
      E.DEMANDE_SOUMISE,
      E.MATERIEL_INDISPONIBLE,
      E.MATERIEL_RECU,
    ]);
  });

  it('Refusé : motif obligatoire, état final visible du demandeur', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);

    const missing = await fire(IT, dossier.id, E.MATERIEL_REFUSE);
    expect(missing.status).toBe(400);
    expect(missing.body.errors).toEqual({ reason: 'required' });

    const blank = await fire(IT, dossier.id, E.MATERIEL_REFUSE, '    ');
    expect(blank.body.errors).toEqual({ reason: 'required' });

    const short = await fire(IT, dossier.id, E.MATERIEL_REFUSE, 'non');
    expect(short.body.errors).toEqual({ reason: 'tooShort' });

    const refused = await fire(IT, dossier.id, E.MATERIEL_REFUSE, 'Poste non budgété en 2027');
    expect(refused.status).toBe(200);

    // Le demandeur (RH) voit l'état final et le motif.
    const seen = await getDossier(RH, dossier.id);
    expect(seen.body).toMatchObject({
      state: S.REFUSE,
      status: REFUSEE,
      owner: null,
      lastReason: 'Poste non budgété en 2027',
      allowedEvents: [],
    });

    // État final : plus aucune transition possible (409).
    expect((await fire(IT, dossier.id, E.MATERIEL_DISPONIBLE)).status).toBe(409);
  });

  it('refuse un motif sur un événement qui n’en prévoit pas', async () => {
    const dossier = await createDossier();
    const res = await fire(IT, dossier.id, E.DEMANDE_SOUMISE, 'texte inattendu');
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({ reason: 'notAllowed' });
  });
});

describe('Transitions interdites (409) et événements inconnus (400)', () => {
  it('refuse la reprise d’un dossier qui n’est pas en pause', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    expect((await fire(IT, dossier.id, E.MATERIEL_RECU)).status).toBe(409);
  });

  it('refuse de sauter la vérification du matériel', async () => {
    const dossier = await createDossier();
    expect((await fire(IT, dossier.id, E.COMPTE_ACTIVE)).status).toBe(409);
  });

  it('refuse un événement inconnu', async () => {
    const dossier = await createDossier();
    const res = await fire(IT, dossier.id, 'SAUTER_ETAPE' as E);
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({ event: 'invalid' });
  });
});

describe('Journal d’audit (même transaction que le changement d’état)', () => {
  it('écrit qui, quoi, quand, état avant et après pour chaque transition', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    await fire(IT, dossier.id, E.MATERIEL_INDISPONIBLE, 'Commande en cours');

    const rows = await t.prisma.transitionAudit.findMany({
      where: { dossierId: dossier.id },
      orderBy: { occurredAt: 'asc' },
      include: { actor: true },
    });
    expect(rows.map((r) => [r.event, r.fromState, r.toState, r.actorRole, r.actor?.email])).toEqual(
      [
        ['DOSSIER_CREE', S.INITIALISE, S.INITIALISE, Role.RH, RH.email],
        [E.DEMANDE_SOUMISE, S.INITIALISE, S.VERIFICATION_MATERIEL, Role.IT, IT.email],
        [E.MATERIEL_INDISPONIBLE, S.VERIFICATION_MATERIEL, S.EN_PAUSE, Role.IT, IT.email],
      ],
    );
    expect(rows[2]?.metadata).toEqual({ reason: 'Commande en cours' });
    for (const row of rows) {
      expect(row.actorType).toBe('USER');
      expect(row.occurredAt).toBeInstanceOf(Date);
    }
  });

  it('une transition refusée ne change pas l’état et n’écrit aucune ligne d’audit', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    const before = await auditCount(dossier.id);

    expect((await fire(IT, dossier.id, E.MATERIEL_REFUSE)).status).toBe(400);
    expect((await fire(RH, dossier.id, E.MATERIEL_DISPONIBLE)).status).toBe(403);
    expect((await fire(IT, dossier.id, E.MATERIEL_RECU)).status).toBe(409);

    expect(await auditCount(dossier.id)).toBe(before);
    const row = await t.prisma.dossier.findUniqueOrThrow({ where: { id: dossier.id } });
    expect(row.state).toBe(S.VERIFICATION_MATERIEL);
  });

  it('deux décisions simultanées : une seule réussit, l’autre est refusée (409)', async () => {
    const dossier = await createDossier();
    await fire(IT, dossier.id, E.DEMANDE_SOUMISE);
    const before = await auditCount(dossier.id);

    const results = await Promise.all([
      fire(IT, dossier.id, E.MATERIEL_DISPONIBLE),
      fire(IT, dossier.id, E.MATERIEL_REFUSE, 'Refus concurrent pour le test'),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await auditCount(dossier.id)).toBe(before + 1);
  });
});

describe('Visibilité selon le rôle', () => {
  it('le manager voit les dossiers de son équipe, pas ceux des autres (404)', async () => {
    const dossier = await createDossier();
    expect((await getDossier(MANAGER, dossier.id)).status).toBe(200);
    expect((await getDossier(OTHER_MANAGER, dossier.id)).status).toBe(404);
  });

  it('« Mes demandes » ne liste que les demandes créées par l’utilisateur', async () => {
    const mine = await createDossier(RH_ET_IT);
    const res = await request(t.app.getHttpServer())
      .get('/dossiers?mine=true')
      .set('Authorization', await auth(RH_ET_IT));
    expect(res.status).toBe(200);
    const ids = (res.body as DossierDetail[]).map((d) => d.id);
    expect(ids).toContain(mine.id);
    expect((res.body as DossierDetail[]).every((d) => d.createdBy.id === mine.createdBy.id)).toBe(
      true,
    );
  });

  it('les RH obtiennent la liste des managers pour le formulaire', async () => {
    const res = await request(t.app.getHttpServer())
      .get('/dossiers/managers')
      .set('Authorization', await auth(RH));
    expect(res.status).toBe(200);
    expect(res.body.map((p: { displayName: string }) => p.displayName)).toEqual(
      expect.arrayContaining([MANAGER.name, OTHER_MANAGER.name]),
    );
  });
});

describe('Isolation de la base de test', () => {
  it('les données de test sont écrites dans le schéma e2e, jamais dans public (démonstration)', async () => {
    const [inPublic] = await t.prisma.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(*) AS n FROM public."User" WHERE email LIKE '%.e2e@example.com'`;
    const [inE2e] = await t.prisma.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(*) AS n FROM e2e."User" WHERE email LIKE '%.e2e@example.com'`;
    expect(Number(inPublic?.n)).toBe(0);
    expect(Number(inE2e?.n)).toBeGreaterThan(0);
  });
});
