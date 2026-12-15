import type { Character } from "../types/character";

/** Suma (o resta) PG entre 0 y el máximo. Al recuperar PG desde 0 se reinician las salvaciones contra muerte. */
export function changeHp(c: Character, delta: number): Character {
  const current = Math.max(0, Math.min(c.hp.max, c.hp.current + delta));
  const deathSaves = c.hp.current === 0 && current > 0 ? { successes: 0, failures: 0 } : c.deathSaves;
  return { ...c, hp: { ...c.hp, current }, deathSaves };
}
