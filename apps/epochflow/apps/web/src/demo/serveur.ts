/**
 * Démonstration en ligne : le même parcours, sans serveur à installer.
 * Les règles sont celles du projet (machine XState, droits par événement, séparation des rôles, validation).
 * Les données sont fictives et restent dans ce navigateur. Deux onglets = deux personnes, suivies en temps réel.
 */
import {
  ALL_ONBOARDING_STEPS, DOSSIER_CREATED_EVENT, DossierEvent as Ev, DossierState as St, REASON_ALLOWED_EVENTS, REASON_MIN_LENGTH, REASON_REQUIRED_EVENTS,
  RetentionLevel, Role, SEPARATION_OF_DUTIES_EVENTS, STATE_OWNER, STATE_STEP, ScheduledJob, SystemAuditEvent, canRolesTrigger, toDisplayStatus,
  type AuditEntry, type DossierDetail, type DossierSummary, type MeResponse, type OnboardingStep, type TransitionInput,
} from '@epochflow/shared';
import { allowedEvents, isTransitionAllowed, nextState } from '@epochflow/workflow';
import { BadRequestException, validateCreateDossier, validateTransitionFields } from './validation';
import { activationEmail, departureReminderEmail, type MailContent } from './mails';

const qui = (n: number, displayName: string, email: string, role: Role): MeResponse => ({ id: `00000000-0000-4000-8000-00000000000${n}`, displayName, email, roles: [role] });
export const PERSONNES = {
  rh: qui(1, 'Camille Laurent', 'rh@example.com', Role.RH),
  it: qui(2, 'Noah Petit', 'it@example.com', Role.IT),
  manager: qui(3, 'Sofia Rossi', 'manager@example.com', Role.MANAGER),
  collaborateur: qui(4, 'Lina Haddad', 'lina@example.com', Role.COLLABORATEUR),
} as const;
export type Persona = keyof typeof PERSONNES;
const ref = (p: MeResponse) => ({ id: p.id, displayName: p.displayName });

interface Dossier {
  id: string; reference: string; state: St; nom: string; jobTitle: string; countryCode: string; startDate: string; equipmentNeeds: string;
  createdById: string; createdAt: string; lastActionAt: string; audit: AuditEntry[]; faits: string[];
  accountEmail: string | null; departureDate: string | null; retentionLevel: RetentionLevel | null; purgeAt: string | null; onboarding: Partial<Record<OnboardingStep, string>> | null; rappel: boolean;
}
export interface Courriel extends MailContent { a: string; le: string; lu?: boolean }
interface Base { dossiers: Dossier[]; mails: Courriel[]; n: number }
const CLE = 'epochflow.demo', JOUR = 864e5;
const jour = (j: number) => new Date(Date.now() + j * JOUR).toISOString().slice(0, 10);
let memoire: Base | null = null;
const lire = (): Base => { try { const t = localStorage.getItem(CLE); if (t) return JSON.parse(t) as Base; } catch { /* stockage bloqué : en mémoire */ } return memoire ?? depart(); };
const ecrire = (b: Base) => { memoire = b; try { localStorage.setItem(CLE, JSON.stringify(b)); } catch { /* en mémoire */ } window.dispatchEvent(new Event('epochflow')); };
export const courriels = () => lire().mails;
export const recommencer = () => ecrire(depart());

const note = (d: Dossier, event: AuditEntry['event'], to: St, par: MeResponse | null, reason: string | null = null) => {
  d.audit.unshift({ id: `a-${d.id}-${d.audit.length}`, event, fromState: d.state, toState: to, actorType: par ? 'USER' : 'SYSTEM', actor: par && ref(par), actorRole: par?.roles[0] ?? null, occurredAt: new Date().toISOString(), reason });
  d.state = to; d.lastActionAt = new Date().toISOString();
};
const passer = (d: Dossier, ev: Ev, par: MeResponse | null, reason: string | null = null) => note(d, ev, nextState(d.state, ev), par, reason);
const envoyer = (b: Base, a: string, m: MailContent) => b.mails.unshift({ ...m, a, le: new Date().toISOString() });
const url = () => window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '');

