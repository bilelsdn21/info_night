import { Role } from './roles.js';
import { SYSTEM_ACTOR, type EventActor } from './permissions.js';
import { DossierState } from './states.js';

/**
 * Les 8 étapes du parcours (PDF, « Parcours du collaborateur »), en deux phases.
 * Clé i18n côté front : `step.<valeur>`.
 */
export const JourneyStep = {
  DEMANDE_ARRIVEE: 'DEMANDE_ARRIVEE',
  VERIFIER_MATERIEL: 'VERIFIER_MATERIEL',
  CREER_COMPTE: 'CREER_COMPTE',
  RECAP_ET_KIT: 'RECAP_ET_KIT',
  NOTIFIER_DEPART: 'NOTIFIER_DEPART',
  BOITE_MAIL_SURVEILLEE: 'BOITE_MAIL_SURVEILLEE',
  RELANCER_IT_MANAGER: 'RELANCER_IT_MANAGER',
  CLOTURER_ARCHIVER: 'CLOTURER_ARCHIVER',
} as const;

export type JourneyStep = (typeof JourneyStep)[keyof typeof JourneyStep];

export const ALL_STEPS: readonly JourneyStep[] = Object.values(JourneyStep);

/**
 * Correspondance état -> étape du parcours [HYPOTHÈSE] (Phase 0, point C8) :
 * la pause et le refus appartiennent à l'étape « Vérifier le matériel » (bifurcation du PDF).
 */
export const STATE_STEP: Readonly<Record<DossierState, JourneyStep>> = {
  [DossierState.INITIALISE]: JourneyStep.DEMANDE_ARRIVEE,
  [DossierState.VERIFICATION_MATERIEL]: JourneyStep.VERIFIER_MATERIEL,
  [DossierState.EN_PAUSE]: JourneyStep.VERIFIER_MATERIEL,
  [DossierState.REFUSE]: JourneyStep.VERIFIER_MATERIEL,
  [DossierState.COMPTE_EN_CREATION]: JourneyStep.CREER_COMPTE,
  [DossierState.ACTIF]: JourneyStep.RECAP_ET_KIT,
  [DossierState.DESACTIVATION_ARCHIVAGE]: JourneyStep.NOTIFIER_DEPART,
  [DossierState.BOITE_MAIL_SURVEILLEE]: JourneyStep.BOITE_MAIL_SURVEILLEE,
  [DossierState.RELANCES_ALERTES]: JourneyStep.RELANCER_IT_MANAGER,
  [DossierState.COMPTE_CLOTURE]: JourneyStep.CLOTURER_ARCHIVER,
  [DossierState.FIN]: JourneyStep.CLOTURER_ARCHIVER,
};

/**
 * Responsable actuel de chaque état : l'acteur dont on attend la prochaine action.
 * `null` pour les états finaux (aucune action attendue).
 */
export const STATE_OWNER: Readonly<Record<DossierState, EventActor | null>> = {
  [DossierState.INITIALISE]: Role.IT,
  [DossierState.VERIFICATION_MATERIEL]: Role.IT,
  [DossierState.EN_PAUSE]: Role.IT,
  [DossierState.REFUSE]: null,
  [DossierState.COMPTE_EN_CREATION]: Role.IT,
  // Période d'activité : la prochaine action est la notification de départ par les RH.
  [DossierState.ACTIF]: Role.RH,
  [DossierState.DESACTIVATION_ARCHIVAGE]: SYSTEM_ACTOR,
  [DossierState.BOITE_MAIL_SURVEILLEE]: SYSTEM_ACTOR,
  [DossierState.RELANCES_ALERTES]: Role.IT,
  [DossierState.COMPTE_CLOTURE]: SYSTEM_ACTOR,
  [DossierState.FIN]: null,
};
