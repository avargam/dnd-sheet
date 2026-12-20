import { useEffect, useState, useSyncExternalStore } from "react";
import type { SpellEn } from "../types/spells";

export type SpellLang = "es" | "en";
/** Preferencia de idioma de los compendios (conjuros, rasgos de clase y objetos mágicos). */
const KEY = "dnd-sheet:spell-lang";

// Un solo valor para toda la app: el selector de la cabecera de Reglas cambia a la vez todos los compendios.
let current: SpellLang = (() => { try { return localStorage.getItem(KEY) === "en" ? "en" : "es"; } catch { return "es"; } })();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const setLangPref = (l: SpellLang) => {
  if (l === current) return;
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* sin storage */ }
  listeners.forEach((fn) => fn());
};

/** Idioma de los compendios, recordado entre visitas y compartido por todos. */
export function useLangPref() {
  const lang = useSyncExternalStore(subscribe, () => current);
  return { lang, setLang: setLangPref };
}

// El texto en inglés (~330 kB) se carga aparte la primera vez que se elige y queda en memoria: el del SRD y el del Manual.
let cache: Record<string, SpellEn> | null = null;
const loadEn = () =>
  Promise.all([import("../data/spellsEn"), import("../data/spellsPhbEn")]).then(([srd, phb]) => {
    // Las invocaciones del SRD llevan al final el perfil de su criatura.
    const withBlocks = Object.fromEntries(Object.entries(phb.SRD_STAT_BLOCKS_EN).map(([id, block]) => [id, { ...srd.SPELLS_EN[id], text: `${srd.SPELLS_EN[id].text}\n\n${block}` }]));
    return (cache = { ...srd.SPELLS_EN, ...withBlocks, ...phb.PHB_SPELLS_EN });
  });

/**
 * Idioma de los conjuros del compendio (se recuerda entre visitas). En inglés se muestra el texto original (SRD o Manual);
 * `en` es undefined mientras carga o en español, y los conjuros propios no lo tienen: se ven en español.
 */
export function useSpellLang() {
  const { lang, setLang } = useLangPref();
  const [en, setEn] = useState(cache);
  useEffect(() => {
    if (lang === "en" && !en) loadEn().then(setEn, () => setEn(null));
  }, [lang, en]);
  return { lang, setLang, en: lang === "en" ? en ?? undefined : undefined };
}
