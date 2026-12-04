#!/usr/bin/env bash
# Prépare le fichier .env. Idempotent : appelé à la création ET à chaque démarrage du Codespace.
#  1. Crée .env depuis .env.example s'il est absent.
#  2. Remplace chaque « change_me_* » restant par un secret aléatoire (mot de passe admin Keycloak
#     compris). Exception : les secrets de PostgreSQL et de l'admin Keycloak ne sont pas
#     régénérés si leur volume existe déjà, car ces services gardent le mot de passe de leur
#     première initialisation.
#  3. Dans Codespaces, écrit les URLs publiques de l'origine unique (port 5173).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  cp .env.example .env
  echo ".env créé à partir de .env.example."
fi

volume_exists() { docker volume inspect "$1" >/dev/null 2>&1; }

# Lignes de commentaire exclues (elles citent « change_me_* » comme exemple).
for token in $(grep -v '^#' .env | grep -o 'change_me_[a-z_]\+' | sort -u); do
  case "$token" in
    change_me_postgres) volume_exists epochflow_postgres-data && continue ;;
    # KC_BOOTSTRAP_ADMIN_* n'est lu qu'à la création du realm master.
    change_me_keycloak_admin) volume_exists epochflow_keycloak-data && continue ;;
  esac
  sed -i "s/${token}/$(openssl rand -hex 16)/g" .env
  echo "Secret aléatoire généré pour ${token}."
done

set_env() {
  if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else echo "$1=$2" >> .env; fi
}

# Origine unique : le navigateur ne parle qu'au port 5173 (Vite), qui relaie /api et /auth.
# Les ports 3000 et 8080 restent privés et ne sont jamais rendus publics.
if [ -n "${CODESPACE_NAME:-}" ] && [ -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]; then
  origin="https://${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
  set_env WEB_ORIGIN "$origin"
  set_env KEYCLOAK_PUBLIC_URL "$origin/auth"
  set_env VITE_KEYCLOAK_URL "$origin/auth"
  echo "Origine Codespaces écrite dans .env : $origin"
fi
