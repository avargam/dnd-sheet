import { abilityMod, proficiencyBonus } from "../lib/calc";
import type { AbilityKey, Character, ClassId } from "../types/character";
import { allFeats } from "./feats";

/**
 * Usos limitados de rasgos de subclase, especie y dote (D&D 2024) que no son recursos de la clase base: dados de
 * superioridad, «tu WIS por descanso largo», «una vez por descanso corto o largo»… Se guardan como los demás recursos
 * (`c.resources[key]`), así que los descansos los recuperan y la pestaña Acciones los gasta.
 *
 * Recuperación como en lib/resources.ts: "short" se llena con cualquier descanso, "shortOne" recupera uno con el corto,
 * "long" solo con el largo.
 */
export interface FeatureUse {
  key: string;
  label: string;
  /** El personaje tiene el rasgo. */
  has: (c: Character) => boolean;
  max: (c: Character) => number;
  recovery: "short" | "shortOne" | "long";
}

const mod = (c: Character, a: AbilityKey) => abilityMod(c.abilities[a]);
/** «Tu WIS (mínimo 1)». */
const atLeast1 = (a: AbilityKey) => (c: Character) => Math.max(1, mod(c, a));
const pb = (c: Character) => proficiencyBonus(c.level);
const one = () => 1;
const byLevel = (c: Character, table: [number, number][]) => table.reduce((n, [l, v]) => (c.level >= l ? v : n), 0);

const cls = (classId: ClassId, level: number) => (c: Character) => c.classId === classId && c.level >= level;
const sub = (classId: ClassId, subclass: string, level: number) => (c: Character) =>
  c.classId === classId && c.subclass === subclass && c.level >= level;
const species = (name: string, level = 1, option?: string) => (c: Character) =>
  c.species === name && c.level >= level && (!option || c.speciesOption === option);
const feat = (name: string) => (c: Character) => allFeats(c).includes(name);

/** Dados de energía psiónica (Guerrero Psiónico y Alma Afilada): cuántos según el nivel. */
const PSI_DICE: [number, number][] = [[3, 4], [5, 6], [9, 8], [13, 10], [17, 12]];
/** Tamaño del dado psiónico según el nivel. */
export const psiDie = (c: Character) => `d${byLevel(c, [[3, 6], [5, 8], [11, 10], [17, 12]])}`;
/** Dado de superioridad del Maestro de Batalla. */
export const superiorityDie = (c: Character) => `d${byLevel(c, [[3, 8], [10, 10], [18, 12]])}`;

