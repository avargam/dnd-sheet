import { SKILLS, SKILL_NAMES, type AbilityKey, type Character, type SkillName } from "../types/character";

export const abilityMod = (score: number) => Math.floor((score - 10) / 2);
export const proficiencyBonus = (level: number) => 2 + Math.floor((level - 1) / 4);
export const fmt = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

export const saveBonus = (c: Character, a: AbilityKey) =>
  abilityMod(c.abilities[a]) + (c.saveProficiencies.includes(a) ? proficiencyBonus(c.level) : 0);

/** DC de conjuros / de rasgos: 8 + competencia + mod. */
export const spellSaveDC = (c: Character, a: AbilityKey) => 8 + proficiencyBonus(c.level) + abilityMod(c.abilities[a]);
export const spellAttack = (c: Character, a: AbilityKey) => proficiencyBonus(c.level) + abilityMod(c.abilities[a]);

/** Cálculos de reglas "personalizadas con tus números" (ver docs/DESIGN.md: la app no usa datos de rivales). */
export const grappleDC = (c: Character) => 8 + proficiencyBonus(c.level) + abilityMod(c.abilities.STR);

/** Polivalencia (bardo, nivel 2+): suma la mitad de la competencia a las pruebas sin competencia. */
export const hasJackOfAllTrades = (c: Character) => c.classId === "bardo" && c.level >= 2;

export type SkillTraining = "none" | "half" | "proficient" | "expertise";
export const skillTraining = (c: Character, name: SkillName): SkillTraining => {
  const s = c.skills.find((x) => x.name === name);
  if (s?.expertise) return "expertise";
  if (s?.proficient) return "proficient";
  return hasJackOfAllTrades(c) ? "half" : "none";
};

const trainingBonus = (c: Character, t: SkillTraining) => {
  const pb = proficiencyBonus(c.level);
  return { none: 0, half: Math.floor(pb / 2), proficient: pb, expertise: 2 * pb }[t];
};

/** Bono de habilidad: mod. del atributo + competencia (doble con pericia, mitad con Polivalencia). */
export const skillBonus = (c: Character, name: SkillName) =>
  abilityMod(c.abilities[SKILLS[name]]) + trainingBonus(c, skillTraining(c, name));

/** Prueba de característica sin habilidad (incluye Polivalencia). */
export const abilityCheckBonus = (c: Character, a: AbilityKey) =>
  abilityMod(c.abilities[a]) + trainingBonus(c, hasJackOfAllTrades(c) ? "half" : "none");

export const skillsFor = (a: AbilityKey) => SKILL_NAMES.filter((n) => SKILLS[n] === a);
