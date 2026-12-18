import { SPECIES_INFO } from "../data/origins";
import type { Character } from "../types/character";
import { rechargeItems } from "./items";
import { resourceLabel, resourceRules } from "./resources";

export type RestKind = "short" | "long";
const FRESH_TURN = { action: false, bonus: false, reaction: false };

/** Usos tras descansar. Corto: "short" se llena y "shortOne" recupera 1. Largo: todo se llena (dados de golpe incluidos, 2024). */
function restoredResources(c: Character, kind: RestKind): Character["resources"] {
  const rules = resourceRules(c);
  const out: Character["resources"] = {};
  for (const [key, r] of Object.entries(c.resources)) {
    const recovery = rules[key]?.recovery(c);
    let current = r.current;
    if (kind === "long" || recovery === "short") current = r.max;
    else if (recovery === "shortOne") current = Math.min(r.max, r.current + 1);
    out[key] = { ...r, current };
  }
  return out;
}

/**
 * Descanso corto: recupera recursos y cargas de descanso corto. Los HP se recuperan gastando dados de golpe (spendHitDie).
 * `rolled`: cargas que el jugador tiró para los objetos que recuperan con dados (ver rollRecharges).
 */
export const shortRest = (c: Character, rolled?: Record<string, number>): Character => ({
  ...c,
  resources: restoredResources(c, "short"),
  inventory: rechargeItems(c.inventory, "short", rolled),
  turn: FRESH_TURN,
});

/** Rasgo de especie que da Inspiración heroica al terminar un descanso largo (Ingenioso del humano), si lo tiene. */
export const inspirationTrait = (c: Character) => SPECIES_INFO[c.species]?.traits.find((t) => t.name === "Ingenioso")?.name;

/**
 * Descanso largo: HP al máximo, sin HP temporales ni modificador temporal de AC, todos los recursos, cargas de objetos y salvaciones contra muerte reiniciadas.
 * La concentración termina (8 horas, durmiendo la mayor parte). Con Ingenioso (humano) gana Inspiración heroica.
 */
export const longRest = (c: Character, rolled?: Record<string, number>): Character => ({
  ...c,
  concentration: undefined,
  hp: { ...c.hp, current: c.hp.max, temp: 0 },
  acBonus: undefined,
  resources: restoredResources(c, "long"),
  inventory: rechargeItems(c.inventory, "long", rolled),
  deathSaves: { successes: 0, failures: 0 },
  turn: FRESH_TURN,
  heroicInspiration: c.heroicInspiration || !!inspirationTrait(c),
});

/** Gasta un dado de golpe (el jugador lo tira y suma los HP a mano: la app no tira dados). */
export const spendHitDie = (c: Character): Character => {
  const hd = c.resources.dadosGolpe;
  if (!hd || hd.current <= 0) return c;
  return { ...c, resources: { ...c.resources, dadosGolpe: { ...hd, current: hd.current - 1 } } };
};

/** Qué cambiaría al descansar, para mostrarlo antes de confirmar. */
export function restPreview(c: Character, kind: RestKind) {
  const after = kind === "short" ? shortRest(c) : longRest(c);
  const changes = Object.entries(after.resources)
    .filter(([k, r]) => r.current !== c.resources[k].current)
    .map(([k, r]) => ({ key: k, label: resourceLabel(k), from: c.resources[k].current, to: r.current, max: r.max }));
  if (after.hp.current !== c.hp.current) changes.unshift({ key: "hp", label: "Puntos de golpe", from: c.hp.current, to: after.hp.current, max: c.hp.max });
  // Cargas de objetos que se recuperan sin tirar (las que van con dados se anotan aparte en el diálogo).
  for (const it of after.inventory.items) {
    const before = c.inventory.items.find((x) => x.id === it.id)?.charges;
    if (it.charges && before && it.charges.current !== before.current)
      changes.push({ key: `item:${it.id}`, label: it.name, from: before.current, to: it.charges.current, max: it.charges.max });
  }
  return changes;
}
