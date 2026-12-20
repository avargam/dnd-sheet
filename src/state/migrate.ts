import { withGearStats } from "../lib/itemCompendium";
import { computeArmorClass } from "../lib/ac";
import { inferSkillPicks, normalizePicks } from "../lib/skillSources";
import { syncResources } from "../lib/resources";
import { alwaysPrepared } from "../lib/spells";
import { featOf, speciesGivesFeat } from "../data/feats";
import { CLASS_PROFICIENCIES, backgroundOf, speciesGivesSkill, normalizeSpecies, normalizeSubclass } from "../data/origins";
import { SAMPLE_INVENTORIES, emptyInventory } from "../data/sampleInventories";
import { SAMPLE_SPELLS, emptySpells } from "../data/sampleSpells";
import { SAMPLE_ORIGINS } from "../data/sampleOrigins";
import { SPELLS_BY_ID } from "../data/spells";
import { isAccentId } from "../data/accents";
import { LANDS, type Land } from "../data/subclassSpells";
import { SKILLS, type AbilityKey, type Character, type ClassId, type SkillEntry, type SkillName } from "../types/character";

/** Nombres antiguos de habilidades → nombre del Manual del Jugador 2024. */
const SKILL_ALIASES: Record<string, SkillName> = {
  "Actuación": "Interpretación",
  "Trato animal": "Trato con animales",
};

/** Claves de atributo antiguas (en español) → las de ahora, en inglés. */
const ABILITY_ALIASES: Record<string, AbilityKey> = { FUE: "STR", DES: "DEX", SAB: "WIS", CAR: "CHA" };
const abilityKey = (k: string) => ABILITY_ALIASES[k] ?? (k as AbilityKey);

/**
 * Adapta un personaje guardado con una versión anterior al modelo actual.
 * Debe ser idempotente: se aplica cada vez que se lee localStorage.
 * También recalcula los máximos de recursos según el nivel (lib/resources.ts).
 */
