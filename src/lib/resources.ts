import type { AbilityKey, Character, ClassId } from "../types/character";
import { abilityMod } from "./calc";
import { freeUses } from "./grants";
import { SPELLS_BY_ID } from "../data/spells";
import { FEATURE_USES, FEATURE_USE_LABELS } from "../data/featureUses";

/**
 * Recursos de clase por nivel (D&D 2024).
 * El personaje guarda solo los usos actuales; el máximo y cómo se recupera salen de aquí.
 *
 * Recuperación:
 * - "short": se recupera entero con descanso corto (y largo).
 * - "shortOne": el descanso corto devuelve 1 uso; el largo, todos.
 * - "long": solo con descanso largo.
 */
export type Recovery = "short" | "shortOne" | "long";
interface Rule { max: (c: Character) => number; recovery: (c: Character) => Recovery }

const byLevel = (c: Character, table: [number, number][]) => {
  // table: [nivel mínimo, valor], ordenada ascendente
  let v = 0;
  for (const [lvl, val] of table) if (c.level >= lvl) v = val;
  return v;
};
const fixed = (r: Recovery) => () => r;

/** Slots de conjuro de lanzador completo por nivel de personaje (índice 0 = nivel 1 de conjuro). */
const FULL_CASTER_SLOTS: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
const CASTER: Partial<Record<ClassId, "full" | "half">> = {
  bardo: "full", clerigo: "full", druida: "full", hechicero: "full", mago: "full", paladin: "half", explorador: "half",
};
/** Subclases que lanzan conjuros de mago con INT desde nivel 3 (un tercio de lanzador). */
const THIRD_CASTER: Partial<Record<ClassId, string>> = { guerrero: "Caballero Arcano", picaro: "Embaucador Arcano" };

/** Cómo lanza conjuros el personaje: característica, lista de clase de la que prepara y tipo de lanzador. */
export interface Casting { ability: AbilityKey; list: ClassId; kind: "full" | "half" | "third" | "pact" }
export function casting(c: Character): Casting | undefined {
  const ability = SPELL_ABILITY[c.classId];
  if (ability) return { ability, list: c.classId, kind: c.classId === "brujo" ? "pact" : CASTER[c.classId]! };
  if (THIRD_CASTER[c.classId] === c.subclass && c.level >= 3) return { ability: "INT", list: "mago", kind: "third" };
  return undefined;
}

/**
 * Espacios por nivel de conjuro. Los semilanzadores 2024 (paladín, explorador) usan la tabla completa a la mitad del nivel,
 * y el Caballero y el Embaucador arcanos a un tercio, redondeando hacia arriba.
 */
export const spellSlots = (c: Character): number[] => {
  const kind = casting(c)?.kind;
  if (!kind || kind === "pact") return [];
  const lvl = kind === "full" ? c.level : Math.ceil(c.level / (kind === "half" ? 2 : 3));
  return FULL_CASTER_SLOTS[Math.min(20, Math.max(1, lvl)) - 1];
};

/** Magia de pacto del brujo: número de espacios y su nivel. */
export const pactMagic = (c: Character) => ({
  slots: byLevel(c, [[1, 1], [2, 2], [11, 3], [17, 4]]),
  level: Math.min(5, Math.ceil(c.level / 2)),
});

export const HIT_DIE: Record<ClassId, number> = {
  barbaro: 12, guerrero: 10, paladin: 10, explorador: 10,
  bardo: 8, clerigo: 8, druida: 8, monje: 8, picaro: 8, brujo: 8, hechicero: 6, mago: 6,
};

/** Atributo de lanzamiento de conjuros por clase (para DC y ataque). */
export const SPELL_ABILITY: Partial<Record<ClassId, AbilityKey>> = {
  bardo: "CHA", clerigo: "WIS", druida: "WIS", paladin: "CHA", explorador: "WIS", hechicero: "CHA", brujo: "CHA", mago: "INT",
};

// Valores derivados que aparecen en los textos de los paneles.
export const rageDamage = (c: Character) => byLevel(c, [[1, 2], [9, 3], [16, 4]]);
export const bardicDie = (c: Character) => `d${byLevel(c, [[1, 6], [5, 8], [10, 10], [15, 12]])}`;
export const martialArtsDie = (c: Character) => `d${byLevel(c, [[1, 6], [5, 8], [11, 10], [17, 12]])}`;
export const sneakAttackDice = (c: Character) => `${Math.ceil(c.level / 2)}d6`;

