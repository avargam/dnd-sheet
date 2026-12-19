import { ABILITIES, SKILLS, type AbilityKey, type Character, type ClassId, type SkillName } from "../types/character";
import { CLASSES } from "../data/classes";
import { CLASS_PROFICIENCIES } from "../data/origins";
import { emptyInventory } from "../data/sampleInventories";
import { emptySpells } from "../data/sampleSpells";
import { migrateCharacter } from "../state/migrate";
import { abilityMod } from "./calc";
import { HIT_DIE, casting, pactMagic, spellSlots } from "./resources";
import { syncSkills } from "./skillSources";

/** Salvaciones con competencia de cada clase (D&D 2024). */
export const CLASS_SAVES: Record<ClassId, [AbilityKey, AbilityKey]> = {
  barbaro: ["STR", "CON"], bardo: ["DEX", "CHA"], clerigo: ["WIS", "CHA"], druida: ["INT", "WIS"],
  guerrero: ["STR", "CON"], monje: ["STR", "DEX"], paladin: ["WIS", "CHA"], explorador: ["STR", "DEX"],
  picaro: ["DEX", "INT"], hechicero: ["CON", "CHA"], brujo: ["WIS", "CHA"], mago: ["INT", "WIS"],
};

/** Orden de atributos en que se reparte la matriz estándar (15, 14, 13, 12, 10, 8) al crear un personaje. */
export const ABILITY_PRIORITY: Record<ClassId, AbilityKey[]> = {
  barbaro: ["STR", "CON", "DEX", "WIS", "CHA", "INT"],
  bardo: ["CHA", "DEX", "CON", "WIS", "INT", "STR"],
  clerigo: ["WIS", "CON", "STR", "CHA", "DEX", "INT"],
  druida: ["WIS", "CON", "DEX", "INT", "CHA", "STR"],
  guerrero: ["STR", "CON", "DEX", "WIS", "INT", "CHA"],
  monje: ["DEX", "WIS", "CON", "STR", "INT", "CHA"],
  paladin: ["STR", "CHA", "CON", "WIS", "DEX", "INT"],
  explorador: ["DEX", "WIS", "CON", "STR", "INT", "CHA"],
  picaro: ["DEX", "CON", "INT", "WIS", "CHA", "STR"],
  hechicero: ["CHA", "CON", "DEX", "WIS", "INT", "STR"],
  brujo: ["CHA", "CON", "DEX", "WIS", "INT", "STR"],
  mago: ["INT", "CON", "DEX", "WIS", "CHA", "STR"],
};
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const standardAbilities = (classId: ClassId) =>
  Object.fromEntries(ABILITY_PRIORITY[classId].map((a, i) => [a, STANDARD_ARRAY[i]])) as Record<AbilityKey, number>;

/** HP máximos sugeridos: dado de golpe entero a nivel 1 y la media redondeada hacia arriba después, más CON por nivel. */
export const suggestedMaxHp = (c: Pick<Character, "classId" | "level" | "abilities">) => {
  const die = HIT_DIE[c.classId];
  return Math.max(1, die + (c.level - 1) * (die / 2 + 1) + c.level * abilityMod(c.abilities.CON));
};

/** Nivel de conjuro más alto al que accede el personaje (0: solo trucos o ninguno). */
export const maxSpellLevel = (c: Character) => (c.classId === "brujo" ? pactMagic(c).level : spellSlots(c).length);
/** Lanza conjuros por su clase o subclase (Caballero y Embaucador arcanos desde nivel 3). */
export const canCast = (c: Character) => !!casting(c);

