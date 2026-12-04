import type { Request } from 'express';
import type { Role } from '@epochflow/shared';

/** Utilisateur authentifié : identité en base + rôles issus du jeton OIDC (source de vérité). */
export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  roles: Role[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

/** Claims utiles d'un jeton d'accès, après vérification de la signature. */
export interface VerifiedClaims {
  sub: string;
  email: string;
  displayName: string;
  roles: Role[];
}
