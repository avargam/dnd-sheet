import { SUBCLASSES, SUBCLASS_LEVEL, classOptionOf } from "../data/origins";
import { SPELLS_BY_ID, spellsForClass } from "../data/spells";
import { LAND_LABEL, LAND_SPELLS, SUBCLASS_SPELLS, type SubclassSpells } from "../data/subclassSpells";
import type { AbilityKey, Character, ClassId } from "../types/character";
import type { CastingTime, Spell, SpellDice } from "../types/spells";
import { abilityMod, fmt, spellAttack, spellSaveDC } from "./calc";
import { casting, pactMagic } from "./resources";
import { grantedSpells, originAbility } from "./grants";

/** Característica de lanzamiento de la clase (o de la subclase: Caballero y Embaucador arcanos). */
export const spellAbility = (c: Character): AbilityKey | undefined => casting(c)?.ability;
/**
 * La de la clase o, si no lanza conjuros por su clase pero los tiene por otra vía, la que fija su subclase
 * (WIS para los monjes de la Sombra y de los Elementos) o la de su origen.
 */
export function castingAbility(c: Character): AbilityKey | undefined {
  const granted = grantedSpells(c);
  return spellAbility(c) ?? granted.find((g) => g.ability)?.ability ?? (granted.length ? originAbility(c) : undefined);
}

/** La de un conjuro concreto: la que fija quien lo concede o, si no, la general del personaje. */
export const abilityFor = (c: Character, spell: Spell): AbilityKey | undefined =>
  grantedSpells(c).find((g) => g.id === spell.id)?.ability ?? castingAbility(c);

/** Multiplicador de trucos: ×1, ×2 a nivel 5, ×3 a 11, ×4 a 17. */
export const cantripTier = (level: number) => 1 + Number(level >= 5) + Number(level >= 11) + Number(level >= 17);

const parse = (d: string) => {
  const m = /^(\d+)d(\d+)$/.exec(d);
  if (!m) throw new Error(`Dados no válidos: ${d}`);
  return { n: +m[1], faces: +m[2] };
};

/** Dados de un conjuro lanzado con un slot de nivel `slot` (para trucos, `slot` se ignora y escala con el nivel). */
export function diceAt(c: Character, spell: Spell, sd: SpellDice, slot: number): string {
  let { n, faces } = parse(sd.dice);
  if (spell.level === 0 && sd.cantripScales) n *= cantripTier(c.level);
  if (sd.perSlot && slot > spell.level) n += parse(sd.perSlot).n * (slot - spell.level);
  const ability = abilityFor(c, spell);
  const bonus = (sd.flat ?? 0) + (sd.perSlotFlat ?? 0) * Math.max(0, slot - spell.level) + (sd.addMod && ability ? abilityMod(c.abilities[ability]) : 0);
  return `${n}d${faces}${bonus ? fmt(bonus).replace("−", "-") : ""}`;
}

/** Número de dardos/rayos con un slot de nivel `slot`. */
export function countAt(c: Character, spell: Spell, slot: number): number {
  const k = spell.count;
  if (!k) return 1;
  if (spell.level === 0 && k.cantripScales) return k.base * cantripTier(c.level);
  return k.base + (k.perSlot ?? 0) * Math.max(0, slot - spell.level);
}

/** Texto de daño: "8d6 fuego", "3 × 1d4+1 fuerza", "2d10 contundente + 4d6 frío". */
export function damageText(c: Character, spell: Spell, slot: number): string | undefined {
  if (!spell.damage) return undefined;
  const count = countAt(c, spell, slot);
  const dice = diceAt(c, spell, spell.damage, slot);
  const extra = spell.damage.extra ? ` + ${diceAt(c, spell, spell.damage.extra, slot)} ${spell.damage.extra.type}` : "";
  return `${count > 1 ? `${count} × ` : ""}${dice} ${spell.damage.type}${extra}`;
}

export const healText = (c: Character, spell: Spell, slot: number) =>
  (spell.heal ? `${diceAt(c, spell, spell.heal, slot)} ${spell.heal.temp ? "HP temporales" : "HP"}` : undefined);

/** "DEX DC 15" o "ATK +7" según el conjuro. */
export function rollText(c: Character, spell: Spell): string | undefined {
  const a = abilityFor(c, spell);
  if (!a) return undefined;
  if (spell.save) return `${spell.save} DC ${spellSaveDC(c, a)}`;
  if (spell.attack) return `ATK ${fmt(spellAttack(c, a))}`;
  return undefined;
}

