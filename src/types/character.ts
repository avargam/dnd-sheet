export type ClassId =
  | "barbaro" | "bardo" | "clerigo" | "druida" | "guerrero" | "monje"
  | "paladin" | "explorador" | "picaro" | "hechicero" | "brujo" | "mago";

export type AbilityKey = "FUE" | "DES" | "CON" | "INT" | "SAB" | "CAR";
export const ABILITIES: AbilityKey[] = ["FUE", "DES", "CON", "INT", "SAB", "CAR"];

export interface SkillEntry { name: string; bonus: string; proficient: boolean }

/** Personaje tal como lo guarda la app. Los bonos ya calculados vienen de lib/calc.ts. */
export interface Character {
  id: string;
  classId: ClassId;
  name: string;
  subtitle: string;           // "Bárbaro · Senda del Berserker · Orco"
  level: number;
  abilities: Record<AbilityKey, number>;
  saveProficiencies: AbilityKey[];
  hp: { current: number; max: number; temp: number };
  armorClass: number;
  speed: number;
  skills: SkillEntry[];
  /** Estado de recursos de clase: pips usados/disponibles, espacios, etc. Ver data/classes.ts */
  resources: Record<string, { current: number; max: number }>;
  /** Acciones usadas este turno (la app no tira dados ni resuelve combate). */
  turn: { action: boolean; bonus: boolean; reaction: boolean };
}
