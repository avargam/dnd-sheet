import { CLASS_OPTIONS, SUBCLASS_LEVEL } from "../data/origins";
import { FEATS, SKILL_FEATS, allFeats, featOf, type Feat } from "../data/feats";
export { SKILL_FEATS };
import { SPELLS_BY_ID, spellsForClass } from "../data/spells";
import { attacksPerAction } from "../data/rules";
import { ABILITIES, SKILL_NAMES, type AbilityKey, type Character, type ClassId, type LevelSnapshot, type SkillName } from "../types/character";
import type { ClassFeature } from "../types/features";
import type { Spell } from "../types/spells";
import { abilityMod, fmt, proficiencyBonus, spellAttack, spellSaveDC } from "./calc";
import { applyEdit, canCast, maxSpellLevel } from "./character";
import { originChoicesMissing } from "./grants";
import { skillSlots } from "./skillSources";
import { HIT_DIE, bardicDie, casting, martialArtsDie, rageDamage, resourceLabel, sneakAttackDice, syncResources } from "./resources";
import { alwaysPrepared, cantripTier, cantripsMax, castingAbility, lookupSpell, preparableSpells, preparedCount, preparedMax } from "./spells";

/**
 * Subir de nivel: un asistente que compara el personaje con el del nivel siguiente. Lo que cambia solo (bono de
 * competencia, slots, topes, recursos, rasgos) se muestra; lo que el jugador elige (HP, subclase, mejora o dote,
 * trucos, libro, pericia, conjuros de origen) se marca sobre un borrador y bloquea la subida hasta completarlo.
 */

// ——— Tablas de nivel (Manual del Jugador 2024) ———

const ASI_DEFAULT = [4, 8, 12, 16];
/** Niveles de Mejora de característica (el guerrero y el pícaro tienen de más). */
export const ASI_LEVELS: Partial<Record<ClassId, number[]>> = { guerrero: [4, 6, 8, 12, 14, 16], picaro: [4, 8, 10, 12, 16] };
/** Don épico: una dote épica u otra para la que cumplas los requisitos. */
export const EPIC_LEVEL = 19;
/** Pericia: habilidades nuevas por nivel. */
export const EXPERTISE: Partial<Record<ClassId, Record<number, number>>> = {
  bardo: { 2: 2, 9: 2 }, picaro: { 1: 2, 6: 2 }, explorador: { 2: 1, 9: 2 },
};
/** Pericias que da la clase hasta el nivel del personaje (pícaro 1: dos; bardo 2: dos…). */
export const classExpertise = (c: Pick<Character, "classId" | "level">) =>
  Object.entries(EXPERTISE[c.classId] ?? {}).reduce((n, [l, k]) => (c.level >= +l ? n + k : n), 0);
/** Tipos de arma con maestría por nivel (no se guardan en la app: solo se avisa). */
const MASTERIES: Partial<Record<ClassId, [number, number][]>> = {
  barbaro: [[1, 2], [4, 3], [10, 4]], guerrero: [[1, 3], [4, 4], [10, 5], [16, 6]],
  paladin: [[1, 2]], explorador: [[1, 2]], picaro: [[1, 2]],
};
const byLevel = (table: [number, number][], level: number) => table.reduce((n, [l, v]) => (level >= l ? v : n), 0);
/** Con Estilo de combate se pueden elegir sus dotes en lugar de una mejora. */
const FIGHTING_STYLE: ClassId[] = ["guerrero", "paladin", "explorador"];

export type Improvement = "asi" | "epic";
export const improvementAt = (classId: ClassId, level: number): Improvement | undefined =>
  level === EPIC_LEVEL ? "epic" : (ASI_LEVELS[classId] ?? ASI_DEFAULT).includes(level) ? "asi" : undefined;

// ——— Estado del asistente ———

export type HpChoice = { mode: "avg" } | { mode: "roll"; roll: number | null };
export interface ImprovementChoice {
  /** +2 a una, +1 a dos u otra dote. */
  mode: "two" | "split" | "feat";
  abilities: AbilityKey[];
  feat?: string;
  /** El +1 que da la dote, si tiene. */
  featAbility?: AbilityKey;
}
export interface LevelUpState {
  /** El personaje al nivel nuevo, con lo elegido que se guarda tal cual (subclase, trucos, libro, pericia…). */
  draft: Character;
  hp: HpChoice | null;
  improvement: ImprovementChoice | null;
}

