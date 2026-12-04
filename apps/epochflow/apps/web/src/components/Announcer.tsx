import { useCallback, useRef, useState, type ReactNode } from 'react';
import { AnnouncerContext } from '@/lib/announce';

/**
 * Région aria-live="polite" unique : annonce au lecteur d'écran les changements
 * (statut d'un dossier, demande envoyée...) sans déplacer le focus.
 */
export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const timer = useRef<number | undefined>(undefined);

  const announce = useCallback((next: string) => {
    // Vider puis remplir : un message identique au précédent est quand même annoncé.
    setMessage('');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(next), 100);
  }, []);

  return (
    <AnnouncerContext.Provider value={announce}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="announcer"
      >
        {message}
      </div>
    </AnnouncerContext.Provider>
  );
}
