import { Controller, Get } from '@nestjs/common';
import type { MeResponse } from '@epochflow/shared';
import type { AuthenticatedUser } from './auth.types.js';
import { CurrentUser } from './decorators.js';

@Controller('me')
export class AuthController {
  /** Utilisateur connecté et rôles reconnus par l'API. */
  @Get()
  me(@CurrentUser() user: AuthenticatedUser): MeResponse {
    return { id: user.id, email: user.email, displayName: user.displayName, roles: user.roles };
  }
}
