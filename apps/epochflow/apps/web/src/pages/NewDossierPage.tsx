import { useCallback, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { COUNTRY_CODES, type CreateDossierInput } from '@epochflow/shared';
import { ApiError } from '@/api/client';
import { dossiersApi } from '@/api/dossiers';
import { useAuth } from '@/auth/AuthContext';
import { useAnnounce } from '@/lib/announce';
import { FormField, fieldClass } from '@/components/FormField';
import { ErrorState } from '@/components/States';
import { Button } from '@/components/ui/button';
import { countryName, todayIso } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { usePageHeading } from '@/lib/usePageHeading';

type Field = keyof CreateDossierInput;
type Errors = Partial<Record<Field, string>>;

const EMPTY: CreateDossierInput = {
  collaboratorFirstName: '',
  collaboratorLastName: '',
  jobTitle: '',
  countryCode: '',
  startDate: '',
  managerId: '',
  equipmentNeeds: '',
};

const ORDER: Field[] = [
  'collaboratorFirstName',
  'collaboratorLastName',
  'jobTitle',
  'countryCode',
  'startDate',
  'managerId',
  'equipmentNeeds',
];

/** Contrôles côté navigateur (confort) ; l'API applique les mêmes règles et fait foi. */
function validate(values: CreateDossierInput): Errors {
  const errors: Errors = {};
  for (const field of ORDER) {
    if (!values[field].trim()) errors[field] = 'required';
  }
  if (values.startDate && values.startDate < todayIso()) errors.startDate = 'pastDate';
  return errors;
}

/** Demande d'arrivée (F1, étape 1) : formulaire accessible, erreurs reliées et annoncées. */
export function NewDossierPage() {
  const { t, i18n } = useTranslation();
  const { getAccessToken } = useAuth();
  const navigate = useNavigate();
  const announce = useAnnounce();
  const heading = usePageHeading();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<CreateDossierInput>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const loadManagers = useCallback(
    async () => dossiersApi.managers(await getAccessToken()),
    [getAccessToken],
  );
  const managers = useAsync(loadManagers);
  const locale = i18n.resolvedLanguage ?? 'fr';

  const set = (field: Field) => (value: string) => setValues((v) => ({ ...v, [field]: value }));

  function showErrors(next: Errors) {
    setErrors(next);
    // Le résumé reçoit le focus : le lecteur d'écran lit le nombre d'erreurs et les liens.
    window.setTimeout(() => summaryRef.current?.focus(), 0);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFailure(null);
    const local = validate(values);
    if (Object.keys(local).length > 0) {
      showErrors(local);
      return;
    }
    setSubmitting(true);
    try {
      const created = await dossiersApi.create(await getAccessToken(), values);
      announce(t('newRequest.sent', { reference: created.reference }));
      void navigate(`/dossiers/${created.id}`, { state: { flash: 'sent' } });
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        showErrors(error.fieldErrors as Errors);
      } else {
        setFailure(error);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const errorFields = ORDER.filter((field) => errors[field]);
  const label = (field: Field) => t(`newRequest.field.${field}`);

  return (
    <section aria-labelledby="new-title" className="max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 id="new-title" ref={heading} tabIndex={-1} className="text-2xl font-bold">
          {t('newRequest.title')}
        </h1>
        <p className="text-graphite">{t('newRequest.intro')}</p>
      </div>

      <div aria-live="polite">
        {errorFields.length > 0 && (
          <div
            ref={summaryRef}
            tabIndex={-1}
            className="rounded-lg border-2 border-alerte bg-alerte-fond p-4 text-alerte"
            data-testid="error-summary"
          >
            <h2 className="font-sans text-base font-semibold text-alerte">
              {t('form.summary', { count: errorFields.length })}
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {errorFields.map((field) => (
                <li key={field}>
                  <a
                    href={`#field-${field}`}
                    className="underline underline-offset-4"
                    onClick={(e) => {
                      e.preventDefault();
                      document.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus();
                    }}
                  >
                    {label(field)} : {t(`errors.${errors[field]}`)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {failure !== null && <ErrorState error={failure} />}

      <form
        noValidate
        onSubmit={(e) => void onSubmit(e)}
        className="space-y-5 rounded-lg border bg-white p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {(['collaboratorFirstName', 'collaboratorLastName'] as const).map((field) => (
            <FormField key={field} label={label(field)} error={errors[field]} required>
              {(a11y) => (
                <input
                  {...a11y}
                  data-field={field}
                  className={fieldClass}
                  autoComplete="off"
                  maxLength={100}
                  value={values[field]}
                  onChange={(e) => set(field)(e.target.value)}
                />
              )}
            </FormField>
          ))}
        </div>

        <FormField label={label('jobTitle')} error={errors.jobTitle} required>
          {(a11y) => (
            <input
              {...a11y}
              data-field="jobTitle"
              className={fieldClass}
              maxLength={120}
              value={values.jobTitle}
              onChange={(e) => set('jobTitle')(e.target.value)}
            />
          )}
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label={label('countryCode')} error={errors.countryCode} required>
            {(a11y) => (
              <select
                {...a11y}
                data-field="countryCode"
                className={fieldClass}
                value={values.countryCode}
                onChange={(e) => set('countryCode')(e.target.value)}
              >
                <option value="">{t('form.choose')}</option>
                {[...COUNTRY_CODES]
                  .sort((a, b) =>
                    countryName(a, locale).localeCompare(countryName(b, locale), locale),
                  )
                  .map((code) => (
                    <option key={code} value={code}>
                      {countryName(code, locale)}
                    </option>
                  ))}
              </select>
            )}
          </FormField>

          <FormField
            label={label('startDate')}
            hint={t('newRequest.hint.startDate')}
            error={errors.startDate}
            required
          >
            {(a11y) => (
              <input
                {...a11y}
                data-field="startDate"
                type="date"
                min={todayIso()}
                className={fieldClass}
                value={values.startDate}
                onChange={(e) => set('startDate')(e.target.value)}
              />
            )}
          </FormField>
        </div>

        <FormField label={label('managerId')} error={errors.managerId} required>
          {(a11y) => (
            <select
              {...a11y}
              data-field="managerId"
              className={fieldClass}
              value={values.managerId}
              disabled={managers.status !== 'ready'}
              onChange={(e) => set('managerId')(e.target.value)}
            >
              <option value="">
                {managers.status === 'loading' ? t('state.loading') : t('form.choose')}
              </option>
              {managers.status === 'ready' &&
                managers.data.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
            </select>
          )}
        </FormField>

        <FormField
          label={label('equipmentNeeds')}
          hint={t('newRequest.hint.equipmentNeeds')}
          error={errors.equipmentNeeds}
          required
        >
          {(a11y) => (
            <textarea
              {...a11y}
              data-field="equipmentNeeds"
              rows={3}
              maxLength={500}
              className={fieldClass}
              value={values.equipmentNeeds}
              onChange={(e) => set('equipmentNeeds')(e.target.value)}
            />
          )}
        </FormField>

        <p className="text-sm text-graphite">{t('newRequest.privacy')}</p>

        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? t('form.sending') : t('newRequest.submit')}
        </Button>
      </form>
    </section>
  );
}
