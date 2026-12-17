import type { ClassId } from "../types/character";
import type { ItemIconName } from "../types/items";

/**
 * Equipo inicial de clase y de trasfondo (Manual del Jugador 2024; clases y los trasfondos del SRD 5.2,
 * el resto del Manual). Cada opción es una lista de objetos más oro; la última opción de cada clase es solo oro.
 */

/** Objeto sin entrada en el SRD de la app, o que se elige al crear (el instrumento, el juego…). */
export interface CustomStart { name: string; icon: ItemIconName; text: string; weight?: number }

/** Un objeto del equipo inicial: del SRD por su clave (con otro nombre si hace falta) o propio. */
export type StartEntry =
  | { key: string; qty?: number; name?: string }
  | { custom: CustomStart; qty?: number };

export interface StartOption { items: StartEntry[]; gp: number }

const g = (key: string, qty?: number, name?: string): StartEntry => ({ key, ...(qty ? { qty } : {}), ...(name ? { name } : {}) });
const c = (custom: CustomStart, qty?: number): StartEntry => ({ custom, ...(qty ? { qty } : {}) });
const gold = (gp: number): StartOption => ({ items: [], gp });

const INSTRUMENT = c({ name: "Instrumento musical (a elegir)", icon: "instrument", text: "El instrumento que elegiste al crear el personaje. Edítalo para ponerle su nombre." });
const ARTISAN_TOOLS = c({ name: "Herramientas de artesano (a elegir)", icon: "tool", text: "Las herramientas de artesano que elegiste al crear el personaje. Edítalas para ponerles su nombre." });
const MONK_TOOL = c({ name: "Herramientas de artesano o instrumento (a elegir)", icon: "tool", text: "Las herramientas de artesano o el instrumento musical que elegiste como competencia de monje. Edítalo para ponerle su nombre." });
const GAMING_SET = c({ name: "Juego (a elegir)", icon: "tool", text: "El juego que elegiste al crear el personaje (dados, naipes, ajedrez de dragones…). Edítalo para ponerle su nombre." });
const SPELLBOOK = c({ name: "Libro de conjuros", icon: "book", weight: 3, text: "Libro de 100 páginas de vitela con los conjuros de mago que conoces. Copiar un conjuro nuevo lleva 2 horas y 50 po por nivel." });
const arcaneFocus = (form: string, weight: number) =>
  c({ name: `Canalizador arcano: ${form}`, icon: "gem", weight, text: "Canalizador para lanzar conjuros de hechicero, brujo o mago: sustituye a los componentes materiales sin coste indicado." });

export const CLASS_START: Record<ClassId, StartOption[]> = {
  barbaro: [{ items: [g("greataxe"), g("handaxe", 4), g("explorers-pack")], gp: 15 }, gold(75)],
  bardo: [{ items: [g("leather-armor"), g("dagger", 2), INSTRUMENT, g("entertainers-pack")], gp: 19 }, gold(90)],
  clerigo: [{ items: [g("chain-shirt"), g("shield"), g("mace"), g("holy-symbol-amulet"), g("priests-pack")], gp: 7 }, gold(110)],
  druida: [{ items: [g("leather-armor"), g("shield"), g("sickle"), g("quarterstaff", 0, "Bastón (canalizador druídico)"), g("explorers-pack"), g("herbalism-kit")], gp: 9 }, gold(50)],
  guerrero: [
    { items: [g("chain-mail"), g("greatsword"), g("flail"), g("javelin", 8), g("dungeoneers-pack")], gp: 4 },
    { items: [g("studded-leather-armor"), g("scimitar"), g("shortsword"), g("longbow"), g("arrows-20"), g("quiver"), g("dungeoneers-pack")], gp: 11 },
    gold(155),
  ],
  monje: [{ items: [g("spear"), g("dagger", 5), MONK_TOOL, g("explorers-pack")], gp: 11 }, gold(50)],
  paladin: [{ items: [g("chain-mail"), g("shield"), g("longsword"), g("javelin", 6), g("holy-symbol-amulet"), g("priests-pack")], gp: 9 }, gold(150)],
  explorador: [{ items: [g("studded-leather-armor"), g("scimitar"), g("shortsword"), g("longbow"), g("arrows-20"), g("quiver"), g("druidic-focus-sprig-of-mistletoe"), g("explorers-pack")], gp: 7 }, gold(150)],
  picaro: [{ items: [g("leather-armor"), g("dagger", 2), g("shortsword"), g("shortbow"), g("arrows-20"), g("quiver"), g("thieves-tools"), g("burglars-pack")], gp: 8 }, gold(100)],
  hechicero: [{ items: [g("spear"), g("dagger", 2), arcaneFocus("cristal", 1), g("dungeoneers-pack")], gp: 28 }, gold(50)],
  brujo: [{ items: [g("leather-armor"), g("sickle"), g("dagger", 2), arcaneFocus("orbe", 3), g("book", 0, "Libro (saber oculto)"), g("scholars-pack")], gp: 15 }, gold(100)],
  mago: [{ items: [g("dagger", 2), g("quarterstaff", 0, "Bastón (canalizador arcano)"), g("robe"), SPELLBOOK, g("scholars-pack")], gp: 5 }, gold(55)],
};

