import type { ReactNode } from "react";

// Cada clase tiene su floritura (variante C + esquina A del prototipo aprobado).
const flourishes = import.meta.glob("../assets/flourishes/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const flourishUrl = (id: string) => flourishes[`../assets/flourishes/${id}.svg`];

/**
 * Hoja de pergamino: es el contenedor con scroll. La textura y las florituras van dentro de la página,
 * así que se desplazan con el contenido como un papel real (no quedan fijas detrás).
 */
const FLOURISH_PARTS = ["top left", "top right", "bottom left", "bottom right"];

export function Parchment({ flourish, children }: { flourish: string; children: ReactNode }) {
  return (
    <div className="page-scroll">
      <div className="page">
        {/* La floritura se pinta en cuatro capas: cada mitad (izquierda/derecha) en dos trozos, el de arriba anclado
            arriba y el de abajo anclado abajo. Así queda pegada a los bordes con cualquier alto, y en pantallas anchas
            cada mitad conserva su escala en lugar de estirarse (ver .flourish en global.css). */}
        {FLOURISH_PARTS.map((part) => (
          <div key={part} className={`flourish ${part}`} style={{ backgroundImage: `url(${flourishUrl(flourish)})` }} aria-hidden />
        ))}
        {children}
      </div>
    </div>
  );
}
