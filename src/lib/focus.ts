import type { FocusUse } from "../data/focus";
import type { Character } from "../types/character";

/** ¿Se puede usar ahora? Hacen falta puntos suficientes y la parte del turno libre. */
export const canUseFocus = (c: Character, use: FocusUse) =>
  (c.resources.enfoque?.current ?? 0) >= use.cost && !(use.turn && c.turn[use.turn]);

/** Gasta los puntos y marca la parte del turno. La app no resuelve el efecto. */
export function spendFocus(c: Character, use: FocusUse): Character {
  if (!canUseFocus(c, use)) return c;
  const r = c.resources.enfoque;
  const resources = use.cost && r ? { ...c.resources, enfoque: { ...r, current: r.current - use.cost } } : c.resources;
  return { ...c, resources, turn: use.turn ? { ...c.turn, [use.turn]: true } : c.turn };
}
