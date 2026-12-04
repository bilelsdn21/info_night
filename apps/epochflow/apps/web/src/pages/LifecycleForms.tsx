import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ALL_RETENTION_LEVELS,
  DossierEvent,
  type RetentionLevel,
  type TransitionInput,
  type ValidationCode,
} from '@epochflow/shared';
import { ApiError } from '@/api/client';
import { FormField, fieldClass } from '@/components/FormField';
import { Button } from '@/components/ui/button';
import { todayIso } from '@/lib/format';

type Submit = (input: TransitionInput) => Promise<void>;
type Errors = Record<string, ValidationCode | 'retentionRequired' | undefined>;

/** Erreurs de saisie renvoyées par l'API (400) : affichées sur les champs, sinon relancées. */
function serverErrors(error: unknown): Errors {
  if (error instanceof ApiError && error.status === 400) return error.fieldErrors;
  throw error;
}

/** Élément 3 : l'IT active le compte en indiquant l'adresse professionnelle (destinataire du récapitulatif). */
export function ActivationForm({ submit }: { submit: Submit }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = email.trim();
    const local: Errors = !value
      ? { accountEmail: 'required' }
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? {}
        : { accountEmail: 'invalid' };
    setErrors(local);
    if (local.accountEmail) return input.current?.focus();
    setBusy(true);
    try {
      await submit({ event: DossierEvent.COMPTE_ACTIVE, accountEmail: value });
    } catch (error) {
      setErrors(serverErrors(error));
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={(e) => void onSubmit(e)} className="space-y-4">
      <p className="text-sm text-graphite">{t('activation.help')}</p>
      <FormField
        label={t('activation.accountEmail')}
        hint={t('activation.accountEmailHint')}
        error={errors.accountEmail}
        required
      >
        {(a11y) => (
          <input
            {...a11y}
            ref={input}
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldClass}
          />
        )}
      </FormField>
      <Button type="submit" disabled={busy}>
        {busy ? t('form.sending') : t('event.COMPTE_ACTIVE.action')}
      </Button>
    </form>
  );
}

/** Élément 4 : les RH notifient le départ avec une échéance future et un niveau de rétention. */
export function DepartureForm({ submit }: { submit: Submit }) {
  const { t } = useTranslation();
  const [date, setDate] = useState('');
  const [retention, setRetention] = useState<RetentionLevel | ''>('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const dateRef = useRef<HTMLInputElement>(null);
  const firstRadio = useRef<HTMLInputElement>(null);

  function focusFirst(next: Errors) {
    if (next.departureDate) dateRef.current?.focus();
    else if (next.retentionLevel) firstRadio.current?.focus();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: Errors = {};
    if (!date) next.departureDate = 'required';
    else if (date <= todayIso()) next.departureDate = 'notFuture';
    if (!retention) next.retentionLevel = 'retentionRequired';
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirst(next);
    setBusy(true);
    try {
      await submit({
        event: DossierEvent.DEPART_NOTIFIE,
        departureDate: date,
        retentionLevel: retention as RetentionLevel,
      });
    } catch (error) {
      const fromServer = serverErrors(error);
      setErrors(fromServer);
      focusFirst(fromServer);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={(e) => void onSubmit(e)} className="space-y-4">
      <p className="text-sm text-graphite">{t('departure.help')}</p>
      <FormField
        label={t('departure.date')}
        hint={t('departure.dateHint')}
        error={errors.departureDate}
        required
      >
        {(a11y) => (
          <input
            {...a11y}
            ref={dateRef}
            type="date"
            min={todayIso()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={fieldClass}
          />
        )}
      </FormField>
      <fieldset
        className="space-y-2"
        aria-describedby={errors.retentionLevel ? 'retention-error' : undefined}
        aria-invalid={errors.retentionLevel ? true : undefined}
      >
        <legend className="text-sm font-semibold text-encre">
          {t('departure.retention')}{' '}
          <span className="font-normal text-graphite">({t('form.required')})</span>
        </legend>
        {ALL_RETENTION_LEVELS.map((level, index) => (
          <label
            key={level}
            className="flex cursor-pointer gap-3 rounded-md border p-3 has-[:checked]:border-action has-[:checked]:bg-action-clair"
          >
            <input
              ref={index === 0 ? firstRadio : undefined}
              type="radio"
              name="retention"
              value={level}
              checked={retention === level}
              onChange={() => setRetention(level)}
              className="mt-1"
            />
            <span>
              <span className="block font-semibold text-encre">
                {t(`retention.${level}.label`)}
              </span>
              <span className="text-sm text-graphite">{t(`retention.${level}.description`)}</span>
            </span>
          </label>
        ))}
        {errors.retentionLevel && (
          <p id="retention-error" className="text-sm font-semibold text-alerte">
            <span className="sr-only">{t('form.errorPrefix')} </span>
            {t(`errors.${errors.retentionLevel}`)}
          </p>
        )}
      </fieldset>
      <Button type="submit" disabled={busy}>
        {busy ? t('form.sending') : t('event.DEPART_NOTIFIE.action')}
      </Button>
    </form>
  );
}
