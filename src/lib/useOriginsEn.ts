import { useEffect, useState } from "react";
import type { OriginEn } from "../data/origins";
import type { SpellLang } from "./useSpellLang";

type OriginsEn = { species: Record<string, OriginEn>; backgrounds: Record<string, OriginEn> };

// El original de las especies y los trasfondos (~30 kB) se carga aparte la primera vez que se elige y queda en memoria.
let cache: OriginsEn | null = null;
const load = () => import("../data/originsEn").then((m) => (cache = { species: m.SPECIES_EN, backgrounds: m.BACKGROUNDS_EN }));

/**
 * Original en inglés de los orígenes, si `lang` (el idioma de los compendios, que lleva quien muestra el selector) es
 * inglés; undefined en español o mientras carga.
 */
export function useOriginsEn(lang: SpellLang) {
  const [en, setEn] = useState(cache);
  useEffect(() => {
    if (lang === "en" && !en) load().then(setEn, () => setEn(null));
  }, [lang, en]);
  return lang === "en" ? en ?? undefined : undefined;
}
