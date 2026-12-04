import { describe, expect, it } from '@jest/globals';
import { DossierState, RetentionLevel, Role } from '@epochflow/shared';
import * as PrismaEnums from '../src/generated/prisma/enums.js';

/**
 * packages/shared est la source unique des rôles et des états.
 * Prisma ne peut pas importer du TypeScript : ce test bloque toute divergence du schéma.
 */
describe('Énumérations Prisma alignées sur packages/shared', () => {
  it.each([
    ['RoleCode', PrismaEnums.RoleCode, Role],
    ['DossierState', PrismaEnums.DossierState, DossierState],
    ['RetentionLevel', PrismaEnums.RetentionLevel, RetentionLevel],
  ])('%s', (_name, prismaEnum, sharedEnum) => {
    expect(Object.values(prismaEnum).sort()).toEqual(Object.values(sharedEnum).sort());
  });
});
