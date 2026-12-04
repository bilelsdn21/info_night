import type { Page, Route } from '@playwright/test';
import {
  type AuditEntry,
  type CreateDossierInput,
  DossierEvent,
  DossierState,
  type DossierDetail,
  type MeResponse,
  type PersonRef,
  ALL_ONBOARDING_STEPS,
  type OnboardingStep,
  REASON_REQUIRED_EVENTS,
  type RetentionLevel,
  ScheduledJob,
  Role,
  SEPARATION_OF_DUTIES_EVENTS,
  STATE_OWNER,
  STATE_STEP,
  type TransitionInput,
  canRolesTrigger,
  toDisplayStatus,
} from '@epochflow/shared';
import { allowedEvents, isTransitionAllowed, nextState } from '@epochflow/workflow';

/**
 * API factice en mémoire pour les tests d'interface. Elle s'appuie sur les mêmes règles que
 * l'API réelle (machine XState, droits par événement, séparation des rôles) : les tests
 * vérifient l'interface, l'API étant couverte par ses propres tests e2e (Jest + Postgres).
 * Données fictives uniquement.
 */

export const PEOPLE = {
  rh: {
    id: '00000000-0000-4000-8000-000000000001',
    displayName: 'Camille Laurent',
    email: 'rh@example.com',
    roles: [Role.RH],
  },
  it: {
    id: '00000000-0000-4000-8000-000000000002',
    displayName: 'Noah Petit',
    email: 'it@example.com',
    roles: [Role.IT],
  },
  manager: {
    id: '00000000-0000-4000-8000-000000000003',
    displayName: 'Sofia Rossi',
    email: 'manager@example.com',
    roles: [Role.MANAGER],
  },
  collaborateur: {
    id: '00000000-0000-4000-8000-000000000004',
    displayName: 'Lina Haddad',
    email: 'lina@example.com',
    roles: [Role.COLLABORATEUR],
  },
} satisfies Record<string, MeResponse>;

export type Persona = keyof typeof PEOPLE;

const DOSSIER_ID = '11111111-1111-4111-8111-111111111111';

interface StoredDossier extends Pick<
  DossierDetail,
  | 'id'
  | 'reference'
  | 'state'
  | 'collaboratorName'
  | 'jobTitle'
  | 'countryCode'
  | 'startDate'
  | 'createdBy'
  | 'manager'
  | 'lastActionAt'
  | 'createdAt'
  | 'equipmentNeeds'
  | 'audit'
> {
  accountEmail?: string;
  departureDate?: string;
  retentionLevel?: RetentionLevel;
  onboardingDone?: Set<OnboardingStep>;
  createdById: string;
}

function person(p: MeResponse): PersonRef {
  return { id: p.id, displayName: p.displayName };
}

function entry(
  dossier: StoredDossier,
  event: AuditEntry['event'],
  actor: MeResponse,
  role: Role,
  toState: DossierState,
  reason: string | null,
): AuditEntry {
  return {
    id: `audit-${dossier.audit.length + 1}`,
    event,
    fromState: dossier.state,
    toState,
    actorType: 'USER',
    actor: person(actor),
    actorRole: role,
    occurredAt: new Date().toISOString(),
    reason,
  };
}

export class FakeApi {
  private readonly dossiers = new Map<string, StoredDossier>();
  private counter = 0;
  /** Corps des requêtes de transition reçues, pour vérifier ce que l'interface envoie. */
  readonly transitions: TransitionInput[] = [];
  /** Forcer la prochaine transition à échouer en 409 (modification concurrente). */
  conflictOnNextTransition = false;

  constructor(private readonly me: MeResponse) {}

