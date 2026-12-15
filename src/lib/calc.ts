import type { AbilityKey, Character } from "../types/character";

export const abilityMod = (score: number) => Math.floor((score - 10) / 2);
export const proficiencyBonus = (level: number) => 2 + Math.floor((level - 1) / 4);
export const fmt = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

export const saveBonus = (c: Character, a: AbilityKey) =>
  abilityMod(c.abilities[a]) + (c.saveProficiencies.includes(a) ? proficiencyBonus(c.level) : 0);

/** CD de conjuros / de rasgos: 8 + competencia + mod. */
export const spellSaveDC = (c: Character, a: AbilityKey) => 8 + proficiencyBonus(c.level) + abilityMod(c.abilities[a]);
export const spellAttack = (c: Character, a: AbilityKey) => proficiencyBonus(c.level) + abilityMod(c.abilities[a]);

/** Cálculos de reglas "personalizadas con tus números" (ver docs/DESIGN.md: la app no usa datos de rivales). */
export const grappleDC = (c: Character) => 8 + proficiencyBonus(c.level) + abilityMod(c.abilities.FUE);