const DAMAGE_EN: Record<string, string> = {
  ácido: "Acid", contundente: "Bludgeoning", frío: "Cold", fuego: "Fire", fuerza: "Force", relámpago: "Lightning",
  necrótico: "Necrotic", perforante: "Piercing", veneno: "Poison", psíquico: "Psychic", radiante: "Radiant",
  cortante: "Slashing", trueno: "Thunder",
};
/** El daño o la curación de damageText/healText con los términos del original en inglés («2d6 Fire», «1d4 Temporary HP»). */
export const effectEn = (text: string) =>
  text.replace("HP temporales", "Temporary HP").replace(/\p{L}+/gu, (w) => DAMAGE_EN[w] ?? w);

export const TIME_LABEL: Record<CastingTime, string> = { action: "1 acción", bonus: "Acción adicional", reaction: "Reacción", minute: "1 minuto o más" };

/** Slots con los que se puede lanzar: los de nivel igual o superior, o la magia de pacto del brujo. */
export function castOptions(c: Character, spell: Spell): { key: string; level: number; current: number; max: number }[] {
  if (spell.level === 0) return [];
  // Los de la especie o una dote se pueden lanzar sin slot (una vez, o tantas como el PB, por descanso largo).
  const free = c.resources[`libre:${spell.id}`];
  const freeOption = free ? [{ key: `libre:${spell.id}`, level: spell.level, ...free }] : [];
  // Artes sombrías: Oscuridad se lanza con 1 punto de enfoque.
  const focus = c.resources.enfoque;
  if (focus && grantedSpells(c).some((g) => g.id === spell.id && g.focus)) freeOption.push({ key: "enfoque", level: spell.level, ...focus });
  if (c.classId === "brujo") {
    const pact = c.resources.pacto;
    const level = pactMagic(c).level;
    return [...freeOption, ...(pact && spell.level <= level ? [{ key: "pacto", level, ...pact }] : [])];
  }
  return [...freeOption, ...Object.entries(c.resources)
    .filter(([k]) => k.startsWith("slot"))
    .map(([key, r]) => ({ key, level: +key.slice(4), ...r }))
    .filter((o) => o.level >= spell.level)];
}

/**
 * Lanzar: gasta el slot (si no es truco), marca la parte del turno y, si requiere concentración,
 * pasa a ser el conjuro en el que te concentras. La app no resuelve el efecto ni tira dados.
 * Si se lanza como ritual (solo conjuros con la etiqueta), no gasta slot ni marca el turno.
 */
export function castSpell(c: Character, spell: Spell, slotKey?: string, opts: { ritual?: boolean } = {}): Character {
  // Como ritual: tarda 10 minutos más y no gasta slot ni parte del turno.
  if (opts.ritual && spell.ritual) return { ...c, concentration: spell.concentration ? spell.id : c.concentration };
  let resources = c.resources;
  if (spell.level > 0) {
    const r = slotKey ? c.resources[slotKey] : undefined;
    if (!r || r.current <= 0) return c;
    resources = { ...c.resources, [slotKey!]: { ...r, current: r.current - 1 } };
  }
  const turn = spell.time === "minute" ? c.turn : { ...c.turn, [spell.time]: true };
  return { ...c, resources, turn, concentration: spell.concentration ? spell.id : c.concentration };
}

// ——— Preparación (reglas 2024) ———

const L = (...n: number[]) => n;
/** Conjuros preparados de nivel 1+ por nivel de personaje (1–20), de las tablas de clase del Manual del Jugador 2024. */
export const PREPARED_MAX: Partial<Record<ClassId, number[]>> = {
  mago: L(4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25),
  clerigo: L(4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22),
  druida: L(4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22),
  bardo: L(4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22),
  hechicero: L(2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22),
  brujo: L(2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15),
  paladin: L(2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15),
  explorador: L(2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15),
};
/** Trucos que conoce cada clase: [nivel 1, nivel 4, nivel 10]. */
const CANTRIPS: Partial<Record<ClassId, [number, number, number]>> = {
  bardo: [2, 3, 4], clerigo: [3, 4, 5], druida: [2, 3, 4], hechicero: [4, 5, 6], brujo: [2, 3, 4], mago: [3, 4, 5],
};
/** Caballero y Embaucador arcanos: preparados de nivel 1+ desde el nivel 3 (índice 0 = nivel 3). */
const THIRD_PREPARED = L(3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13);
const isThird = (c: Character) => casting(c)?.kind === "third";
export const preparedMax = (c: Character) =>
  isThird(c) ? THIRD_PREPARED[Math.min(20, c.level) - 3] : PREPARED_MAX[c.classId]?.[Math.min(20, Math.max(1, c.level)) - 1] ?? 0;