  /** Dossier existant, créé par les RH, à l'état donné. */
  seed(state: DossierState = DossierState.INITIALISE, reason: string | null = null): string {
    const now = new Date().toISOString();
    const dossier: StoredDossier = {
      id: DOSSIER_ID,
      reference: 'DOS-2026-0001',
      state: DossierState.INITIALISE,
      collaboratorName: 'Elena Novak',
      jobTitle: 'Ingénieure HVAC',
      countryCode: 'DE',
      startDate: '2027-01-11',
      createdBy: person(PEOPLE.rh),
      createdById: PEOPLE.rh.id,
      manager: person(PEOPLE.manager),
      lastActionAt: now,
      createdAt: now,
      equipmentNeeds: 'Ordinateur portable, écran 27 pouces',
      audit: [],
    };
    dossier.audit.push(
      entry(dossier, 'DOSSIER_CREE', PEOPLE.rh, Role.RH, DossierState.INITIALISE, null),
    );
    if (state !== DossierState.INITIALISE) {
      const path: Partial<Record<DossierState, DossierEvent[]>> = {
        [DossierState.VERIFICATION_MATERIEL]: [DossierEvent.DEMANDE_SOUMISE],
        [DossierState.EN_PAUSE]: [DossierEvent.DEMANDE_SOUMISE, DossierEvent.MATERIEL_INDISPONIBLE],
        [DossierState.REFUSE]: [DossierEvent.DEMANDE_SOUMISE, DossierEvent.MATERIEL_REFUSE],
        [DossierState.COMPTE_EN_CREATION]: [
          DossierEvent.DEMANDE_SOUMISE,
          DossierEvent.MATERIEL_DISPONIBLE,
        ],
        [DossierState.ACTIF]: [
          DossierEvent.DEMANDE_SOUMISE,
          DossierEvent.MATERIEL_DISPONIBLE,
          DossierEvent.COMPTE_ACTIVE,
        ],
      };
      for (const event of path[state] ?? []) {
        const to = nextState(dossier.state, event);
        const withReason = event === DossierEvent.DEMANDE_SOUMISE ? null : reason;
        dossier.audit.push(entry(dossier, event, PEOPLE.it, Role.IT, to, withReason));
        dossier.state = to;
      }
    }
    if (state === DossierState.ACTIF) {
      dossier.accountEmail = PEOPLE.collaborateur.email;
      dossier.onboardingDone = new Set();
    }
    dossier.audit.reverse();
    this.dossiers.set(dossier.id, dossier);
    return dossier.id;
  }

  private detail(d: StoredDossier): DossierDetail {
    const { createdById, onboardingDone, accountEmail, departureDate, retentionLevel, ...rest } = d;
    const isCollaborator =
      this.me.roles.includes(Role.COLLABORATEUR) && accountEmail === this.me.email;
    return {
      ...rest,
      accountEmail: accountEmail ?? null,
      departureDate: departureDate ?? null,
      retentionLevel: retentionLevel ?? null,
      onboarding: onboardingDone
        ? ALL_ONBOARDING_STEPS.map((step) => ({
            step,
            completedAt: onboardingDone.has(step) ? '2026-12-04T09:00:00.000Z' : null,
          }))
        : null,
      canEditOnboarding: d.state === DossierState.ACTIF && isCollaborator,
      scheduled:
        d.state === DossierState.BOITE_MAIL_SURVEILLEE && departureDate
          ? [
              { job: ScheduledJob.RAPPEL, at: `${departureDate}T00:00:00.000Z` },
              { job: ScheduledJob.ECHEANCE, at: `${departureDate}T00:00:00.000Z` },
            ]
          : [],
      status: toDisplayStatus(d.state),
      step: STATE_STEP[d.state],
      owner: STATE_OWNER[d.state],
      lastReason: d.audit.find((a) => a.reason)?.reason ?? null,
      allowedEvents: allowedEvents(d.state).filter(
        (event) =>
          canRolesTrigger(this.me.roles, event) &&
          !(SEPARATION_OF_DUTIES_EVENTS.includes(event) && createdById === this.me.id),
      ),
    };
  }

  /** Simule l'action d'un AUTRE acteur (suivi en temps réel : la page doit se mettre à jour). */
  remote(event: DossierEvent, id = DOSSIER_ID): void {
    const dossier = this.dossiers.get(id);
    if (!dossier) throw new Error('Dossier absent');
    const to = nextState(dossier.state, event);
    dossier.audit.unshift(entry(dossier, event, PEOPLE.it, Role.IT, to, null));
    dossier.state = to;
    dossier.lastActionAt = new Date().toISOString();
  }

