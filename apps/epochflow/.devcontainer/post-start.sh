#!/usr/bin/env bash
# Exécuté à chaque démarrage du Codespace : vérifie .env, puis lance l'infrastructure locale.
set -euo pipefail
cd "$(dirname "$0")/.."

# Le démon docker-in-docker peut mettre quelques secondes à être prêt.
for _ in $(seq 1 30); do
  docker info >/dev/null 2>&1 && break
  sleep 2
done

# Répare un .env créé à la main ou périmé (URLs, secrets « change_me_* » restants).
bash .devcontainer/configure-env.sh

docker compose up -d
docker compose ps
