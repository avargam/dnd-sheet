import { allFeats } from "../data/feats";
import { CLASS_OPTIONS, SPECIES_INFO, classOptionOf, speciesOptionOf } from "../data/origins";
import { SPELLS, SPELLS_BY_ID, SPELL_CLASSES } from "../data/spells";
import type { AbilityKey, Character, ClassId } from "../types/character";
import type { Spell } from "../types/spells";
import { abilityMod, proficiencyBonus } from "./calc";

/**
 * Conjuros que el personaje tiene por algo que no es su lista de clase: la especie y su linaje o legado, las dotes
 * (Iniciado en la magia, Tocado por las hadas…), el Estilo de combate del paladín o del explorador y el Embaucador
 * arcano. Unos vienen fijos; otros hay que elegirlos (se guardan en `spells.picks`). Todos quedan siempre preparados
 * (los trucos, siempre sabidos) y no cuentan para los topes de la clase.
 */

/** Una elección de conjuros: cuántos, de qué nivel y de qué listas, escuelas o etiqueta. */
export interface SpellPick {
  /** Clave en `spells.picks`. */
  key: string;
  label: string;
  count: number;
  level: number;
  /** Listas de clase de las que se elige (vacío: cualquiera). */
  lists?: ClassId[];
  schools?: string[];
  ritual?: boolean;
  /** Elección por defecto (el alto elfo empieza con Prestidigitación). */
  default?: string[];
}

export interface SpellGrant {
  /** Origen, tal como se muestra («Linaje drow», «Iniciado en la magia (Mago)»). */
  source: string;
  /** Conjuros fijos que ya tiene por su nivel. */
  fixed: string[];
  picks: SpellPick[];
  /** Usos sin espacio de los de nivel 1+: uno por descanso largo, o tantos como el PB. */
  free?: "one" | "pb";
  /** Característica fija (las subclases la dicen: WIS para el monje, INT para el guerrero psiónico). */
  ability?: AbilityKey;
  /** Los de nivel 1+ se lanzan gastando este número de puntos de enfoque (Artes sombrías del monje). */
  focus?: number;
}

/** Un conjuro concedido, con su origen y cómo se lanza. */
export interface GrantedSpell { id: string; source: string; free?: "one" | "pb"; ability?: AbilityKey; focus?: number }

const FEAT_LISTS: Record<string, ClassId> = { "Clérigo": "clerigo", "Druida": "druida", "Mago": "mago" };

function featGrant(c: Character, feat: string): SpellGrant | undefined {
  const key = `dote:${feat}`;
  const initiate = /^Iniciado en la magia(?: \((.+)\))?$/.exec(feat);
  if (initiate) {
    const list = FEAT_LISTS[initiate[1] ?? ""];
    const lists = list ? [list] : (["clerigo", "druida", "mago"] as ClassId[]);
    return { source: feat, fixed: [], free: "one", picks: [
      { key: `${key}:trucos`, label: "Dos trucos", count: 2, level: 0, lists },
      { key: `${key}:nivel1`, label: "Un conjuro de nivel 1", count: 1, level: 1, lists },
    ] };
  }
  switch (feat) {
    case "Tocado por las hadas":
      return { source: feat, fixed: ["paso-brumoso"], free: "one", picks: [
        { key: `${key}:nivel1`, label: "Un conjuro de nivel 1 de adivinación o encantamiento", count: 1, level: 1, schools: ["Adivinación", "Encantamiento"] },
      ] };
    case "Tocado por las sombras":
      return { source: feat, fixed: ["invisibilidad"], free: "one", picks: [
        { key: `${key}:nivel1`, label: "Un conjuro de nivel 1 de ilusión o nigromancia", count: 1, level: 1, schools: ["Ilusión", "Nigromancia"] },
      ] };
    case "Telépata": return { source: feat, fixed: ["detectar-pensamientos"], free: "one", picks: [] };
    case "Telequinético": return { source: feat, fixed: ["mano-mago"], picks: [] };
    case "Lanzador de rituales": {
      const n = proficiencyBonus(c.level);
      return { source: feat, fixed: [], picks: [
        { key: `${key}:rituales`, label: `${n} conjuros rituales de nivel 1 (uno más cuando sube tu PB)`, count: n, level: 1, ritual: true },
      ] };
    }
  }
  return undefined;
}

