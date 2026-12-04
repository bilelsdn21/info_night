import { TriangleAlert } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export const fieldClass =
  'block w-full rounded-md border border-input bg-white px-3 py-2 text-base text-encre ' +
  'aria-[invalid=true]:border-alerte aria-[invalid=true]:border-2';

interface FieldProps {
  label: string;
  /** Code d'erreur (traduit via `errors.<code>`), ou undefined. */
  error?: string;
  hint?: string;
  required?: boolean;
  /** Reçoit les attributs d'accessibilité à poser sur le contrôle. */
  children: (control: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
    'aria-required': boolean | undefined;
  }) => ReactNode;
}

/**
 * Champ accessible : libellé explicite, aide et erreur reliées au contrôle (aria-describedby),
 * état invalide signalé par aria-invalid ET par un texte, jamais par la couleur seule.
 */
export function FormField({ label, error, hint, required, children }: FieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-encre">
        {label}
        {required && <span className="font-normal text-graphite"> ({t('form.required')})</span>}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-graphite">
          {hint}
        </p>
      )}
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy,
        'aria-required': required || undefined,
      })}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm font-medium text-alerte">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="sr-only">{t('form.errorPrefix')} </span>
            {t(`errors.${error}`)}
          </span>
        </p>
      )}
    </div>
  );
}
