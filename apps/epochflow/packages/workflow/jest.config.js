import { createDefaultEsmPreset } from 'ts-jest';

/** Jest en mode ESM natif (le monorepo est entièrement ESM). */
/** @type {import('jest').Config} */
export default {
  ...createDefaultEsmPreset({ tsconfig: './tsconfig.json' }),
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  moduleNameMapper: {
    // Imports relatifs TypeScript écrits en `.js` (convention NodeNext) -> fichier source `.ts`.
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
};
