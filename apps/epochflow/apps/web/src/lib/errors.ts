import { ApiError } from '@/api/client';

/** Clé i18n (`apiError.<clé>`) d'une erreur d'API, pour un message poli et compréhensible. */
export function errorKey(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return 'network';
    if ([401, 403, 404, 409].includes(error.status)) return String(error.status);
  }
  return 'generic';
}
