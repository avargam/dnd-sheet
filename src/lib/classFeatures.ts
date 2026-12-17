import { useEffect, useState } from "react";
import type { Character, ClassId } from "../types/character";
import type { ClassFeature, ClassFeatureEn } from "../types/features";
import { LANG_KEY, type SpellLang } from "./useSpellLang";

/** Subclases cuyos rasgos están en el SRD (una por clase). */
export const SRD_SUBCLASS: Record<ClassId, string> = {
  barbaro: "Senda del Berserker", bardo: "Colegio del Conocimiento", clerigo: "Dominio de la Vida", druida: "Círculo de la Tierra",
  guerrero: "Campeón", monje: "Mano Abierta", paladin: "Juramento de Devoción", explorador: "Cazador", picaro: "Ladrón",
  hechicero: "Hechicería Dracónica", brujo: "Patrón Infernal", mago: "Evocador",
};

// Los rasgos (~70 kB en español, ~125 kB en inglés) se cargan aparte la primera vez y quedan en memoria.
let es: ClassFeature[] | null = null;
let en: Record<string, ClassFeatureEn> | null = null;
const loadEs = () => import("../data/classFeatures").then((m) => (es = m.CLASS_FEATURES));
const loadEn = () => import("../data/classFeaturesEn").then((m) => (en = m.CLASS_FEATURES_EN));

/**
 * Rasgos de clase en el idioma de los compendios (se comparte con el de conjuros). `features` es null mientras carga;
 * en inglés, `en` trae el texto original por clave (undefined mientras carga).
 */
export function useClassFeatures() {
  const [features, setFeatures] = useState(es);
  const [lang, setLangState] = useState<SpellLang>(() => {
    try { return localStorage.getItem(LANG_KEY) === "en" ? "en" : "es"; } catch { return "es"; }
  });
  const [enText, setEnText] = useState(en);
  useEffect(() => { if (!features) loadEs().then(setFeatures, () => setFeatures([])); }, [features]);
  useEffect(() => { if (lang === "en" && !enText) loadEn().then(setEnText, () => setEnText(null)); }, [lang, enText]);
  const setLang = (l: SpellLang) => {
    setLangState(l);
    try { localStorage.setItem(LANG_KEY, l); } catch { /* sin storage */ }
  };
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

/**
 * Rasgos del personaje: los ganados hasta su nivel y los próximos. Los de subclase solo si es la del SRD.
 * `missingSubclass`: la subclase elegida no está en el SRD (sus rasgos no se pueden mostrar).
 */
export function characterFeatures(all: ClassFeature[], c: Character) {
  const srdSub = c.subclass === SRD_SUBCLASS[c.classId] ? c.subclass : undefined;
  const list = classFeatureList(all, c.classId, srdSub);
  return {
    gained: list.filter((f) => f.levels[0] <= c.level),
    upcoming: list.filter((f) => f.levels[0] > c.level),
    missingSubclass: c.subclass && !srdSub ? c.subclass : undefined,
  };
}

/** «Niveles 4, 8, 12 y 16» para los rasgos que se ganan varias veces. */
export const levelsLabel = (levels: number[]) =>
  levels.length === 1 ? `Nivel ${levels[0]}` : `Niveles ${levels.slice(0, -1).join(", ")} y ${levels[levels.length - 1]}`;
