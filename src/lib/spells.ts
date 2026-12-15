import { SPELLS_BY_ID } from "../data/spells";
import type { AbilityKey, Character } from "../types/character";
import type { CastingTime, Spell, SpellDice } from "../types/spells";
import { abilityMod, fmt, spellAttack, spellSaveDC } from "./calc";
import { SPELL_ABILITY, pactMagic } from "./resources";

export const spellAbility = (c: Character): AbilityKey | undefined => SPELL_ABILITY[c.classId];

/** Multiplicador de trucos: ×1, ×2 a nivel 5, ×3 a 11, ×4 a 17. */
export const cantripTier = (level: number) => 1 + Number(level >= 5) + Number(level >= 11) + Number(level >= 17);

const parse = (d: string) => {
  const m = /^(\d+)d(\d+)$/.exec(d);
  if (!m) throw new Error(`Dados no válidos: ${d}`);
  return { n: +m[1], faces: +m[2] };
};

/** Dados de un conjuro lanzado con un espacio de nivel `slot` (para trucos, `slot` se ignora y escala con el nivel). */
export function diceAt(c: Character, spell: Spell, sd: SpellDice, slot: number): string {
  let { n, faces } = parse(sd.dice);
  if (spell.level === 0 && sd.cantripScales) n *= cantripTier(c.level);
  if (sd.perSlot && slot > spell.level) n += parse(sd.perSlot).n * (slot - spell.level);
  const ability = spellAbility(c);
  const bonus = (sd.flat ?? 0) + (sd.addMod && ability ? abilityMod(c.abilities[ability]) : 0);
  return `${n}d${faces}${bonus ? fmt(bonus).replace("−", "-") : ""}`;
}

/** Número de dardos/rayos con un espacio de nivel `slot`. */
export function countAt(c: Character, spell: Spell, slot: number): number {
  const k = spell.count;
  if (!k) return 1;
  if (spell.level === 0 && k.cantripScales) return k.base * cantripTier(c.level);
  return k.base + (k.perSlot ?? 0) * Math.max(0, slot - spell.level);
}

/** Texto de daño: "8d6 fuego", "3 × 1d4+1 fuerza". */
export function damageText(c: Character, spell: Spell, slot: number): string | undefined {
  if (!spell.damage) return undefined;
  const count = countAt(c, spell, slot);
  const dice = diceAt(c, spell, spell.damage, slot);
  return `${count > 1 ? `${count} × ` : ""}${dice} ${spell.damage.type}`;
}

export const healText = (c: Character, spell: Spell, slot: number) => (spell.heal ? `${diceAt(c, spell, spell.heal, slot)} PG` : undefined);

/** "DES CD 15" o "ATQ +7" según el conjuro. */
export function rollText(c: Character, spell: Spell): string | undefined {
  const a = spellAbility(c);
  if (!a) return undefined;
  if (spell.save) return `${spell.save} CD ${spellSaveDC(c, a)}`;
  if (spell.attack) return `ATQ ${fmt(spellAttack(c, a))}`;
  return undefined;
}

export const TIME_LABEL: Record<CastingTime, string> = { action: "1 acción", bonus: "Acción adicional", reaction: "Reacción", minute: "1 minuto o más" };

/** Espacios con los que se puede lanzar: los de nivel igual o superior, o la magia de pacto del brujo. */
export function castOptions(c: Character, spell: Spell): { key: string; level: number; current: number; max: number }[] {
  if (spell.level === 0) return [];
  if (c.classId === "brujo") {
    const pact = c.resources.pacto;
    const level = pactMagic(c).level;
    return pact && spell.level <= level ? [{ key: "pacto", level, ...pact }] : [];
  }
  return Object.entries(c.resources)
    .filter(([k]) => k.startsWith("slot"))
    .map(([key, r]) => ({ key, level: +key.slice(4), ...r }))
    .filter((o) => o.level >= spell.level);
}

/**
 * Lanzar: gasta el espacio (si no es truco), marca la parte del turno y, si requiere concentración,
 * pasa a ser el conjuro en el que te concentras. La app no resuelve el efecto ni tira dados.
 * Si se lanza como ritual (solo conjuros con la etiqueta), no gasta espacio ni marca el turno.
 */
export function castSpell(c: Character, spell: Spell, slotKey?: string, opts: { ritual?: boolean } = {}): Character {
  // Como ritual: tarda 10 minutos más y no gasta espacio ni parte del turno.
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

export const knownSpells = (c: Character) => c.spells.known.map((id) => SPELLS_BY_ID[id]).filter(Boolean);

export const isPrepared = (c: Character, spell: Spell) => spell.level === 0 || c.spells.prepared.includes(spell.id);

/** Prepara o deja de preparar un conjuro de nivel 1+. */
export const togglePrepared = (c: Character, id: string): Character => ({
  ...c,
  spells: {
    ...c.spells,
    prepared: c.spells.prepared.includes(id) ? c.spells.prepared.filter((x) => x !== id) : [...c.spells.prepared, id],
  },
});

/** Ordinal corto de nivel: 1.º, 2.º… */
export const ord = (n: number) => `${n}.º`;
