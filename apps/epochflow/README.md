> **Démonstration en ligne.** Copie de https://github.com/Eya-Bziouch/EpochFlow (branche `feat/elements-2-6`). `apps/web/src/demo/` remplace l'API et Keycloak dans le navigateur, avec les mêmes règles (`packages/workflow` et `packages/shared`). Résultat publié dans `challenges/epochflow/`.

# Cycle de vie du collaborateur (prototype)

> **Choix de conception :** voir [docs/CHOIX_DE_CONCEPTION.md](docs/CHOIX_DE_CONCEPTION.md) (une page). Conformité aux éléments attendus : [docs/CONFORMITE_ATTENDUS.md](docs/CONFORMITE_ATTENDUS.md).

Monorepo du prototype qui synchronise RH, IT et managers, de la demande d'arrivée jusqu'à la clôture RGPD du compte.

> **État : phase prototype, étape 1 (environnement).** Aucune fonctionnalité métier n'est implémentée.
> Le moteur d'états contient les 10 états et les 12 transitions du cadrage, sans actions réelles.

## Sommaire

- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Versions retenues](#versions-retenues)
- [Installation pas à pas](#installation-pas-à-pas)
- [Lancer dans Codespaces](#lancer-dans-codespaces)
- [Commandes](#commandes)
- [URLs locales](#urls-locales)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Conventions](#conventions)
- [Points d'attention](#points-dattention)

## Architecture

```
.
├── apps/
│   ├── api/                 NestJS 12 : API REST, Prisma, BullMQ, GET /health
│   │   ├── prisma/          schema.prisma, seed.ts, migrations/
│   │   └── src/modules/     dossiers, workflow, notifications, audit, auth (vides), health
│   └── web/                 React 19 + Vite 8 + Tailwind 4 + shadcn/ui + i18next (FR/EN)
│       └── e2e/             Playwright + axe-core (accessibilité, clavier)
├── packages/
│   ├── shared/              Source unique : rôles, états, statuts visibles, niveaux de rétention
│   └── workflow/            Machine XState v5 (utilisée par l'API et la timeline du front)
├── infra/keycloak/          Realm importé au démarrage (5 rôles, 2 clients, 5 comptes fictifs)
├── docker-compose.yml       postgres, redis, keycloak, mailpit
└── .github/workflows/ci.yml install, lint, format, typecheck, test, build
```

Tout le monorepo est en **ESM** (`"type": "module"`), car NestJS 12 n'est publié qu'en ESM.

## Prérequis

| Outil                                | Version           | Remarque                                                                   |
| ------------------------------------ | ----------------- | -------------------------------------------------------------------------- |
| Node.js                              | **26 LTS** (≥ 24) | 26 « Lithium » est la LTS active (`.nvmrc`). 24 « Krypton » est supportée. |
| pnpm                                 | 12.26.0           | `npm i -g pnpm@12.26.0` ou `corepack enable` (champ `packageManager`).     |
| Docker Desktop / Engine + Compose v2 | récent            | Pour PostgreSQL, Redis, Keycloak et Mailpit.                               |
| Git                                  | récent            | Nécessaire aux hooks Husky.                                                |

## Versions retenues

Vérifiées sur le registre npm, Docker Hub, Quay et nodejs.org le 2026-12-04.

**Socle**

| Outil                                | Version          |
| ------------------------------------ | ---------------- |
| TypeScript                           | 6.0.3            |
| XState                               | 5.33.4           |
| NestJS (core, common, testing)       | 12.6.3           |
| @nestjs/cli                          | 12.0.15          |
| @nestjs/config                       | 12.1.1           |
| @nestjs/bullmq                       | 12.0.2           |
| Prisma / @prisma/client / adapter-pg | 7.10.1           |
| BullMQ                               | 6.7.12           |
| React / React DOM                    | 19.3.1           |
| Vite                                 | 8.4.1            |
| @vitejs/plugin-react                 | 6.3.1            |
| Tailwind CSS (+ @tailwindcss/vite)   | 4.3.5            |
| i18next / react-i18next              | 27.2.10 / 18.0.3 |
| Jest / ts-jest                       | 30.5.2 / 29.4.15 |
| Playwright                           | 1.65.2           |
| @axe-core/playwright                 | 4.14.1           |
| ESLint / typescript-eslint           | 10.16.0 / 8.74.0 |
| Prettier                             | 3.10.2           |
| Husky / lint-staged                  | 9.1.7 / 17.6.3   |

**Images Docker**

| Service    | Image                              |
| ---------- | ---------------------------------- |
| PostgreSQL | `postgres:18.7`                    |
| Redis      | `redis:8.12.0`                     |
| Keycloak   | `quay.io/keycloak/keycloak:26.8.2` |
| Mailpit    | `axllent/mailpit:v1.34.1`          |

**Écarts volontaires par rapport à « la dernière version »**

- **TypeScript 6.0 au lieu de 7.0.** typescript-eslint (`<6.1`), ts-jest (`<7`) et @nestjs/cli (`~6.0`) ne prennent pas encore en charge TypeScript 7. On passera à 7 quand ces outils le supporteront.
- **Prisma 7.10.1 au lieu de 8.0.0-rc.** Le tag `latest` de `prisma` pointe vers une release candidate. On retient la dernière version stable.
- **PostgreSQL 18.7 au lieu de 19.0.** La 19.0 vient de sortir. On choisit la dernière mineure de la 18 pour la stabilité.

**Ajoutés avec l'élément 1 (arrivée)** : `jose` (vérification des jetons OIDC par JWKS, API), `oidc-client-ts` (code d'autorisation + PKCE, SPA), `react-router`, `luxon` (dates et fuseaux), `lucide-react` (icônes), `@fontsource-variable/inter` et `@fontsource-variable/space-grotesk` (polices auto-hébergées, aucun CDN), `supertest` (tests e2e de l'API).

**Ajouté avec les éléments 2 à 4** : `nodemailer` et `@types/nodemailer` (e-mails, vers Mailpit en développement). Le suivi en temps réel n'ajoute aucune dépendance : il interroge l'API périodiquement (voir [Choix de conception](docs/CHOIX_DE_CONCEPTION.md)).

## Installation pas à pas

```bash
# 1. Variables d'environnement : copier puis remplacer chaque « change_me_* »
cp .env.example .env

# 2. Infrastructure (postgres, redis, keycloak, mailpit)
docker compose up -d
docker compose ps            # postgres et redis doivent être « healthy »

# 3. Dépendances (installe aussi les hooks Husky)
pnpm install

# 4. Navigateur pour les tests Playwright (une seule fois)
pnpm --filter @epochflow/web playwright:install

# 5. Base de données : création des tables puis données fictives
pnpm db:migrate
pnpm db:seed

# 6. Lancer l'API, la SPA et la compilation des paquets en mode watch
pnpm dev
```

Vérification : `curl http://localhost:5173/api/health` (ou `localhost:3000/health`) doit renvoyer `200` avec
`{"status":"ok","checks":{"database":"up","redis":"up"},...}`.
Si PostgreSQL ou Redis ne répond pas, la réponse est `503` et indique quelle dépendance est en panne.

## Lancer dans Codespaces

Le dossier [.devcontainer/](.devcontainer/devcontainer.json) configure un environnement complet : Node 26, pnpm et Docker dans le conteneur. `docker-compose.yml` y est utilisé sans modification.

**1. Créer le Codespace**

Sur GitHub : **Code → Codespaces → Create codespace on main**. La machine doit avoir au minimum **4 CPU et 8 Go de RAM**, car Keycloak est gourmand. Une machine plus petite est refusée.

**2. Ce qui se passe automatiquement**

| Étape               | Script                           | Effet                                                                                                                                                |
| ------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Création (une fois) | `.devcontainer/post-create.sh`   | Utilise le pnpm de l'image (corepack seulement s'il manque). Lance `configure-env.sh`, `pnpm install`, puis installe Chromium pour Playwright.       |
| Chaque démarrage    | `.devcontainer/post-start.sh`    | Attend Docker, relance `configure-env.sh` (répare un `.env` incomplet), puis `docker compose up -d`.                                                 |
| Les deux            | `.devcontainer/configure-env.sh` | Crée `.env` s'il manque. Remplace chaque `change_me_*` par un secret aléatoire, **mot de passe admin Keycloak compris**. Écrit l'origine Codespaces. |

Le script est idempotent. Il ne régénère pas le mot de passe PostgreSQL ni celui de l'admin Keycloak si leur volume existe déjà, car ces services conservent le mot de passe de leur première initialisation.

**3. Lancer l'application**

```bash
pnpm db:migrate
pnpm db:seed
pnpm dev
```

**4. Origine unique : tout passe par le port 5173**

Le navigateur ne parle qu'à **une seule origine**, celle du port 5173. Vite y relaie les deux autres services :

| Chemin public      | Relayé vers                                | Rôle                                               |
| ------------------ | ------------------------------------------ | -------------------------------------------------- |
| `<origine>/`       | Vite (SPA)                                 | Application                                        |
| `<origine>/api/*`  | `http://localhost:3000/*` (préfixe retiré) | API NestJS                                         |
| `<origine>/auth/*` | `http://localhost:8080/auth/*`             | Keycloak, servi sous `KC_HTTP_RELATIVE_PATH=/auth` |

Ce choix évite les ports publics et les appels entre origines (CORS, cookies tiers). Le relais est configuré dans [apps/web/vite.config.ts](apps/web/vite.config.ts), à l'identique pour `vite dev` et `vite preview`.

| Port       | Libellé           | Visibilité                                                           |
| ---------- | ----------------- | -------------------------------------------------------------------- |
| 5173       | Web (SPA React)   | **privé** (propriétaire du Codespace, connecté à GitHub)             |
| 3000, 8080 | API, Keycloak     | **privés**, jamais utilisés par le navigateur, jamais rendus publics |
| 8025       | Mailpit (e-mails) | privé                                                                |
| 5432, 6379 | PostgreSQL, Redis | non transférés                                                       |

**5. Variables concernées**

Elles viennent de `.env`. Les valeurs par défaut visent `localhost` ; `configure-env.sh` écrit les valeurs Codespaces.

| Variable              | Rôle                                                                                                                | Local                        | Codespaces                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------- |
| `WEB_ORIGIN`          | Origine unique. Redirect URIs (`<origine>/*`), web origins et post-logout du client `epochflow-web` ; CORS de l'API | `http://localhost:5173`      | `https://<nom>-5173.app.github.dev`      |
| `KEYCLOAK_PUBLIC_URL` | Hostname Keycloak (`KC_HOSTNAME`), donc émetteur (`iss`) des jetons et URL de la console                            | `http://localhost:5173/auth` | `https://<nom>-5173.app.github.dev/auth` |
| `VITE_KEYCLOAK_URL`   | URL Keycloak utilisée par la SPA (égale à `KEYCLOAK_PUBLIC_URL`)                                                    | `http://localhost:5173/auth` | `https://<nom>-5173.app.github.dev/auth` |
| `VITE_API_URL`        | URL de l'API pour la SPA (chemin relatif, même origine)                                                             | `/api`                       | `/api`                                   |
| `KEYCLOAK_URL`        | URL **interne** de Keycloak pour l'API (JWKS). Ne passe jamais par l'URL publique                                   | `http://localhost:8080/auth` | `http://localhost:8080/auth`             |

Avec `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true`, Keycloak publie l'émetteur public tout en servant ses clés (JWKS) sur l'URL interne.

**6. Réimporter le realm**

Le realm n'est importé **qu'au premier démarrage** de Keycloak. Si `WEB_ORIGIN` change (nouveau Codespace, passage local ↔ Codespaces), réimportez-le. Cette commande n'efface que les données Keycloak, pas la base :

```bash
docker compose rm -sf keycloak && docker volume rm epochflow_keycloak-data && docker compose up -d keycloak
```

**Vérification**

```bash
docker compose ps                                         # 4 services ; postgres et redis « healthy »
curl -s localhost:5173/api/health                         # {"status":"ok",...} (pnpm dev lancé)
curl -s localhost:5173/auth/realms/epochflow/.well-known/openid-configuration | grep -o '"issuer":"[^"]*"'
                                                          # émetteur = <origine 5173>/auth/realms/epochflow
```

Console Keycloak : `<origine>/auth/admin`, avec `KEYCLOAK_ADMIN_USER` et `KEYCLOAK_ADMIN_PASSWORD` de `.env`.

## Commandes

| Commande           | Effet                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `pnpm dev`         | Compile `packages/*`, puis lance en parallèle les watchers, l'API (3000) et la SPA (5173) |
| `pnpm build`       | Build de tous les paquets et applications                                                 |
| `pnpm test`        | Jest (workflow, api) et Playwright + axe-core (web). Prérequis : `docker compose up -d`   |
| `pnpm test:unit`   | Jest seulement (sans navigateur)                                                          |
| `pnpm lint`        | ESLint sur tout le monorepo (zéro avertissement toléré)                                   |
| `pnpm typecheck`   | `tsc --noEmit` strict sur chaque paquet                                                   |
| `pnpm format`      | Prettier (écriture) ; `pnpm format:check` en CI                                           |
| `pnpm db:migrate`  | `prisma migrate dev` (crée et applique les migrations)                                    |
| `pnpm db:seed`     | Insère les 5 rôles et 5 utilisateurs fictifs (idempotent)                                 |
| `pnpm db:generate` | Régénère le client Prisma (automatique avant build, test, typecheck et dev)               |

## URLs locales

| Service             | URL                                               |
| ------------------- | ------------------------------------------------- |
| Application (SPA)   | http://localhost:5173                             |
| API (via le relais) | http://localhost:5173/api (santé : `/api/health`) |
| API (directe)       | http://localhost:3000 (santé : `/health`)         |
| Keycloak (console)  | http://localhost:5173/auth/admin                  |
| Keycloak (realm)    | http://localhost:5173/auth/realms/epochflow       |
| Mailpit (e-mails)   | http://localhost:8025 (SMTP : `localhost:1025`)   |
| PostgreSQL          | `localhost:5432`                                  |
| Redis               | `localhost:6379`                                  |

Tous les ports sont liés à `127.0.0.1`. Le navigateur n'utilise que le port 5173 (voir [Origine unique](#lancer-dans-codespaces)).

## Comptes de démonstration

Les données sont **fictives** et les adresses utilisent le domaine réservé `example.com`. Les comptes existent dans Keycloak (connexion) et dans la base (seed). Le mot de passe est celui de `KEYCLOAK_DEMO_PASSWORD` dans votre `.env`.

| Identifiant          | Nom             | Rôle          | Pays / fuseau      |
| -------------------- | --------------- | ------------- | ------------------ |
| `rh.demo`            | Camille Laurent | RH            | DE / Europe/Berlin |
| `it.demo`            | Noah Petit      | IT            | FR / Europe/Paris  |
| `manager.demo`       | Sofia Rossi     | MANAGER       | IT / Europe/Rome   |
| `collaborateur.demo` | Lina Haddad     | COLLABORATEUR | ES / Europe/Madrid |
| `admin.demo`         | Admin Démo      | ADMIN         | DE / Europe/Berlin |

### Tests

- **API (Jest + supertest)** : vraie base PostgreSQL, dans un schéma `e2e` recréé à chaque lancement (`apps/api/test/global-setup.ts`) ; la base de développement (`public`) n'est jamais touchée. Les jetons de test sont signés par une clé locale : Keycloak n'est pas nécessaire. Prérequis : `docker compose up -d postgres redis`.
- **Interface (Playwright + axe-core)** : build de production servi sur le port 4173. La session OIDC est simulée et l'API est remplacée par une API factice en mémoire qui applique les mêmes règles (`apps/web/e2e/support/fake-api.ts`). Chaque écran est contrôlé par axe-core en français et en anglais.

### Démonstration de l'arrivée (élément 1)

1. Se connecter avec `rh.demo`, ouvrir **Nouvelle demande**, remplir le formulaire et l'envoyer : le dossier est créé au statut **Envoyée**.
2. Se déconnecter, se connecter avec `it.demo`, ouvrir le dossier et cliquer **Prendre en charge la vérification** (statut **En cours**).
3. Choisir une décision : **Accepté** (création du compte), **En attente** (statut **En pause**, motif facultatif) ou **Refusé** (statut **Refusée**, motif obligatoire, dossier clos).
4. Depuis la pause, **Matériel reçu : reprendre le dossier** reprend le parcours sans perte de données.
5. Chaque action apparaît dans le journal d'audit du dossier (qui, quoi, quand, motif).

Les RH ne peuvent pas valider leur propre demande : l'action n'est pas proposée et l'API répond 403 (séparation des rôles).

### Démonstration des éléments 2 à 4

1. **Suivi en temps réel :** ouvrez **Mes demandes** avec `manager.demo` dans un onglet, et agissez sur le dossier avec `it.demo` dans une autre fenêtre (navigation privée). Le statut change sans rechargement, et le changement est annoncé au lecteur d'écran.
2. **Activation :** après « Accepté », `it.demo` saisit l'adresse `collaborateur.demo@example.com` et confirme l'activation. Mailpit (http://localhost:8025) reçoit trois récapitulatifs, en français et en anglais, sans aucun mot de passe.
3. **Prise en main :** `collaborateur.demo` ouvre son dossier depuis **Mes demandes** et coche ses étapes. La progression est enregistrée et reprise à la connexion suivante.
4. **Départ :** `rh.demo` notifie le départ avec une échéance future et une rétention Standard ou Longue. Le bloc **Horizon** affiche le rappel et l'échéance programmés (jobs BullMQ). À l'échéance, l'IT confirme la clôture, et la purge est programmée selon la rétention choisie.

| Variable                  | Défaut [HYPOTHÈSE] | Effet                                             |
| ------------------------- | ------------------ | ------------------------------------------------- |
| `REMINDER_DAYS_BEFORE`    | 7                  | Rappel à l'IT et au manager avant l'échéance      |
| `RETENTION_STANDARD_DAYS` | 365                | Rétention Standard après clôture, puis purge      |
| `RETENTION_LONGUE_DAYS`   | 1825               | Rétention Longue après clôture, puis purge        |
| `VITE_POLL_INTERVAL_MS`   | 5000               | Intervalle d'actualisation du suivi en temps réel |

### OIDC (Keycloak ou Entra ID)

| Variable                                 | Rôle                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `OIDC_ISSUER`                            | Émetteur attendu (`iss`). Vide : `${KEYCLOAK_PUBLIC_URL}/realms/${KEYCLOAK_REALM}`   |
| `OIDC_JWKS_URI`                          | Clés de signature, lues par l'URL interne. Vide : `${KEYCLOAK_URL}/realms/…/certs`   |
| `OIDC_AUDIENCE`                          | Audience attendue (`aud`) : `epochflow-api` (mappeur d'audience du client SPA)       |
| `OIDC_ROLES_CLAIM`                       | Chemin des rôles dans le jeton : `realm_access.roles` (Keycloak), `roles` (Entra ID) |
| `VITE_OIDC_AUTHORITY`                    | Autorité côté SPA. Vide : `${VITE_KEYCLOAK_URL}/realms/${VITE_KEYCLOAK_REALM}`       |
| `VITE_OIDC_CLIENT_ID`, `VITE_OIDC_SCOPE` | Client public de la SPA et portées demandées                                         |

Passer à Entra ID ne demande aucun changement de code : seules ces variables changent.

## Conventions

- **Source unique.** Les rôles, états et statuts sont définis dans `packages/shared`. Les énumérations Prisma les recopient (le schéma ne peut pas importer du TypeScript), et le test `apps/api/test/enums-sync.spec.ts` échoue à la moindre divergence.
- **Transitions.** Elles passent uniquement par `packages/workflow`. Une transition absente du cadrage lève `ForbiddenTransitionError` : elle est bloquée, jamais ignorée en silence.
- **Dates.** Elles sont stockées en **UTC** (`timestamptz`). Les conteneurs tournent en UTC.
- **Audit.** Le modèle `TransitionAudit` enregistre qui, quoi, quand, et l'état avant et après. Il est en ajout seul.
- **Secrets.** Aucun secret dans le code : tout passe par `.env`. Seules les variables `VITE_*` sont exposées au navigateur.
- **Commits.** Format [Conventional Commits](https://www.conventionalcommits.org/fr/) (`feat:`, `fix:`, `chore:`…). Le hook `pre-commit` lance lint-staged (ESLint et Prettier).
- **Accessibilité.** Le seuil visé est WCAG 2.2 AA. Chaque page doit passer axe-core sans violation et être utilisable entièrement au clavier.

## Points d'attention

- **Machine à états.** Elle reproduit le cadrage, plus un état final `REFUSE` (refus de l'IT, motif obligatoire, statut « Refusée ») ajouté pour l'élément 1 [HYPOTHÈSE validée]. Les évolutions E2 à E6 n'y sont **pas** : état ANNULE, boucle d'escalade, alerte de pause, libellé « RH » seul.
- **Realm Keycloak.** Les valeurs du realm sont injectées par des placeholders `${VAR:défaut}` (nom du realm, mot de passe démo, origine web), résolus à l'import. Le realm n'est importé que s'il n'existe pas encore : voir [Réimporter le realm](#lancer-dans-codespaces), qui conserve la base.
- **Jest en mode ESM.** Il est lancé avec `node --experimental-vm-modules` et affiche un avertissement « ExperimentalWarning ». Cet avertissement est attendu.
- **Hébergement cible : un VPS dans l'UE (RGPD).** La configuration Docker ci-dessus sert au développement uniquement : Keycloak tourne en `start-dev`, sur HTTP, avec une base H2.
