/**
 * Pays proposés dans le prototype (ISO 3166-1 alpha-2) et fuseau IANA de référence.
 * Échantillon FICTIF de pays européens du groupe ; les libellés sont produits côté front par
 * Intl.DisplayNames, dans la langue de l'utilisateur. [HYPOTHÈSE] Un fuseau par pays suffit.
 */
export const COUNTRY_TIMEZONES = {
  DE: 'Europe/Berlin',
  FR: 'Europe/Paris',
  IT: 'Europe/Rome',
  ES: 'Europe/Madrid',
  SE: 'Europe/Stockholm',
  PL: 'Europe/Warsaw',
  GB: 'Europe/London',
  NL: 'Europe/Amsterdam',
  BE: 'Europe/Brussels',
  FI: 'Europe/Helsinki',
} as const;

export type CountryCode = keyof typeof COUNTRY_TIMEZONES;

export const COUNTRY_CODES = Object.keys(COUNTRY_TIMEZONES) as CountryCode[];

export function isCountryCode(value: unknown): value is CountryCode {
  return typeof value === 'string' && value in COUNTRY_TIMEZONES;
}
