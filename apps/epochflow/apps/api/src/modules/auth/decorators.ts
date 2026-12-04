import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Role } from '@epochflow/shared';
import { IS_PUBLIC_KEY, ROLES_KEY } from './auth.constants.js';
import type { AuthenticatedRequest, AuthenticatedUser } from './auth.types.js';

/** Route accessible sans jeton (ex. GET /health). Tout le reste exige un jeton valide. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Restreint une route aux rôles listés (au moins un). Sans @Roles, tout utilisateur connecté passe. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Injecte l'utilisateur authentifié (posé par AuthGuard). */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) {
      // Ne peut arriver que sur une route @Public : erreur de programmation.
      throw new Error('CurrentUser utilisé sur une route sans authentification.');
    }
    return user;
  },
);
