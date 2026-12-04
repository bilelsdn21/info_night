import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { userManager } from '@/auth/userManager';
import { Loading } from '@/components/States';
import { Button } from '@/components/ui/button';

/** Page d'arrivée par défaut : accessible à tous les rôles métier. */
const DEFAULT_RETURN = '/mes-demandes';

type Outcome = { kind: 'go'; to: string } | { kind: 'relogin' } | { kind: 'failed' };

function safeReturn(state: unknown): string {
  const returnTo = (state as { returnTo?: string } | undefined)?.returnTo;
  return returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : DEFAULT_RETURN;
}

async function hasSession(): Promise<boolean> {
  const user = await userManager.getUser();
  return !!user && !user.expired;
}

/**
 * Traite le retour du fournisseur une seule fois (React StrictMode monte deux fois).
 * Cas tolérés sans message d'erreur : page rechargée ou ouverte par « Précédent » après
 * l'échange du code (adresse sans `code`, ou état déjà consommé). Si une session existe, on
 * continue ; sinon, on relance la connexion.
 */
let pending: Promise<Outcome> | null = null;

function completeSignin(): Promise<Outcome> {
  pending ??= (async (): Promise<Outcome> => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('code') && !params.has('error')) {
      return (await hasSession()) ? { kind: 'go', to: DEFAULT_RETURN } : { kind: 'relogin' };
    }
    try {
      const user = await userManager.signinRedirectCallback();
      return { kind: 'go', to: safeReturn(user.state) };
    } catch (error) {
      // Trace technique pour le support (aucune donnée personnelle, aucun jeton).
      console.error(
        'Échec du retour de connexion OIDC :',
        error instanceof Error ? error.message : error,
      );
      return (await hasSession()) ? { kind: 'go', to: DEFAULT_RETURN } : { kind: 'failed' };
    }
  })();
  return pending;
}

/** Retour du fournisseur d'identité : échange du code (PKCE), puis retour à la page demandée. */
export function CallbackPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void completeSignin().then((outcome) => {
      pending = null;
      if (outcome.kind === 'go') void navigate(outcome.to, { replace: true });
      else if (outcome.kind === 'relogin') {
        void userManager.signinRedirect({ state: { returnTo: DEFAULT_RETURN } });
      } else setFailed(true);
    });
  }, [navigate]);

  if (failed) {
    return (
      <section aria-labelledby="callback-title" className="space-y-4">
        <h1 id="callback-title" className="text-2xl font-bold">
          {t('auth.callbackFailedTitle')}
        </h1>
        <p className="text-graphite">{t('auth.callbackFailedBody')}</p>
        <Button
          type="button"
          onClick={() => void userManager.signinRedirect({ state: { returnTo: DEFAULT_RETURN } })}
        >
          {t('auth.login')}
        </Button>
      </section>
    );
  }
  return <Loading label={t('auth.completing')} />;
}
