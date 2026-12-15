import { syncResources } from "../lib/resources";
import { SAMPLE_INVENTORIES, emptyInventory } from "../data/sampleInventories";
import { SKILLS, type Character, type ClassId, type SkillEntry, type SkillName } from "../types/character";

/** Nombres antiguos de habilidades → nombre del Manual del Jugador 2024. */
const SKILL_ALIASES: Record<string, SkillName> = {
  "Actuación": "Interpretación",
  "Trato animal": "Trato con animales",
};

/**
 * Adapta un personaje guardado con una versión anterior al modelo actual.
 * Debe ser idempotente: se aplica cada vez que se lee localStorage.
 * También recalcula los máximos de recursos según el nivel (lib/resources.ts).
 */
export function migrateCharacter(raw: Character): Character {
  const skills: SkillEntry[] = [];
  for (const s of (raw.skills ?? []) as Array<SkillEntry & { bonus?: string }>) {
    const name = SKILL_ALIASES[s.name] ?? s.name;
    if (!(name in SKILLS)) continue; // habilidad desconocida: se descarta
    skills.push({ name, proficient: !!s.proficient, ...(s.expertise ? { expertise: true } : {}) });
  }
  const deathSaves = raw.deathSaves ?? { successes: 0, failures: 0 };
  // Personajes guardados antes de existir el inventario: los de ejemplo reciben el suyo; el resto, uno vacío.
  const inventory = raw.inventory ?? structuredClone(SAMPLE_INVENTORIES[raw.id as ClassId] ?? emptyInventory());
  return syncResources({ ...raw, skills, deathSaves, heroicInspiration: !!raw.heroicInspiration, inventory });
}
