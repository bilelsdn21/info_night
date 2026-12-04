import { UserManager, WebStorageStateStore } from 'oidc-client-ts';
import { CALLBACK_PATH, config } from '@/config';

/**
 * Client OIDC (code d'autorisation + PKCE S256, client public sans secret).
 * Session dans sessionStorage : elle disparaît à la fermeture de l'onglet.
 * Le jeton est renouvelé en arrière-plan avec le refresh token avant expiration.
 */
export const userManager = new UserManager({
  authority: config.oidc.authority,
  client_id: config.oidc.clientId,
  redirect_uri: `${window.location.origin}${CALLBACK_PATH}`,
  post_logout_redirect_uri: `${window.location.origin}/`,
  response_type: 'code',
  scope: config.oidc.scope,
  automaticSilentRenew: true,
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
});

/** Clé de stockage de la session (utilisée par les tests Playwright pour simuler une connexion). */
export const OIDC_STORAGE_KEY = `oidc.user:${config.oidc.authority}:${config.oidc.clientId}`;
