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
        {/* La floritura se pinta dos veces: la mitad superior anclada arriba y la inferior anclada abajo,
            así queda pegada a los bordes con cualquier alto de página (ver .flourish en global.css). */}
        <div className="flourish top" style={{ backgroundImage: `url(${flourishUrl(flourish)})` }} aria-hidden />
        <div className="flourish bottom" style={{ backgroundImage: `url(${flourishUrl(flourish)})` }} aria-hidden />
        {children}
      </div>
    </div>
  );
}
