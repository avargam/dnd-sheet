import { useEffect, useState } from "react";
import type { RuleEn } from "../data/rulesEn";
import type { SpellLang } from "./useSpellLang";

// El original de las reglas (~40 kB) se carga aparte la primera vez que se elige y queda en memoria.
let cache: Record<string, RuleEn> | null = null;
const load = () => import("../data/rulesEn").then((m) => (cache = m.RULES_EN));

/** Original en inglés de las reglas, por id, si `lang` es inglés; undefined en español o mientras carga. */
export function useRulesEn(lang: SpellLang) {
  const [en, setEn] = useState(cache);
  useEffect(() => {
    if (lang === "en" && !en) load().then(setEn, () => setEn(null));
  }, [lang, en]);
  return lang === "en" ? en ?? undefined : undefined;
}
