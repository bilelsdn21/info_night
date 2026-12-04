import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose';
import { ALL_ROLES, type Role } from '@epochflow/shared';
import type { AppEnv } from '../../config/env.js';
import { JWKS_KEY_RESOLVER } from './auth.constants.js';
import type { VerifiedClaims } from './auth.types.js';

/** Lit une valeur par chemin pointé (ex. `realm_access.roles`). */
function readPath(payload: JWTPayload, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value && typeof value === 'object' && key in value) {
      return (value as Record<string, unknown>)[key];
    }
    return undefined;
  }, payload);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Vérifie un jeton d'accès OIDC : signature (JWKS), émetteur, audience, expiration.
 * Aucune dépendance à Keycloak : Entra ID fonctionne en changeant les variables OIDC_*.
 */
@Injectable()
export class TokenVerifierService {
  constructor(
    @Inject(JWKS_KEY_RESOLVER) private readonly keys: JWTVerifyGetKey,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  /** Lève une erreur si le jeton est invalide ; le garde la traduit en 401. */
  async verify(token: string): Promise<VerifiedClaims> {
    const { payload } = await jwtVerify(token, this.keys, {
      issuer: this.config.get('OIDC_ISSUER', { infer: true }),
      audience: this.config.get('OIDC_AUDIENCE', { infer: true }),
      algorithms: ['RS256'],
    });

    const sub = asString(payload.sub);
    const email = asString(payload.email) ?? asString(payload.preferred_username);
    if (!sub || !email) {
      throw new Error('Jeton sans identifiant (sub) ou sans adresse e-mail.');
    }

    const rawRoles = readPath(payload, this.config.get('OIDC_ROLES_CLAIM', { infer: true }));
    const roles = Array.isArray(rawRoles)
      ? ALL_ROLES.filter((role): role is Role => rawRoles.includes(role))
      : [];

    const fullName = [asString(payload.given_name), asString(payload.family_name)]
      .filter(Boolean)
      .join(' ');
    const displayName = asString(payload.name) ?? (fullName || email);

    return { sub, email, displayName, roles };
  }
}