/** Trucos de la clase (sin contar los de la especie o las dotes). El Taumaturgo y el Mago de la Orden primigenia suman uno. */
export const cantripsMax = (c: Character) => {
  // Caballero y Embaucador arcanos: 2, y 3 desde nivel 10 (al Embaucador se le suma aparte Mano de mago).
  if (isThird(c)) return c.level >= 10 ? 3 : 2;
  const t = CANTRIPS[c.classId];
  if (!t) return 0;
  return t[c.level >= 10 ? 2 : c.level >= 4 ? 1 : 0] + (classOptionOf(c.classId, c.classOption)?.extraCantrips ?? 0);
};

/** Cuándo se puede cambiar la lista (la app no lo impide: solo lo recuerda). */
export const PREP_RULE: Partial<Record<ClassId, string>> = {
  mago: "Cambias tu lista al terminar un descanso largo, eligiendo de tu libro de conjuros.",
  clerigo: "Cambias tu lista al terminar un descanso largo, de entre toda la lista de clérigo.",
  druida: "Cambias tu lista al terminar un descanso largo, de entre toda la lista de druida.",
  paladin: "Al terminar un descanso largo puedes cambiar uno de tus conjuros preparados.",
  explorador: "Al terminar un descanso largo puedes cambiar uno de tus conjuros preparados.",
  bardo: "Al subir de nivel puedes cambiar uno de tus conjuros preparados.",
  hechicero: "Al subir de nivel puedes cambiar uno de tus conjuros preparados.",
  brujo: "Al subir de nivel puedes cambiar uno de tus conjuros preparados.",
  guerrero: "Al subir de nivel puedes cambiar uno de tus conjuros preparados por otro de la lista del mago.",
  picaro: "Al subir de nivel puedes cambiar uno de tus conjuros preparados por otro de la lista del mago.",
};

/** Conjuros que la clase da siempre preparados (no cuentan para el tope), con el nivel desde el que se tienen. */
const CLASS_ALWAYS: Partial<Record<ClassId, { id: string; level: number; source: string }[]>> = {
  paladin: [{ id: "castigo-divino", level: 2, source: "Castigo del paladín" }, { id: "encontrar-montura", level: 5, source: "Montura fiel" }],
  explorador: [{ id: "marca-cazador", level: 1, source: "Enemigo predilecto" }],
  druida: [{ id: "hablar-con-los-animales", level: 1, source: "Druídico" }],
  bardo: [{ id: "palabra-de-poder-curar", level: 20, source: "Palabras de creación" }, { id: "palabra-de-poder-matar", level: 20, source: "Palabras de creación" }],
};

/** Lista de conjuros de la subclase del personaje (la del Círculo de la Tierra, según la tierra elegida) y su origen. */
function subclassList(c: Character): { list: SubclassSpells; source: string } | undefined {
  if (c.level < SUBCLASS_LEVEL || !SUBCLASSES[c.classId].includes(c.subclass)) return undefined;
  if (c.subclass === "Círculo de la Tierra") {
    const land = c.spells.land;
    return land ? { list: LAND_SPELLS[land], source: LAND_LABEL[land] } : undefined;
  }
  const list = SUBCLASS_SPELLS[c.subclass];
  return list && { list, source: c.subclass };
}

const upTo = (byLevel: Record<number, string[]> | undefined, level: number) =>
  Object.entries(byLevel ?? {}).filter(([l]) => +l <= level).flatMap(([, ids]) => ids);

/**
 * Siempre preparados: los de la clase, los de la subclase (automáticos según el nivel), los de la especie, las dotes
 * y la opción de clase (lib/grants.ts) y los que el jugador marca (otras fuentes), con su origen.
 */
