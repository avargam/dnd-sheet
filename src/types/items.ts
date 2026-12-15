/** Inventario del personaje (pestaña Objetos). */

export type ItemCategory = "equipo" | "consumibles" | "tesoro";
/** Control que se muestra en la fila: interruptor (equipable), contador (consumible), gemas (cargas) o nada. */
export type ItemControl = "toggle" | "counter" | "charges" | "none";
export type ItemIconName =
  | "staff" | "dagger" | "sword" | "axe" | "bow" | "shield" | "armor" | "cloak" | "ring" | "amulet"
  | "wand" | "potion" | "scroll" | "bag" | "book" | "instrument" | "tool" | "gem" | "holy";

export interface Item {
  id: string;
  name: string;
  icon: ItemIconName;
  category: ItemCategory;
  control: ItemControl;
  /** Texto completo (se ve en el modal). */
  text: string;
  /** Chips del modal: tipo, rareza, coste de acción… */
  tags?: string[];
  /** Peso por unidad, en libras. */
  weight?: number;
  equipped?: boolean;
  quantity?: number;
  charges?: { current: number; max: number; recharge?: string };
  /** El objeto requiere sintonía; `attuned` indica si el personaje está sintonizado (máximo 3). */
  attunement?: boolean;
  attuned?: boolean;
  /** Qué parte del turno consume usarlo (al usarlo se marca en la hoja). */
  use?: "action" | "bonus" | "reaction";
}

export interface Coins { po: number; pp: number; pc: number }
export interface Inventory { coins: Coins; items: Item[] }
