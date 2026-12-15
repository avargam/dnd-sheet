import type { ItemIconName } from "../../types/items";
import type { RuleIcon } from "../../data/rules";

export type GlyphName = ItemIconName | RuleIcon;

// Trazos de 24×24 (estilo línea, como la barra de navegación).
const PATHS: Record<GlyphName, string> = {
  // Objetos
  staff: "M6 20L17 5M15 3.5a2.2 2.2 0 1 0 3.1 3.1",
  dagger: "M12 3l2 9h-4zM8.5 12h7M12 14.5V20M10.5 20h3",
  sword: "M13 4h7v7L10 21l-3-3zM6 15l3 3M4 20l2.5-2.5",
  axe: "M8 21L17 6M13 4.5c3-2 6.5-.5 7 3-2 0-4.5 0-6 2",
  bow: "M6 3c8 3 8 15 0 18M6 3v18M4 12h14M16 10l2 2-2 2",
  shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z",
  armor: "M8 3l4 2 4-2 3 3v6l-2 1v8H7v-8l-2-1V6z",
  cloak: "M9 4h6l1 3 3 13H5L8 7zM9 4l3 4 3-4",
  ring: "M12 9a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM10 4h4l1.5 2.5L12 9 8.5 6.5z",
  amulet: "M6 3c0 6 3 9 6 10 3-1 6-4 6-10M12 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  wand: "M5 19L15 9M17 3v3M15.5 4.5h3M20 8l1.5 1M21 3l-1.5 1.5",
  potion: "M10 3h4M10.5 3v5L6 17a3 3 0 0 0 2.7 4h6.6A3 3 0 0 0 18 17l-4.5-9V3M7.5 15h9",
  scroll: "M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1zM10 9h4M10 12h4",
  bag: "M9 6c0-2 1.3-3 3-3s3 1 3 3M6 8h12l1 12H5zM10 12h4",
  book: "M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11",
  instrument: "M14 4l6 6M16 6l-5.5 5.5M10 9a4.5 4.5 0 1 0 5 5c1.5-1.5 0-3-1-4s-2.5-2.5-4-1z",
  tool: "M14 4a4 4 0 0 0-4.5 5.5L4 15l3 3 5.5-5.5A4 4 0 0 0 18 8l-2.5 2.5-2-2z",
  gem: "M7 4h10l3 5-8 11L4 9zM4 9h16M9 4l3 5 3-5",
  holy: "M12 3v18M7 8h10M12 3a2 2 0 1 0 0 0",

  // Reglas
  hand: "M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1.5-5.5-4L4 13a1.5 1.5 0 0 1 2.5-1.5L8 13",
  push: "M4 12h14M13 6l6 6-6 6",
  prone: "M3 17h18M5 13h9l3 2M17 11.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6",
  eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  bolt: "M13 2L5 14h6l-1 8 8-12h-6z",
  run: "M14 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M10 21l2-6-3-3 2-5 4 3h4M6 12l3-5M12 15l3 2v4",
  dodge: "M12 3a9 9 0 1 0 0 18M12 3c3 2 4 5.5 4 9s-1 7-4 9M17 7l3-2M17 17l3 2",
  help: "M7 11l3-3 3 3 3-3 3 3M5 14h14M8 17h8",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20",
  speech: "M4 5h16v11H9l-5 4z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2",
  swords: "M4 4l10 10M4 4h3l9 9M20 4L10 14M20 4h-3l-9 9M7 17l-3 3M17 17l3 3",
  magic: "M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
  jump: "M4 20h4M16 20h4M6 20c2-10 10-10 12 0",
  fall: "M12 3v13M7 11l5 5 5-5M5 21h14",
  breath: "M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h6",
  chain: "M9 15l6-6M10 6.5l1.5-1.5a3.5 3.5 0 0 1 5 5L15 11.5M14 17.5L12.5 19a3.5 3.5 0 0 1-5-5L9 12.5",
  fear: "M12 3a8 8 0 0 0-8 8v10l2.5-2 2.5 2 3-2 3 2 2.5-2 2.5 2V11a8 8 0 0 0-8-8M9 10v1M15 10v1",
  stun: "M12 2l1.5 3.5L17 4l-1 3.6L20 9l-3.4 1.6L18 14l-3.8-1L12 16l-2.2-3L6 14l1.4-3.4L4 9l4-1.4L7 4l3.5 1.5z",
  blind: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM4 20L20 4",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  ear: "M8 9a5 5 0 0 1 10 0c0 4-4 4-4 8a3 3 0 0 1-6 0M11 10a2 2 0 0 1 3 0",
  poison: "M9 3h6M10 3v4l-4.5 8A4 4 0 0 0 9 21h6a4 4 0 0 0 3.5-6L14 7V3M9 14h.01M13 16h.01M12 12h.01",
  pause: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M10 9v6M14 9v6",
  sleep: "M4 6h5l-5 6h5M13 11h4l-4 5h4M3 20h18",
  ghost: "M6 20V10a6 6 0 0 1 12 0v10l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5zM10 10h.01M14 10h.01",
  stone: "M4 18l3-9 5-4 5 3 3 10zM7 9l5 3 5-4M12 12v8",
  tired: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M8 10h2M14 10h2M9 16c2-1 4-1 6 0",
  moon: "M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  dice: "M12 2l8.5 5v10L12 22l-8.5-5V7zM12 2v20M3.5 7L12 12l8.5-5",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
};

/** Ícono en un círculo (lleno en lapislázuli si está activo: objeto equipado, regla abierta…). */
export function Glyph({ name, active }: { name: GlyphName; active?: boolean }) {
  return (
    <span className={`item-icon ${active ? "on" : ""}`} aria-hidden>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[name]} />
      </svg>
    </span>
  );
}