  async install(page: Page): Promise<void> {
    await page.route('**/api/**', (route) => this.handle(route));
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const method = request.method();
    const json = (status: number, body: unknown) => route.fulfill({ status, json: body });

    if (!request.headers().authorization?.startsWith('Bearer '))
      return json(401, { statusCode: 401 });
    if (method === 'GET' && path === '/me') return json(200, this.me);
    if (method === 'GET' && path === '/dossiers/managers')
      return json(200, [person(PEOPLE.manager)]);
    if (method === 'GET' && path === '/dossiers') {
      return json(
        200,
        [...this.dossiers.values()].map((d) => this.detail(d)),
      );
    }
    if (method === 'POST' && path === '/dossiers') {
      const input = request.postDataJSON() as CreateDossierInput;
      this.counter += 1;
      const now = new Date().toISOString();
      const dossier: StoredDossier = {
        id: `22222222-2222-4222-8222-00000000000${this.counter}`,
        reference: `DOS-2026-000${this.counter + 1}`,
        state: DossierState.INITIALISE,
        collaboratorName: `${input.collaboratorFirstName} ${input.collaboratorLastName}`,
        jobTitle: input.jobTitle,
        countryCode: input.countryCode,
        startDate: input.startDate,
        createdBy: person(this.me),
        createdById: this.me.id,
        manager: person(PEOPLE.manager),
        lastActionAt: now,
        createdAt: now,
        equipmentNeeds: input.equipmentNeeds,
        audit: [],
      };
      dossier.audit.push(
        entry(dossier, 'DOSSIER_CREE', this.me, Role.RH, DossierState.INITIALISE, null),
      );
      this.dossiers.set(dossier.id, dossier);
      return json(201, this.detail(dossier));
    }
    const match = /^\/dossiers\/([^/]+)(\/transitions|\/onboarding\/[A-Z]+)?$/.exec(path);
    const dossier = match?.[1] ? this.dossiers.get(match[1]) : undefined;
    if (!match || !dossier) return json(404, { statusCode: 404 });
    if (method === 'GET' && !match[2]) return json(200, this.detail(dossier));
    const onboarding = /^\/dossiers\/[^/]+\/onboarding\/([A-Z]+)$/.exec(path);
    if (method === 'PUT' && onboarding?.[1] && dossier.onboardingDone) {
      const step = onboarding[1] as OnboardingStep;
      const { done } = request.postDataJSON() as { done: boolean };
      if (done) dossier.onboardingDone.add(step);
      else dossier.onboardingDone.delete(step);
      return json(200, this.detail(dossier));
    }
    if (method === 'POST' && match[2] === '/transitions') {
      const body = request.postDataJSON() as TransitionInput;
      this.transitions.push(body);
      if (this.conflictOnNextTransition || !isTransitionAllowed(dossier.state, body.event)) {
        this.conflictOnNextTransition = false;
        return json(409, { statusCode: 409 });
      }
      if (!this.detail(dossier).allowedEvents.includes(body.event))
        return json(403, { statusCode: 403 });
      if (REASON_REQUIRED_EVENTS.includes(body.event) && !body.reason?.trim()) {
        return json(400, {
          statusCode: 400,
          message: 'Validation',
          errors: { reason: 'required' },
        });
      }
      if (body.event === DossierEvent.COMPTE_ACTIVE) {
        dossier.accountEmail = body.accountEmail;
        dossier.onboardingDone = new Set();
      }
      if (body.event === DossierEvent.DEPART_NOTIFIE) {
        dossier.departureDate = body.departureDate;
        dossier.retentionLevel = body.retentionLevel;
      }
      const to = nextState(dossier.state, body.event);
      const role = this.me.roles[0] ?? Role.IT;
      dossier.audit.unshift(entry(dossier, body.event, this.me, role, to, body.reason ?? null));
      dossier.state = to;
      dossier.lastActionAt = new Date().toISOString();
      // Le Système planifie aussitôt le départ (comme l'API réelle).
      if (to === DossierState.DESACTIVATION_ARCHIVAGE)
        this.remote(DossierEvent.PLANIFICATION_EFFECTUEE, dossier.id);
      return json(200, this.detail(dossier));
    }
    return json(404, { statusCode: 404 });
  }
}

/** Autorité OIDC du build de test (voir `playwright.config.ts`). */
export const TEST_AUTHORITY = 'http://localhost:4173/auth/realms/epochflow';
const STORAGE_KEY = `oidc.user:${TEST_AUTHORITY}:epochflow-web`;

/**
 * Simule une session OIDC déjà ouverte : oidc-client-ts relit l'utilisateur dans sessionStorage.
 * Le jeton est opaque pour la SPA ; seule l'API (ici factice) l'interprète.
 */
export async function signIn(page: Page, persona: Persona): Promise<FakeApi> {
  const me = PEOPLE[persona];
  const api = new FakeApi(me);
  await api.install(page);
  // Le fournisseur d'identité n'est jamais joint dans ces tests (renouvellement compris).
  await page.route('**/auth/**', (route) => route.fulfill({ status: 503, body: '' }));
  const user = {
    id_token: 'test-id-token',
    access_token: `test-access-token-${persona}`,
    token_type: 'Bearer',
    scope: 'openid profile email',
    profile: {
      sub: me.id,
      iss: TEST_AUTHORITY,
      aud: 'epochflow-web',
      exp: 4102444800,
      iat: 1700000000,
    },
    expires_at: 4102444800,
  };
  await page.addInitScript(([key, value]) => window.sessionStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify(user),
  ] as const);
  return api;
}
