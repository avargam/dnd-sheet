import { useState } from "react";
import { RichText } from "../components/RichText";
import { Label, Tile } from "../components/ui/Primitives";
import { CLASSES } from "../data/classes";
import { SRD_SUBCLASS, byLevel, characterFeatures, classFeatureList, levelsLabel, useClassFeatures } from "../lib/classFeatures";
import type { SpellLang } from "../lib/useSpellLang";
import { useStore } from "../state/store";
import type { Character, ClassId } from "../types/character";
import type { ClassFeature, ClassFeatureEn } from "../types/features";

const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

function LangToggle({ lang, setLang }: { lang: SpellLang; setLang: (l: SpellLang) => void }) {
  return (
    <div className="row lang-toggle" role="group" aria-label="Idioma de los rasgos">
      {(["es", "en"] as const).map((l) => (
        <button key={l} className="chip-filter" aria-pressed={lang === l} lang={l} aria-label={l === "es" ? "Español" : "English"} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

/** Un rasgo: nombre, niveles si se repite, subclase y texto (resumen en español o el original en inglés). */
function Feature({ f, en, showSub }: { f: ClassFeature; en?: Record<string, ClassFeatureEn>; showSub?: boolean }) {
  const orig = en?.[f.key];
  return (
    <div className="trait class-feature" lang={orig ? "en" : undefined}>
      <b>
        {orig?.name ?? f.name}
        {f.levels.length > 1 && <span className="feature-meta"> · {levelsLabel(f.levels)}</span>}
        {showSub && f.subclass && <span className="feature-meta"> · {f.subclass}</span>}
      </b>
      <RichText text={orig?.text ?? f.text} className="feature-text" />
    </div>
  );
}

function Levels({ list, en, showSub }: { list: ClassFeature[]; en?: Record<string, ClassFeatureEn>; showSub?: boolean }) {
  return (
    <>
      {byLevel(list).map(([level, fs]) => (
        <div key={level} className="feature-level">
          <span className="label">Nivel {level}</span>
          {fs.map((f) => <Feature key={f.key} f={f} en={en} showSub={showSub} />)}
        </div>
      ))}
    </>
  );
}

/**
 * Hoja › Clase: los rasgos de clase y de subclase ganados hasta el nivel del personaje (SRD 5.2) y, plegados,
 * los de los próximos niveles. En teléfono es la pestaña «Clase»; en tablet va debajo de Rasgos.
 */
export function ClassFeaturesPanel({ c }: { c: Character }) {
  const { features, lang, setLang, en } = useClassFeatures();
  const [showNext, setShowNext] = useState(false);
  if (!features) return <Tile><span className="hint">Cargando rasgos…</span></Tile>;
  const { gained, upcoming, missingSubclass } = characterFeatures(features, c);
  return (
    <Tile className="traits-tile class-features">
      <div className="row between">
        <Label>Rasgos de {CLASSES[c.classId].name.toLowerCase()} · nivel {c.level}</Label>
        <LangToggle lang={lang} setLang={setLang} />
      </div>
      {missingSubclass && (
        <span className="hint">Los rasgos de {missingSubclass} no están en el SRD 5.2: consúltalos en el Manual del Jugador. Aquí ves los de la clase.</span>
      )}
      {!c.subclass && c.level >= 3 && <span className="hint">Aún no eliges subclase: hazlo en el editor de personaje.</span>}
      {lang === "en" && !en && <span className="hint">Cargando el texto en inglés…</span>}
      <Levels list={gained} en={en} />
      {upcoming.length > 0 && (
        <>
          <button className="text-btn" aria-expanded={showNext} onClick={() => setShowNext((x) => !x)}>
            {showNext ? "Ocultar los próximos niveles" : `Ver los próximos niveles (${upcoming.length} rasgos)`}
          </button>
          {showNext && <div className="feature-upcoming"><Levels list={upcoming} en={en} /></div>}
        </>
      )}
    </Tile>
  );
}

/** Reglas › Clases: los rasgos de cada clase por nivel y los de su subclase del SRD. */
export function ClassCompendium() {
  // Se abre en la clase del personaje activo.
  const [classId, setClassId] = useState<ClassId>(useStore().active.classId);
  const { features, lang, setLang, en } = useClassFeatures();
  const sub = SRD_SUBCLASS[classId];
  return (
    <>
      <div className="row" style={{ gap: 6 }}>
        <div className="chips-scroll" role="group" aria-label="Clases" style={{ flex: 1, minWidth: 0 }}>
          {CLASS_IDS.map((id) => <button key={id} className="chip-filter" aria-pressed={classId === id} onClick={() => setClassId(id)}>{CLASSES[id].name}</button>)}
        </div>
        <LangToggle lang={lang} setLang={setLang} />
      </div>
      {!features ? <span className="hint">Cargando rasgos…</span> : (
        <>
          <Tile className="traits-tile class-features">
            <b className="origin-name">{CLASSES[classId].name}</b>
            <Levels list={classFeatureList(features, classId)} en={en} />
          </Tile>
          <Tile className="traits-tile class-features">
            <b className="origin-name">{sub}</b>
            <span className="hint">Subclase del SRD 5.2; las demás del Manual del Jugador no se incluyen.</span>
            <Levels list={features.filter((f) => f.classId === classId && f.subclass === sub)} en={en} />
          </Tile>
        </>
      )}
    </>
  );
}
