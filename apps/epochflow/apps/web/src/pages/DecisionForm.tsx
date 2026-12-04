import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DECISION_EVENTS,
  HardwareDecision,
  REASON_MAX_LENGTH,
  REASON_MIN_LENGTH,
  type TransitionInput,
} from '@epochflow/shared';
import { ApiError } from '@/api/client';
import { FormField, fieldClass } from '@/components/FormField';
import { Button } from '@/components/ui/button';

const DECISIONS = [HardwareDecision.ACCEPTE, HardwareDecision.EN_ATTENTE, HardwareDecision.REFUSE];

interface Props {
  submit: (input: TransitionInput) => Promise<void>;
}

/**
 * Décision de l'IT sur le matériel (F1) : Accepté, En attente (pause) ou Refusé.
 * Groupe de boutons radio natif (flèches du clavier), motif obligatoire pour un refus.
 */
export function DecisionForm({ submit }: Props) {
  const { t } = useTranslation();
  const [decision, setDecision] = useState<HardwareDecision | ''>('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ decision?: string; reason?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const firstRadioRef = useRef<HTMLInputElement>(null);

  const needsReason = decision === HardwareDecision.REFUSE;
  const allowsReason =
    decision === HardwareDecision.REFUSE || decision === HardwareDecision.EN_ATTENTE;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = reason.trim();
    const next: typeof errors = {};
    if (!decision) next.decision = 'decisionRequired';
    else if (needsReason && !trimmed) next.reason = 'reasonRequired';
    else if (allowsReason && trimmed && trimmed.length < REASON_MIN_LENGTH)
      next.reason = 'tooShort';
    setErrors(next);
    if (next.decision) return firstRadioRef.current?.focus();
    if (next.reason) return reasonRef.current?.focus();

    setSubmitting(true);
    try {
      await submit({
        event: DECISION_EVENTS[decision as HardwareDecision],
        ...(allowsReason && trimmed ? { reason: trimmed } : {}),
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && error.fieldErrors.reason) {
        setErrors({ reason: error.fieldErrors.reason });
        reasonRef.current?.focus();
      } else {
        throw error;
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => void onSubmit(e)}
      className="space-y-5"
      aria-labelledby="decision-title"
    >
      <fieldset
        className="space-y-3"
        aria-describedby={errors.decision ? 'decision-error' : undefined}
        aria-invalid={errors.decision ? true : undefined}
      >
        <legend
          id="decision-title"
          className="mb-2 font-display text-lg font-semibold text-fondation"
        >
          {t('decision.legend')}
        </legend>
        {DECISIONS.map((value, index) => (
          <label
            key={value}
            className="flex cursor-pointer items-start gap-3 rounded-md border border-input bg-white p-3 has-[:checked]:border-2 has-[:checked]:border-action has-[:checked]:bg-action-clair"
          >
            <input
              ref={index === 0 ? firstRadioRef : undefined}
              type="radio"
              name="decision"
              value={value}
              checked={decision === value}
              onChange={() => setDecision(value)}
              className="mt-1 size-4 accent-[var(--action)]"
              aria-describedby={`decision-${value}-desc`}
            />
            <span>
              <span className="block font-semibold text-encre">{t(`decision.${value}.label`)}</span>
              <span id={`decision-${value}-desc`} className="text-sm text-graphite">
                {t(`decision.${value}.description`)}
              </span>
            </span>
          </label>
        ))}
        {errors.decision && (
          <p id="decision-error" className="text-sm font-medium text-alerte">
            <span className="sr-only">{t('form.errorPrefix')} </span>
            {t(`errors.${errors.decision}`)}
          </p>
        )}
      </fieldset>

      {allowsReason && (
        <FormField
          label={t('decision.reason')}
          hint={t(needsReason ? 'decision.reasonHintRequired' : 'decision.reasonHintOptional', {
            min: REASON_MIN_LENGTH,
            max: REASON_MAX_LENGTH,
          })}
          error={errors.reason}
          required={needsReason}
        >
          {(a11y) => (
            <textarea
              {...a11y}
              ref={reasonRef}
              rows={3}
              maxLength={REASON_MAX_LENGTH}
              className={fieldClass}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </FormField>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? t('form.sending') : t('decision.submit')}
      </Button>
    </form>
  );
}
