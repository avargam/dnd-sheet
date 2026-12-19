import { SKILL_FEATS } from "../data/feats";
import { CLASS_SKILLS, SPECIES_SKILL, backgroundOf } from "../data/origins";
import { SKILL_NAMES, type Character, type SkillName } from "../types/character";

/**
 * De dónde salen las competencias en habilidades (2024): el trasfondo da dos fijas; la clase, la especie (Hábil del
 * humano, Sentidos agudos del elfo) y las dotes Hábil y Experto en habilidades dan a elegir. Lo elegido se guarda por
 * fuente (`skillPicks`, y `speciesSkill` para la especie); `skills` sigue siendo la lista final que usa la hoja, con lo
 * marcado a mano y las pericias. Al cambiar una fuente se quitan las que daba y se marcan las nuevas (syncSkills).
 */

type Picks = Pick<Character, "classId" | "species" | "speciesSkill" | "background" | "feats" | "speciesFeat" | "skillPicks">;

/** Una elección de habilidades: la de la clase, la de la especie o la de una dote. */
export interface SkillSlot {
  /** «class», «species», «feat:bg» (la dote del trasfondo), «feat:species» (la de Versátil) o «feat:<dote>» (#2, #3… si se repite). */
  key: string;
  /** Fuente, para mostrar junto a la habilidad: «Clase», «Sentidos agudos», «Dote Hábil». */
  label: string;
  count: number;
  options: SkillName[];
  /** Hábil también admite herramientas: no hace falta completar las tres con habilidades. */
  optional?: boolean;
  /** Pericias que da además (Experto en habilidades). */
  expertise?: number;
}

/** Habilidades fijas del trasfondo. */
export const backgroundSkills = (c: Pick<Character, "background">): SkillName[] => backgroundOf(c.background)?.skills ?? [];

