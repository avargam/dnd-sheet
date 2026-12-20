import type { SpellLang } from "../../lib/useSpellLang";

/** Selector ES / EN de los compendios: un segmentado compacto que va en la cabecera, no entre los filtros. */
export function LangToggle({ lang, setLang, label }: { lang: SpellLang; setLang: (l: SpellLang) => void; label: string }) {
  return (
    <div className="row lang-toggle" role="group" aria-label={label}>
      {(["es", "en"] as const).map((l) => (
        <button key={l} aria-pressed={lang === l} lang={l} aria-label={l === "es" ? "Español" : "English"} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}
