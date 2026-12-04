import { RetentionLevel } from './retention.js';
import { DossierEvent } from './states.js';

/**
 * Éléments 3 et 4 : activation (récapitulatif, prise en main guidée) et départ maîtrisé.
 */

/** Étapes de la prise en main guidée du collaborateur [HYPOTHÈSE] (clé i18n `onboarding.<clé>`). */
export const OnboardingStep = {
  COMPTE: 'COMPTE',
  MATERIEL: 'MATERIEL',
  OUTILS: 'OUTILS',
  EQUIPE: 'EQUIPE',
  SECURITE: 'SECURITE',
} as const;
export type OnboardingStep = (typeof OnboardingStep)[keyof typeof OnboardingStep];
export const ALL_ONBOARDING_STEPS: readonly OnboardingStep[] = Object.values(OnboardingStep);

export const ALL_RETENTION_LEVELS: readonly RetentionLevel[] = Object.values(RetentionLevel);

/** Champs supplémentaires obligatoires selon l'événement (contrôlés par l'API, 400 par champ). */
export const EVENT_REQUIRED_FIELDS: Partial<
  Readonly<Record<DossierEvent, readonly ('accountEmail' | 'departureDate' | 'retentionLevel')[]>>
> = {
  // L'IT indique l'adresse professionnelle du compte créé : destinataire du récapitulatif.
  [DossierEvent.COMPTE_ACTIVE]: ['accountEmail'],
  [DossierEvent.DEPART_NOTIFIE]: ['departureDate', 'retentionLevel'],
};

/** Événements d'audit sans changement d'état, écrits par le Système. */
export const SystemAuditEvent = {
  RECAPITULATIF_ENVOYE: 'RECAPITULATIF_ENVOYE',
  RAPPEL_ENVOYE: 'RAPPEL_ENVOYE',
  DONNEES_PURGEES: 'DONNEES_PURGEES',
} as const;
export type SystemAuditEvent = (typeof SystemAuditEvent)[keyof typeof SystemAuditEvent];

/** Tâches programmées (BullMQ), affichées dans « Horizon ». */
export const ScheduledJob = {
  RAPPEL: 'RAPPEL',
  ECHEANCE: 'ECHEANCE',
  PURGE: 'PURGE',
} as const;
export type ScheduledJob = (typeof ScheduledJob)[keyof typeof ScheduledJob];
