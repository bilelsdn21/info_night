import { LogOut } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Role } from '@epochflow/shared';
import { useAuth } from '@/auth/AuthContext';
import { EpochFlowLogo } from '@/components/EpochFlowLogo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    'rounded-md px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white',
    isActive &&
      'bg-white/15 text-white underline decoration-horizon-lumiere decoration-2 underline-offset-8',
  );
}

/**
 * Gabarit accessible : lien d'évitement, puis repères banner / navigation / main / contentinfo.
 * La navigation ne propose que ce que le rôle autorise.
 */
export function AppShell() {
  const { t } = useTranslation();
  const { state, logout, login, hasRole } = useAuth();
  const authenticated = state.status === 'authenticated';
  const canSeeDossiers =
    authenticated &&
    [Role.RH, Role.IT, Role.MANAGER, Role.COLLABORATEUR].some((role) => hasRole(role));

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-action focus:shadow-lg"
      >
        {t('skipLink')}
      </a>

      <header className="bg-fondation text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
          <NavLink to="/" className="rounded-md focus-visible:outline-horizon-lumiere">
            <EpochFlowLogo variant="dark" animated />
            <span className="sr-only">{t('nav.home')}</span>
          </NavLink>

          {canSeeDossiers && (
            <nav aria-label={t('nav.label')} className="flex flex-wrap gap-1">
              <NavLink to="/mes-demandes" className={navClass}>
                {t('nav.mine')}
              </NavLink>
              {(hasRole(Role.RH) || hasRole(Role.IT)) && (
                <NavLink to="/dossiers" end className={navClass}>
                  {t('nav.dossiers')}
                </NavLink>
              )}
              {hasRole(Role.RH) && (
                <NavLink to="/dossiers/nouveau" className={navClass}>
                  {t('nav.newRequest')}
                </NavLink>
              )}
            </nav>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {authenticated && (
              <p className="text-sm">
                <span className="font-semibold">{state.me.displayName}</span>
                <span className="text-white/80">
                  {' · '}
                  {state.me.roles.map((role) => t(`role.${role}`)).join(', ')}
                </span>
              </p>
            )}
            <LanguageSwitcher onDark />
            {authenticated ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/60 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={() => void logout()}
              >
                <LogOut aria-hidden="true" className="size-4" />
                {t('auth.logout')}
              </Button>
            ) : (
              state.status !== 'loading' &&
              state.status !== 'signingOut' && (
                <Button
                  type="button"
                  size="sm"
                  className="bg-white text-fondation hover:bg-brume"
                  onClick={() => void login('/dossiers')}
                >
                  {t('auth.login')}
                </Button>
              )
            )}
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 px-4 py-8 focus:outline-none">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>

      <footer className="border-t bg-white">
        <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-graphite">{t('footer.data')}</p>
      </footer>
    </div>
  );
}
