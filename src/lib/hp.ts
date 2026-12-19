import type { Character } from "../types/character";
import { baseArmorClass } from "./ac";

/**
 * Suma (o resta) HP. El daño gasta primero los HP temporales; la curación no los toca y no pasa del máximo, salvo
 * con `overflowToTemp` (botón + de la hoja): lo que sobra del máximo pasa a temporales, para anotarlos sin otro control.
 * Al recuperar HP desde 0 se reinician las salvaciones contra muerte.
 * Al caer a 0 se pierde la concentración (quedas inconsciente, y con eso incapacitado).
 */
export function changeHp(c: Character, delta: number, { overflowToTemp = false } = {}): Character {
  let temp = c.hp.temp;
  let rest = delta;
  if (rest < 0 && temp > 0) {
    const absorbed = Math.min(temp, -rest);
    temp -= absorbed;
    rest += absorbed;
  }
  let current = c.hp.current + rest;
  if (current > c.hp.max) {
    if (overflowToTemp) temp += current - c.hp.max;
    current = c.hp.max;
  }
  current = Math.max(0, current);
  const deathSaves = c.hp.current === 0 && current > 0 ? { successes: 0, failures: 0 } : c.deathSaves;
  const concentration = current === 0 ? undefined : c.concentration;
  return { ...c, hp: { ...c.hp, current, temp }, deathSaves, concentration };
}

/** AC con el modificador temporal (Escudo, cobertura…). */
export const effectiveAc = (c: Character) => baseArmorClass(c) + (c.acBonus ?? 0);
