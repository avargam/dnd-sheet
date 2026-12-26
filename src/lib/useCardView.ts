import { useSyncExternalStore } from "react";

/** Cómo se ven las acciones y los conjuros: baraja que se desliza o fichas en cuadrícula. */
export type CardView = "deck" | "grid";
const KEY = "dnd-sheet:card-view";

// Un solo valor para toda la app (como el idioma): el selector de Acciones cambia a la vez acciones y conjuros.
let current: CardView = (() => { try { return localStorage.getItem(KEY) === "grid" ? "grid" : "deck"; } catch { return "deck"; } })();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const setCardView = (v: CardView) => {
  if (v === current) return;
  current = v;
  try { localStorage.setItem(KEY, v); } catch { /* sin storage */ }
  listeners.forEach((fn) => fn());
};

/** Vista de las tarjetas de Acciones, recordada entre visitas en este dispositivo (no es parte del personaje). */
export function useCardView() {
  const view = useSyncExternalStore(subscribe, () => current);
  return { view, setView: setCardView };
}
