import { useState } from "react";
import { RichText } from "../components/RichText";
import { LangToggle } from "../components/ui/LangToggle";
import { Label, Tile } from "../components/ui/Primitives";
import { CLASSES } from "../data/classes";
import { CLASS_NAMES_EN, SUBCLASS_NAMES_EN } from "../data/classNamesEn";
import { SUBCLASSES } from "../data/origins";
import { SRD_SUBCLASS, byLevel, characterFeatures, classFeatureList, levelsLabel, useClassFeatures } from "../lib/classFeatures";
import { useStore } from "../state/store";
import type { Character, ClassId } from "../types/character";
import type { ClassFeature, ClassFeatureEn } from "../types/features";

const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

/** Un rasgo: nombre, niveles si se repite, subclase y texto (resumen en español o el original en inglés). */
function Feature({ f, en, showSub }: { f: ClassFeature; en?: Record<string, ClassFeatureEn>; showSub?: boolean }) {
  const orig = en?.[f.key];
  return (
    <div className="trait class-feature" lang={orig ? "en" : undefined}>
      <b>
        {orig?.name ?? f.name}
        {f.levels.length > 1 && <span className="feature-meta"> · {levelsLabel(f.levels, orig ? "en" : "es")}</span>}
        {showSub && f.subclass && <span className="feature-meta"> · {orig ? SUBCLASS_NAMES_EN[f.subclass] ?? f.subclass : f.subclass}</span>}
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
 * Hoja › Clase: los rasgos de clase y de subclase ganados hasta el nivel del personaje y, plegados,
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
        <LangToggle lang={lang} setLang={setLang} label="Idioma de los rasgos" />
      </div>
      {missingSubclass && (
        <span className="hint">Los rasgos de {missingSubclass} no están en la app: consúltalos en el Manual del Jugador. Aquí ves los de la clase.</span>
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

/** Reglas › Clases: los rasgos de cada clase por nivel y los de la subclase elegida (las cuatro del Manual). */
export function ClassCompendium() {
  // Se abre en la clase y la subclase del personaje activo.
  const active = useStore().active;
  const [classId, setClassId] = useState<ClassId>(active.classId);
  const [picked, setPicked] = useState<Partial<Record<ClassId, string>>>(active.subclass ? { [active.classId]: active.subclass } : {});
  const { features, lang, setLang, en } = useClassFeatures();
  const sub = picked[classId] ?? SRD_SUBCLASS[classId];
  const srd = sub === SRD_SUBCLASS[classId];
  return (
    <>
      <div className="row" style={{ gap: 6 }}>
        <div className="chips-scroll" role="group" aria-label="Clases" style={{ flex: 1, minWidth: 0 }}>
          {CLASS_IDS.map((id) => <button key={id} className="chip-filter" aria-pressed={classId === id} onClick={() => setClassId(id)}>{CLASSES[id].name}</button>)}
        </div>
        <LangToggle lang={lang} setLang={setLang} label="Idioma de los rasgos" />
      </div>
      {!features ? <span className="hint">Cargando rasgos…</span> : (
        <>
          <Tile className="traits-tile class-features">
            <b className="origin-name" lang={en ? "en" : undefined}>{en ? CLASS_NAMES_EN[classId] : CLASSES[classId].name}</b>
            <Levels list={classFeatureList(features, classId)} en={en} />
          </Tile>
          <Tile className="traits-tile class-features">
            <div className="chips-scroll" role="group" aria-label="Subclases">
              {SUBCLASSES[classId].map((s) => (
                <button key={s} className="chip-filter" aria-pressed={sub === s} onClick={() => setPicked((p) => ({ ...p, [classId]: s }))}>{s}</button>
              ))}
            </div>
            <b className="origin-name" lang={en ? "en" : undefined}>{en ? SUBCLASS_NAMES_EN[sub] ?? sub : sub}</b>
            <span className="hint">
              {srd ? "Subclase del SRD 5.2." : lang === "en" ? "Subclase del Manual del Jugador 2024." : "Resumen del Manual del Jugador 2024."}
            </span>
            <Levels list={features.filter((f) => f.classId === classId && f.subclass === sub)} en={en} />
          </Tile>
        </>
      )}
    </>
  );
}
