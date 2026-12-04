import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedUser, VerifiedClaims } from './auth.types.js';

/**
 * [HYPOTHÈSE] Provisionnement « juste à temps » d'un utilisateur inconnu de la base :
 * pays et fuseau du siège (Herne, Allemagne) en attendant la synchronisation avec l'annuaire.
 */
const DEFAULT_COUNTRY = 'DE';
const DEFAULT_TIMEZONE = 'Europe/Berlin';

/**
 * Relie l'identité OIDC à la table User. Les rôles viennent du jeton à chaque requête :
 * Keycloak (ou Entra ID) reste la seule source des droits ; la base en garde une copie.
 */
@Injectable()
export class UserSyncService {
  constructor(private readonly prisma: PrismaService) {}

  async sync(claims: VerifiedClaims): Promise<AuthenticatedUser> {
    const roleLinks = { set: claims.roles.map((code) => ({ code })) };
    const existing =
      (await this.prisma.user.findUnique({ where: { externalId: claims.sub } })) ??
      (await this.prisma.user.findUnique({ where: { email: claims.email } }));

    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: { externalId: claims.sub, email: claims.email, roles: roleLinks },
        })
      : await this.prisma.user.create({
          data: {
            externalId: claims.sub,
            email: claims.email,
            displayName: claims.displayName,
            countryCode: DEFAULT_COUNTRY,
            timezone: DEFAULT_TIMEZONE,
            roles: { connect: roleLinks.set },
          },
        });

    return { id: user.id, email: user.email, displayName: user.displayName, roles: claims.roles };
  }
}
