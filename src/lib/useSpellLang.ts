import { useEffect, useState } from "react";
import type { SpellEn } from "../types/spells";

export type SpellLang = "es" | "en";
/** Preferencia de idioma de los compendios (conjuros, rasgos de clase y objetos mágicos). */
const KEY = "dnd-sheet:spell-lang";

/** Idioma de los compendios, recordado entre visitas y compartido por todos. */
export function useLangPref() {
  const [lang, setLangState] = useState<SpellLang>(() => {
    try { return localStorage.getItem(KEY) === "en" ? "en" : "es"; } catch { return "es"; }
  });
  const setLang = (l: SpellLang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* sin storage */ }
  };
  return { lang, setLang };
}

// El texto en inglés (~330 kB) se carga aparte la primera vez que se elige y queda en memoria: el del SRD y el del Manual.
let cache: Record<string, SpellEn> | null = null;
const loadEn = () =>
  Promise.all([import("../data/spellsEn"), import("../data/spellsPhbEn")]).then(([srd, phb]) => (cache = { ...srd.SPELLS_EN, ...phb.PHB_SPELLS_EN }));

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
