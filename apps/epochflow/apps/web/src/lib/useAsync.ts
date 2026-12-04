import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; data: T };

/** Charge une donnée asynchrone ; `reload` relance le chargement (après une action). */
export function useAsync<T>(load: () => Promise<T>): AsyncState<T> & {
  reload: () => Promise<void>;
  setData: (data: T) => void;
} {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      setState({ status: 'ready', data: await load() });
    } catch (error) {
      setState({ status: 'error', error });
    }
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => !cancelled && setState({ status: 'ready', data }),
      (error: unknown) => !cancelled && setState({ status: 'error', error }),
    );
    return () => {
      cancelled = true;
    };
  }, [load]);

  const setData = useCallback((data: T) => setState({ status: 'ready', data }), []);
  return { ...state, reload, setData };
}
