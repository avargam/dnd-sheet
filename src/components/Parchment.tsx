import type { ReactNode } from "react";

// Cada clase tiene su floritura (variante C + esquina A del prototipo aprobado).
const flourishes = import.meta.glob("../assets/flourishes/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const flourishUrl = (id: string) => flourishes[`../assets/flourishes/${id}.svg`];

/**
 * Hoja de pergamino: es el contenedor con scroll. La textura y las florituras van dentro de la página,
 * así que se desplazan con el contenido como un papel real (no quedan fijas detrás).
 */
export function Parchment({ flourish, children }: { flourish: string; children: ReactNode }) {
  return (
    <div className="page-scroll">
      <div className="page">
        <img className="flourish" src={flourishUrl(flourish)} alt="" aria-hidden />
        {children}
      </div>
    </div>
  );
}
