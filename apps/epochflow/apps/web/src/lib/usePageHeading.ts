import { useEffect, useRef } from 'react';

/**
 * Au changement de page, le focus va au titre principal (tabIndex -1) : le lecteur d'écran
 * annonce la nouvelle page et la tabulation reprend depuis le contenu.
 * `ready` : à fournir quand le titre n'apparaît qu'après un chargement.
 */
export function usePageHeading<T extends HTMLElement = HTMLHeadingElement>(ready: unknown = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, [ready]);
  return ref;
}
