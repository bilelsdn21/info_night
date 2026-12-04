import { createContext, useContext } from 'react';
import type { MeResponse, Role } from '@epochflow/shared';

export type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  /** Déconnexion en cours : aucune reconnexion automatique ne doit être déclenchée. */
  | { status: 'signingOut' }
  | { status: 'error'; message: string }
  | { status: 'authenticated'; me: MeResponse; accessToken: string };

export interface AuthContextValue {
  state: AuthState;
  login: (returnTo?: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Jeton d'accès valide (renouvelé si besoin) ; redirige vers la connexion sinon. */
  getAccessToken: () => Promise<string>;
  hasRole: (role: Role) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  }
  return value;
}
