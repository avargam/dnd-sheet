import { allFeats, featAbilityBoost } from "../data/feats";
import { backgroundOf, type Background } from "../data/origins";
import { ABILITIES, type AbilityKey, type Character, type ClassId } from "../types/character";
import { ABILITY_PRIORITY, CLASS_SAVES, STANDARD_ARRAY } from "./character";

/**
 * Puntuaciones de característica: base (matriz estándar, compra por puntos o a mano) más los aumentos del trasfondo,
 * de las dotes y de las mejoras de nivel. `abilities` guarda la suma, que es lo que usa toda la app; `abilityBoosts`
 * recuerda cada aumento para mostrar el desglose y deshacerlo al cambiar su fuente.
 */

export type Boost = Partial<Record<AbilityKey, number>>;
type WithBoosts = Pick<Character, "abilities" | "abilityBoosts">;

/** Lo que suman todos los aumentos a una característica. */
export const boostTotal = (c: Pick<Character, "abilityBoosts">, a: AbilityKey) =>
  Object.values(c.abilityBoosts ?? {}).reduce((n, b) => n + (b[a] ?? 0), 0);
/** Puntuación sin los aumentos registrados. */
export const baseScore = (c: WithBoosts, a: AbilityKey) => c.abilities[a] - boostTotal(c, a);
export const baseScores = (c: WithBoosts) => Object.fromEntries(ABILITIES.map((a) => [a, baseScore(c, a)])) as Record<AbilityKey, number>;

