/**
 * Rôles applicatifs (RBAC).
 * Doivent correspondre exactement aux rôles du realm Keycloak (infra/keycloak/realm-export.json).
 */
export const Role = {
  RH: 'RH',
  IT: 'IT',
  MANAGER: 'MANAGER',
  COLLABORATEUR: 'COLLABORATEUR',
  /** Administration technique du prototype (paramètres, support). Aucun droit métier implicite. */
  ADMIN: 'ADMIN',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ALL_ROLES: readonly Role[] = Object.values(Role);
