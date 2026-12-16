import { useEffect, useState } from "react";

/** Tablet en vertical (≥ 600 px de ancho). Debe coincidir con los @media de tokens.css y global.css. */
export const WIDE = "(min-width: 600px)";

/** Sigue una media query de CSS; se actualiza al cambiar el tamaño de la ventana. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}
