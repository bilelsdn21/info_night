import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Role } from '@epochflow/shared';
import { ErrorState, Loading } from '@/components/States';
import { useAuth } from './AuthContext';

/**
 * Protège une page : connexion obligatoire, puis rôle exigé (au moins un).
 * L'API applique les mêmes règles : ce garde n'est qu'un confort d'interface.
 */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { t } = useTranslation();
  const { state, login, hasRole } = useAuth();

  useEffect(() => {
    if (state.status === 'anonymous') {
      void login(window.location.pathname);
    }
  }, [state.status, login]);

  if (state.status === 'signingOut') {
    return <Loading label={t('auth.signingOut')} />;
  }
  if (state.status === 'loading' || state.status === 'anonymous') {
    return <Loading label={t('auth.redirecting')} />;
  }
  if (state.status === 'error') {
    return <ErrorState error={new Error(state.message)} />;
  }
  if (roles && !roles.some((role) => hasRole(role))) {
    return (
      <section aria-labelledby="forbidden-title" className="space-y-2">
        <h1 id="forbidden-title" className="text-2xl font-bold">
          {t('forbidden.title')}
        </h1>
        <p className="text-graphite">{t('forbidden.body')}</p>
      </section>
    );
  }
  return children;
}
