import type { Character } from "../types/character";
import type { Coins, Inventory, Item } from "../types/items";

export const MAX_ATTUNED = 3;

/** Capacidad de carga (2024, criatura Mediana): STR × 15 lb. */
export const carryingCapacity = (c: Character) => c.abilities.STR * 15;

/** Unidades de un objeto: los consumibles cuentan desde 0; el resto es 1 salvo que lleve varios («Jabalina ×8»). */
export const itemUnits = (it: Item) => it.quantity ?? (it.control === "counter" ? 0 : 1);

/** Peso total: objetos (por cantidad) + monedas (50 monedas = 1 lb). */
export function totalWeight(inv: Inventory) {
  const items = inv.items.reduce((sum, it) => sum + (it.weight ?? 0) * itemUnits(it), 0);
  const coins = (inv.coins.po + inv.coins.pp + inv.coins.pc) / 50;
  return Math.round((items + coins) * 10) / 10;
}

const PC = { po: 100, pp: 10, pc: 1 } as const;
/** Valor de unas monedas en piezas de cobre. */
export const coinValue = (c: Coins) => c.po * PC.po + c.pp * PC.pp + c.pc * PC.pc;

/** Suma monedas recibidas. */
export const receiveCoins = (have: Coins, got: Coins): Coins => ({ po: have.po + got.po, pp: have.pp + got.pp, pc: have.pc + got.pc });

/**
 * Paga un precio. Cada moneda se paga con las de su tipo; si no alcanzan, se cambian monedas mayores
 * (1 po = 10 pp = 100 pc) y, si faltan po, se pagan con menores. Devuelve null si no alcanza en total.
 */
export function payCoins(have: Coins, cost: Coins): Coins | null {
  if (coinValue(have) < coinValue(cost)) return null;
  const n = { po: have.po - cost.po, pp: have.pp - cost.pp, pc: have.pc - cost.pc };
  // Faltan monedas menores: se cambia una mayor (lo justo, redondeando hacia arriba).
  if (n.pc < 0) { const pp = Math.ceil(-n.pc / 10); n.pp -= pp; n.pc += pp * 10; }
  if (n.pp < 0) { const po = Math.ceil(-n.pp / 10); n.po -= po; n.pp += po * 10; }
  // Faltan po: se pagan con pp y luego con pc (con vuelto en pc si sobra).
  if (n.po < 0) {
    let owed = -n.po * PC.po;
    n.po = 0;
    const pp = Math.min(n.pp, Math.ceil(owed / PC.pp));
    n.pp -= pp;
    owed -= pp * PC.pp;
    n.pc -= owed; // owed < 0 es vuelto
  }
  return n;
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

const ROLL = /\d*d\d+/;

/**
 * ¿Recupera cargas con este descanso? Corto: solo las de descanso corto. Largo: todas las que se recargan
 * (las «al amanecer» también: se da por hecho que el descanso largo pasa por un amanecer).
 */
const rechargesOn = (it: Item, kind: "short" | "long") =>
  !!it.charges && (kind === "long" ? !!(it.charges.reset || it.charges.recharge) : it.charges.reset === "short");

/** Objetos que recuperan cargas tirando dados («1d6+1»): el jugador tira y anota cuántas recupera (la app no tira dados). */
export const rollRecharges = (inv: Inventory, kind: "short" | "long") =>
  inv.items.filter((it) => rechargesOn(it, kind) && it.charges!.current < it.charges!.max && ROLL.test(it.charges!.recharge ?? ""));

/**
 * Recarga los objetos al descansar. Sin tirada se recuperan todas (o el número fijo de `recharge`);
 * con tirada, lo que el jugador anotó en `rolled` (por id). Nunca pasa del máximo.
 */
export function rechargeItems(inv: Inventory, kind: "short" | "long", rolled: Record<string, number> = {}): Inventory {
  let changed = false;
  const items = inv.items.map((it) => {
    if (!rechargesOn(it, kind)) return it;
    const ch = it.charges!;
    const r = ch.recharge ?? "";
    const gain = ROLL.test(r) ? rolled[it.id] ?? 0 : /^\d+$/.test(r) ? Number(r) : ch.max;
    const current = Math.min(ch.max, ch.current + Math.max(0, gain));
    if (current === ch.current) return it;
    changed = true;
    return { ...it, charges: { ...ch, current } };
  });
  return changed ? { ...inv, items } : inv;
}
