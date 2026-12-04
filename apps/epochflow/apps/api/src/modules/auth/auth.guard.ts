import {
  Injectable,
  Logger,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './auth.constants.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { TokenVerifierService } from './token-verifier.service.js';
import { UserSyncService } from './user-sync.service.js';

/** Garde global : toute route exige un jeton Bearer valide, sauf celles marquées @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: TokenVerifierService,
    private readonly users: UserSyncService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Authentification requise.');
    }

    let claims;
    try {
      claims = await this.verifier.verify(token);
    } catch (error) {
      this.logger.debug(`Jeton refusé : ${String(error)}`);
      throw new UnauthorizedException('Jeton invalide ou expiré.');
    }
    request.user = await this.users.sync(claims);
    return true;
  }
}
