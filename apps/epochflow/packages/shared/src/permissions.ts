import { Role } from './roles.js';
import { DossierEvent } from './states.js';

/**
 * Acteur d'un événement : un rôle humain (Keycloak) ou le Système (jobs BullMQ, relances).
 * Source : tableau « Acteurs et responsabilités » du cadrage. « Système » n'est pas un rôle de
 * connexion : c'est un acteur technique, inscrit comme tel dans le journal d'audit (décision Phase 0).
 */
export const SYSTEM_ACTOR = 'SYSTEME' as const;
export type EventActor = Role | typeof SYSTEM_ACTOR;

/**
 * Qui peut déclencher chaque événement. Source unique : l'API refuse (403) tout autre rôle,
 * et l'interface ne propose l'action qu'aux rôles listés.
 */
export const EVENT_ACTORS: Readonly<Record<DossierEvent, readonly EventActor[]>> = {
  // [HYPOTHÈSE] L'IT « prend en charge » la demande : le statut Envoyée reste ainsi visible
  // jusqu'à ce que l'IT commence la vérification (séquence : « 2. Vérifier disponibilité »).
  [DossierEvent.DEMANDE_SOUMISE]: [Role.IT],
  [DossierEvent.MATERIEL_DISPONIBLE]: [Role.IT],
  [DossierEvent.MATERIEL_INDISPONIBLE]: [Role.IT],
  [DossierEvent.MATERIEL_REFUSE]: [Role.IT],
  [DossierEvent.MATERIEL_TOUJOURS_MANQUANT]: [SYSTEM_ACTOR],
  [DossierEvent.MATERIEL_RECU]: [Role.IT],
  [DossierEvent.COMPTE_ACTIVE]: [Role.IT],
  // Le PDF fait foi (décision Phase 0, C3) : les RH notifient le départ.
  [DossierEvent.DEPART_NOTIFIE]: [Role.RH],
  [DossierEvent.PLANIFICATION_EFFECTUEE]: [SYSTEM_ACTOR],
  [DossierEvent.SURVEILLANCE_TICK]: [SYSTEM_ACTOR],
  [DossierEvent.LIMITE_ATTEINTE]: [SYSTEM_ACTOR],
  [DossierEvent.CLOTURE_CONFIRMEE]: [Role.IT],
  [DossierEvent.ARCHIVAGE_TERMINE]: [SYSTEM_ACTOR],
};

/**
 * Séparation des rôles : l'auteur d'une demande ne peut pas la valider lui-même, même s'il cumule
 * plusieurs rôles. Ces événements sont refusés (403) quand l'acteur est le créateur du dossier.
 */
export const SEPARATION_OF_DUTIES_EVENTS: readonly DossierEvent[] = [
  DossierEvent.DEMANDE_SOUMISE,
  DossierEvent.MATERIEL_DISPONIBLE,
  DossierEvent.MATERIEL_INDISPONIBLE,
  DossierEvent.MATERIEL_REFUSE,
  DossierEvent.MATERIEL_RECU,
  DossierEvent.COMPTE_ACTIVE,
];

/** Événements dont le motif est obligatoire (texte libre, sans donnée personnelle). */
export const REASON_REQUIRED_EVENTS: readonly DossierEvent[] = [DossierEvent.MATERIEL_REFUSE];

/** Événements qui acceptent un motif facultatif. */
export const REASON_ALLOWED_EVENTS: readonly DossierEvent[] = [
  DossierEvent.MATERIEL_REFUSE,
  DossierEvent.MATERIEL_INDISPONIBLE,
];

export const REASON_MIN_LENGTH = 5;
export const REASON_MAX_LENGTH = 500;

/** Indique si un utilisateur portant `roles` peut déclencher `event` (hors séparation des rôles). */
export function canRolesTrigger(roles: readonly Role[], event: DossierEvent): boolean {
  return EVENT_ACTORS[event].some((actor) => actor !== SYSTEM_ACTOR && roles.includes(actor));
}

/**
 * Décision de l'IT sur la vérification du matériel (F1 : Accepté, Refusé, En attente),
 * traduite en événement de la machine.
 */
export const HardwareDecision = {
  ACCEPTE: 'ACCEPTE',
  REFUSE: 'REFUSE',
  EN_ATTENTE: 'EN_ATTENTE',
} as const;

export type HardwareDecision = (typeof HardwareDecision)[keyof typeof HardwareDecision];

export const DECISION_EVENTS: Readonly<Record<HardwareDecision, DossierEvent>> = {
  [HardwareDecision.ACCEPTE]: DossierEvent.MATERIEL_DISPONIBLE,
  [HardwareDecision.REFUSE]: DossierEvent.MATERIEL_REFUSE,
  [HardwareDecision.EN_ATTENTE]: DossierEvent.MATERIEL_INDISPONIBLE,
};
