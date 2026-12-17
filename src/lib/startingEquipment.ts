import { BACKGROUND_GOLD, BACKGROUND_START, CLASS_START, type StartEntry, type StartOption } from "../data/startingEquipment";
import type { ClassId } from "../types/character";
import type { Inventory, Item } from "../types/items";
import { GEAR_BY_KEY, itemFromGear, newItemId } from "./itemCompendium";

/**
 * Qué equipo inicial se eligió: el índice de la opción de clase (A, B, C…; null para ninguna)
 * y, si hay trasfondo, su equipo o las 50 po (null para ninguno).
 */
export interface StartChoice { classOption: number | null; background: "items" | "gold" | null }

/** Por defecto: la opción A de la clase y el equipo del trasfondo. */
export const DEFAULT_START: StartChoice = { classOption: 0, background: "items" };

export const classOptions = (classId: ClassId) => CLASS_START[classId];
export const backgroundOption = (background: string): StartOption | undefined => BACKGROUND_START[background];

/** Letra de la opción («A», «B», «C»). */
export const optionLetter = (i: number) => String.fromCharCode(65 + i);

const entryName = (e: StartEntry) => ("custom" in e ? e.custom.name : e.name ?? GEAR_BY_KEY[e.key]?.name ?? e.key);

/** «Cota de mallas, Mandoble, Jabalina ×8 y 4 po». */
export function optionSummary(o: StartOption): string {
  const parts = o.items.map((e) => (e.qty && e.qty > 1 ? `${entryName(e)} ×${e.qty}` : entryName(e)));
  if (o.gp) parts.push(`${o.gp} po`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}` : parts[0] ?? "Nada";
}

/** Objeto del inventario para una entrada del equipo inicial. Armas, armaduras y escudos quedan equipados. */
export function itemFromEntry(e: StartEntry): Item {
  if ("custom" in e) {
    const { name, icon, text, weight } = e.custom;
    return { id: newItemId("inicial"), name, icon, text, weight, category: "equipo", control: "none", ...(e.qty && e.qty > 1 ? { quantity: e.qty } : {}) };
  }
  const gear = GEAR_BY_KEY[e.key];
  if (!gear) throw new Error(`Equipo inicial: no existe «${e.key}» en el SRD`);
  const it = itemFromGear(gear);
  if (e.name) it.name = e.name;
  // Consumibles y munición: «Flechas (20)» ya trae sus 20; «Pergamino» ×10 son 10.
  if (it.control === "counter") it.quantity = e.qty ?? it.quantity;
  else if (e.qty && e.qty > 1) it.quantity = e.qty;
  if (it.weapon || it.armor) it.equipped = true;
  return it;
}

const units = (it: Item) => it.quantity ?? (it.control === "counter" ? 0 : 1);

/** Junta los objetos repetidos (mismo origen y nombre): las 2 dagas del pícaro y las 2 del criminal son 4. */
export function mergeItems(items: Item[]): Item[] {
  const out: Item[] = [];
  for (const it of items) {
    const same = out.find((x) => x.name === it.name && x.srd === it.srd && x.control === it.control);
    if (same) same.quantity = units(same) + units(it);
    else out.push({ ...it });
  }
  return out;
}

/** Objetos y oro de lo elegido. */
export function startingGear(classId: ClassId, background: string, choice: StartChoice): { items: Item[]; gp: number } {
  const cls = choice.classOption != null ? CLASS_START[classId][choice.classOption] : undefined;
  const bg = backgroundOption(background);
  const fromBg = choice.background === "items" ? bg : undefined;
  const items = mergeItems([...(cls?.items ?? []), ...(fromBg?.items ?? [])].map(itemFromEntry));
  const gp = (cls?.gp ?? 0) + (fromBg ? fromBg.gp : choice.background === "gold" && bg ? BACKGROUND_GOLD : 0);
  return { items, gp };
}

/** Agrega el equipo inicial a un inventario (los objetos al final y el oro a las po). */
export function addStartingGear(inv: Inventory, classId: ClassId, background: string, choice: StartChoice): Inventory {
  const { items, gp } = startingGear(classId, background, choice);
  return { coins: { ...inv.coins, po: inv.coins.po + gp }, items: [...inv.items, ...items] };
}