function creer(b: Base, i: ReturnType<typeof validateCreateDossier>, par: MeResponse): Dossier {
  b.n += 1; const now = new Date().toISOString();
  const d: Dossier = { id: `11111111-1111-4111-8111-${String(b.n).padStart(12, '0')}`, reference: `DOS-2026-${String(b.n).padStart(4, '0')}`, state: St.INITIALISE, nom: `${i.collaboratorFirstName} ${i.collaboratorLastName}`, jobTitle: i.jobTitle, countryCode: i.countryCode, startDate: i.startDate, equipmentNeeds: i.equipmentNeeds, createdById: par.id, createdAt: now, lastActionAt: now, audit: [], faits: [], accountEmail: null, departureDate: null, retentionLevel: null, purgeAt: null, onboarding: null, rappel: false };
  note(d, DOSSIER_CREATED_EVENT, St.INITIALISE, par); b.dossiers.unshift(d); return d;
}
function activer(b: Base, d: Dossier, email: string) {
  d.accountEmail = email; d.onboarding = {};
  const c = { reference: d.reference, collaboratorName: d.nom, jobTitle: d.jobTitle, startDate: d.startDate, accountEmail: email, managerName: PERSONNES.manager.displayName, appUrl: url() };
  envoyer(b, PERSONNES.rh.email, activationEmail('RH', c)); envoyer(b, PERSONNES.manager.email, activationEmail('MANAGER', c)); envoyer(b, email, activationEmail('COLLABORATEUR', c));
}
/** Trois dossiers fictifs, pour montrer tout de suite une demande, une pause et un compte actif. */
function depart(): Base {
  const b: Base = { dossiers: [], mails: [], n: 0 }, base = { countryCode: 'FR', managerId: PERSONNES.manager.id, startDate: jour(21) };
  const lina = creer(b, { ...base, collaboratorFirstName: 'Lina', collaboratorLastName: 'Haddad', jobTitle: 'Ingénieure qualité', countryCode: 'ES', equipmentNeeds: 'Ordinateur portable' }, PERSONNES.rh);
  passer(lina, Ev.DEMANDE_SOUMISE, PERSONNES.it); passer(lina, Ev.MATERIEL_DISPONIBLE, PERSONNES.it); passer(lina, Ev.COMPTE_ACTIVE, PERSONNES.it); activer(b, lina, PERSONNES.collaborateur.email); note(lina, SystemAuditEvent.RECAPITULATIF_ENVOYE, lina.state, null);
  const omar = creer(b, { ...base, collaboratorFirstName: 'Omar', collaboratorLastName: 'Weiss', jobTitle: 'Technicien de maintenance', countryCode: 'DE', equipmentNeeds: 'Tablette renforcée' }, PERSONNES.rh);
  passer(omar, Ev.DEMANDE_SOUMISE, PERSONNES.it); passer(omar, Ev.MATERIEL_INDISPONIBLE, PERSONNES.it, 'Tablette en rupture : demande d’investissement lancée.');
  creer(b, { ...base, collaboratorFirstName: 'Elena', collaboratorLastName: 'Novak', jobTitle: 'Ingénieure HVAC', equipmentNeeds: 'Ordinateur portable, écran 27 pouces' }, PERSONNES.rh);
  return b;
}

const horizon = (d: Dossier) => {
  const out: DossierDetail['scheduled'] = [];
  if (d.departureDate && d.state === St.BOITE_MAIL_SURVEILLEE) { const fin = Date.parse(d.departureDate), r = fin - 7 * JOUR; if (!d.rappel) out.push({ job: ScheduledJob.RAPPEL, at: new Date(Math.max(r, Date.now())).toISOString() }); out.push({ job: ScheduledJob.ECHEANCE, at: new Date(fin).toISOString() }); }
  if (d.purgeAt && d.state === St.COMPTE_CLOTURE) out.push({ job: ScheduledJob.PURGE, at: d.purgeAt });
  return out;
};
const resume = (d: Dossier): DossierSummary => ({ id: d.id, reference: d.reference, state: d.state, status: toDisplayStatus(d.state), step: STATE_STEP[d.state], owner: STATE_OWNER[d.state], collaboratorName: d.nom, jobTitle: d.jobTitle, countryCode: d.countryCode, startDate: d.startDate, createdBy: ref(PERSONNES.rh), manager: ref(PERSONNES.manager), lastActionAt: d.lastActionAt, createdAt: d.createdAt });
const estLui = (me: MeResponse, d: Dossier) => me.roles.includes(Role.COLLABORATEUR) && d.accountEmail === me.email;
const visible = (me: MeResponse, d: Dossier) => [Role.RH, Role.IT, Role.MANAGER].some((r) => me.roles.includes(r)) || estLui(me, d);
const detail = (me: MeResponse, d: Dossier): DossierDetail => ({
  ...resume(d), equipmentNeeds: d.equipmentNeeds, audit: d.audit, lastReason: d.audit.find((a) => a.reason)?.reason ?? null, accountEmail: d.accountEmail, departureDate: d.departureDate, retentionLevel: d.retentionLevel,
  allowedEvents: allowedEvents(d.state).filter((e) => canRolesTrigger(me.roles, e) && !(SEPARATION_OF_DUTIES_EVENTS.includes(e) && d.createdById === me.id)),
  onboarding: d.onboarding ? ALL_ONBOARDING_STEPS.map((step) => ({ step, completedAt: d.onboarding?.[step] ?? null })) : null, canEditOnboarding: d.state === St.ACTIF && estLui(me, d), scheduled: horizon(d),
});

