import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from '@jest/globals';

/**
 * Non-régression de .devcontainer/configure-env.sh (Phase 0).
 * Symptôme d'origine : post-create.sh échouait, .env était copié à la main avec les secrets
 * « change_me_* » et des URLs localhost, et Keycloak restait inaccessible dans Codespaces.
 */
const repoRoot = path.resolve(import.meta.dirname, '../../..');

/** Copie le script et .env.example dans un dossier jetable ; `docker` est simulé. */
function sandbox(dockerVolumesExist: boolean): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'epochflow-env-'));
  mkdirSync(path.join(dir, '.devcontainer'));
  mkdirSync(path.join(dir, 'bin'));
  copyFileSync(
    path.join(repoRoot, '.devcontainer/configure-env.sh'),
    path.join(dir, '.devcontainer/configure-env.sh'),
  );
  copyFileSync(path.join(repoRoot, '.env.example'), path.join(dir, '.env.example'));
  const fakeDocker = path.join(dir, 'bin/docker');
  writeFileSync(fakeDocker, `#!/usr/bin/env bash\nexit ${dockerVolumesExist ? 0 : 1}\n`);
  chmodSync(fakeDocker, 0o755);
  return dir;
}

function run(dir: string): string {
  execFileSync('bash', [path.join(dir, '.devcontainer/configure-env.sh')], {
    env: {
      PATH: `${path.join(dir, 'bin')}:${process.env.PATH ?? ''}`,
      CODESPACE_NAME: 'demo-cs',
      GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'app.github.dev',
    },
    stdio: 'pipe',
  });
  return readFileSync(path.join(dir, '.env'), 'utf8');
}

function value(env: string, key: string): string | undefined {
  return new RegExp(`^${key}=(.*)$`, 'm').exec(env)?.[1];
}

const activeLines = (env: string) => env.split('\n').filter((l) => !l.startsWith('#'));

describe('configure-env.sh (Codespaces)', () => {
  it("crée .env sans aucun secret « change_me_* » et avec l'origine unique du port 5173", () => {
    const env = run(sandbox(false));

    expect(activeLines(env).join('\n')).not.toMatch(/change_me_/);
    const origin = 'https://demo-cs-5173.app.github.dev';
    expect(value(env, 'WEB_ORIGIN')).toBe(origin);
    expect(value(env, 'KEYCLOAK_PUBLIC_URL')).toBe(`${origin}/auth`);
    expect(value(env, 'VITE_KEYCLOAK_URL')).toBe(`${origin}/auth`);
    // Les ports 3000 et 8080 ne sont jamais utilisés par le navigateur.
    expect(value(env, 'VITE_API_URL')).toBe('/api');
    expect(value(env, 'KEYCLOAK_URL')).toBe('http://localhost:8080/auth');
    // Le mot de passe PostgreSQL reste cohérent entre POSTGRES_PASSWORD et DATABASE_URL.
    expect(value(env, 'DATABASE_URL')).toContain(`:${value(env, 'POSTGRES_PASSWORD')}@`);
  });

  it('est idempotent : un second passage ne change rien', () => {
    const dir = sandbox(false);
    const first = run(dir);
    expect(run(dir)).toBe(first);
  });

  it('ne régénère pas les secrets déjà fixés dans un volume existant (PostgreSQL, admin Keycloak)', () => {
    const env = run(sandbox(true));

    expect(value(env, 'POSTGRES_PASSWORD')).toBe('change_me_postgres');
    expect(value(env, 'KEYCLOAK_ADMIN_PASSWORD')).toBe('change_me_keycloak_admin');
    expect(value(env, 'KEYCLOAK_DEMO_PASSWORD')).not.toMatch(/change_me_/);
  });

  it('ne définit pas NODE_ENV dans .env.example (Vite le lit : build React de développement, > 500 kB)', () => {
    const example = readFileSync(path.join(repoRoot, '.env.example'), 'utf8');
    expect(activeLines(example).some((l) => l.startsWith('NODE_ENV='))).toBe(false);
  });
});
