import { useEffect } from 'react';
import { config } from '@/config';

/**
 * Suivi en temps réel (élément 2) : relance `refresh` à intervalle régulier, sans rechargement de
 * la page, et seulement quand l'onglet est visible. Intervalle : VITE_POLL_INTERVAL_MS
 * ([HYPOTHÈSE] 5 s par défaut).
 */
export function usePolling(refresh: () => Promise<void>, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const timer = window.setInterval(tick, config.pollIntervalMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh, enabled]);
}