/** Le Système n'attend pas : avance chaque dossier jusqu'à sa prochaine échéance (rappel, fermeture, purge). */
export function avancerLeTemps(): string[] {
  const b = lire(), faits: string[] = [];
  for (const d of b.dossiers) {
    const prochain = horizon(d)[0]?.job;
    if (prochain === ScheduledJob.RAPPEL) {
      const m = departureReminderEmail({ reference: d.reference, collaboratorName: d.nom, departureDate: d.departureDate ?? '', appUrl: url(), dossierId: d.id });
      envoyer(b, PERSONNES.it.email, m); envoyer(b, PERSONNES.manager.email, m); d.rappel = true; note(d, SystemAuditEvent.RAPPEL_ENVOYE, d.state, null); faits.push(`${d.reference} : rappel envoyé à l'IT et au manager.`);
    } else if (prochain === ScheduledJob.ECHEANCE) { passer(d, Ev.LIMITE_ATTEINTE, null); faits.push(`${d.reference} : échéance atteinte, l'IT doit confirmer la clôture.`); }
    else if (prochain === ScheduledJob.PURGE) { Object.assign(d, { nom: 'Données effacées', jobTitle: '—', equipmentNeeds: '—', accountEmail: null, onboarding: null }); note(d, SystemAuditEvent.DONNEES_PURGEES, d.state, null); passer(d, Ev.ARCHIVAGE_TERMINE, null); faits.push(`${d.reference} : données personnelles effacées (RGPD), dossier archivé.`); }
  }
  ecrire(b); return faits;
}

function repondre(me: MeResponse, methode: string, chemin: string, corps: Record<string, unknown>): [number, unknown] {
  const b = lire(), [route = '', q = ''] = chemin.split('?');
  if (route === '/me') return [200, me];
  if (route === '/dossiers/managers') return [200, [ref(PERSONNES.manager)]];
  if (route === '/dossiers' && methode === 'GET') {
    const mien = (d: Dossier) => d.createdById === me.id || me.roles.includes(Role.MANAGER) || estLui(me, d);
    return [200, b.dossiers.filter((d) => visible(me, d) && (!q.includes('mine=true') || mien(d))).sort((x, y) => y.lastActionAt.localeCompare(x.lastActionAt)).map(resume)];
  }
  if (route === '/dossiers' && methode === 'POST') { if (!me.roles.includes(Role.RH)) return [403, {}]; const d = creer(b, validateCreateDossier(corps), me); ecrire(b); return [201, detail(me, d)]; }
  const m = /^\/dossiers\/([^/]+)(?:\/(transitions|onboarding\/([A-Z]+)))?$/.exec(route), d = b.dossiers.find((x) => x.id === m?.[1]);
  if (!m || !d || !visible(me, d)) return [404, { statusCode: 404 }];
  if (methode === 'GET') return [200, detail(me, d)];
  if (m[3]) {
    if (!detail(me, d).canEditOnboarding || !d.onboarding) return [403, {}];
    const e = m[3] as OnboardingStep; if (corps.done) d.onboarding[e] = new Date().toISOString(); else delete d.onboarding[e]; ecrire(b); return [200, detail(me, d)];
  }
  const t = corps as unknown as TransitionInput;
  if (!isTransitionAllowed(d.state, t.event)) return [409, { statusCode: 409 }];
  if (!detail(me, d).allowedEvents.includes(t.event)) return [403, { statusCode: 403 }];
  const motif = REASON_ALLOWED_EVENTS.includes(t.event) ? (t.reason ?? '').trim() : '';
  if (REASON_REQUIRED_EVENTS.includes(t.event) && motif.length < REASON_MIN_LENGTH) return [400, { statusCode: 400, message: 'Validation', errors: { reason: motif ? 'tooShort' : 'required' } }];
  const champs = validateTransitionFields(t.event, corps, d.countryCode);
  passer(d, t.event, me, motif || null);
  if (champs.accountEmail) { activer(b, d, champs.accountEmail); note(d, SystemAuditEvent.RECAPITULATIF_ENVOYE, d.state, null); }
  if (champs.departureDate) { d.departureDate = champs.departureDate; d.retentionLevel = champs.retentionLevel ?? null; passer(d, Ev.PLANIFICATION_EFFECTUEE, null); }
  if (t.event === Ev.CLOTURE_CONFIRMEE) d.purgeAt = new Date(Date.now() + (d.retentionLevel === RetentionLevel.LONGUE ? 1825 : 365) * JOUR).toISOString();
  ecrire(b); return [200, detail(me, d)];
}

/** L'interface appelle « /api/… » comme en production : on lui répond ici. */
const reseau = window.fetch.bind(window);
window.fetch = async (cible, init) => {
  const u = new URL(typeof cible === 'string' ? cible : cible instanceof URL ? cible.href : cible.url, window.location.href);
  if (!u.pathname.startsWith('/epochflow-api/')) return reseau(cible, init);
  const cle = (new Headers(init?.headers).get('Authorization') ?? '').replace('Bearer ', '') as Persona, me = PERSONNES[cle];
  await new Promise((r) => setTimeout(r, 120));
  let r: [number, unknown];
  try { r = me ? repondre(me, init?.method ?? 'GET', u.pathname.replace('/epochflow-api', '') + u.search, init?.body ? (JSON.parse(init.body as string) as Record<string, unknown>) : {}) : [401, {}]; }
  catch (e) { if (!(e instanceof BadRequestException)) throw e; r = [400, e.body]; }
  return new Response(JSON.stringify(r[1]), { status: r[0], headers: { 'Content-Type': 'application/json' } });
};
