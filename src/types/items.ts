/** Inventario del personaje (pestaña Objetos). */

export type ItemCategory = "equipo" | "consumibles" | "tesoro";
/** Control que se muestra en la fila: interruptor (equipable), contador (consumible), gemas (cargas) o nada. */
export type ItemControl = "toggle" | "counter" | "charges" | "none";
export type ItemIconName =
  | "staff" | "dagger" | "sword" | "axe" | "bow" | "shield" | "armor" | "cloak" | "ring" | "amulet"
  | "wand" | "potion" | "scroll" | "bag" | "book" | "instrument" | "tool" | "gem" | "holy";

/** Datos de combate de un arma (2024). El bono de ataque y el daño los calcula lib/attacks.ts. */
export interface WeaponStats {
  /** Dado de daño («1d8»; «1» para la cerbatana). */
  dice: string;
  /** Tipo de daño en español («cortante»). */
  damageType: string;
  martial: boolean;
  /** Arma a distancia (usa DEX); las arrojadizas cuerpo a cuerpo no lo son. */
  ranged: boolean;
  finesse?: boolean;
  light?: boolean;
  /** Daño a dos manos de un arma versátil («1d10»). */
  versatile?: string;
  /** Alcance normal/largo en pies («80/320»), para armas a distancia o arrojadizas. */
  range?: string;
  /** Propiedades en español para mostrar («Sutil», «Arrojadiza (20/60)»…). */
  properties: string[];
  /** Maestría del arma («Vejar»). */
  mastery?: string;
}

/** Datos de una armadura o un escudo. La AC con tu DEX la calcula lib/attacks.ts (armorClassFromItems). */
export interface ArmorStats {
  kind: "light" | "medium" | "heavy" | "shield";
  /** AC base (o el +2 del escudo). */
  ac: number;
  /** STR mínima para no perder 10 ft de velocidad. */
  strength?: number;
  stealthDisadvantage?: boolean;
}

/** Cuándo se recuperan las cargas: descanso corto, largo o cada amanecer (con `recharge` como tirada, p. ej. «1d6+1»). */
export type ChargeReset = "short" | "long" | "dawn";

export interface Item {
  id: string;
  name: string;
  icon: ItemIconName;
  category: ItemCategory;
  control: ItemControl;
  /** Texto completo (se ve en el modal). Admite Markdown simple (**negrita**, listas, tablas), como los conjuros. */
  text: string;
  /** Idioma del texto si no es español (los objetos mágicos del SRD conservan su descripción en inglés). */
  textLang?: "en";
  /** Chips del modal: tipo, rareza, coste de acción… */
  tags?: string[];
  /** Peso por unidad, en libras. */
  weight?: number;
  equipped?: boolean;
  quantity?: number;
  /** `recharge`: lo que se recupera («1d6+1»); si falta, se recuperan todas. `reset`: cuándo. */
  charges?: { current: number; max: number; recharge?: string; reset?: ChargeReset };
  /** El objeto requiere sintonía; `attuned` indica si el personaje está sintonizado (máximo 3). */
  attunement?: boolean;
  attuned?: boolean;
  /** Qué parte del turno consume usarlo (al usarlo se marca en la hoja). */
  use?: "action" | "bonus" | "reaction";
  weapon?: WeaponStats;
  armor?: ArmorStats;
  /** Bono mágico: a ataque y daño en armas, a la AC en armaduras y escudos. */
  bonus?: number;
  /** Clave del compendio del SRD de la que salió (para no duplicar ni perder el origen). */
  srd?: string;
}

export interface Coins { po: number; pp: number; pc: number }
export interface Inventory { coins: Coins; items: Item[] }

/** Equipo común del SRD 5.2 (data/itemsSrd.ts, generado): nombre y resumen en español. */
export interface SrdGear {
  key: string;
  name: string;
  nameEn: string;
  kind: "arma" | "armadura" | "escudo" | "municion" | "equipo" | "herramienta" | "paquete" | "consumible" | "canalizador";
  icon: ItemIconName;
  text: string;
  weight?: number;
  /** «15 po», «5 pp»… */
  cost?: string;
  weapon?: WeaponStats;
  armor?: ArmorStats;
}

/** Variante de un objeto mágico: el arma o armadura concreta, o el tipo («Gigante de las colinas»). */
export interface SrdMagicVariant {
  key: string;
  label: string;
  rarity: string;
  /** Clave del arma o armadura del SRD en la que se basa (ver SRD_GEAR). */
  weapon?: string;
  armor?: string;
  bonus?: number;
  weight?: number;
}

/** Objeto mágico del SRD 5.2 (data/magicItemsSrd.ts, generado, se carga aparte): datos y resumen en español. */
export interface SrdMagicItem {
  key: string;
  name: string;
  nameEn: string;
  /** «Arma», «Armadura», «Anillo», «Varita», «Bastón», «Vara», «Poción», «Objeto maravilloso». */
  type: string;
  /** «Raro», o el rango de sus variantes («Poco común a muy raro»). */
  rarity: string;
  /** Requiere sintonía: `true`, o el detalle en inglés («by a Wizard»). */
  attunement?: string | true;
  charges?: { max: number; recharge?: string; reset?: ChargeReset };
  weapon?: string;
  armor?: string;
  weight?: number;
  variants?: SrdMagicVariant[];
  /** Resumen en español (traducción propia, Markdown simple). El original en inglés está en data/magicItemsEn.ts. */
  text: string;
}

/** Texto original en inglés de un objeto mágico del SRD 5.2 (data/magicItemsEn.ts, generado, se carga aparte). */
export interface SrdMagicItemEn {
  /** Tipo, rareza y sintonía como en el libro: «Wondrous Item, Rare (Requires Attunement by a Wizard)». */
  meta: string;
  /** Descripción (Markdown simple). */
  text: string;
  /** Nombre en inglés de cada variante, por su clave. */
  variants?: Record<string, string>;
}

/** Original en inglés de un objeto de equipo del SRD 5.2 (data/itemsEn.ts, generado, se carga aparte). */
export interface SrdGearEn {
  /** Categoría como en el libro: «Martial Melee Weapon», «Light Armor», «Adventuring Gear». */
  meta: string;
  /** Datos de las tablas del libro: Damage, Properties, Mastery, Armor Class (AC), Weight, Cost… */
  rows?: [string, string][];
  /** Descripción (las armas y armaduras no tienen). */
  text?: string;
}
