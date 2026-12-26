/**
 * Iconos de los controles, todos con el mismo trazo (2,2 sobre 24 y extremos redondos):
 * cerrar, chevrones, más, menos, las marcas de las salvaciones contra muerte y las dos vistas de Acciones.
 * Sustituyen a los glifos de texto (×, ▾, ▴, −, +, ✓, ✕), que cambian con la fuente.
 */
const PATHS = {
  close: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  // Selector de vista de Acciones: baraja (una tarjeta y el canto de la siguiente) y fichas (cuadrícula).
  deck: "M8 4h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M4 7v10",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className ? `icon-svg ${className}` : "icon-svg"} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
