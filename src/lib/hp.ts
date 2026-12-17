import type { Character } from "../types/character";

/**
 * Suma (o resta) HP entre 0 y el máximo. Al recuperar HP desde 0 se reinician las salvaciones contra muerte.
 * Al caer a 0 se pierde la concentración (quedas inconsciente, y con eso incapacitado).
 */
export function changeHp(c: Character, delta: number): Character {
  const current = Math.max(0, Math.min(c.hp.max, c.hp.current + delta));
  const deathSaves = c.hp.current === 0 && current > 0 ? { successes: 0, failures: 0 } : c.deathSaves;
  const concentration = current === 0 ? undefined : c.concentration;
  return { ...c, hp: { ...c.hp, current }, deathSaves, concentration };
}
