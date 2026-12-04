/**
 * Seed de développement : les 5 rôles et 5 utilisateurs FICTIFS (un par rôle).
 * Domaine example.com (réservé, RFC 2606). Aucun mot de passe : l'authentification passe par Keycloak.
 * Idempotent (upsert) : peut être relancé sans dupliquer les données.
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { RoleCode } from '../src/generated/prisma/enums.js';

loadEnv({ path: path.resolve(import.meta.dirname, '../../../.env'), quiet: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'DATABASE_URL est absente : copiez .env.example en .env à la racine du monorepo.',
  );
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const ROLE_LABELS: Record<RoleCode, string> = {
  RH: 'Ressources humaines',
  IT: 'IT / Administration',
  MANAGER: 'Manager',
  COLLABORATEUR: 'Collaborateur',
  ADMIN: 'Administrateur technique',
};

const DEMO_USERS: ReadonlyArray<{
  email: string;
  displayName: string;
  countryCode: string;
  timezone: string;
  role: RoleCode;
}> = [
  {
    email: 'rh.demo@example.com',
    displayName: 'Camille Laurent',
    countryCode: 'DE',
    timezone: 'Europe/Berlin',
    role: RoleCode.RH,
  },
  {
    email: 'it.demo@example.com',
    displayName: 'Noah Petit',
    countryCode: 'FR',
    timezone: 'Europe/Paris',
    role: RoleCode.IT,
  },
  {
    email: 'manager.demo@example.com',
    displayName: 'Sofia Rossi',
    countryCode: 'IT',
    timezone: 'Europe/Rome',
    role: RoleCode.MANAGER,
  },
  {
    email: 'collaborateur.demo@example.com',
    displayName: 'Lina Haddad',
    countryCode: 'ES',
    timezone: 'Europe/Madrid',
    role: RoleCode.COLLABORATEUR,
  },
  {
    email: 'admin.demo@example.com',
    displayName: 'Admin Démo',
    countryCode: 'DE',
    timezone: 'Europe/Berlin',
    role: RoleCode.ADMIN,
  },
];

async function main(): Promise<void> {
  for (const code of Object.values(RoleCode)) {
    await prisma.role.upsert({
      where: { code },
      update: { label: ROLE_LABELS[code] },
      create: { code, label: ROLE_LABELS[code] },
    });
  }

  for (const user of DEMO_USERS) {
    const { role, ...data } = user;
    await prisma.user.upsert({
      where: { email: user.email },
      update: { ...data, roles: { set: [{ code: role }] } },
      create: { ...data, roles: { connect: [{ code: role }] } },
    });
  }

  console.log(
    `Seed terminé : ${Object.keys(RoleCode).length} rôles, ${DEMO_USERS.length} utilisateurs fictifs.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