/** Nombre de la fuente de un aumento, para el desglose: «trasfondo», «Resiliente», «nivel 4». */
export function boostLabel(key: string): string {
  if (key === "background") return "trasfondo";
  if (key === "capstone") return "nivel 20";
  if (key.startsWith("asi:")) return `nivel ${key.slice(4)}`;
  if (key.startsWith("feat:")) return key.slice(5).replace(/#\d+$/, "");
  return key;
}

/** Los aumentos que tiene una característica, con su fuente. */
export const boostParts = (c: Pick<Character, "abilityBoosts">, a: AbilityKey) =>
  Object.entries(c.abilityBoosts ?? {}).flatMap(([key, b]) => (b[a] ? [{ key, label: boostLabel(key), amount: b[a]! }] : []));

/**
 * Pone (o quita, con `undefined`) el aumento de una fuente: resta el que tenía y suma el nuevo, sin pasar de `cap`
 * (20, o 30 con los dones épicos). Se guarda lo que de verdad se sumó. Con `declare`, solo se anota (sin tocar las
 * puntuaciones finales): es un aumento que ya estaba sumado a mano (personajes guardados antes de existir el desglose).
 */
export function setBoost(c: WithBoosts, key: string, boost: Boost | undefined, { cap = 20, declare = false } = {}): WithBoosts {
  const abilities = { ...c.abilities };
  const boosts = { ...(c.abilityBoosts ?? {}) };
  if (!declare) for (const [a, n] of Object.entries(boosts[key] ?? {})) abilities[a as AbilityKey] -= n ?? 0;
  // Al describir, el aumento no se limita: ya está dentro de la puntuación.
  delete boosts[key];
  if (boost) {
    const applied: Boost = {};
    for (const [k, n] of Object.entries(boost)) {
      const a = k as AbilityKey;
      const amount = declare ? n ?? 0 : Math.max(0, Math.min(n ?? 0, cap - abilities[a]));
      if (!declare) abilities[a] += amount;
      if (amount) applied[a] = amount;
    }
    boosts[key] = applied;
  }
  return { abilities, abilityBoosts: boosts };
}

// ——— Trasfondo ———

/** Reparto del trasfondo: +2 a una y +1 a otra, o +1 a las tres. */
export type BackgroundSplit = "2-1" | "1-1-1";
export const splitOf = (b: Boost | undefined): BackgroundSplit => (Object.values(b ?? {}).some((n) => n === 2) ? "2-1" : "1-1-1");

/** Reparto sugerido: +2 y +1 a las dos que más usa la clase de entre las tres del trasfondo. */
export function defaultBackgroundBoost(classId: ClassId, bg: Background): Boost {
  const [first, second] = ABILITY_PRIORITY[classId].filter((a) => bg.abilities.includes(a));
  return { [first]: 2, [second]: 1 };
}

/** El reparto es válido: solo entre las tres del trasfondo, y +2/+1 o +1/+1/+1. */
export function backgroundBoostValid(bg: Background, b: Boost | undefined): boolean {
  const entries = Object.entries(b ?? {}).filter(([, n]) => n);
  if (!entries.every(([a]) => bg.abilities.includes(a as AbilityKey))) return false;
  const amounts = entries.map(([, n]) => n).sort().join(",");
  return amounts === "1,2" || amounts === "1,1,1";
}

// ——— Dotes ———

/** Una dote con +1 a elegir. `key` distingue las repetidas («feat:Adepto elemental#2»). */
export interface FeatBoostSlot { key: string; feat: string; options: AbilityKey[]; max: number }

/** Las dotes del personaje que suben una característica (generales y dones épicos). */
export function featBoostSlots(c: Pick<Character, "feats" | "speciesFeat">): FeatBoostSlot[] {
  const seen: Record<string, number> = {};
  return allFeats(c).flatMap((feat) => {
    const boost = featAbilityBoost(feat);
    if (!boost) return [];
    seen[feat] = (seen[feat] ?? 0) + 1;
    return [{ key: `feat:${feat}${seen[feat] > 1 ? `#${seen[feat]}` : ""}`, feat, ...boost }];
  });
}

/** La característica elegida para la dote, si ya se eligió. */
export const featBoostChoice = (c: Pick<Character, "abilityBoosts">, slot: FeatBoostSlot) =>
  Object.keys(c.abilityBoosts?.[slot.key] ?? {})[0] as AbilityKey | undefined;

/** Resiliente da también la salvación de la característica elegida (si la clase no la da ya). */
function withResilientSave(c: Character, key: string, prev: AbilityKey | undefined, next: AbilityKey | undefined): Character["saveProficiencies"] {
  if (!key.startsWith("feat:Resiliente")) return c.saveProficiencies;
  const classSave = (a: AbilityKey) => CLASS_SAVES[c.classId].includes(a);
  let saves = prev && !classSave(prev) ? c.saveProficiencies.filter((a) => a !== prev) : c.saveProficiencies;
  if (next && !saves.includes(next)) saves = ABILITIES.filter((a) => a === next || saves.includes(a));
  return saves;
}

/** Elige (o cambia) el +1 de una dote. Con `declare`, solo se anota: ya estaba sumado (cambiarlo mueve la base). */
export function setFeatBoost(c: Character, slot: FeatBoostSlot, a: AbilityKey, { declare = false } = {}): Character {
  const prev = featBoostChoice(c, slot);
  const next = setBoost(c, slot.key, { [a]: 1 }, { cap: slot.max, declare });
  return { ...c, ...next, saveProficiencies: withResilientSave(c, slot.key, prev, a) };
}

/**
 * Ajusta los aumentos tras un cambio del editor: el trasfondo nuevo trae su reparto sugerido (y se quita el del
 * anterior); al cambiar de clase, el sugerido se recalcula si no se había tocado; las dotes quitadas pierden su +1.
 */
export function syncBoosts(prev: Character, next: Character): Character {
  let c = next;
  const bg = backgroundOf(c.background);
  const prevBg = backgroundOf(prev.background);
  const current = c.abilityBoosts?.background;
  if (prev.background !== c.background) {
    c = { ...c, ...setBoost(c, "background", bg ? defaultBackgroundBoost(c.classId, bg) : undefined) };
  } else if (bg && prevBg && prev.classId !== c.classId && current && JSON.stringify(current) === JSON.stringify(defaultBackgroundBoost(prev.classId, bg))) {
    c = { ...c, ...setBoost(c, "background", defaultBackgroundBoost(c.classId, bg)) };
  }
  const keep = new Set(featBoostSlots(c).map((s) => s.key));
  for (const key of Object.keys(c.abilityBoosts ?? {})) {
    if (!key.startsWith("feat:") || keep.has(key)) continue;
    const had = Object.keys(c.abilityBoosts![key])[0] as AbilityKey | undefined;
    c = { ...c, ...setBoost(c, key, undefined), saveProficiencies: withResilientSave(c, key, had, undefined) };
  }
  return c;
}

/** Lo que falta por elegir: el reparto del trasfondo y el +1 de las dotes (menos los `skip`: ya sumados a mano). */
export function boostChoicesMissing(c: Character, skip: string[] = []): string[] {
  const bg = backgroundOf(c.background);
  const out: string[] = [];
  if (bg && !skip.includes("background") && !backgroundBoostValid(bg, c.abilityBoosts?.background)) out.push("el aumento de características del trasfondo");
  for (const slot of featBoostSlots(c)) if (!skip.includes(slot.key) && !featBoostChoice(c, slot)) out.push(`el +1 de ${slot.feat}`);
  return out;
}

// ——— Puntuaciones base ———

export type BaseMethod = "standard" | "pointbuy" | "free";
/** Coste de cada puntuación en la compra por puntos (27 puntos, de 8 a 15). */
export const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUDGET = 27;
export const pointsSpent = (base: Record<AbilityKey, number>) => ABILITIES.reduce((n, a) => n + (POINT_COST[base[a]] ?? 99), 0);
export const isStandardArray = (base: Record<AbilityKey, number>) =>
  ABILITIES.map((a) => base[a]).sort((x, y) => y - x).join() === STANDARD_ARRAY.join();
export const fitsPointBuy = (base: Record<AbilityKey, number>) => pointsSpent(base) <= POINT_BUDGET;

/**
 * Sube o baja una puntuación base según el método: en la matriz estándar se intercambia con la que tenía el valor
 * siguiente; en la compra por puntos, de 8 a 15 sin pasarse de 27 puntos; a mano, de 1 a 30. null si no se puede.
 */
export function stepBase(base: Record<AbilityKey, number>, a: AbilityKey, step: number, method: BaseMethod, boost = 0): Record<AbilityKey, number> | null {
  if (method === "standard") {
    const sorted = [...STANDARD_ARRAY].sort((x, y) => x - y);
    const target = sorted[sorted.indexOf(base[a]) + Math.sign(step)];
    if (target == null || !sorted.includes(base[a])) return null;
    const other = ABILITIES.find((b) => b !== a && base[b] === target);
    return { ...base, [a]: target, ...(other ? { [other]: base[a] } : {}) };
  }
  const next = { ...base, [a]: base[a] + step };
  if (method === "pointbuy") return next[a] >= 8 && next[a] <= 15 && fitsPointBuy(next) ? next : null;
  return next[a] >= 1 && next[a] + boost <= 30 ? next : null;
}

/** Las puntuaciones finales con una base nueva y los mismos aumentos. */
export const withBase = (c: WithBoosts, base: Record<AbilityKey, number>) =>
  Object.fromEntries(ABILITIES.map((a) => [a, Math.min(30, base[a] + boostTotal(c, a))])) as Record<AbilityKey, number>;