export const startLevelUp = (c: Character): LevelUpState => ({ draft: { ...c, level: c.level + 1 }, hp: null, improvement: null });

// ——— Mejora de característica y dotes ———

const ABILITY_RE = /\*\*\+1\*\* a ([^(]+?) \(máximo (\d+)\)/;
/**
 * El +1 de una dote: entre qué características y hasta qué máximo («+1 a INT, WIS o CHA (máximo 20)»).
 * «una característica» es cualquiera; «cuya salvación no tengas» (Resiliente) descarta las salvaciones de `c`.
 */
export function featAbilityBoost(feat: string, c?: Character): { options: AbilityKey[]; max: number } | undefined {
  const m = ABILITY_RE.exec(featOf(feat)?.text ?? "");
  if (!m) return undefined;
  const any = /^una característica/.exec(m[1]);
  const options = any ? ABILITIES : m[1].split(/,\s*|\s+o\s+/).map((x) => x.trim()).filter((a): a is AbilityKey => ABILITIES.includes(a as AbilityKey));
  const unsaved = /cuya salvación no tengas/.test(m[1]);
  return { options: unsaved && c ? options.filter((a) => !c.saveProficiencies.includes(a)) : options, max: +m[2] };
}

const ARMOR_PREREQ: Record<string, string> = { ligera: "Ligeras", media: "Medias", pesada: "Pesadas", escudos: "Escudos" };
/** Cumple el requisito de la dote (características 13+, entrenamiento con armadura, lanzamiento de conjuros). */
export function meetsPrereq(c: Character, prereq?: string): boolean {
  if (!prereq) return true;
  const abilities = /^([A-Z]{3}(?:(?:,| o) [A-Z]{3})*) (\d+)\+$/.exec(prereq);
  if (abilities) return abilities[1].split(/,\s*|\s+o\s+/).some((a) => (c.abilities[a as AbilityKey] ?? 0) >= +abilities[2]);
  const armor = /^Entrenamiento con (?:armadura )?(ligera|media|pesada|escudos)$/.exec(prereq);
  if (armor) return c.proficiencies.armor.includes(ARMOR_PREREQ[armor[1]]);
  if (prereq.startsWith("Lanzamiento de conjuros")) return canCast(c) || c.classId === "brujo";
  return true;
}

const INITIATE = "Iniciado en la magia";
const INITIATE_LISTS = ["Clérigo", "Druida", "Mago"];

/** Dotes que se pueden tomar en esta mejora: generales y de origen (y de estilo con Estilo de combate); en el 19, también las épicas. */
export function improvementFeats(c: Character, kind: Improvement): (Feat & { available: boolean })[] {
  return FEATS.filter((f) => f.name !== "Mejora de característica"
    && (f.category === "general" || f.category === "origen" || (f.category === "estilo" && FIGHTING_STYLE.includes(c.classId)) || (f.category === "epica" && kind === "epic")))
    // Iniciado en la magia se repite con otra lista: una opción por lista, cada una con sus propios conjuros.
    .flatMap((f) => (f.name === INITIATE ? INITIATE_LISTS.map((l) => ({ ...f, name: `${INITIATE} (${l})` })) : [f]))
    .map((f) => ({ ...f, available: meetsPrereq(c, f.prereq) && (f.name.startsWith(INITIATE) ? !allFeats(c).includes(f.name) : f.repeatable || !allFeats(c).includes(f.name)) }));
}

/** Aplica la mejora o la dote a las características y las dotes. */
function withImprovement(c: Character, imp: ImprovementChoice | null, kind: Improvement | undefined): Character {
  if (!imp || !kind) return c;
  const abilities = { ...c.abilities };
  const cap = kind === "epic" && imp.mode === "feat" ? featAbilityBoost(imp.feat ?? "")?.max ?? 30 : 20;
  if (imp.mode === "two" && imp.abilities[0]) abilities[imp.abilities[0]] = Math.min(20, abilities[imp.abilities[0]] + 2);
  if (imp.mode === "split") for (const a of imp.abilities.slice(0, 2)) abilities[a] = Math.min(20, abilities[a] + 1);
  if (imp.mode === "feat" && imp.feat && imp.featAbility) abilities[imp.featAbility] = Math.min(cap, abilities[imp.featAbility] + 1);
  // Resiliente: también da competencia en la salvación de la característica elegida.
  const saves = imp.mode === "feat" && imp.feat === "Resiliente" && imp.featAbility && !c.saveProficiencies.includes(imp.featAbility)
    ? [...c.saveProficiencies, imp.featAbility] : c.saveProficiencies;
  return { ...c, abilities, saveProficiencies: saves, feats: imp.mode === "feat" && imp.feat ? [...c.feats, imp.feat] : c.feats };
}

// ——— Puntos de golpe ———

export const hitDie = (c: Character) => HIT_DIE[c.classId];
export const hpAverage = (c: Character) => hitDie(c) / 2 + 1;
/** HP extra por nivel: Dureza enana (+1) y la dote Duro (+2). */
const hpPerLevel = (c: Character) => (c.species === "Enano" ? 1 : 0) + (allFeats(c).includes("Duro") ? 2 : 0);
/** Lo que se suma al dado: CON (del nivel nuevo) más los extras por nivel. */
export const hpBonus = (c: Character) => abilityMod(c.abilities.CON) + hpPerLevel(c);

/**
 * HP máximos que se ganan: el dado (promedio o tu tirada) más CON y extras, mínimo 1. Si la CON sube o se toma Duro,
 * también suman los niveles anteriores. null mientras falte elegir o la tirada no sea válida.
 */
export function hpGain(before: Character, after: Character, choice: HpChoice | null): number | null {
  if (!choice) return null;
  const die = hitDie(after);
  const roll = choice.mode === "avg" ? hpAverage(after) : choice.roll;
  if (roll == null || !Number.isInteger(roll) || roll < 1 || roll > die) return null;
  const retro = before.level * (abilityMod(after.abilities.CON) - abilityMod(before.abilities.CON) + hpPerLevel(after) - hpPerLevel(before));
  return Math.max(1, roll + hpBonus(after)) + retro;
}

// ——— El personaje resultante ———

/** El borrador con la mejora aplicada y los HP máximos nuevos (si ya se eligieron). */
/** Rasgos de nivel 20 que suben características: +4, hasta 25. */
export const CAPSTONE: Partial<Record<ClassId, { feature: string; abilities: AbilityKey[]; max: number }>> = {
  barbaro: { feature: "Campeón primigenio", abilities: ["STR", "CON"], max: 25 },
  monje: { feature: "Cuerpo y mente", abilities: ["DEX", "WIS"], max: 25 },
};
function withCapstone(before: Character, c: Character): Character {
  const cap = CAPSTONE[c.classId];
  if (!cap || c.level !== 20 || before.level >= 20) return c;
  const abilities = { ...c.abilities };
  for (const a of cap.abilities) abilities[a] = Math.max(abilities[a], Math.min(cap.max, abilities[a] + 4));
  return { ...c, abilities };
}

export function compose(before: Character, s: LevelUpState): Character {
  const after = withCapstone(before, withImprovement(s.draft, s.improvement, improvementAt(s.draft.classId, s.draft.level)));
  const gain = hpGain(before, after, s.hp);
  return gain == null ? after : { ...after, hp: { ...after.hp, max: before.hp.max + gain } };
}

const classCantrips = (c: Character) => c.spells.known.filter((id) => lookupSpell(c, id)?.level === 0).length;
const bookSpells = (c: Character) => c.spells.known.filter((id) => (lookupSpell(c, id)?.level ?? 0) >= 1);
/** Conjuros de nivel 1+ que se añadieron al libro en esta subida (sin trucos). */
export const newBookSpells = (before: Character, after: Character) => bookSpells(after).filter((id) => !before.spells.known.includes(id));
const proficientCount = (c: Character) => c.skills.filter((s) => s.proficient).length;
/** Lo que pide en habilidades la dote elegida en esta subida, si pide algo. */
export const skillFeatOf = (s: LevelUpState) =>
  (s.improvement?.mode === "feat" && improvementAt(s.draft.classId, s.draft.level) ? SKILL_FEATS[s.improvement.feat ?? ""] : undefined);
const expertiseCount = (c: Character) => c.skills.filter((s) => s.expertise).length;

// ——— Decisiones ———

export type DecisionId = "hp" | "subclase" | "opcionClase" | "mejora" | "origen" | "trucos" | "libro" | "habilidades" | "pericia" | "preparar";
export interface Decision {
  id: DecisionId;
  label: string;
  required: boolean;
  done: boolean;
  /** Cuántos hay que elegir (trucos, libro, pericia, preparados). */
  count?: number;
}

/** Lo que hay que elegir al subir, en orden, con si ya está hecho. */
export function decisions(before: Character, s: LevelUpState): Decision[] {
  const after = compose(before, s);
  const level = after.level;
  const out: Decision[] = [{ id: "hp", label: "Puntos de golpe", required: true, done: hpGain(before, after, s.hp) != null }];

  if (level === SUBCLASS_LEVEL && !before.subclass) out.push({ id: "subclase", label: "Subclase", required: true, done: !!after.subclass });
  const co = CLASS_OPTIONS[after.classId];
  if (co && level === co.level && !before.classOption) out.push({ id: "opcionClase", label: co.label, required: true, done: !!after.classOption });

  const kind = improvementAt(after.classId, level);
  if (kind) {
    const imp = s.improvement;
    const boost = imp?.feat ? featAbilityBoost(imp.feat, before) : undefined;
    const done = !!imp && (imp.mode === "two" ? imp.abilities.length === 1 : imp.mode === "split" ? imp.abilities.length === 2 : !!imp.feat && (!boost || !!imp.featAbility));
    out.push({ id: "mejora", label: kind === "epic" ? "Don épico" : "Mejora de característica o dote", required: true, done });
  }

  // Conjuros de la especie y las dotes: los que faltan por elegir y no faltaban antes (una dote nueva, más rituales…).
  const missingBefore = new Set(originChoicesMissing(before));
  const missingAfter = originChoicesMissing(after);
  if (missingAfter.length) out.push({ id: "origen", label: "Conjuros de tu origen", required: missingAfter.some((m) => !missingBefore.has(m)), done: false });

  const cantripGain = Math.max(0, cantripsMax(after) - cantripsMax(before));
  if (canCast(after) && cantripGain) {
    out.push({ id: "trucos", label: cantripGain === 1 ? "Un truco nuevo" : `${cantripGain} trucos nuevos`, required: true, count: cantripGain,
      done: classCantrips(after) >= classCantrips(before) + cantripGain });
  }
  if (after.classId === "mago" && level >= 2) {
    const added = newBookSpells(before, after).length;
    out.push({ id: "libro", label: "Añade 2 conjuros a tu libro", required: true, count: 2, done: added >= 2 });
  }
  const sf = skillFeatOf(s);
  if (sf?.proficiencies) {
    const n = sf.proficiencies;
    // Hábil también admite herramientas (se anotan en el editor): por eso no bloquea la subida.
    out.push({ id: "habilidades", label: n === 1 ? "Competencia en una habilidad" : `Competencia en ${n} habilidades o herramientas`, required: !sf.tools, count: n,
      done: proficientCount(after) >= proficientCount(before) + n });
  }
  const expertise = (EXPERTISE[after.classId]?.[level] ?? 0) + (sf?.expertise ?? 0);
  if (expertise) out.push({ id: "pericia", label: `Pericia en ${expertise === 1 ? "una habilidad" : `${expertise} habilidades`}`, required: true, count: expertise, done: expertiseCount(after) >= expertiseCount(before) + expertise });

  const prepGain = preparedMax(after) - preparedMax(before);
  if (canCast(after) && prepGain > 0) out.push({ id: "preparar", label: prepGain === 1 ? "Prepara 1 conjuro más" : `Prepara ${prepGain} conjuros más`, required: false, count: prepGain, done: preparedCount(after) >= preparedMax(after) });
  // Primero lo obligatorio; lo opcional (preparar, conjuros de origen que ya faltaban) al final.
  return [...out.filter((d) => d.required), ...out.filter((d) => !d.required)];
}

/** Lo que falta para poder subir (nombres en minúscula, para «Falta elegir: …»). */
export const pending = (before: Character, s: LevelUpState) =>
  decisions(before, s).filter((d) => d.required && !d.done).map((d) => d.label.charAt(0).toLowerCase() + d.label.slice(1));

// ——— Opciones para elegir ———

/** Trucos de la lista de lanzamiento que aún no conoce. */
export const cantripOptions = (c: Character): Spell[] =>
  spellsForClass(casting(c)?.list ?? c.classId).filter((x) => x.level === 0).sort((a, b) => a.name.localeCompare(b.name));
/** Conjuros de mago de nivel 1 hasta el más alto que puede lanzar, para el libro. */
export const bookOptions = (c: Character): Spell[] =>
  spellsForClass("mago").filter((x) => x.level >= 1 && x.level <= maxSpellLevel(c)).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
/** Conjuros que puede preparar y aún no tiene preparados. */
export const prepareOptions = (c: Character): Spell[] => preparableSpells(c, maxSpellLevel(c));
/** Habilidades sin competencia antes de subir (las elegidas ahora siguen en la lista para poder quitarlas). */
export const skillOptions = (before: Character): SkillName[] =>
  SKILL_NAMES.filter((n) => !before.skills.find((s) => s.name === n)?.proficient).sort();
/** Habilidades con competencia y sin pericia (o con la pericia elegida ahora). */
export const expertiseOptions = (before: Character, after: Character): SkillName[] =>
  after.skills.filter((s) => s.proficient && (!s.expertise || !before.skills.find((b) => b.name === s.name)?.expertise)).map((s) => s.name).sort();

// ——— Cambios automáticos ———

export interface Change { label: string; from: string; to: string; note?: string; /** Un rasgo nuevo de clase o subclase (label es su nombre). */ feature?: boolean }

/**
 * Lo que cambia solo al subir: nivel, bono de competencia, HP, conjuros (DC, slots, topes, siempre preparados),
 * recursos y la escala de la clase. `features`: los rasgos de clase y subclase (se cargan aparte), para listar los nuevos.
 */
export function autoChanges(before: Character, s: LevelUpState, features: ClassFeature[] = []): Change[] {
  const after = compose(before, s);
  const out: Change[] = [{ label: "Nivel", from: String(before.level), to: String(after.level) }];
  const push = (label: string, from: string | number, to: string | number, note?: string) => {
    if (String(from) !== String(to)) out.push({ label, from: String(from), to: String(to), ...(note ? { note } : {}) });
  };

  const gain = hpGain(before, after, s.hp);
  out.push({ label: "HP máximos", from: String(before.hp.max), to: gain == null ? "?" : String(before.hp.max + gain), note: gain == null ? "Según lo que elijas." : "También suben tus HP actuales." });
  push("Bono de competencia", fmt(proficiencyBonus(before.level)), fmt(proficiencyBonus(after.level)), "Ataques, salvaciones y habilidades competentes.");
  const cap = CAPSTONE[after.classId];
  if (cap && after.level === 20) for (const a of cap.abilities) push(a, before.abilities[a], after.abilities[a], `${cap.feature}: +4, hasta ${cap.max}.`);

  const a0 = castingAbility(before);
  const a1 = castingAbility(after);
  if (a1) {
    push("DC de conjuros", a0 ? spellSaveDC(before, a0) : "—", spellSaveDC(after, a1));
    push("Ataque de conjuros", a0 ? fmt(spellAttack(before, a0)) : "—", fmt(spellAttack(after, a1)));
  }
  const damaging = after.spells.known.some((id) => lookupSpell(after, id)?.level === 0 && lookupSpell(after, id)?.damage?.cantripScales);
  if (damaging) push("Daño de trucos", `×${cantripTier(before.level)}`, `×${cantripTier(after.level)}`, "Un dado más por truco de daño.");
  push("Trucos de clase", cantripsMax(before), cantripsMax(after));
  push("Conjuros preparados", preparedMax(before), preparedMax(after), "Tope nuevo.");

  // Recursos (slots, magia de pacto, furia, enfoque, dados de golpe…): suben su máximo y ganas la diferencia.
  const r0 = syncResources(before).resources;
  const r1 = syncResources(after).resources;
  for (const key of [...new Set([...Object.keys(r0), ...Object.keys(r1)])]) push(resourceLabel(key), r0[key]?.max ?? 0, r1[key]?.max ?? 0);

  const scaling: [string, (c: Character) => string | number][] = [
    ["Ataques por acción", attacksPerAction],
    ...(after.classId === "monje" ? [["Dado de artes marciales", martialArtsDie]] as [string, (c: Character) => string][] : []),
    ...(after.classId === "picaro" ? [["Ataque furtivo", sneakAttackDice]] as [string, (c: Character) => string][] : []),
    ...(after.classId === "barbaro" ? [["Daño de furia", (c: Character) => fmt(rageDamage(c))]] as [string, (c: Character) => string][] : []),
    ...(after.classId === "bardo" ? [["Dado de inspiración", bardicDie]] as [string, (c: Character) => string][] : []),
  ];
  for (const [label, f] of scaling) push(label, f(before), f(after));
  const mastery = MASTERIES[after.classId];
  if (mastery) push("Maestrías con armas", byLevel(mastery, before.level), byLevel(mastery, after.level), "Elige el tipo de arma nuevo en tu próximo descanso largo.");

  const was = alwaysPrepared(before);
  const fresh = alwaysPrepared(after).filter((x) => !was.some((w) => w.id === x.id) && SPELLS_BY_ID[x.id]);
  if (fresh.length) out.push({ label: "Siempre preparados", from: String(was.length), to: String(was.length + fresh.length), note: fresh.map((x) => SPELLS_BY_ID[x.id].name).join(", ") });

  for (const f of features) {
    const ours = f.classId === after.classId && (!f.subclass || f.subclass === after.subclass);
    if (ours && f.levels.includes(after.level)) out.push({ label: f.name, from: "", to: "Rasgo nuevo", note: f.text.split("\n")[0], feature: true });
  }
  return out;
}

// ——— Aplicar y deshacer ———

/** Sube de nivel: aplica lo elegido (pasa por applyEdit, que recalcula recursos y mueve los HP actuales) y guarda cómo deshacerlo. */
export function applyLevelUp(before: Character, s: LevelUpState): Character {
  let after = compose(before, s);
  // Las habilidades de la dote (Hábil, Experto en habilidades) quedan anotadas como suyas (lib/skillSources.ts).
  if (skillFeatOf(s)) {
    const was = new Set(before.skills.filter((x) => x.proficient).map((x) => x.name));
    const fresh = after.skills.filter((x) => x.proficient && !was.has(x.name)).map((x) => x.name);
    const slots = skillSlots(after).filter((x) => x.key === `feat:${s.improvement!.feat}` || x.key.startsWith(`feat:${s.improvement!.feat}#`));
    const slot = slots[slots.length - 1];
    if (slot && fresh.length) after = { ...after, skillPicks: { ...after.skillPicks, [slot.key]: fresh.slice(0, slot.count) } };
  }
  const levelUndo: LevelSnapshot = {
    level: before.level, abilities: before.abilities, saveProficiencies: before.saveProficiencies, subclass: before.subclass, classOption: before.classOption,
    feats: before.feats, skills: before.skills, skillPicks: before.skillPicks, spells: before.spells, hpMax: before.hp.max,
  };
  return applyEdit(before, { ...after, levelUndo });
}

/** Deshace la última subida: devuelve lo que cambió el asistente, sin tocar lo que pasó después (objetos, recursos gastados…). */
export function undoLevelUp(c: Character): Character {
  const u = c.levelUndo;
  if (!u) return c;
  const { hpMax, ...rest } = u;
  return applyEdit(c, { ...c, ...rest, hp: { ...c.hp, max: hpMax }, levelUndo: undefined });
}
