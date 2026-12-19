import { useEffect, useState } from "react";
import type { Character, ClassId } from "../types/character";
import type { ClassFeature, ClassFeatureEn } from "../types/features";
import { useLangPref } from "./useSpellLang";

/** Subclases cuyos rasgos están en el SRD (una por clase). */
export const SRD_SUBCLASS: Record<ClassId, string> = {
  barbaro: "Senda del Berserker", bardo: "Colegio del Conocimiento", clerigo: "Dominio de la Vida", druida: "Círculo de la Tierra",
  guerrero: "Campeón", monje: "Mano Abierta", paladin: "Juramento de Devoción", explorador: "Cazador", picaro: "Ladrón",
  hechicero: "Hechicería Dracónica", brujo: "Patrón Infernal", mago: "Evocador",
};

// Los rasgos se cargan aparte la primera vez y quedan en memoria. En cada idioma van juntos los del SRD y los de las
// subclases del Manual del Jugador (en español, resúmenes; en inglés, el texto original).
let es: ClassFeature[] | null = null;
let en: Record<string, ClassFeatureEn> | null = null;
const loadEs = () =>
  Promise.all([import("../data/classFeatures"), import("../data/subclassFeatures")]).then(
    ([srd, phb]) => (es = [...srd.CLASS_FEATURES, ...phb.PHB_SUBCLASS_FEATURES]),
  );
const loadEn = () =>
  Promise.all([import("../data/classFeaturesEn"), import("../data/subclassFeaturesEn")]).then(
    ([srd, phb]) => (en = { ...srd.CLASS_FEATURES_EN, ...phb.PHB_SUBCLASS_FEATURES_EN }),
  );

/**
 * Rasgos de clase en el idioma de los compendios (se comparte con el de conjuros). `features` es null mientras carga;
 * en inglés, `en` trae el texto original por clave (undefined mientras carga).
 */
export function useClassFeatures() {
  const [features, setFeatures] = useState(es);
  const { lang, setLang } = useLangPref();
  const [enText, setEnText] = useState(en);
  useEffect(() => { if (!features) loadEs().then(setFeatures, () => setFeatures([])); }, [features]);
  useEffect(() => { if (lang === "en" && !enText) loadEn().then(setEnText, () => setEnText(null)); }, [lang, enText]);
  return { features, lang, setLang, en: lang === "en" ? enText ?? undefined : undefined };
}

/** Rasgos de una clase, y de una subclase si se indica, ordenados por el primer nivel en que se ganan. */
export const classFeatureList = (all: ClassFeature[], classId: ClassId, subclass?: string) =>
  all
    .filter((f) => f.classId === classId && (!f.subclass || f.subclass === subclass))
    .sort((a, b) => a.levels[0] - b.levels[0] || Number(!!a.subclass) - Number(!!b.subclass));

/** Agrupa por el primer nivel de cada rasgo: [[1, [...]], [2, [...]]…]. */
export function byLevel(list: ClassFeature[]): [number, ClassFeature[]][] {
  const groups = new Map<number, ClassFeature[]>();
  for (const f of list) groups.set(f.levels[0], [...(groups.get(f.levels[0]) ?? []), f]);
  return [...groups.entries()];
}

/** La subclase tiene rasgos en la lista (las 48 del Manual los tienen; una escrita a mano, no). */
export const hasSubclassFeatures = (all: ClassFeature[], classId: ClassId, subclass: string) =>
  all.some((f) => f.classId === classId && f.subclass === subclass);

/**
 * Rasgos del personaje: los ganados hasta su nivel y los próximos, de la clase y de su subclase.
 * `missingSubclass`: la subclase elegida no tiene rasgos en la app (sus rasgos no se pueden mostrar).
 */
export function characterFeatures(all: ClassFeature[], c: Character) {
  const known = c.subclass && hasSubclassFeatures(all, c.classId, c.subclass) ? c.subclass : undefined;
  const list = classFeatureList(all, c.classId, known);
  return {
    gained: list.filter((f) => f.levels[0] <= c.level),
    upcoming: list.filter((f) => f.levels[0] > c.level),
    missingSubclass: c.subclass && !known ? c.subclass : undefined,
  };
}

/** «Niveles 4, 8, 12 y 16» para los rasgos que se ganan varias veces; en inglés, «Levels 4, 8, 12, and 16». */
export function levelsLabel(levels: number[], lang: "es" | "en" = "es") {
  const last = levels[levels.length - 1];
  if (lang === "en") return levels.length === 1 ? `Level ${last}` : `Levels ${levels.slice(0, -1).join(", ")}${levels.length > 2 ? "," : ""} and ${last}`;
  return levels.length === 1 ? `Nivel ${last}` : `Niveles ${levels.slice(0, -1).join(", ")} y ${last}`;
}
