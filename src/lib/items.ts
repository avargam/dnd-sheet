import type { Character } from "../types/character";
import type { Inventory, Item } from "../types/items";

export const MAX_ATTUNED = 3;

/** Capacidad de carga (2024, criatura Mediana): FUE × 15 lb. */
export const carryingCapacity = (c: Character) => c.abilities.FUE * 15;

/** Peso total: objetos (por cantidad) + monedas (50 monedas = 1 lb). */
export function totalWeight(inv: Inventory) {
  const items = inv.items.reduce((sum, it) => sum + (it.weight ?? 0) * (it.control === "counter" ? it.quantity ?? 0 : 1), 0);
  const coins = (inv.coins.po + inv.coins.pp + inv.coins.pc) / 50;
  return Math.round((items + coins) * 10) / 10;
}

export const attunedCount = (inv: Inventory) => inv.items.filter((it) => it.attuned).length;

/** ¿Se puede sintonizar este objeto ahora? (requiere sintonía y hay hueco, o ya lo está). */
export const canAttune = (inv: Inventory, it: Item) => !!it.attunement && (it.attuned || attunedCount(inv) < MAX_ATTUNED);

/** Aplica un cambio a un objeto del inventario. */
export const patchItem = (inv: Inventory, id: string, patch: (it: Item) => Item): Inventory => ({
  ...inv,
  items: inv.items.map((it) => (it.id === id ? patch(it) : it)),
});

/** Gasta una unidad (consumible) o una carga. Devuelve el mismo inventario si no queda nada. */
export function spendOne(inv: Inventory, id: string): Inventory {
  const it = inv.items.find((x) => x.id === id);
  if (!it) return inv;
  if (it.control === "counter" && (it.quantity ?? 0) > 0) return patchItem(inv, id, (x) => ({ ...x, quantity: (x.quantity ?? 0) - 1 }));
  if (it.control === "charges" && it.charges && it.charges.current > 0)
    return patchItem(inv, id, (x) => ({ ...x, charges: { ...x.charges!, current: x.charges!.current - 1 } }));
  return inv;
}

/** Usar un objeto: gasta una unidad o carga y marca la parte del turno que consume (la app no resuelve el efecto). */
export function applyItemUse(c: Character, id: string): Character {
  const it = c.inventory.items.find((x) => x.id === id);
  if (!it) return c;
  const inventory = spendOne(c.inventory, id);
  if (inventory === c.inventory && it.control !== "none" && it.control !== "toggle") return c; // no quedaba nada
  return { ...c, inventory, turn: it.use ? { ...c.turn, [it.use]: true } : c.turn };
}
