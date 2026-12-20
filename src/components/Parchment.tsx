import type { CSSProperties, ReactNode } from "react";
import pieces from "../assets/flourishes/pieces.json";

// Cada clase tiene su floritura, cortada en piezas por scripts/flourishes/split.mjs (tapa superior, tramo que se
// repite y tapa inferior en cada lado; y de cada una, el oro y lo que va en el color de acento).
const urls = import.meta.glob("../assets/flourishes/*/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const PARTS = ["top", "mid", "bottom"] as const;
type Side = "left" | "right";
type ClassPieces = Record<Side, { top: number; mid: number; bottom: number }>;

/** Variables de una columna: las imágenes de sus piezas y los altos de las tapas (ver .flourish en global.css). */
export function flourishVars(id: string, side: Side): CSSProperties {
  const sizes = (pieces.classes as Record<string, ClassPieces>)[id][side];
  const vars: Record<string, string | number> = { "--fl-top-h": sizes.top, "--fl-bottom-h": sizes.bottom, "--fl-overlap": pieces.overlap };
  for (const part of PARTS) {
    vars[`--fl-${part}`] = `url(${JSON.stringify(urls[`../assets/flourishes/${id}/${part}-${side}.svg`])})`;
    vars[`--fl-${part}-a`] = `url(${JSON.stringify(urls[`../assets/flourishes/${id}/${part}-${side}-accent.svg`])})`;
  }
  return vars as CSSProperties;
}

/**
 * Hoja de pergamino: es el contenedor con scroll. La textura y las florituras van dentro de la página,
 * así que se desplazan con el contenido como un papel real (no quedan fijas detrás).
 */
export function Parchment({ flourish, children }: { flourish: string; children: ReactNode }) {
  return (
    <div className="page-scroll">
      <div className="page">
        {(["left", "right"] as const).map((side) => (
          <div key={side} className={`flourish ${side}`} style={flourishVars(flourish, side)} aria-hidden>
            {PARTS.map((part) => <div key={part} className={`fl ${part}`} />)}
          </div>
        ))}
        {children}
      </div>
    </div>
  );
}
