import { ArrowLeft, CalendarClock, CirclePause, CircleX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  DECISION_EVENTS,
  DossierEvent as Ev,
  DossierState,
  Role,
  type OnboardingStep,
  type DossierEvent,
  type DossierDetail,
  type TransitionInput,
} from '@epochflow/shared';
import { ApiError } from '@/api/client';
import { dossiersApi } from '@/api/dossiers';
import { useAuth } from '@/auth/AuthContext';
import { useAnnounce } from '@/lib/announce';
import { ErrorState, Loading } from '@/components/States';
import { errorKey } from '@/lib/errors';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { countryName, formatDate, formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { usePageHeading } from '@/lib/usePageHeading';
import { usePolling } from '@/lib/usePolling';
import { DecisionForm } from './DecisionForm';
import { ActivationForm, DepartureForm } from './LifecycleForms';
import { OnboardingPanel } from './OnboardingPanel';

const DECISION_SET = new Set<DossierEvent>(Object.values(DECISION_EVENTS));
/** Événements qui demandent une saisie : formulaire dédié plutôt qu'un simple bouton. */
const FORM_EVENTS = new Set<DossierEvent>([Ev.COMPTE_ACTIVE, Ev.DEPART_NOTIFIE]);

/** Détail d'un dossier : informations, action attendue (selon les droits), journal d'audit. */
export function DossierPage() {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const { getAccessToken, hasRole } = useAuth();
  const announce = useAnnounce();
  const location = useLocation();
  const flash = (location.state as { flash?: string } | null)?.flash;
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const locale = i18n.resolvedLanguage ?? 'fr';

  const load = useCallback(
    async () => dossiersApi.get(await getAccessToken(), id),
    [getAccessToken, id],
  );
  const dossier = useAsync(load);
  const heading = usePageHeading(dossier.status);

  // Suivi en temps réel (élément 2) : un changement fait par un autre acteur est affiché sans
  // rechargement et annoncé au lecteur d'écran.
  const current = useRef<DossierDetail | null>(null);
  useEffect(() => {
    if (dossier.status === 'ready') current.current = dossier.data;
  });
  const { setData } = dossier;
  const refresh = useCallback(async () => {
    try {
      const fresh = await dossiersApi.get(await getAccessToken(), id);
      const before = current.current;
      if (before && before.status !== fresh.status) {
        announce(t('dossier.statusChanged', { status: t(`status.${fresh.status}`) }));
      }
      if (
        !before ||
        before.lastActionAt !== fresh.lastActionAt ||
        before.audit.length !== fresh.audit.length
      ) {
        setData(fresh);
      }
    } catch {
      // Erreur passagère : la prochaine actualisation réessaiera.
    }
  }, [announce, getAccessToken, id, setData, t]);
  usePolling(refresh, dossier.status === 'ready' && !busy);

  const toggleOnboarding = useCallback(
    async (step: OnboardingStep, done: boolean) => {
      try {
        setData(await dossiersApi.onboarding(await getAccessToken(), id, step, done));
      } catch (error) {
        setActionError(error);
      }
    },
    [getAccessToken, id, setData],
  );

  const apply = useCallback(
    async (input: TransitionInput) => {
      setActionError(null);
      try {
        const updated = await dossiersApi.transition(await getAccessToken(), id, input);
        dossier.setData(updated);
        announce(t('dossier.statusChanged', { status: t(`status.${updated.status}`) }));
        heading.current?.focus();
      } catch (error) {
        // Les erreurs de saisie (400) sont gérées par le formulaire ; le reste est affiché ici.
        if (error instanceof ApiError && error.status === 400) throw error;
        setActionError(error);
        if (error instanceof ApiError && error.status === 409) await dossier.reload();
      }
    },
    [announce, dossier, getAccessToken, heading, id, t],
  );

  async function fire(event: DossierEvent) {
    setBusy(true);
    try {
      await apply({ event });
    } finally {
      setBusy(false);
    }
  }

  if (dossier.status === 'loading') return <Loading />;
  if (dossier.status === 'error') {
    return (
      <section aria-labelledby="dossier-title" className="space-y-4">
        <h1 id="dossier-title" ref={heading} tabIndex={-1} className="text-2xl font-bold">
          {t('dossier.unavailable')}
        </h1>
        <ErrorState error={dossier.error} />
      </section>
    );
  }

  const d: DossierDetail = dossier.data;
  const decisionAllowed = d.allowedEvents.some((e) => DECISION_SET.has(e));
  const simpleActions = d.allowedEvents.filter((e) => !DECISION_SET.has(e) && !FORM_EVENTS.has(e));
  const backTo = hasRole(Role.RH) || hasRole(Role.IT) ? '/dossiers' : '/mes-demandes';

  const facts: Array<[string, string]> = [
    ['collaborator', d.collaboratorName],
    ['jobTitle', d.jobTitle],
    ['country', countryName(d.countryCode, locale)],
    ['startDate', formatDate(d.startDate, locale)],
    ['manager', d.manager?.displayName ?? '—'],
    ['requester', d.createdBy.displayName],
    ['equipmentNeeds', d.equipmentNeeds],
    ['step', t(`step.${d.step}`)],
    ['owner', d.owner ? t(`role.${d.owner}`) : t('dossier.noOwner')],
    ['lastAction', formatDateTime(d.lastActionAt, locale)],
    ...(d.accountEmail ? [['accountEmail', d.accountEmail] as [string, string]] : []),
    ...(d.departureDate
      ? [['departureDate', formatDate(d.departureDate, locale)] as [string, string]]
      : []),
    ...(d.retentionLevel
      ? [['retention', t(`retention.${d.retentionLevel}.label`)] as [string, string]]
      : []),
  ];

  return (
    <article aria-labelledby="dossier-title" className="space-y-6">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-action underline underline-offset-4"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('dossier.back')}
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <h1 id="dossier-title" ref={heading} tabIndex={-1} className="text-2xl font-bold">
          {t('dossier.title', { reference: d.reference })}
        </h1>
        <StatusBadge status={d.status} />
      </header>

      {flash === 'sent' && (
        <p className="rounded-lg border border-valide bg-valide-fond p-3 text-valide">
          {t('newRequest.sentLong', { reference: d.reference })}
        </p>
      )}

      {d.state === DossierState.REFUSE && (
        <section
          aria-labelledby="refused-title"
          className="flex gap-3 rounded-lg border-2 border-alerte bg-alerte-fond p-4"
        >
          <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-alerte" />
          <div>
            <h2 id="refused-title" className="font-sans text-base font-semibold text-alerte">
              {t('dossier.refusedTitle')}
            </h2>
            <p className="text-encre">{t('dossier.refusedBody')}</p>
            <p className="mt-2 text-encre">
              <span className="font-semibold">{t('dossier.reason')} : </span>
              {d.lastReason}
            </p>
          </div>
        </section>
      )}

      {d.state === DossierState.EN_PAUSE && (
        <section
          aria-labelledby="paused-title"
          className="flex gap-3 rounded-lg border-2 border-pause bg-pause-fond p-4"
        >
          <CirclePause aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-pause" />
          <div>
            <h2 id="paused-title" className="font-sans text-base font-semibold text-pause">
              {t('dossier.pausedTitle')}
            </h2>
            <p className="text-encre">{t('dossier.pausedBody')}</p>
            {d.lastReason && (
              <p className="mt-2 text-encre">
                <span className="font-semibold">{t('dossier.reason')} : </span>
                {d.lastReason}
              </p>
            )}
          </div>
        </section>
      )}

      {actionError !== null && (
        <div
          role="alert"
          className="rounded-lg border border-alerte bg-alerte-fond p-4 text-alerte"
        >
          {t(`apiError.${errorKey(actionError)}`)}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="facts-title" className="rounded-lg border bg-white p-6">
          <h2 id="facts-title" className="mb-4 text-lg font-semibold">
            {t('dossier.factsTitle')}
          </h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {facts.map(([key, value]) => (
              <div key={key}>
                <dt className="text-sm font-semibold text-graphite">{t(`dossier.fact.${key}`)}</dt>
                <dd className="text-encre">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="action-title"
          className="rounded-lg border-2 border-action bg-white p-6"
        >
          <h2 id="action-title" className="mb-1 text-lg font-semibold text-action">
            {t('dossier.actionTitle')}
          </h2>
          {d.allowedEvents.length === 0 ? (
            <p className="text-graphite">
              {d.owner
                ? t('dossier.waitingFor', { owner: t(`role.${d.owner}`) })
                : t('dossier.finished')}
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {simpleActions.map((event) => (
                <div key={event} className="space-y-2">
                  <p className="text-sm text-graphite">{t(`event.${event}.help`)}</p>
                  <Button type="button" disabled={busy} onClick={() => void fire(event)}>
                    {t(`event.${event}.action`)}
                  </Button>
                </div>
              ))}
              {decisionAllowed && <DecisionForm submit={apply} />}
              {d.allowedEvents.includes(Ev.COMPTE_ACTIVE) && <ActivationForm submit={apply} />}
              {d.allowedEvents.includes(Ev.DEPART_NOTIFIE) && <DepartureForm submit={apply} />}
            </div>
          )}
        </section>
      </div>

      {d.onboarding && <OnboardingPanel dossier={d} toggle={toggleOnboarding} />}

      {d.scheduled.length > 0 && (
        <section
          aria-labelledby="horizon-title"
          className="rounded-lg border border-horizon bg-horizon-clair p-6"
        >
          <h2 id="horizon-title" className="text-lg font-semibold text-fondation">
            {t('horizon.title')}
          </h2>
          <p className="mb-3 text-sm text-encre">{t('horizon.intro')}</p>
          <ul className="space-y-2">
            {d.scheduled.map((item) => (
              <li key={item.job} className="flex items-center gap-2 text-encre">
                <CalendarClock aria-hidden="true" className="size-4 shrink-0" />
                <span className="font-medium">{t(`horizon.job.${item.job}`)}</span>
                <span>
                  : <time dateTime={item.at}>{formatDate(item.at, locale)}</time>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="audit-title" className="rounded-lg border bg-white p-6">
        <h2 id="audit-title" className="text-lg font-semibold text-graphite">
          {t('dossier.auditTitle')}
        </h2>
        <p className="mb-4 text-sm text-graphite">{t('dossier.auditIntro')}</p>
        <ol className="space-y-3 border-l-2 border-graphite pl-5">
          {d.audit.map((entry) => (
            <li key={entry.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full bg-graphite"
              />
              <p className="font-medium text-encre">{t(`event.${entry.event}.done`)}</p>
              <p className="text-sm text-graphite">
                <time dateTime={entry.occurredAt}>{formatDateTime(entry.occurredAt, locale)}</time>
                {' · '}
                {entry.actor
                  ? `${entry.actor.displayName}${entry.actorRole ? ` (${t(`role.${entry.actorRole}`)})` : ''}`
                  : t('role.SYSTEME')}
              </p>
              {entry.reason && (
                <p className="text-sm text-encre">
                  <span className="font-semibold">{t('dossier.reason')} : </span>
                  {entry.reason}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
