/**
 * Iconos de los controles, todos con el mismo trazo (2,2 sobre 24 y extremos redondos):
 * cerrar, chevrones, más, menos y las marcas de las salvaciones contra muerte.
 * Sustituyen a los glifos de texto (×, ▾, ▴, −, +, ✓, ✕), que cambian con la fuente.
 */
const PATHS = {
  close: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className ? `icon-svg ${className}` : "icon-svg"} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
