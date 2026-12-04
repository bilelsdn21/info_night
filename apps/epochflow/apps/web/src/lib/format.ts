import { DateTime } from 'luxon';

/** Dates localisées (Luxon), dans le fuseau et la langue de l'utilisateur. */
export function formatDate(isoDate: string, locale: string): string {
  return DateTime.fromISO(isoDate, { zone: 'utc' })
    .setLocale(locale)
    .toLocaleString(DateTime.DATE_FULL);
}

export function formatDateTime(iso: string, locale: string): string {
  return DateTime.fromISO(iso).setLocale(locale).toLocaleString(DateTime.DATETIME_MED);
}

/** Nom du pays dans la langue de l'utilisateur (Intl.DisplayNames). */
export function countryName(code: string, locale: string): string {
  return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
}

/** Date du jour au format AAAA-MM-JJ (attribut min du champ date). */
export function todayIso(): string {
  return DateTime.local().toISODate() ?? '';
}
