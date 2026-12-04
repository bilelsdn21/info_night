import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorKey } from '@/lib/errors';

/** États de chargement, vide et erreur : formulés poliment, annoncés au lecteur d'écran. */
export function Loading({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <p role="status" className="flex items-center gap-2 text-graphite">
      <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin" />
      {label ?? t('state.loading')}
    </p>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-input bg-white p-8 text-center">
      <Inbox aria-hidden="true" className="mx-auto mb-3 size-8 text-graphite" />
      <p className="font-semibold text-encre">{title}</p>
      {children && <div className="mt-2 text-graphite">{children}</div>}
    </div>
  );
}

export function ErrorState({ error }: { error: unknown }) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-alerte bg-alerte-fond p-4 text-alerte"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <p>{t(`apiError.${errorKey(error)}`)}</p>
    </div>
  );
}
