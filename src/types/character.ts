import type { Inventory } from "./items";
import type { Spell } from "./spells";
import type { Land } from "../data/subclassSpells";
import type { AccentId } from "../data/accents";

export type ClassId =
  | "barbaro" | "bardo" | "clerigo" | "druida" | "guerrero" | "monje"
  | "paladin" | "explorador" | "picaro" | "hechicero" | "brujo" | "mago";

export type AbilityKey = "STR" | "DEX" | "CON" | "INT" | "WIS" | "CHA";
export const ABILITIES: AbilityKey[] = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];

/** Las 18 habilidades de D&D 2024 (nombres del Manual del Jugador en español) y el atributo que usa cada una. */
export const SKILLS = {
  Acrobacias: "DEX",
  Arcanos: "INT",
  Atletismo: "STR",
  Engaño: "CHA",
  Historia: "INT",
  Interpretación: "CHA",
  Intimidación: "CHA",
  Investigación: "INT",
  "Juego de manos": "DEX",
  Medicina: "WIS",
  Naturaleza: "INT",
  Percepción: "WIS",
  Perspicacia: "WIS",
  Persuasión: "CHA",
  Religión: "INT",
  Sigilo: "DEX",
  Supervivencia: "WIS",
  "Trato con animales": "WIS",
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
  /** Color de acento (data/accents.ts). Sin definir: lapislázuli. */
  accent?: AccentId;
  /** Subclase («Senda del Berserker»). Vacía hasta elegirla. */
  subclass: string;
  /** Especie («Orco»). Sus rasgos salen de data/origins.ts (SPECIES_INFO). */
  species: string;
  /** Opción de la especie: linaje élfico o gnomo, legado infernal, ascendencia dracónica o gigante («Drow», «Rojo»…). */
  speciesOption?: string;
  /** Característica de lanzamiento de los conjuros de la especie (elfo, gnomo, tiefling: INT, WIS o CHA). */
  originAbility?: AbilityKey;
  /** Opción de clase de nivel 1–2 que cambia conjuros o trucos: Orden divina, Orden primigenia, Guerrero bendecido o druídico. */
  classOption?: string;
  /** Trasfondo 2024 («Sabio»), o vacío. */
  background: string;
  /** Dotes: la de origen del trasfondo, las de nivel 4, 8… («Alerta»). La de la especie va aparte, en `speciesFeat`. */
  feats: string[];
  /**
   * Dote de origen que da la especie (Versátil del humano). Vacía si aún no se eligió; sin definir si la especie no da
   * ninguna. Va aparte de `feats` para que cambiar de trasfondo no la toque. Todas juntas: allFeats (data/feats.ts).
   */
  speciesFeat?: string;
  /**
   * Habilidad que da la especie (Hábil del humano): también se marca competente en `skills`; aquí queda cuál fue, para
   * mostrarla y quitarla al cambiarla. Vacía si aún no se eligió; sin definir si la especie no da ninguna.
   */
  speciesSkill?: SkillName | "";
  /**
   * Habilidades elegidas por fuente (lib/skillSources.ts): «class» y las dotes que las dan («feat:bg», «feat:Hábil»…).
   * También quedan marcadas en `skills`; aquí se recuerda de dónde salió cada una para quitarla al cambiar esa fuente.
   */
  skillPicks?: Record<string, SkillName[]>;
  languages: string[];
  /** Competencias con armaduras («Ligeras», «Escudos»), armas («Sencillas») y herramientas (texto libre). */
  proficiencies: { armor: string[]; weapons: string[]; tools: string[] };
  level: number;
  /** Puntuaciones finales: las base más los aumentos (los de `abilityBoosts` y los que se sumaron a mano). */
  abilities: Record<AbilityKey, number>;
  /**
   * Aumentos de característica ya sumados en `abilities`, por fuente (lib/abilities.ts): «background» (+2/+1 o
   * +1/+1/+1), «feat:<dote>» (el +1 de una dote), «asi:<nivel>» (Mejora de característica) y «capstone». Sirven para
   * mostrar la puntuación base y quitarlos al cambiar el trasfondo o la dote. Sin definir en los guardados de antes.
   */
  abilityBoosts?: Record<string, Partial<Record<AbilityKey, number>>>;
  saveProficiencies: AbilityKey[];
  hp: { current: number; max: number; temp: number };
  /** Salvaciones contra muerte (0–3 cada una). Solo se usan con 0 HP; se reinician al recuperar HP. */
  deathSaves: { successes: number; failures: number };
  /** AC base. Con `acAuto`, la última calculada (lib/ac.ts); si no, la que fijó el jugador. */
  armorClass: number;
  /** La AC se calcula sola con lo equipado, los rasgos y las dotes (lib/ac.ts). Falso: se fijó a mano. */
  acAuto?: boolean;
  /** Modificador temporal de AC (Escudo, Escudo de la fe, cobertura…), sobre `armorClass`. Se quita con un descanso largo. */
  acBonus?: number;
  speed: number;
  skills: SkillEntry[];
  /** Estado de recursos de clase: pips usados/disponibles, slots, etc. Ver data/classes.ts */
  resources: Record<string, { current: number; max: number }>;
  /** Inspiración heroica (2024): se gasta para repetir una tirada. */
  heroicInspiration: boolean;
  inventory: Inventory;
  /**
   * Conjuros conocidos (incluye trucos; para el mago, su libro), los preparados de entre ellos y los que el jugador
   * marca como siempre preparados (dotes, otras fuentes…). Ids de data/spells.ts o de `customSpells`. Los de la clase y
   * la subclase se suman solos (lib/spells.ts); `land` es la tierra elegida del Círculo de la Tierra.
   */
  spells: {
    known: string[]; prepared: string[]; always?: string[]; land?: Land;
    /** Conjuros elegidos para los que dan la especie, las dotes o la clase sin uno fijo (lib/grants.ts): clave de la elección → ids. */
    picks?: Record<string, string[]>;
  };
  /** Conjuros propios del jugador (homebrew o de libros que no están en el SRD). */
  customSpells?: Spell[];
  /** Conjuro en el que se concentra (id), si alguno. */
  concentration?: string;
  /** Acciones usadas este turno (la app no tira dados ni resuelve combate). */
  turn: { action: boolean; bonus: boolean; reaction: boolean };
  /** Cómo deshacer la última subida de nivel (lib/levelUp.ts). Se borra al editar el personaje. */
  levelUndo?: LevelSnapshot;
}

/** Lo que cambia el asistente de subir de nivel, para deshacerlo. */
export type LevelSnapshot = Pick<Character, "level" | "abilities" | "saveProficiencies" | "subclass" | "classOption" | "feats" | "skills" | "skillPicks" | "spells" | "abilityBoosts"> & { hpMax: number };
