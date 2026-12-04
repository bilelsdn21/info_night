import { createContext, useContext } from 'react';

/** Annonce un message au lecteur d'écran (région aria-live="polite" d'AnnouncerProvider). */
export const AnnouncerContext = createContext<(message: string) => void>(() => {});

export function useAnnounce(): (message: string) => void {
  return useContext(AnnouncerContext);
}
