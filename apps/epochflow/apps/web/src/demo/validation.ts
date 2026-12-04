export class BadRequestException extends Error { constructor(public readonly body: unknown) { super('400'); } }
import {
  ALL_RETENTION_LEVELS,
  COUNTRY_TIMEZONES,
  EVENT_REQUIRED_FIELDS,
  type DossierEvent,
  type RetentionLevel,
  isCountryCode,
  type CreateDossierInput,
  type ValidationCode,
  type ValidationErrorBody,
} from '@epochflow/shared';

const LIMITS = {
  collaboratorFirstName: 100,
  collaboratorLastName: 100,
  jobTitle: 120,
  equipmentNeeds: 500,
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Date du jour (AAAA-MM-JJ) dans un fuseau donné. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  // en-CA formate en AAAA-MM-JJ.
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
}

function isRealDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function text(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Valide une demande d'arrivée. Renvoie la saisie nettoyée, ou lève une 400 avec un code par champ
 * (traduit côté front et annoncé au lecteur d'écran).
 * La date d'arrivée ne peut pas être passée, dans le fuseau du pays du collaborateur.
 */
export function validateCreateDossier(body: unknown, now: Date = new Date()): CreateDossierInput {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, ValidationCode> = {};

  const input: CreateDossierInput = {
    collaboratorFirstName: text(raw.collaboratorFirstName),
    collaboratorLastName: text(raw.collaboratorLastName),
    jobTitle: text(raw.jobTitle),
    countryCode: text(raw.countryCode).toUpperCase(),
    startDate: text(raw.startDate),
    managerId: text(raw.managerId),
    equipmentNeeds: text(raw.equipmentNeeds),
  };

  for (const [field, max] of Object.entries(LIMITS) as Array<[keyof typeof LIMITS, number]>) {
    if (!input[field]) errors[field] = 'required';
    else if (input[field].length > max) errors[field] = 'tooLong';
  }

  if (!input.countryCode) errors.countryCode = 'required';
  else if (!isCountryCode(input.countryCode)) errors.countryCode = 'invalid';

  if (!input.startDate) errors.startDate = 'required';
  else if (!isRealDate(input.startDate)) errors.startDate = 'invalid';
  else if (isCountryCode(input.countryCode)) {
    if (input.startDate < todayIn(COUNTRY_TIMEZONES[input.countryCode], now)) {
      errors.startDate = 'pastDate';
    }
  }

  if (!input.managerId) errors.managerId = 'required';
  else if (!UUID.test(input.managerId)) errors.managerId = 'unknownManager';

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }
  return input;
}

export function validationError(errors: Record<string, ValidationCode>): BadRequestException {
  const body: ValidationErrorBody = {
    statusCode: 400,
    message: 'Certains champs sont à corriger.',
    errors,
  };
  return new BadRequestException(body);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EXTRA_FIELDS = ['accountEmail', 'departureDate', 'retentionLevel'] as const;

export interface TransitionFields {
  accountEmail?: string;
  departureDate?: string;
  retentionLevel?: RetentionLevel;
}

/**
 * Champs propres à certains événements (éléments 3 et 4) : adresse du compte à l'activation,
 * échéance FUTURE (dans le fuseau du pays) et rétention au départ. 400 avec un code par champ.
 */
export function validateTransitionFields(
  event: DossierEvent,
  raw: Record<string, unknown>,
  countryCode: string,
  now: Date = new Date(),
): TransitionFields {
  const required: readonly string[] = EVENT_REQUIRED_FIELDS[event] ?? [];
  const errors: Record<string, ValidationCode> = {};
  const out: TransitionFields = {};
  for (const field of EXTRA_FIELDS) {
    const value = text(raw[field]);
    if (!required.includes(field)) {
      if (raw[field] !== undefined && raw[field] !== null && raw[field] !== '') {
        errors[field] = 'notAllowed';
      }
      continue;
    }
    if (!value) {
      errors[field] = 'required';
    } else if (field === 'accountEmail') {
      if (value.length > 254 || !EMAIL.test(value)) errors[field] = 'invalid';
      else out.accountEmail = value.toLowerCase();
    } else if (field === 'departureDate') {
      const timeZone = isCountryCode(countryCode) ? COUNTRY_TIMEZONES[countryCode] : 'UTC';
      if (!isRealDate(value)) errors[field] = 'invalid';
      else if (value <= todayIn(timeZone, now)) errors[field] = 'notFuture';
      else out.departureDate = value;
    } else if (!(ALL_RETENTION_LEVELS as readonly string[]).includes(value)) {
      errors[field] = 'invalid';
    } else {
      out.retentionLevel = value as RetentionLevel;
    }
  }
  if (Object.keys(errors).length > 0) throw validationError(errors);
  return out;
}
