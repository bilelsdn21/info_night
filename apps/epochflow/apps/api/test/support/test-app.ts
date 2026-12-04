import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type CryptoKey } from 'jose';
import type { Role } from '@epochflow/shared';
import { JWKS_KEY_RESOLVER } from '../../src/modules/auth/auth.constants.js';
import {
  MAIL_TRANSPORT,
  type MailTransport,
} from '../../src/modules/notifications/mail.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { e2eDatabaseUrl } from './test-env.js';

export interface TestIdentity {
  email: string;
  name: string;
  roles: Role[];
}

export interface TestApp {
  app: INestApplication;
  prisma: PrismaService;
  /** Jeton d'accès signé par la clé de test, au format Keycloak (realm_access.roles). */
  tokenFor(
    identity: TestIdentity,
    overrides?: { audience?: string; issuer?: string },
  ): Promise<string>;
  /** Jeton signé par une AUTRE clé : sa signature doit être refusée. */
  forgedToken(identity: TestIdentity): Promise<string>;
  /** E-mails « envoyés » (enregistrés au lieu de partir vers SMTP). */
  mails: SentMail[];
  close(): Promise<void>;
}

export type SentMail = Parameters<MailTransport['sendMail']>[0];

const KID = 'test-key';

async function sign(
  key: CryptoKey,
  identity: TestIdentity,
  issuer: string,
  audience: string,
): Promise<string> {
  return new SignJWT({
    email: identity.email,
    name: identity.name,
    realm_access: { roles: identity.roles },
  })
    .setProtectedHeader({ alg: 'RS256', kid: KID })
    .setSubject(`sub-${identity.email}`)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(key);
}

/**
 * Application NestJS complète (AppModule), branchée sur le schéma `e2e`.
 * Seul le résolveur de clés JWKS est remplacé : les gardes, la machine et l'audit sont les vrais.
 */
export async function createTestApp(): Promise<TestApp> {
  process.env.DATABASE_URL = e2eDatabaseUrl();
  process.env.OIDC_ISSUER = 'http://issuer.test/realms/epochflow';
  process.env.OIDC_AUDIENCE = 'epochflow-api';
  // Files BullMQ séparées de celles du développement (même Redis).
  process.env.QUEUE_PREFIX = 'epochflow-test';
  const mails: SentMail[] = [];
  const recorder: MailTransport = {
    sendMail: (message) => {
      mails.push(message);
      return Promise.resolve();
    },
  };

  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const { privateKey: otherKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: KID, alg: 'RS256' };

  // Import APRÈS avoir fixé l'environnement : ConfigModule.forRoot() lit process.env dès le
  // chargement d'AppModule. Un import statique figerait l'URL du schéma `public`.
  const { AppModule } = await import('../../src/app.module.js');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(JWKS_KEY_RESOLVER)
    .useValue(createLocalJWKSet({ keys: [jwk] }))
    .overrideProvider(MAIL_TRANSPORT)
    .useValue(recorder)
    .compile();
  const app = moduleRef.createNestApplication();
  await app.init();

  const issuer = process.env.OIDC_ISSUER;
  return {
    app,
    prisma: app.get(PrismaService),
    tokenFor: (identity, overrides = {}) =>
      sign(privateKey, identity, overrides.issuer ?? issuer, overrides.audience ?? 'epochflow-api'),
    forgedToken: (identity) => sign(otherKey, identity, issuer, 'epochflow-api'),
    mails,
    close: () => app.close(),
  };
}