const CLASS_RULES: Record<ClassId, Record<string, Rule>> = {
  barbaro: { furia: { max: (c) => byLevel(c, [[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]]), recovery: fixed("shortOne") } },
  bardo: {
    inspiracion: {
      max: (c) => Math.max(1, abilityMod(c.abilities.CHA)),
      recovery: (c) => (c.level >= 5 ? "short" : "long"), // Fuente de inspiración (nivel 5)
    },
  },
  clerigo: { canalizar: { max: (c) => byLevel(c, [[2, 2], [6, 3], [18, 4]]), recovery: fixed("shortOne") } },
  druida: { formaSalvaje: { max: (c) => byLevel(c, [[2, 2], [6, 3], [17, 4]]), recovery: fixed("shortOne") } },
  guerrero: {
    tomarAliento: { max: (c) => byLevel(c, [[1, 2], [4, 3], [10, 4]]), recovery: fixed("shortOne") },
    oleada: { max: (c) => byLevel(c, [[2, 1], [17, 2]]), recovery: fixed("short") },
  },
  monje: { enfoque: { max: (c) => (c.level >= 2 ? c.level : 0), recovery: fixed("short") } },
  paladin: {
    imposicion: { max: (c) => 5 * c.level, recovery: fixed("long") },
    canalizar: { max: (c) => byLevel(c, [[3, 2], [11, 3]]), recovery: fixed("shortOne") },
  },
  explorador: { marca: { max: (c) => byLevel(c, [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]]), recovery: fixed("long") } },
  picaro: {},
  hechicero: { hechiceria: { max: (c) => (c.level >= 2 ? c.level : 0), recovery: fixed("long") } },
  brujo: { pacto: { max: (c) => pactMagic(c).slots, recovery: fixed("short") } },
  mago: { recuperacion: { max: () => 1, recovery: fixed("long") } },
};

/** Todas las reglas de recursos del personaje: las de su clase, sus slots de conjuro y sus dados de golpe. */
export function resourceRules(c: Character): Record<string, Rule> {
  const rules: Record<string, Rule> = { ...CLASS_RULES[c.classId] };
  spellSlots(c).forEach((n, i) => { rules[`slot${i + 1}`] = { max: () => n, recovery: fixed("long") }; });
  // Conjuros de la especie y las dotes que se lanzan sin espacio, una vez (o tantas como el PB) por descanso largo.
  for (const [id, n] of Object.entries(freeUses(c))) rules[`libre:${id}`] = { max: () => n, recovery: fixed("long") };
  // Usos de rasgos de subclase, especie y dote (dados de superioridad, «tu WIS por descanso largo»…).
  for (const u of FEATURE_USES) if (u.has(c)) rules[u.key] = { max: u.max, recovery: fixed(u.recovery) };
  // Dados de golpe: tantos como el nivel; el descanso largo los devuelve todos (2024).
  rules.dadosGolpe = { max: (c2) => c2.level, recovery: fixed("long") };
  return rules;
}

/**
 * Recalcula los máximos según el nivel y ajusta los usos actuales (sin superar el nuevo máximo).
 * Un recurso nuevo empieza lleno; los recursos que la clase ya no tiene se eliminan.
 */
export function syncResources(c: Character): Character {
  const resources: Character["resources"] = {};
  for (const [key, rule] of Object.entries(resourceRules(c))) {
    const max = rule.max(c);
    const prev = c.resources?.[key];
    resources[key] = { max, current: Math.max(0, Math.min(max, prev ? prev.current : max)) };
  }
  return { ...c, resources };
}

const LABELS: Record<string, string> = {
  furia: "Furia", inspiracion: "Inspiración de bardo", canalizar: "Canalizar divinidad", formaSalvaje: "Forma salvaje",
  tomarAliento: "Tomar aliento", oleada: "Oleada de acción", enfoque: "Puntos de enfoque", imposicion: "Imposición de manos",
  marca: "Marca del cazador", hechiceria: "Puntos de hechicería", pacto: "Magia de pacto", recuperacion: "Recuperación arcana",
  dadosGolpe: "Dados de golpe",
};
export const resourceLabel = (key: string) =>
  key.startsWith("slot") ? `Slots de nivel ${key.slice(4)}`
    : key.startsWith("libre:") ? `${SPELLS_BY_ID[key.slice(6)]?.name ?? key.slice(6)} sin espacio`
      : LABELS[key] ?? FEATURE_USE_LABELS[key] ?? key;
