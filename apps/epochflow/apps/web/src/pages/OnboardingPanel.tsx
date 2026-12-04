import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DossierDetail, OnboardingStep } from '@epochflow/shared';
import { useAnnounce } from '@/lib/announce';

/**
 * Élément 3 : prise en main guidée. Chaque étape cochée est enregistrée côté serveur : le
 * collaborateur reprend où il s'était arrêté, sur n'importe quel appareil.
 */
export function OnboardingPanel({
  dossier,
  toggle,
}: {
  dossier: DossierDetail;
  toggle: (step: OnboardingStep, done: boolean) => Promise<void>;
}) {
  const { t } = useTranslation();
  const announce = useAnnounce();
  const [pending, setPending] = useState<OnboardingStep | null>(null);
  const steps = dossier.onboarding ?? [];
  const done = steps.filter((s) => s.completedAt).length;

  async function onChange(step: OnboardingStep, checked: boolean) {
    setPending(step);
    try {
      await toggle(step, checked);
      announce(t('onboarding.progress', { done: done + (checked ? 1 : -1), total: steps.length }));
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="onboarding-title" className="rounded-lg border bg-white p-6">
      <h2 id="onboarding-title" className="text-lg font-semibold">
        {t('onboarding.title')}
      </h2>
      <p className="mb-2 text-sm text-graphite">
        {dossier.canEditOnboarding ? t('onboarding.introCollaborator') : t('onboarding.introOther')}
      </p>
      <p className="mb-3 font-semibold text-encre">
        {t('onboarding.progress', { done, total: steps.length })}
      </p>
      <progress
        className="mb-4 h-2 w-full accent-action"
        max={steps.length}
        value={done}
        aria-label={t('onboarding.progress', { done, total: steps.length })}
      />
      <ul className="space-y-2">
        {steps.map((s) => (
          <li key={s.step}>
            <label className="flex items-start gap-3 rounded-md border p-3">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={s.completedAt !== null}
                disabled={!dossier.canEditOnboarding || pending !== null}
                onChange={(e) => void onChange(s.step, e.target.checked)}
              />
              <span>
                <span className="block font-medium text-encre">
                  {t(`onboarding.step.${s.step}.label`)}
                  {s.completedAt && (
                    <CircleCheck
                      aria-hidden="true"
                      className="ml-2 inline size-4 align-text-bottom text-valide"
                    />
                  )}
                </span>
                <span className="text-sm text-graphite">
                  {t(`onboarding.step.${s.step}.description`)}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
