#!/usr/bin/env bash
# Exécuté une fois, à la création du Codespace / dev container.
set -euo pipefail
cd "$(dirname "$0")/.."

# 1. pnpm. L'image typescript-node fournit déjà pnpm en global : installer corepack par-dessus
#    échoue (npm error EEXIST sur /usr/local/share/npm-global/bin/pnpx). pnpm bascule de lui-même
#    sur la version du champ packageManager ; corepack ne sert que si pnpm est absent.
if ! command -v pnpm >/dev/null 2>&1; then
  if ! command -v corepack >/dev/null 2>&1; then
    npm install --global corepack@0.36.0
  fi
  corepack enable pnpm
  corepack install --global "$(node -p "require('./package.json').packageManager")"
fi
echo "pnpm $(pnpm --version) disponible."

# 2. .env (secrets aléatoires, URLs Codespaces). Rejoué à chaque démarrage par post-start.sh.
bash .devcontainer/configure-env.sh

# 3. Dépendances (installe aussi les hooks Husky).
pnpm install --frozen-lockfile

# 4. Navigateur des tests Playwright et axe-core (pnpm test échoue sans lui).
pnpm --filter @epochflow/web exec playwright install --with-deps chromium