export const FEATURE_USES: FeatureUse[] = [
  // ——— Clases (rasgos base sin recurso propio en la clase) ———
  { key: "uso:metabolismo", label: "Metabolismo asombroso", has: cls("monje", 2), max: one, recovery: "long" },
  { key: "uso:incansable", label: "Incansable", has: cls("explorador", 10), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:velo", label: "Velo de la naturaleza", has: cls("explorador", 14), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:hechiceriaInnata", label: "Hechicería innata", has: cls("hechicero", 1), max: () => 2, recovery: "long" },
  { key: "uso:intervencion", label: "Intervención divina", has: cls("clerigo", 10), max: one, recovery: "long" },
  { key: "uso:indomable", label: "Indomable", has: cls("guerrero", 9), max: (c) => byLevel(c, [[9, 1], [13, 2], [17, 3]]), recovery: "long" },
  { key: "uso:golpeSuerte", label: "Golpe de suerte", has: cls("picaro", 20), max: one, recovery: "short" },

  // ——— Subclases ———
  { key: "uso:presenciaIntimidante", label: "Presencia intimidante", has: sub("barbaro", "Senda del Berserker", 14), max: one, recovery: "long" },
  { key: "uso:guerreroDioses", label: "Guerrero de los dioses (d12)", has: sub("barbaro", "Senda del Fanático", 3), max: (c) => byLevel(c, [[3, 4], [6, 5], [12, 6], [17, 7]]), recovery: "long" },
  { key: "uso:presenciaFanatica", label: "Presencia fanática", has: sub("barbaro", "Senda del Fanático", 10), max: one, recovery: "long" },
  { key: "uso:furiaDioses", label: "Furia de los dioses", has: sub("barbaro", "Senda del Fanático", 14), max: one, recovery: "long" },
  { key: "uso:mantoMajestad", label: "Manto de majestad", has: sub("bardo", "Colegio del Glamour", 6), max: one, recovery: "long" },
  { key: "uso:majestadInquebrantable", label: "Majestad inquebrantable", has: sub("bardo", "Colegio del Glamour", 14), max: one, recovery: "short" },
  { key: "uso:destello", label: "Destello protector", has: sub("clerigo", "Dominio de la Luz", 3), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:corona", label: "Corona de luz", has: sub("clerigo", "Dominio de la Luz", 17), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:sacerdoteGuerra", label: "Sacerdote de guerra", has: sub("clerigo", "Dominio de la Guerra", 3), max: atLeast1("WIS"), recovery: "short" },
  { key: "uso:pasoLuna", label: "Paso de luz de luna", has: sub("druida", "Círculo de la Luna", 10), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:presagioCosmico", label: "Presagio cósmico", has: sub("druida", "Círculo de las Estrellas", 6), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:superioridad", label: "Dados de superioridad", has: sub("guerrero", "Maestro de Batalla", 3), max: (c) => byLevel(c, [[3, 4], [7, 5], [15, 6]]), recovery: "short" },
  { key: "uso:conoceEnemigo", label: "Conoce a tu enemigo", has: sub("guerrero", "Maestro de Batalla", 7), max: one, recovery: "long" },
  { key: "uso:psionica", label: "Dados de energía psiónica", has: (c) => sub("guerrero", "Guerrero Psiónico", 3)(c) || sub("picaro", "Alma Afilada", 3)(c), max: (c) => byLevel(c, PSI_DICE), recovery: "shortOne" },
  { key: "uso:movimientoTk", label: "Movimiento telequinético", has: sub("guerrero", "Guerrero Psiónico", 3), max: one, recovery: "short" },
  { key: "uso:saltoPsiquico", label: "Salto psíquico", has: sub("guerrero", "Guerrero Psiónico", 7), max: one, recovery: "short" },
  { key: "uso:baluarte", label: "Baluarte de fuerza", has: sub("guerrero", "Guerrero Psiónico", 15), max: one, recovery: "long" },
  { key: "uso:maestroTk", label: "Maestro telequinético", has: sub("guerrero", "Guerrero Psiónico", 18), max: one, recovery: "long" },
  { key: "uso:plenitud", label: "Plenitud corporal", has: sub("monje", "Mano Abierta", 6), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:rafagaSanacion", label: "Ráfaga de sanación y daño", has: sub("monje", "Guerrero de la Misericordia", 11), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:misericordia", label: "Mano de la misericordia definitiva", has: sub("monje", "Guerrero de la Misericordia", 17), max: one, recovery: "long" },
  { key: "uso:nimbo", label: "Nimbo sagrado", has: sub("paladin", "Juramento de Devoción", 20), max: one, recovery: "long" },
  { key: "uso:defensaGloriosa", label: "Defensa gloriosa", has: sub("paladin", "Juramento de la Gloria", 15), max: atLeast1("CHA"), recovery: "long" },
  { key: "uso:leyenda", label: "Leyenda viviente", has: sub("paladin", "Juramento de la Gloria", 20), max: one, recovery: "long" },
  { key: "uso:campeonAncestral", label: "Campeón ancestral", has: sub("paladin", "Juramento de los Antiguos", 20), max: one, recovery: "long" },
  { key: "uso:angel", label: "Ángel vengador", has: sub("paladin", "Juramento de Venganza", 20), max: one, recovery: "long" },
  { key: "uso:golpeTemible", label: "Golpe temible", has: sub("explorador", "Acechador en la Penumbra", 3), max: atLeast1("WIS"), recovery: "long" },
  { key: "uso:ladronConjuros", label: "Ladrón de conjuros", has: sub("picaro", "Embaucador Arcano", 17), max: one, recovery: "long" },
  { key: "uso:veloPsiquico", label: "Velo psíquico", has: sub("picaro", "Alma Afilada", 13), max: one, recovery: "long" },
  { key: "uso:desgarrar", label: "Desgarrar la mente", has: sub("picaro", "Alma Afilada", 17), max: one, recovery: "long" },
  { key: "uso:alasDragon", label: "Alas de dragón", has: sub("hechicero", "Hechicería Dracónica", 14), max: one, recovery: "long" },
  { key: "uso:implosion", label: "Implosión deformante", has: sub("hechicero", "Hechicería Aberrante", 18), max: one, recovery: "long" },
  { key: "uso:equilibrio", label: "Restaurar el equilibrio", has: sub("hechicero", "Hechicería Mecánica", 3), max: atLeast1("CHA"), recovery: "long" },
  { key: "uso:tranceOrden", label: "Trance del orden", has: sub("hechicero", "Hechicería Mecánica", 14), max: one, recovery: "long" },
  { key: "uso:cabalgata", label: "Cabalgata mecánica", has: sub("hechicero", "Hechicería Mecánica", 18), max: one, recovery: "long" },
  { key: "uso:mareas", label: "Mareas del caos", has: sub("hechicero", "Magia Salvaje", 3), max: one, recovery: "long" },
  { key: "uso:defensasCautivadoras", label: "Defensas cautivadoras", has: sub("brujo", "Patrón Archifata", 10), max: one, recovery: "long" },
  { key: "uso:luzSanadora", label: "Luz sanadora (d6)", has: sub("brujo", "Patrón Celestial", 3), max: (c) => 1 + c.level, recovery: "long" },
  { key: "uso:venganzaAbrasadora", label: "Venganza abrasadora", has: sub("brujo", "Patrón Celestial", 14), max: one, recovery: "long" },
  { key: "uso:clarividente", label: "Combatiente clarividente", has: sub("brujo", "Patrón Primigenio", 6), max: one, recovery: "short" },
  { key: "uso:suerteOscura", label: "Suerte del oscuro", has: sub("brujo", "Patrón Infernal", 6), max: atLeast1("CHA"), recovery: "long" },
  { key: "uso:arrojarInfierno", label: "Arrojar al infierno", has: sub("brujo", "Patrón Infernal", 14), max: one, recovery: "long" },
  { key: "uso:tercerOjo", label: "El tercer ojo", has: sub("mago", "Adivino", 10), max: one, recovery: "short" },
  { key: "uso:yoIlusorio", label: "Yo ilusorio", has: sub("mago", "Ilusionista", 10), max: one, recovery: "short" },

  // ——— Especies ———
  { key: "uso:manosCurativas", label: "Manos curativas", has: species("Aasimar"), max: one, recovery: "long" },
  { key: "uso:revelacion", label: "Revelación celestial", has: species("Aasimar", 3), max: one, recovery: "long" },
  { key: "uso:aliento", label: "Arma de aliento", has: species("Dracónido"), max: pb, recovery: "long" },
  { key: "uso:vueloDraconico", label: "Vuelo dracónico", has: species("Dracónido", 5), max: one, recovery: "long" },
  { key: "uso:piedra", label: "Conocimiento de la piedra", has: species("Enano"), max: pb, recovery: "long" },
  { key: "uso:donGigante", label: "Ascendencia gigante", has: species("Goliat"), max: pb, recovery: "long" },
  { key: "uso:formaGrande", label: "Forma grande", has: species("Goliat", 5), max: one, recovery: "long" },
  { key: "uso:adrenalina", label: "Impulso de adrenalina", has: species("Orco"), max: pb, recovery: "short" },
  { key: "uso:aguante", label: "Aguante incansable", has: species("Orco"), max: one, recovery: "long" },

  // ——— Dotes ———
  { key: "uso:suerte", label: "Puntos de suerte", has: feat("Afortunado"), max: pb, recovery: "long" },
  { key: "uso:menteProtegida", label: "Mente protegida", has: feat("Asesino de magos"), max: one, recovery: "short" },
  { key: "uso:ultimaResistencia", label: "Última resistencia", has: feat("Don de recuperación"), max: one, recovery: "long" },
  { key: "uso:vitalidad", label: "Recuperar vitalidad (d10)", has: feat("Don de recuperación"), max: () => 10, recovery: "long" },
];

export const FEATURE_USE_LABELS: Record<string, string> = Object.fromEntries(FEATURE_USES.map((u) => [u.key, u.label]));
