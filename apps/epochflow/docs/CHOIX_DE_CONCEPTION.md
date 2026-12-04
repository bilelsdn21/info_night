# Choix de conception

EpochFlow suit chaque collaborateur de FläktGroup, de la demande d'arrivée à l'archivage RGPD. Ce document résume les choix structurants et leurs raisons.

**Une seule machine à états, partagée.** Les 11 états et 13 transitions vivent dans `packages/workflow` (XState). L'API l'utilise pour toute transition, et l'interface affiche les actions que l'API autorise. Une transition hors cadrage reçoit une erreur 409 : elle n'est jamais ignorée en silence. Les rôles, les statuts et les droits par événement sont définis une seule fois dans `packages/shared`.

**La séparation des rôles est appliquée par le serveur.** L'auteur d'une demande ne peut pas la valider, même s'il cumule plusieurs rôles : l'API répond 403 et l'interface ne propose pas l'action. Chaque transition verrouille la ligne du dossier (`SELECT … FOR UPDATE`) et écrit son audit dans la même transaction. Deux décisions simultanées donnent donc un succès et un 409, jamais deux succès.

**Les décisions sont lisibles par tous.** Les décisions de l'IT (Accepté, En attente, Refusé) sont traduites en événements de la machine. « En attente » met le dossier en pause sans perte de données. « Refusé » est un état final, avec un motif obligatoire. Chaque statut est affiché avec une icône et un libellé, jamais par la couleur seule.

**Le suivi en temps réel interroge l'API.** « Mes demandes » et le détail d'un dossier s'actualisent toutes les 5 secondes (`VITE_POLL_INTERVAL_MS`), seulement quand l'onglet est visible. Chaque changement de statut est annoncé dans une région `aria-live`. Ce choix est plus simple et plus robuste que WebSocket derrière un relais (Codespaces, proxy d'entreprise). Il réutilise les mêmes contrôles d'accès que l'API.

**Le Système agit par des jobs BullMQ.** Après la notification de départ, il planifie un rappel (J‑7), l'échéance, puis la purge (clôture + rétention Standard ou Longue). Les jobs ont des identifiants déterministes, donc un job rejoué reste sans effet. Chaque action du Système est inscrite au journal sous l'acteur « Système ». La purge efface les données personnelles et conserve le journal.

**Les e-mails ne contiennent aucun secret.** Le récapitulatif d'activation part vers le collaborateur, le manager et les RH, en français puis en anglais dans le même message. La connexion passe par l'authentification unique (SSO) : aucun mot de passe ne circule. En développement, Mailpit capture tous les envois.

**L'identité passe par un OIDC générique.** La SPA utilise le code d'autorisation avec PKCE (S256), et l'API vérifie la signature, l'émetteur et l'audience des jetons (JWKS). Keycloak sert au prototype. Entra ID le remplace en production en changeant quatre variables, sans toucher au code. Le navigateur n'utilise qu'une seule origine (port 5173, qui relaie `/api` et `/auth`). Les ports 3000 et 8080 restent privés.

**Le RGPD est intégré dès la conception.** La demande ne collecte que les données utiles. Les données restent dans l'UE, sans CDN tiers : les polices sont hébergées par l'application. Les durées non fixées par le cadrage sont des variables d'environnement, marquées [HYPOTHÈSE] et à valider par le DPO : rappel 7 jours, rétention Standard 365 jours, rétention Longue 1825 jours.

**L'accessibilité vise WCAG 2.2 AA.** L'application a un lien d'évitement, des repères ARIA et un focus placé sur le titre après chaque navigation. En cas d'erreur, un résumé focalisé renvoie vers chaque champ. Toutes les actions sont utilisables au clavier, et les contrastes sont mesurés (au moins 4,5:1). axe-core contrôle chaque écran, en français et en anglais, à chaque exécution de la CI.

**Les tests sont faits pour être fiables.** Les tests de l'API tournent sur une vraie base PostgreSQL, dans un schéma isolé, avec les vraies gardes et la vraie machine. Seule la clé de signature des jetons est locale. Les tests d'interface simulent la session OIDC et utilisent une API factice qui applique les mêmes règles que l'API réelle. Une phase n'est terminée que si lint, typecheck, tests et build passent sans aucun avertissement.
