import type { ItemIconName } from "../../types/items";

// Trazos de 24×24 (estilo línea, como la barra de navegación).
const PATHS: Record<ItemIconName, string> = {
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
};

/** Ícono de objeto en un círculo (lleno en lapislázuli si está equipado/activo). */
export function ItemIcon({ name, active }: { name: ItemIconName; active?: boolean }) {
  return (
    <span className={`item-icon ${active ? "on" : ""}`} aria-hidden>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[name]} />
      </svg>
    </span>
  );
}