export function alwaysPrepared(c: Character): { id: string; source: string }[] {
  const fromClass = (CLASS_ALWAYS[c.classId] ?? []).filter((x) => c.level >= x.level).map(({ id, source }) => ({ id, source }));
  const sub = subclassList(c);
  if (sub) {
    for (const id of upTo(sub.list.levels, c.level)) {
      if (!fromClass.some((x) => x.id === id)) fromClass.push({ id, source: sub.source });
    }
  }
  for (const g of grantedSpells(c)) if (!fromClass.some((x) => x.id === g.id)) fromClass.push({ id: g.id, source: g.source });
  const marked = (c.spells.always ?? []).filter((id) => !fromClass.some((x) => x.id === id)).map((id) => ({ id, source: "Marcado por ti" }));
  return [...fromClass, ...marked];
}
const isAlways = (c: Character, id: string) => alwaysPrepared(c).some((x) => x.id === id);

/** Un conjuro de la lista del personaje: los conocidos, los siempre preparados y los propios. */
export const lookupSpell = (c: Character, id: string): Spell | undefined => c.customSpells?.find((s) => s.id === id) ?? SPELLS_BY_ID[id];

/** Conocidos más los siempre preparados, sin repetir. */
export const knownSpells = (c: Character) =>
  [...new Set([...c.spells.known, ...alwaysPrepared(c).map((x) => x.id)])].map((id) => lookupSpell(c, id)).filter((s): s is Spell => !!s);

export const isPrepared = (c: Character, spell: Spell) => spell.level === 0 || c.spells.prepared.includes(spell.id) || isAlways(c, spell.id);

/** Preparados de nivel 1+ que cuentan para el tope (los siempre preparados no cuentan). */
export const preparedCount = (c: Character) => c.spells.prepared.filter((id) => !isAlways(c, id) && (lookupSpell(c, id)?.level ?? 0) > 0).length;

/**
 * De dónde se preparan los conjuros: el mago, de su libro (los conocidos); el resto, de toda la lista de su clase
 * hasta el nivel de slot más alto que tiene. Los conjuros propios conocidos también cuentan.
 */
export function preparableSpells(c: Character, maxLevel: number): Spell[] {
  const list = casting(c)?.list;
  const fromList = c.classId === "mago" || !list ? [] : spellsForClass(list).filter((s) => s.level >= 1 && s.level <= maxLevel);
  const fromKnown = c.spells.known.map((id) => lookupSpell(c, id)).filter((s): s is Spell => !!s && s.level >= 1);
  const always = alwaysPrepared(c).map((x) => lookupSpell(c, x.id)).filter((s): s is Spell => !!s);
  const byId = new Map([...fromList, ...fromKnown, ...always].map((s) => [s.id, s]));
  return [...byId.values()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/**
 * Prepara o deja de preparar un conjuro de nivel 1+. Al preparar uno de la lista de clase que aún no conocía
 * (todas las clases salvo el mago), pasa también a conocidos. No prepara más allá del tope de la clase.
 */
export function togglePrepared(c: Character, id: string): Character {
  if (c.spells.prepared.includes(id)) return { ...c, spells: { ...c.spells, prepared: c.spells.prepared.filter((x) => x !== id) } };
  const max = preparedMax(c);
  if (max && !isAlways(c, id) && preparedCount(c) >= max) return c;
  const known = c.spells.known.includes(id) ? c.spells.known : [...c.spells.known, id];
  return { ...c, spells: { ...c.spells, known, prepared: [...c.spells.prepared, id] } };
}

/**
 * Añade o quita un conjuro de clase de los conocidos (editor de personaje). Quitarlo también lo quita de preparados; lo demás
 * (lo elegido para la especie y las dotes, la tierra…) se conserva.
 */
export function toggleKnown(c: Character, id: string): Character["spells"] {
  const known = c.spells.known.includes(id) ? c.spells.known.filter((x) => x !== id) : [...c.spells.known, id];
  return { ...c.spells, known, prepared: c.spells.prepared.filter((x) => known.includes(x)) };
}

/** Marca o desmarca un conjuro como siempre preparado (por la subclase, una dote…). */
export function toggleAlways(c: Character, id: string): Character {
  const always = c.spells.always ?? [];
  const next = always.includes(id) ? always.filter((x) => x !== id) : [...always, id];
  const known = c.spells.known.includes(id) ? c.spells.known : [...c.spells.known, id];
  return { ...c, spells: { ...c.spells, known, prepared: c.spells.prepared.filter((x) => x !== id), always: next } };
}

/** Ordinal corto de nivel: 1.º, 2.º… */
export const ord = (n: number) => `${n}.º`;
