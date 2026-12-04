import type { ValidationCode, ValidationErrorBody } from '@epochflow/shared';
import { config } from '@/config';

/** Erreur d'API : statut HTTP et, pour une 400, un code d'erreur par champ. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: Record<string, ValidationCode> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(
  path: string,
  token: string,
  init: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as Partial<ValidationErrorBody> & {
      message?: string;
    };
    throw new ApiError(res.status, body.message ?? res.statusText, body.errors ?? {});
  }
  return (await res.json()) as T;
}
