import { setup } from 'xstate';
import { DossierEvent, DossierState } from '@epochflow/shared';

/**
 * Machine à états du dossier collaborateur.
 *
 * Fidèle à <machine_a_etats> du cadrage : 9 états + FIN (point final technique), 12 transitions.
 * Une seule évolution, validée le 2026-12-04 [HYPOTHÈSE] : le refus motivé de l'IT
 * (VERIFICATION_MATERIEL --MATERIEL_REFUSE--> REFUSE, état final). Total : 11 états, 13 transitions.
 * Les autres évolutions (annulation, boucle d'escalade...) ne sont PAS incluses.
 *
 * Les actions sont des emplacements nommés sans implémentation : l'API les fournira
 * plus tard via `dossierMachine.provide({ actions: { ... } })`.
 */

export type DossierMachineEvent = { [K in DossierEvent]: { type: K } }[DossierEvent];

export interface DossierMachineContext {
  /** Identifiant du dossier (base de données). Vide dans le squelette. */
  dossierId: string | null;
}

export const dossierMachine = setup({
  types: {
    context: {} as DossierMachineContext,
    events: {} as DossierMachineEvent,
    input: {} as { dossierId?: string },
  },
  actions: {
    // Emplacements sans logique métier (phase prototype, étape 1).
    demanderInvestissement: () => {},
    suspendreDossier: () => {},
    envoyerRecapitulatifEtKit: () => {},
    planifierEcheanceEtRetention: () => {},
    relancerItEtManager: () => {},
    archiverEtNotifierRh: () => {},
  },
}).createMachine({
  id: 'dossier',
  initial: DossierState.INITIALISE,
  context: ({ input }) => ({ dossierId: input.dossierId ?? null }),
  states: {
    [DossierState.INITIALISE]: {
      on: {
        // demande de compte et de matériel (RH)
        [DossierEvent.DEMANDE_SOUMISE]: { target: DossierState.VERIFICATION_MATERIEL },
      },
    },
    [DossierState.VERIFICATION_MATERIEL]: {
      on: {
        // [matériel disponible] (IT)
        [DossierEvent.MATERIEL_DISPONIBLE]: { target: DossierState.COMPTE_EN_CREATION },
        // [HYPOTHÈSE] refus motivé (IT) : état final, visible du demandeur
        [DossierEvent.MATERIEL_REFUSE]: { target: DossierState.REFUSE },
        // [matériel indisponible] / demande d'investissement (IT)
        [DossierEvent.MATERIEL_INDISPONIBLE]: {
          target: DossierState.EN_PAUSE,
          actions: 'demanderInvestissement',
        },
      },
    },
    [DossierState.EN_PAUSE]: {
      on: {
        // [toujours manquant] / dossier suspendu (Système)
        [DossierEvent.MATERIEL_TOUJOURS_MANQUANT]: {
          target: DossierState.EN_PAUSE,
          actions: 'suspendreDossier',
        },
        // achat validé et matériel reçu (IT)
        [DossierEvent.MATERIEL_RECU]: { target: DossierState.COMPTE_EN_CREATION },
      },
    },
    [DossierState.COMPTE_EN_CREATION]: {
      on: {
        // compte activé / récapitulatif au Manager et kit au collaborateur (IT puis Système)
        [DossierEvent.COMPTE_ACTIVE]: {
          target: DossierState.ACTIF,
          actions: 'envoyerRecapitulatifEtKit',
        },
      },
    },
    [DossierState.ACTIF]: {
      on: {
        // notification de départ (RH/Manager dans le diagramme ; voir point A1/E5)
        [DossierEvent.DEPART_NOTIFIE]: { target: DossierState.DESACTIVATION_ARCHIVAGE },
      },
    },
    [DossierState.DESACTIVATION_ARCHIVAGE]: {
      on: {
        // planification (échéance + rétention Standard/Longue) (Système)
        [DossierEvent.PLANIFICATION_EFFECTUEE]: {
          target: DossierState.BOITE_MAIL_SURVEILLEE,
          actions: 'planifierEcheanceEtRetention',
        },
      },
    },
    [DossierState.BOITE_MAIL_SURVEILLEE]: {
      on: {
        // surveillance (temps restant >= limite) (Système)
        [DossierEvent.SURVEILLANCE_TICK]: { target: DossierState.BOITE_MAIL_SURVEILLEE },
        // [temps restant < limite] / relancer l'IT et le Manager (Système)
        [DossierEvent.LIMITE_ATTEINTE]: {
          target: DossierState.RELANCES_ALERTES,
          actions: 'relancerItEtManager',
        },
      },
    },
    [DossierState.RELANCES_ALERTES]: {
      on: {
        // confirmation de clôture par l'IT
        [DossierEvent.CLOTURE_CONFIRMEE]: { target: DossierState.COMPTE_CLOTURE },
      },
    },
    [DossierState.COMPTE_CLOTURE]: {
      on: {
        // archivage sécurisé et notification aux RH (Système)
        [DossierEvent.ARCHIVAGE_TERMINE]: {
          target: DossierState.FIN,
          actions: 'archiverEtNotifierRh',
        },
      },
    },
    [DossierState.FIN]: {
      type: 'final',
    },
    [DossierState.REFUSE]: {
      type: 'final',
    },
  },
});
