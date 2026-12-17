import { useEffect, useState } from "react";
import type { FeatEn } from "../data/feats";
import { useLangPref } from "./useSpellLang";

// El texto en inglés de las dotes (~45 kB) se carga aparte la primera vez que se elige y queda en memoria.
let cache: Record<string, FeatEn> | null = null;
const load = () => import("../data/featsEn").then((m) => (cache = m.FEATS_EN));

/**
 * Idioma de las dotes (el de los compendios, compartido). `en` trae el original por nombre en español; es undefined
 * en español o mientras carga. Las dotes escritas a mano no lo tienen: se ven en español.
 */
export function useFeatsEn() {
  const { lang, setLang } = useLangPref();
  const [en, setEn] = useState(cache);
  useEffect(() => {
    if (lang === "en" && !en) load().then(setEn, () => setEn(null));
  }, [lang, en]);
  return { lang, setLang, en: lang === "en" ? en ?? undefined : undefined };
}
