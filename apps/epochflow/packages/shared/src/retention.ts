/** Niveaux de rétention RGPD (source : <machine_a_etats>, « rétention Standard/Longue »). Durées [À VALIDER] par pays. */
export const RetentionLevel = {
  STANDARD: 'STANDARD',
  LONGUE: 'LONGUE',
} as const;

export type RetentionLevel = (typeof RetentionLevel)[keyof typeof RetentionLevel];
