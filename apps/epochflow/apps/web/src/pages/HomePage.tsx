import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ALL_DISPLAY_STATUSES } from '@epochflow/shared';
import { useAuth } from '@/auth/AuthContext';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ERAS = [
  { key: 'archives', bar: 'bg-graphite', title: 'text-graphite' },
  { key: 'now', bar: 'bg-action', title: 'text-action' },
  { key: 'horizon', bar: 'bg-horizon', title: 'text-horizon' },
] as const;

/** Accueil public : le concept des trois époques, la légende des statuts, la connexion. */
export function HomePage() {
  const { t } = useTranslation();
  const { state, login } = useAuth();

  return (
    <div className="space-y-10">
      <section aria-labelledby="home-title" className="max-w-3xl space-y-4">
        <h1 id="home-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t('home.title')}
        </h1>
        <p className="text-lg text-encre">{t('home.intro')}</p>
        {state.status === 'authenticated' ? (
          <Button asChild size="lg">
            <Link to="/mes-demandes">{t('home.openDossiers')}</Link>
          </Button>
        ) : (
          state.status !== 'loading' &&
          state.status !== 'signingOut' && (
            <Button size="lg" type="button" onClick={() => void login('/mes-demandes')}>
              {t('auth.loginLong')}
            </Button>
          )
        )}
      </section>

      <section aria-labelledby="eras-title" className="space-y-4">
        <h2 id="eras-title" className="text-xl font-semibold">
          {t('home.erasTitle')}
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {ERAS.map((era) => (
            <li key={era.key} className="overflow-hidden rounded-lg border bg-white">
              <div aria-hidden="true" className={cn('h-1.5', era.bar)} />
              <div className="space-y-1 p-4">
                <h3 className={cn('font-display text-lg font-semibold', era.title)}>
                  {t(`era.${era.key}.label`)}
                </h3>
                <p className="text-sm text-encre">{t(`era.${era.key}.description`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="status-title" className="space-y-3">
        <h2 id="status-title" className="text-xl font-semibold">
          {t('home.statusTitle')}
        </h2>
        <p className="text-graphite">{t('home.statusIntro')}</p>
        <ul className="flex flex-wrap gap-2">
          {ALL_DISPLAY_STATUSES.map((status) => (
            <li key={status}>
              <StatusBadge status={status} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
