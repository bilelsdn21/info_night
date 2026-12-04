import { DossierState } from './states.js';

/**
 * Les 5 statuts visibles du cadrage (« Machine à états et statuts »), inchangés.
 * Envoyée = INITIALISE | En pause = EN_PAUSE | Validée = ACTIF | Clôturée = COMPTE_CLOTURE et FIN |
 * En cours = tous les autres états.
 * Les libellés affichés sont traduits côté front (clé i18n `status.<valeur>`).
 */
export const UiStatus = {
  ENVOYEE: 'ENVOYEE',
  EN_COURS: 'EN_COURS',
  EN_PAUSE: 'EN_PAUSE',
  VALIDEE: 'VALIDEE',
  CLOTUREE: 'CLOTUREE',
} as const;

export type UiStatus = (typeof UiStatus)[keyof typeof UiStatus];

/**
 * Statut affiché EN PLUS des 5 statuts du cadrage, qui ne prévoit pas le refus [HYPOTHÈSE].
 * Affiché avec texte, icône et couleur `alerte`.
 */
export const REFUSEE = 'REFUSEE' as const;

/** Statut affichable : l'un des 5 statuts du cadrage, ou « Refusée ». */
export type DisplayStatus = UiStatus | typeof REFUSEE;

export const ALL_DISPLAY_STATUSES: readonly DisplayStatus[] = [...Object.values(UiStatus), REFUSEE];

export function toDisplayStatus(state: DossierState): DisplayStatus {
  switch (state) {
    case DossierState.INITIALISE:
      return UiStatus.ENVOYEE;
    case DossierState.EN_PAUSE:
      return UiStatus.EN_PAUSE;
    case DossierState.ACTIF:
      return UiStatus.VALIDEE;
    case DossierState.COMPTE_CLOTURE:
    case DossierState.FIN:
      // FIN est le point final technique après la clôture (décision Phase 0) : statut Clôturée.
      return UiStatus.CLOTUREE;
    case DossierState.REFUSE:
      return REFUSEE;
    default:
      return UiStatus.EN_COURS;
  }
}
