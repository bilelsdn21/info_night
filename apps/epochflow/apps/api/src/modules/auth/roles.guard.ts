import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@epochflow/shared';
import { ROLES_KEY } from './auth.constants.js';
import type { AuthenticatedRequest } from './auth.types.js';

/** Garde global, après AuthGuard : vérifie les rôles exigés par @Roles() (403 sinon). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user || !required.some((role) => user.roles.includes(role))) {
      throw new ForbiddenException("Votre rôle ne permet pas d'accéder à cette ressource.");
    }
    return true;
  }
}
