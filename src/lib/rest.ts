import type { Character } from "../types/character";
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

/** Descanso corto: recupera recursos de descanso corto. Los HP se recuperan gastando dados de golpe (spendHitDie). */
export const shortRest = (c: Character): Character => ({ ...c, resources: restoredResources(c, "short"), turn: FRESH_TURN });

/** Descanso largo: HP al máximo, sin HP temporales, todos los recursos y salvaciones contra muerte reiniciadas. */
export const longRest = (c: Character): Character => ({
  ...c,
  hp: { ...c.hp, current: c.hp.max, temp: 0 },
  resources: restoredResources(c, "long"),
  deathSaves: { successes: 0, failures: 0 },
  turn: FRESH_TURN,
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
  return changes;
}
