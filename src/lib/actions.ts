import type { ActionCost, ActionUse } from "../types/actions";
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

/** Lo que gasta un uso, siempre como lista. */
export const costsOf = (use: ActionUse): ActionCost[] => (!use.spend ? [] : Array.isArray(use.spend) ? use.spend : [use.spend]);

/** ¿Se puede usar ahora? Hace falta la parte del turno libre, recurso suficiente y algo del objeto. */
export const canUse = (c: Character, use: ActionUse) =>
  !(use.turn && c.turn[use.turn]) &&
  costsOf(use).every((x) => (c.resources[x.key]?.current ?? 0) >= x.n) &&
  (!use.item || itemLeft(c, use.item) > 0);

/** Marca la parte del turno, gasta el recurso y la unidad o carga del objeto. Si no se puede, no cambia nada. */
export function applyUse(c: Character, use: ActionUse): Character {
  if (!canUse(c, use)) return c;
  const resources = { ...c.resources };
  for (const x of costsOf(use)) resources[x.key] = { ...resources[x.key], current: resources[x.key].current - x.n };
  return {
    ...c,
    resources: costsOf(use).length ? resources : c.resources,
    inventory: use.item ? spendOne(c.inventory, use.item) : c.inventory,
    turn: use.turn ? { ...c.turn, [use.turn]: true } : c.turn,
  };
}
