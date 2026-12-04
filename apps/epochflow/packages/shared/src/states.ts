/**
 * États du dossier collaborateur.
 * Source : <machine_a_etats> du cadrage (9 états + FIN, point final technique).
 * Seule évolution : REFUSE (refus du matériel par l'IT), décidée le 2026-12-04 [HYPOTHÈSE].
 */
export const DossierState = {
  INITIALISE: 'INITIALISE',
  VERIFICATION_MATERIEL: 'VERIFICATION_MATERIEL',
  EN_PAUSE: 'EN_PAUSE',
  COMPTE_EN_CREATION: 'COMPTE_EN_CREATION',
  ACTIF: 'ACTIF',
  DESACTIVATION_ARCHIVAGE: 'DESACTIVATION_ARCHIVAGE',
  BOITE_MAIL_SURVEILLEE: 'BOITE_MAIL_SURVEILLEE',
  RELANCES_ALERTES: 'RELANCES_ALERTES',
  COMPTE_CLOTURE: 'COMPTE_CLOTURE',
  FIN: 'FIN',
  /** [HYPOTHÈSE] Évolution hors cadrage : refus motivé de l'IT. État final, visible du demandeur. */
  REFUSE: 'REFUSE',
} as const;

export type DossierState = (typeof DossierState)[keyof typeof DossierState];

export const ALL_STATES: readonly DossierState[] = Object.values(DossierState);

/**
 * Événements qui déclenchent les transitions de <machine_a_etats>.
 * Le commentaire rappelle le libellé du diagramme d'états.
 */
export const DossierEvent = {
  /** INITIALISE -> VERIFICATION_MATERIEL : demande de compte et de matériel */
  DEMANDE_SOUMISE: 'DEMANDE_SOUMISE',
  /** VERIFICATION_MATERIEL -> COMPTE_EN_CREATION : [matériel disponible] */
  MATERIEL_DISPONIBLE: 'MATERIEL_DISPONIBLE',
  /** VERIFICATION_MATERIEL -> REFUSE : refus motivé de l'IT (motif obligatoire) [HYPOTHÈSE] */
  MATERIEL_REFUSE: 'MATERIEL_REFUSE',
  /** VERIFICATION_MATERIEL -> EN_PAUSE : [matériel indisponible] / demande d'investissement */
  MATERIEL_INDISPONIBLE: 'MATERIEL_INDISPONIBLE',
  /** EN_PAUSE -> EN_PAUSE : [toujours manquant] / dossier suspendu */
  MATERIEL_TOUJOURS_MANQUANT: 'MATERIEL_TOUJOURS_MANQUANT',
  /** EN_PAUSE -> COMPTE_EN_CREATION : achat validé et matériel reçu */
  MATERIEL_RECU: 'MATERIEL_RECU',
  /** COMPTE_EN_CREATION -> ACTIF : compte activé */
  COMPTE_ACTIVE: 'COMPTE_ACTIVE',
  /** ACTIF -> DESACTIVATION_ARCHIVAGE : notification de départ */
  DEPART_NOTIFIE: 'DEPART_NOTIFIE',
  /** DESACTIVATION_ARCHIVAGE -> BOITE_MAIL_SURVEILLEE : planification (échéance + rétention) */
  PLANIFICATION_EFFECTUEE: 'PLANIFICATION_EFFECTUEE',
  /** BOITE_MAIL_SURVEILLEE -> BOITE_MAIL_SURVEILLEE : surveillance (temps restant >= limite) */
  SURVEILLANCE_TICK: 'SURVEILLANCE_TICK',
  /** BOITE_MAIL_SURVEILLEE -> RELANCES_ALERTES : [temps restant < limite] */
  LIMITE_ATTEINTE: 'LIMITE_ATTEINTE',
  /** RELANCES_ALERTES -> COMPTE_CLOTURE : confirmation de clôture par l'IT */
  CLOTURE_CONFIRMEE: 'CLOTURE_CONFIRMEE',
  /** COMPTE_CLOTURE -> FIN : archivage sécurisé et notification aux RH */
  ARCHIVAGE_TERMINE: 'ARCHIVAGE_TERMINE',
} as const;

export type DossierEvent = (typeof DossierEvent)[keyof typeof DossierEvent];