export function migrateCharacter(raw: Character): Character {
  // Antes la subclase y la especie iban juntas en un subtítulo libre: «Bárbaro · Senda del Berserker · Orco».
  const legacy = raw as Character & { subtitle?: string };
  let { subclass, species } = raw;
  if (subclass === undefined || species === undefined) {
    const [, sub = "", sp = ""] = (legacy.subtitle ?? "").split("·").map((x) => x.trim());
    subclass ??= sub;
    species ??= sp;
  }
  // Solo valen las de la lista 2024 (y la subclase desde nivel 3).
  subclass = normalizeSubclass(raw.classId, raw.level, subclass ?? "");
  species = normalizeSpecies(species ?? "");
  const { subtitle: _drop, ...rest } = legacy;
  const skills: SkillEntry[] = [];
  for (const s of (raw.skills ?? []) as Array<SkillEntry & { bonus?: string }>) {
    const name = SKILL_ALIASES[s.name] ?? s.name;
    if (!(name in SKILLS)) continue; // habilidad desconocida: se descarta
    skills.push({ name, proficient: !!s.proficient, ...(s.expertise ? { expertise: true } : {}) });
  }
  // Atributos y salvaciones guardados con las claves en español (FUE, DES, SAB, CAR).
  const abilities = Object.fromEntries(Object.entries(raw.abilities).map(([k, v]) => [abilityKey(k), v])) as Character["abilities"];
  const saveProficiencies = raw.saveProficiencies.map(abilityKey);
  const deathSaves = raw.deathSaves ?? { successes: 0, failures: 0 };
  // Personajes guardados antes de existir el inventario: los de ejemplo reciben el suyo; el resto, uno vacío.
  const savedInventory = raw.inventory ?? structuredClone(SAMPLE_INVENTORIES[raw.id as ClassId] ?? emptyInventory());
  // Armas y armaduras guardadas antes de tener datos de combate: los toman del SRD (para los ataques y la AC).
  const inventory = { ...savedInventory, items: savedInventory.items.map(withGearStats) };
  // Igual con los conjuros. Se descartan ids que ya no existan y los preparados que no estén entre los conocidos.
  const savedSpells = raw.spells ?? structuredClone(SAMPLE_SPELLS[raw.id as ClassId] ?? emptySpells());
  const customSpells = (Array.isArray(raw.customSpells) ? raw.customSpells : []).map((s) => (s.save ? { ...s, save: abilityKey(s.save) } : s));
  const exists = (id: string) => id in SPELLS_BY_ID || customSpells.some((s) => s.id === id);
  const known = savedSpells.known.filter(exists);
  const always = (savedSpells.always ?? []).filter(exists);
  const land = LANDS.includes(savedSpells.land as Land) ? savedSpells.land : undefined;
  const picks = savedSpells.picks && Object.fromEntries(Object.entries(savedSpells.picks).map(([k, ids]) => [k, ids.filter(exists)]));
  const spells = {
    known, prepared: savedSpells.prepared.filter((id) => known.includes(id)), ...(always.length ? { always } : {}), ...(land ? { land } : {}),
    ...(picks && Object.keys(picks).length ? { picks } : {}),
  };
  // Personajes anteriores a la pestaña Rasgos: los de ejemplo reciben su origen; el resto, el de su clase y Común.
  const sample = raw.background === undefined ? SAMPLE_ORIGINS[raw.id as ClassId] : undefined;
  const bg = backgroundOf(sample?.background ?? raw.background ?? "");
  const background = bg?.name ?? (typeof raw.background === "string" ? raw.background.trim() : "");
  let feats = Array.isArray(raw.feats) ? raw.feats : [...(bg ? [bg.feat] : []), ...(sample?.feats ?? [])];
  // Versátil: la dote de origen del humano va aparte. Antes iba en `feats`: es la primera de origen que no da el trasfondo.
  let speciesFeat = speciesGivesFeat(species) ? raw.speciesFeat : undefined;
  let levelUndo = raw.levelUndo;
  if (speciesGivesFeat(species) && typeof speciesFeat !== "string") {
    const fromBg = bg ? feats.indexOf(bg.feat) : -1;
    const i = feats.findIndex((f, j) => j !== fromBg && featOf(f)?.category === "origen");
    speciesFeat = i >= 0 ? feats[i] : "";
    if (i >= 0) {
      feats = feats.filter((_, j) => j !== i);
      // Deshacer la subida de nivel no debe devolverla a `feats`.
      if (levelUndo) { const k = levelUndo.feats.indexOf(speciesFeat); if (k >= 0) levelUndo = { ...levelUndo, feats: levelUndo.feats.filter((_, j) => j !== k) }; }
    }
  }
  // Hábil: los humanos guardados antes de existir la eligen (los de ejemplo ya tienen la suya entre sus competencias).
  let speciesSkill = speciesGivesSkill(species) ? raw.speciesSkill : undefined;
  if (speciesGivesSkill(species) && typeof speciesSkill !== "string") {
    const fromSample = SAMPLE_ORIGINS[raw.id as ClassId]?.speciesSkill;
    speciesSkill = fromSample && skills.some((s) => s.name === fromSample && s.proficient) ? fromSample : "";
  }
  // De dónde sale cada habilidad: los guardados antes de saberlo reparten las que ya tienen entre la clase y las dotes.
  const origin = { classId: raw.classId, species, speciesSkill, background, feats, speciesFeat, skills };
  const skillPicks = raw.skillPicks ? normalizePicks({ ...origin, skillPicks: raw.skillPicks }).skillPicks : inferSkillPicks(origin);
  const languages = Array.isArray(raw.languages) ? raw.languages : sample?.languages ?? ["Común"];
  const profs = raw.proficiencies;
  const proficiencies = {
    armor: profs?.armor ?? [...CLASS_PROFICIENCIES[raw.classId].armor],
    weapons: profs?.weapons ?? [...CLASS_PROFICIENCIES[raw.classId].weapons],
    tools: profs?.tools ?? (bg ? [bg.tool] : []),
  };
  const c = syncResources({
    ...rest, abilities, saveProficiencies, subclass, species, background, feats, speciesFeat, speciesSkill, skillPicks, levelUndo, languages, proficiencies, skills, deathSaves, heroicInspiration: !!raw.heroicInspiration, inventory, spells,
    ...(customSpells.length ? { customSpells } : {}),
  });
  // AC: los guardados antes de calcularse sola siguen así si coincide con la calculada; si no, queda la que fijaron.
  const ac = computeArmorClass(c).value;
  const acAuto = typeof raw.acAuto === "boolean" ? raw.acAuto : raw.armorClass === ac;
  // Concentración: en un conjuro conocido o siempre preparado (los de clase y subclase no se guardan en la lista).
  const conc = raw.concentration;
  // Color de acento: uno desconocido (de un archivo importado) vuelve al de por defecto.
  const { accent, ...noAccent } = c;
  return { ...noAccent, ...(isAccentId(accent) ? { accent } : {}), acAuto, armorClass: acAuto ? ac : c.armorClass, concentration: conc && (known.includes(conc) || alwaysPrepared(c).some((x) => x.id === conc)) ? conc : undefined };
}