/** Todo lo que da conjuros al personaje, con lo fijo según su nivel y lo que hay que elegir. */
export function spellGrants(c: Character): SpellGrant[] {
  const grants: SpellGrant[] = [];
  const upTo = (spells: { id: string; level: number }[] = []) => spells.filter((s) => c.level >= s.level).map((s) => s.id);
  const species = SPECIES_INFO[c.species];
  if (species?.spells) grants.push({ source: c.species, fixed: upTo(species.spells), picks: [] });
  const option = speciesOptionOf(c.species, c.speciesOption);
  if (option?.spells || option?.cantripFrom) {
    grants.push({
      source: option.name, fixed: upTo(option.spells), free: option.freeUses === "pb" ? "pb" : "one",
      picks: option.cantripFrom ? [{ key: `especie:${option.name}:truco`, label: "Un truco de mago (tras cada descanso largo puedes cambiarlo)", count: 1, level: 0, lists: [option.cantripFrom], default: ["prestidigitacion"] }] : [],
    });
  }
  const classOption = classOptionOf(c.classId, c.classOption);
  if (classOption?.cantrips && c.level >= (CLASS_OPTIONS[c.classId]?.level ?? 1)) {
    const { count, list } = classOption.cantrips;
    grants.push({ source: classOption.name, fixed: [], picks: [{ key: `clase:${classOption.name}`, label: `${count === 2 ? "Dos trucos" : `${count} trucos`} de ${list === "clerigo" ? "clérigo" : "druida"}`, count, level: 0, lists: [list] }] });
  }
  if (c.classId === "picaro" && c.subclass === "Embaucador Arcano" && c.level >= 3) grants.push({ source: c.subclass, fixed: ["mano-mago"], picks: [] });
  // Subclases sin lanzamiento de conjuros que aun así dan alguno.
  if (c.classId === "monje" && c.level >= 3) {
    if (c.subclass === "Guerrero de la Sombra") grants.push({ source: c.subclass, fixed: ["ilusion-menor", "oscuridad"], picks: [], ability: "WIS", focus: 1 });
    if (c.subclass === "Guerrero de los Elementos") grants.push({ source: c.subclass, fixed: ["elementalismo"], picks: [], ability: "WIS" });
  }
  if (c.classId === "guerrero" && c.subclass === "Guerrero Psiónico" && c.level >= 18) grants.push({ source: c.subclass, fixed: ["telequinesis"], picks: [], free: "one", ability: "INT" });
  for (const f of allFeats(c)) {
    const g = featGrant(c, f);
    if (g) grants.push(g);
  }
  return grants;
}

/** Lo elegido para una elección: lo guardado o, si no hay nada, su valor por defecto. */
export const picked = (c: Character, p: SpellPick): string[] => (c.spells?.picks?.[p.key] ?? p.default ?? []).slice(0, p.count);

/** Conjuros de las elecciones y los fijos, con su origen (sin repetir). */
export function grantedSpells(c: Character): GrantedSpell[] {
  const out: GrantedSpell[] = [];
  for (const g of spellGrants(c)) {
    for (const id of [...g.fixed, ...g.picks.flatMap((p) => picked(c, p))]) {
      const seen = out.find((x) => x.id === id);
      // Repetido por otra vía: conserva la primera, pero suma la opción de lanzarlo con enfoque.
      if (seen) { if (g.focus && !seen.focus) seen.focus = g.focus; continue; }
      if (SPELLS_BY_ID[id]) out.push({ id, source: g.source, ...(g.free ? { free: g.free } : {}), ...(g.ability ? { ability: g.ability } : {}), ...(g.focus ? { focus: g.focus } : {}) });
    }
  }
  return out;
}

/** Conjuros entre los que se elige para una elección. */
export const pickOptions = (p: SpellPick): Spell[] =>
  SPELLS.filter((s) =>
    s.level === p.level
    && (!p.lists?.length || p.lists.some((l) => SPELL_CLASSES[s.id]?.includes(l)))
    && (!p.schools || p.schools.includes(s.school))
    && (!p.ritual || s.ritual),
  ).sort((a, b) => a.name.localeCompare(b.name));

/** Usos gratis (sin espacio) de los conjuros de nivel 1+ que dan la especie y las dotes: id → máximo por descanso largo. */
export function freeUses(c: Character): Record<string, number> {
  const out: Record<string, number> = {};
  for (const g of grantedSpells(c)) {
    if (g.free && (SPELLS_BY_ID[g.id]?.level ?? 0) > 0) out[g.id] = g.free === "pb" ? proficiencyBonus(c.level) : 1;
  }
  return out;
}

/** Característica con la que lanza los conjuros que no son de su clase: la elegida para la especie, o la mejor mental. */
export const originAbility = (c: Character): AbilityKey =>
  c.originAbility ?? (["INT", "WIS", "CHA"] as AbilityKey[]).reduce((a, b) => (abilityMod(c.abilities[b]) > abilityMod(c.abilities[a]) ? b : a));

/** Lo que falta elegir en el origen y la clase (para no crear el personaje a medias). */
export function originChoicesMissing(c: Character): string[] {
  const missing: string[] = [];
  const species = SPECIES_INFO[c.species];
  if (species?.options && !speciesOptionOf(c.species, c.speciesOption)) missing.push(species.options.label);
  if (species?.options?.ability && !c.originAbility) missing.push(`la característica de tu ${species.options.label.toLowerCase()}`);
  const co = CLASS_OPTIONS[c.classId];
  if (co && c.level >= co.level && !classOptionOf(c.classId, c.classOption)) missing.push(co.label);
  for (const g of spellGrants(c)) {
    for (const p of g.picks) if (picked(c, p).filter((id) => SPELLS_BY_ID[id]).length < p.count) missing.push(`${p.label.charAt(0).toLowerCase()}${p.label.slice(1)} (${g.source})`);
  }
  return missing;
}