function featSlots(c: Picks): SkillSlot[] {
  const bg = backgroundOf(c.background);
  const out: SkillSlot[] = [];
  const seen: Record<string, number> = {};
  let bgFeat = false;
  const slot = (key: string, feat: string, from?: string): SkillSlot => {
    const sf = SKILL_FEATS[feat];
    return {
      key, label: `Dote ${feat}${from ? ` (${from})` : ""}`, count: sf.proficiencies, options: [...SKILL_NAMES],
      ...(sf.tools ? { optional: true } : {}), ...(sf.expertise ? { expertise: sf.expertise } : {}),
    };
  };
  for (const f of c.feats) {
    // La primera vez que aparece la dote del trasfondo es la suya: cambia con el trasfondo.
    const fromBg = !bgFeat && f === bg?.feat;
    if (fromBg) bgFeat = true;
    if (!SKILL_FEATS[f]?.proficiencies) continue;
    if (fromBg) { out.push(slot("feat:bg", f, "trasfondo")); continue; }
    seen[f] = (seen[f] ?? 0) + 1;
    out.push(slot(`feat:${f}${seen[f] > 1 ? `#${seen[f]}` : ""}`, f));
  }
  if (c.speciesFeat && SKILL_FEATS[c.speciesFeat]?.proficiencies) out.push(slot("feat:species", c.speciesFeat, "Versátil"));
  return out;
}

/** Las elecciones de habilidades del personaje, en orden de prioridad: clase, especie y dotes. */
export function skillSlots(c: Picks): SkillSlot[] {
  const cls = CLASS_SKILLS[c.classId];
  const sp = SPECIES_SKILL[c.species];
  return [
    { key: "class", label: "Clase", count: cls.count, options: cls.options },
    ...(sp ? [{ key: "species", label: sp.trait, count: 1, options: sp.options }] : []),
    ...featSlots(c),
  ];
}

/** Lo elegido en una elección. */
export const picksOf = (c: Picks, slot: SkillSlot | string): SkillName[] => {
  const key = typeof slot === "string" ? slot : slot.key;
  return key === "species" ? (c.speciesSkill ? [c.speciesSkill] : []) : c.skillPicks?.[key] ?? [];
};

/** De dónde sale cada competencia: «Trasfondo», «Clase», «Sentidos agudos», «Dote Hábil (trasfondo)»… */
export function skillSources(c: Picks): Map<SkillName, string[]> {
  const out = new Map<SkillName, string[]>();
  const add = (n: SkillName, label: string) => out.set(n, [...(out.get(n) ?? []), label]);
  for (const n of backgroundSkills(c)) add(n, "Trasfondo");
  for (const slot of skillSlots(c)) for (const n of picksOf(c, slot)) add(n, slot.label);
  return out;
}

/**
 * Deja lo elegido coherente: solo de su lista, sin pasarse del número y sin repetir lo que ya da el trasfondo u otra
 * elección anterior (eso queda por elegir de nuevo). Se descartan las elecciones de dotes que ya no tiene.
 */
export function normalizePicks(c: Picks): Pick<Character, "skillPicks" | "speciesSkill"> {
  const taken = new Set<SkillName>(backgroundSkills(c));
  const skillPicks: Record<string, SkillName[]> = {};
  let speciesSkill: SkillName | "" | undefined;
  for (const slot of skillSlots(c)) {
    const chosen = [...new Set(picksOf(c, slot))].filter((n) => slot.options.includes(n) && !taken.has(n)).slice(0, slot.count);
    for (const n of chosen) taken.add(n);
    if (slot.key === "species") speciesSkill = chosen[0] ?? "";
    else if (chosen.length) skillPicks[slot.key] = chosen;
  }
  return { skillPicks, speciesSkill };
}

const granted = (c: Picks) => new Set(skillSources(c).keys());

/**
 * Aplica un cambio del editor sobre las habilidades: deja de ser competente en las que ya no da ninguna fuente (el
 * trasfondo anterior, la clase anterior…) y pasa a serlo en las nuevas. Lo marcado a mano y las pericias de las que
 * siguen se respetan.
 */
export function syncSkills(prev: Character, next: Character): Character {
  const norm = { ...next, ...normalizePicks(next) };
  const before = granted(prev);
  const after = granted(norm);
  let skills = norm.skills.filter((s) => !before.has(s.name) || after.has(s.name));
  for (const n of after) {
    if (!before.has(n) && !skills.some((s) => s.name === n && s.proficient)) skills = [...skills.filter((s) => s.name !== n), { name: n, proficient: true }];
  }
  return { ...norm, skills };
}

/** Marca o desmarca una habilidad de una elección (si ya están todas, la nueva reemplaza a la única o no entra). */
export function togglePick(c: Picks, slot: SkillSlot, name: SkillName): Pick<Character, "skillPicks"> | Pick<Character, "speciesSkill"> {
  const cur = picksOf(c, slot);
  const next = cur.includes(name) ? cur.filter((n) => n !== name) : slot.count === 1 ? [name] : cur.length < slot.count ? [...cur, name] : cur;
  return slot.key === "species" ? { speciesSkill: next[0] ?? "" } : { skillPicks: { ...c.skillPicks, [slot.key]: next } };
}

/** Quita una habilidad de la elección que la dio (al marcarla sin competencia en el editor): queda por elegir otra. */
export function dropPick(c: Picks, name: SkillName): Pick<Character, "skillPicks" | "speciesSkill"> {
  const skillPicks = Object.fromEntries(Object.entries(c.skillPicks ?? {}).map(([k, v]) => [k, v.filter((n) => n !== name)]));
  return { skillPicks, speciesSkill: c.speciesSkill === name ? "" : c.speciesSkill };
}

/** Elecciones a medias (sin contar las que también admiten herramientas): «2 habilidades de clase». */
export function skillChoicesMissing(c: Picks): string[] {
  return skillSlots(c).flatMap((slot) => {
    const left = slot.count - picksOf(c, slot).length;
    if (left <= 0 || slot.optional) return [];
    const what = left === 1 ? "habilidad" : `${left} habilidades`;
    return [`${left === 1 ? "la " : ""}${what} de ${slot.key === "class" ? "clase" : slot.label}`];
  });
}

/**
 * Para personajes guardados antes de saber de dónde salía cada habilidad: reparte las competencias que ya tienen entre
 * la clase y las dotes (en ese orden), sin tocar la lista. Lo que no encaje queda como marcado a mano.
 */
export function inferSkillPicks(c: Picks & Pick<Character, "skills">): Record<string, SkillName[]> {
  const prof = c.skills.filter((s) => s.proficient).map((s) => s.name);
  const taken = new Set<SkillName>([...backgroundSkills(c), ...(c.speciesSkill ? [c.speciesSkill] : [])]);
  const out: Record<string, SkillName[]> = {};
  for (const slot of skillSlots(c)) {
    if (slot.key === "species") continue;
    const chosen = prof.filter((n) => slot.options.includes(n) && !taken.has(n)).slice(0, slot.count);
    for (const n of chosen) taken.add(n);
    if (chosen.length) out[slot.key] = chosen;
  }
  return out;
}
