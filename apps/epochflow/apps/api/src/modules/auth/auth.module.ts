import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { createRemoteJWKSet } from 'jose';
import type { AppEnv } from '../../config/env.js';
import { JWKS_KEY_RESOLVER } from './auth.constants.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import { TokenVerifierService } from './token-verifier.service.js';
import { UserSyncService } from './user-sync.service.js';

/**
 * Authentification OIDC (jetons Bearer vérifiés par JWKS) et RBAC (@Roles()).
 * Ordre des gardes globaux : AuthGuard (401) puis RolesGuard (403).
 */
@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: JWKS_KEY_RESOLVER,
      inject: [ConfigService],
      // Clés lues par l'URL interne, mises en cache et renouvelées par jose.
      useFactory: (config: ConfigService<AppEnv, true>) =>
        createRemoteJWKSet(new URL(config.get('OIDC_JWKS_URI', { infer: true }))),
    },
    TokenVerifierService,
    UserSyncService,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
