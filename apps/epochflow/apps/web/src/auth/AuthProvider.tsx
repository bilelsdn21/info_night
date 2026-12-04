import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from 'oidc-client-ts';
import type { MeResponse, Role } from '@epochflow/shared';
import { config } from '@/config';
import { AuthContext, type AuthContextValue, type AuthState } from './AuthContext';
import { userManager } from './userManager';

async function fetchMe(user: User): Promise<MeResponse> {
  const res = await fetch(`${config.apiUrl}/me`, {
    headers: { Authorization: `Bearer ${user.access_token}` },
  });
  if (!res.ok) {
    throw new Error(`GET /me : ${res.status}`);
  }
  return (await res.json()) as MeResponse;
}

/**
 * Session OIDC. Les rôles affichés viennent de l'API (GET /me), qui les lit dans le jeton :
 * l'interface et l'API partagent ainsi la même vision des droits.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  // Pendant la déconnexion, la session locale est vidée AVANT la redirection vers le fournisseur :
  // sans ce drapeau, une page protégée relancerait aussitôt une connexion (SSO encore actif).
  const signingOut = useRef(false);

  const adopt = useCallback(async (user: User | null) => {
    if (signingOut.current) return;
    if (!user || user.expired) {
      setState({ status: 'anonymous' });
      return;
    }
    try {
      const me = await fetchMe(user);
      setState({ status: 'authenticated', me, accessToken: user.access_token });
    } catch (error) {
      setState({ status: 'error', message: String(error) });
    }
  }, []);

  useEffect(() => {
    void userManager.getUser().then(adopt);
    const onLoaded = (user: User) => void adopt(user);
    const onEnded = () => {
      if (!signingOut.current) setState({ status: 'anonymous' });
    };
    userManager.events.addUserLoaded(onLoaded);
    userManager.events.addUserUnloaded(onEnded);
    userManager.events.addAccessTokenExpired(onEnded);
    return () => {
      userManager.events.removeUserLoaded(onLoaded);
      userManager.events.removeUserUnloaded(onEnded);
      userManager.events.removeAccessTokenExpired(onEnded);
    };
  }, [adopt]);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      login: (returnTo = window.location.pathname) =>
        userManager.signinRedirect({ state: { returnTo } }),
      logout: async () => {
        signingOut.current = true;
        setState({ status: 'signingOut' });
        const user = await userManager.getUser();
        await userManager.signoutRedirect({ id_token_hint: user?.id_token });
      },
      getAccessToken: async () => {
        let user = await userManager.getUser();
        if (user && (user.expires_in ?? 0) < 30) {
          user = await userManager.signinSilent().catch(() => null);
        }
        if (!user || user.expired) {
          await userManager.signinRedirect({ state: { returnTo: window.location.pathname } });
          throw new Error('Session expirée : reconnexion en cours.');
        }
        return user.access_token;
      },
      hasRole: (role: Role) => state.status === 'authenticated' && state.me.roles.includes(role),
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
