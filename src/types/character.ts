import type { Inventory } from "./items";
import type { Spell } from "./spells";

export type ClassId =
  | "barbaro" | "bardo" | "clerigo" | "druida" | "guerrero" | "monje"
  | "paladin" | "explorador" | "picaro" | "hechicero" | "brujo" | "mago";

export type AbilityKey = "FUE" | "DES" | "CON" | "INT" | "SAB" | "CAR";
export const ABILITIES: AbilityKey[] = ["FUE", "DES", "CON", "INT", "SAB", "CAR"];

/** Las 18 habilidades de D&D 2024 (nombres del Manual del Jugador en español) y el atributo que usa cada una. */
export const SKILLS = {
  Acrobacias: "DES",
  Arcanos: "INT",
  Atletismo: "FUE",
  Engaño: "CAR",
  Historia: "INT",
  Interpretación: "CAR",
  Intimidación: "CAR",
  Investigación: "INT",
  "Juego de manos": "DES",
  Medicina: "SAB",
  Naturaleza: "INT",
  Percepción: "SAB",
  Perspicacia: "SAB",
  Persuasión: "CAR",
  Religión: "INT",
  Sigilo: "DES",
  Supervivencia: "SAB",
  "Trato con animales": "SAB",
} as const satisfies Record<string, AbilityKey>;
export type SkillName = keyof typeof SKILLS;
export const SKILL_NAMES = Object.keys(SKILLS) as SkillName[];

/** Competencia en una habilidad. El bono no se guarda: lo calcula lib/calc.ts (skillBonus). */
export interface SkillEntry { name: SkillName; proficient: boolean; expertise?: boolean }

/** Personaje tal como lo guarda la app. Los bonos ya calculados vienen de lib/calc.ts. */
export interface Character {
  id: string;
  classId: ClassId;
  name: string;
  /** Subclase («Senda del Berserker»). Vacía hasta elegirla. */
  subclass: string;
  /** Especie («Orco»). Sus rasgos salen de data/origins.ts (SPECIES_INFO). */
  species: string;
  /** Trasfondo 2024 («Sabio»), o vacío. */
  background: string;
  /** Dotes: la de origen del trasfondo, la del humano, las de nivel 4, 8… («Alerta»). */
  feats: string[];
  languages: string[];
  /** Competencias con armaduras («Ligeras», «Escudos»), armas («Sencillas») y herramientas (texto libre). */
  proficiencies: { armor: string[]; weapons: string[]; tools: string[] };
  level: number;
  abilities: Record<AbilityKey, number>;
  saveProficiencies: AbilityKey[];
  hp: { current: number; max: number; temp: number };
  /** Salvaciones contra muerte (0–3 cada una). Solo se usan con 0 PG; se reinician al recuperar PG. */
  deathSaves: { successes: number; failures: number };
  armorClass: number;
  speed: number;
  skills: SkillEntry[];
  /** Estado de recursos de clase: pips usados/disponibles, espacios, etc. Ver data/classes.ts */
  resources: Record<string, { current: number; max: number }>;
  /** Inspiración heroica (2024): se gasta para repetir una tirada. */
  heroicInspiration: boolean;
  inventory: Inventory;
  /**
   * Conjuros conocidos (incluye trucos; para el mago, su libro), los preparados de entre ellos y los que el jugador
   * marca como siempre preparados (subclase, dotes…). Ids de data/spells.ts o de `customSpells`.
   */
  spells: { known: string[]; prepared: string[]; always?: string[] };
  /** Conjuros propios del jugador (homebrew o de libros que no están en el SRD). */
  customSpells?: Spell[];
  /** Conjuro en el que se concentra (id), si alguno. */
  concentration?: string;
  /** Acciones usadas este turno (la app no tira dados ni resuelve combate). */
  turn: { action: boolean; bonus: boolean; reaction: boolean };
}