const newId = () => `pj-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Personaje nuevo de nivel 1, con la matriz estándar repartida según la clase. */
export function newCharacter(classId: ClassId = "guerrero"): Character {
  const abilities = standardAbilities(classId);
  const base = { classId, level: 1, abilities };
  const maxHp = suggestedMaxHp(base);
  return migrateCharacter({
    ...base,
    id: newId(),
    name: "",
    subclass: "",
    species: "",
    background: "",
    feats: [],
    languages: ["Común"],
    proficiencies: { ...structuredClone(CLASS_PROFICIENCIES[classId]), tools: [] },
    saveProficiencies: [...CLASS_SAVES[classId]],
    hp: { current: maxHp, max: maxHp, temp: 0 },
    deathSaves: { successes: 0, failures: 0 },
    armorClass: 10 + abilityMod(abilities.DEX),
    acAuto: true,
    speed: 30,
    skills: [],
    resources: {},
    heroicInspiration: false,
    inventory: emptyInventory(),
    spells: emptySpells(),
    turn: { action: false, bonus: false, reaction: false },
  });
}

/** Lista de textos sin vacíos ni repetidos (sin distinguir mayúsculas). */
const tidy = (xs: string[]) => {
  const seen = new Set<string>();
  return xs.map((x) => x.trim()).filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number.isFinite(n) ? n : lo)));

/**
 * Aplica lo editado sobre el personaje guardado: ajusta los límites, mueve los HP actuales
 * tanto como cambió el máximo y recalcula los recursos según el nuevo nivel.
 */
export function applyEdit(before: Character, draft: Character): Character {
  const level = clamp(draft.level, 1, 20);
  const abilities = Object.fromEntries(ABILITIES.map((a) => [a, clamp(draft.abilities[a], 1, 30)])) as Record<AbilityKey, number>;
  const max = clamp(draft.hp.max, 1, 999);
  const current = clamp(before.hp.current + (max - before.hp.max), 0, max);
  // Sin lanzamiento de clase solo se conservan los conjuros elegidos para la especie y las dotes.
  const spells = canCast(draft) ? draft.spells : { ...emptySpells(), ...(draft.spells.picks ? { picks: draft.spells.picks } : {}) };
  return migrateCharacter({
    ...draft,
    name: draft.name.trim(),
    subclass: draft.subclass.trim(),
    species: draft.species.trim(),
    background: draft.background.trim(),
    feats: tidy(draft.feats),
    languages: tidy(draft.languages),
    proficiencies: { armor: tidy(draft.proficiencies.armor), weapons: tidy(draft.proficiencies.weapons), tools: tidy(draft.proficiencies.tools) },
    level,
    abilities,
    hp: { ...draft.hp, max, current },
    // Con HP por encima de 0 las salvaciones contra muerte ya no aplican.
    deathSaves: current > 0 ? { successes: 0, failures: 0 } : draft.deathSaves,
    armorClass: clamp(draft.armorClass, 0, 40),
    speed: clamp(draft.speed, 0, 200),
    spells,
  });
}

/**
 * Cambia la habilidad de Hábil (humano) o de Sentidos agudos (elfo): la anterior deja de ser competente y la nueva pasa
 * a serlo (lib/skillSources.ts). "" la deja por elegir; sin una especie que la dé, queda sin definir.
 */
export function withSpeciesSkill(c: Character, skill: SkillName | "" | undefined): Pick<Character, "skills" | "speciesSkill"> {
  const n = syncSkills(c, { ...c, speciesSkill: skill });
  return { skills: n.skills, speciesSkill: n.speciesSkill };
}

/** Mensaje si falta algo para guardar; null si se puede guardar. */
export const editError = (c: Character) => (c.name.trim() ? null : "Ponle un nombre al personaje");

// ——— Exportar / importar ———

const FORMAT = "dnd-sheet";

export function exportCharacters(characters: Character[]): string {
  return JSON.stringify({ format: FORMAT, version: 1, characters }, null, 2);
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * Lee un archivo exportado (o un personaje suelto, o una lista) y devuelve personajes válidos.
 * Lo que falte se completa con los valores de un personaje nuevo de su clase.
 * Si un id ya existe en `taken`, el importado recibe uno nuevo (se importa como copia).
 */
export function importCharacters(text: string, taken: string[] = []): Character[] {
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new Error("El archivo no es un JSON válido"); }
  const list = isObj(data) && Array.isArray(data.characters) ? data.characters : Array.isArray(data) ? data : [data];
  if (list.length === 0) throw new Error("El archivo no contiene personajes");
  const ids = new Set(taken);
  return list.map((raw, i) => {
    const where = list.length > 1 ? ` (personaje ${i + 1})` : "";
    if (!isObj(raw)) throw new Error(`Formato desconocido${where}`);
    if (typeof raw.classId !== "string" || !(raw.classId in CLASSES)) throw new Error(`Clase desconocida${where}`);
    if (typeof raw.name !== "string" || !raw.name.trim()) throw new Error(`Falta el nombre${where}`);
    const abilities = raw.abilities;
    if (!isObj(abilities) || !ABILITIES.every((a) => typeof abilities[a] === "number")) throw new Error(`Faltan atributos${where}`);
    const base = newCharacter(raw.classId as ClassId);
    const merged = { ...base, ...raw } as Character;
    // Lo que el archivo no dice (de versiones anteriores) lo deduce la migración, no el personaje nuevo de base.
    if (!("acAuto" in raw)) delete merged.acAuto;
    if (!("skillPicks" in raw)) delete merged.skillPicks;
    if (typeof merged.id !== "string" || ids.has(merged.id)) merged.id = newId();
    ids.add(merged.id);
    const skills = Array.isArray(raw.skills) ? (raw.skills as Character["skills"]).filter((s) => isObj(s) && s.name in SKILLS) : [];
    return applyEdit(merged, { ...merged, skills });
  });
}