/** Equipo del trasfondo (opción A). La opción B es siempre 50 po. */
export const BACKGROUND_START: Record<string, StartOption> = {
  "Acólito": { items: [g("calligraphers-supplies"), g("book", 0, "Libro (oraciones)"), g("holy-symbol-amulet"), g("parchment", 10), g("robe")], gp: 8 },
  "Animador": { items: [INSTRUMENT, g("costume", 2), g("mirror"), g("perfume"), g("clothes-travelers")], gp: 11 },
  "Artesano": { items: [ARTISAN_TOOLS, g("pouch", 2), g("clothes-travelers")], gp: 32 },
  "Charlatán": { items: [g("forgery-kit"), g("costume"), g("clothes-fine")], gp: 15 },
  "Criminal": { items: [g("dagger", 2), g("thieves-tools"), g("crowbar"), g("pouch", 2), g("clothes-travelers")], gp: 16 },
  "Ermitaño": { items: [g("quarterstaff"), g("herbalism-kit"), g("bedroll"), g("book", 0, "Libro (filosofía)"), g("lamp"), g("oil", 3), g("clothes-travelers")], gp: 16 },
  "Escriba": { items: [g("calligraphers-supplies"), g("clothes-fine"), g("lamp"), g("oil", 3), g("parchment", 12)], gp: 23 },
  "Granjero": { items: [g("sickle"), g("carpenters-tools"), g("healers-kit"), g("pot-iron"), g("shovel"), g("clothes-travelers")], gp: 30 },
  "Guardia": { items: [g("spear"), g("light-crossbow"), g("bolts-20"), GAMING_SET, g("lantern-hooded"), g("manacles"), g("quiver"), g("clothes-travelers")], gp: 12 },
  "Guía": { items: [g("shortbow"), g("arrows-20"), g("cartographers-tools"), g("bedroll"), g("quiver"), g("tent"), g("clothes-travelers")], gp: 3 },
  "Marinero": { items: [g("dagger"), g("navigators-tools"), g("rope"), g("clothes-travelers")], gp: 20 },
  "Mercader": { items: [g("navigators-tools"), g("pouch", 2), g("clothes-travelers")], gp: 22 },
  "Noble": { items: [GAMING_SET, g("clothes-fine"), g("perfume")], gp: 29 },
  "Sabio": { items: [g("quarterstaff"), g("calligraphers-supplies"), g("book", 0, "Libro (historia)"), g("parchment", 8), g("robe")], gp: 8 },
  "Soldado": { items: [g("spear"), g("shortbow"), g("arrows-20"), GAMING_SET, g("healers-kit"), g("quiver"), g("clothes-travelers")], gp: 14 },
  "Vagabundo": { items: [g("dagger", 2), g("thieves-tools"), GAMING_SET, g("bedroll"), g("pouch", 2), g("clothes-travelers")], gp: 16 },
};

/** Oro de la opción B de cualquier trasfondo. */
export const BACKGROUND_GOLD = 50;
