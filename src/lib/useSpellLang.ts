import { useEffect, useState } from "react";
import type { SpellEn } from "../types/spells";

export type SpellLang = "es" | "en";
/** Preferencia de idioma de los compendios (conjuros y rasgos de clase). */
export const LANG_KEY = "dnd-sheet:spell-lang";
const KEY = LANG_KEY;

// El texto en inglés (~300 kB) se carga aparte la primera vez que se elige y queda en memoria.
let cache: Record<string, SpellEn> | null = null;
const loadEn = () => import("../data/spellsEn").then((m) => (cache = m.SPELLS_EN));

/**
 * Idioma de los conjuros del compendio (se recuerda entre visitas). En inglés se muestra el texto original del SRD;
 * `en` es undefined mientras carga o en español, y los conjuros propios no lo tienen: se ven en español.
 */
export function useSpellLang() {
  const [lang, setLangState] = useState<SpellLang>(() => {
    try { return localStorage.getItem(KEY) === "en" ? "en" : "es"; } catch { return "es"; }
  });
  const [en, setEn] = useState(cache);
  useEffect(() => {
    if (lang === "en" && !en) loadEn().then(setEn, () => setEn(null));
  }, [lang, en]);
  const setLang = (l: SpellLang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* sin storage */ }
  };
  return { lang, setLang, en: lang === "en" ? en ?? undefined : undefined };
}
