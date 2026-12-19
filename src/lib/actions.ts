import type { ActionUse } from "../types/actions";
import type { Character } from "../types/character";
import { spendOne } from "./items";

/** Lo que queda del objeto: unidades o cargas (los que no se gastan cuentan como siempre disponibles). */
const itemLeft = (c: Character, id: string) => {
  const it = c.inventory.items.find((x) => x.id === id);
  if (!it) return 0;
  if (it.control === "counter") return it.quantity ?? 0;
  if (it.control === "charges") return it.charges?.current ?? 0;
  return Infinity;
};

/** ¿Se puede usar ahora? Hace falta la parte del turno libre, recurso suficiente y algo del objeto. */
export const canUse = (c: Character, use: ActionUse) =>
  !(use.turn && c.turn[use.turn]) &&
  (!use.spend || (c.resources[use.spend.key]?.current ?? 0) >= use.spend.n) &&
  (!use.item || itemLeft(c, use.item) > 0);

/** Marca la parte del turno, gasta el recurso y la unidad o carga del objeto. Si no se puede, no cambia nada. */
export function applyUse(c: Character, use: ActionUse): Character {
  if (!canUse(c, use)) return c;
  const r = use.spend && c.resources[use.spend.key];
  return {
    ...c,
    resources: r && use.spend!.n ? { ...c.resources, [use.spend!.key]: { ...r, current: r.current - use.spend!.n } } : c.resources,
    inventory: use.item ? spendOne(c.inventory, use.item) : c.inventory,
    turn: use.turn ? { ...c.turn, [use.turn]: true } : c.turn,
  };
}
