import { useEffect } from "react";
import { ACCENTS, DEFAULT_ACCENT, accentVars, isAccentId, type AccentId } from "../data/accents";

/**
 * Pone el color de acento en <html>: así llega también a las hojas inferiores y listas, que se dibujan fuera de .app.
 * La barra del navegador (meta theme-color) lo sigue. Con `null` no hace nada (lo pone otro componente).
 */
export function useAccent(id: AccentId | undefined | null) {
  useEffect(() => {
    if (id === null) return;
    const root = document.documentElement.style;
    for (const [name, value] of Object.entries(accentVars(id))) root.setProperty(name, value);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ACCENTS[isAccentId(id) ? id : DEFAULT_ACCENT].base);
  }, [id]);
}
