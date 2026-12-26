import { useState } from "react";
import { RichText } from "../../components/RichText";
import { areaWithAlt } from "../../lib/aoe";
import { TIME_LABEL, castOptions, castSpell, damageText, effectEn, healText, isPrepared, lookupSpell, ord, preparedCount, preparedMax, rollText, togglePrepared } from "../../lib/spells";
import { useStore } from "../../state/store";
import type { Spell, SpellEn } from "../../types/spells";
import { LazyAoeScene } from "./LazyAoeScene";
import { Icon } from "../../components/ui/Icon";

const TURN_LABEL = { action: "acción", bonus: "acción adicional", reaction: "reacción" } as const;
const COMPONENTS = [
  { key: "v", letter: "V", name: "Verbal", en: "Verbal" },
  { key: "s", letter: "S", name: "Somático", en: "Somatic" },
  { key: "m", letter: "M", name: "Material", en: "Material" },
] as const;
/** Rótulos de los datos de la tarjeta; en inglés, como en el original. */
const STAT = {
  es: { save: "Salvación", attack: "Ataque", heal: "Curación", damage: "Daño", area: "Área", range: "Alcance", duration: "Duración", conc: "Conc., " },
  en: { save: "Save", attack: "Attack", heal: "Healing", damage: "Damage", area: "Area", range: "Range", duration: "Duration", conc: "Concentration, up to " },
};

/** Nombre del conjuro: el original si se ve en inglés. */
export const spellName = (s: Spell, en?: SpellEn) => en?.name ?? s.name;

/** Escuela, nivel y tiempo de lanzamiento, como en la cabecera de la tarjeta. */
export const spellSubtitle = (s: Spell, en?: SpellEn) => en
  ? [en.school, s.level === 0 ? "cantrip" : `level ${s.level}`, en.time].join(", ")
  : [s.school, s.level === 0 ? "truco" : `nivel ${s.level}`, s.castTime ?? TIME_LABEL[s.time]].join(", ");

/** Círculo del nivel: «T» en los trucos. */
export function SpellLevel({ level, small }: { level: number; small?: boolean }) {
  return <span className={`spell-level num ${small ? "small" : ""}`} aria-label={level === 0 ? "Truco" : `Nivel ${level}`}>{level === 0 ? "T" : level}</span>;
}

/**
 * Una tarjeta de la baraja: datos calculados con tus stats, texto plegable y botón de lanzar.
 * Con `en`, el conjuro (nombre, datos y texto) se ve como en el original en inglés; los controles siguen en español.
 */
export function SpellCard({ spell: s, en, active, position }: { spell: Spell; en?: SpellEn; active: boolean; position: string }) {
  const name = spellName(s, en);
  return (
    <article className={`spell-card ${active ? "active" : ""}`} aria-roledescription="tarjeta" aria-label={`${name}, ${position}`} lang={en ? "en" : undefined}>
      <header className="spell-head">
        <div className="grow">
          <h2 className="spell-name">{name}</h2>
          <div className="spell-sub">{spellSubtitle(s, en)}</div>
        </div>
        <SpellLevel level={s.level} />
      </header>
      <SpellCardBody spell={s} en={en} active={active} />
    </article>
  );
}

/**
 * Todo lo de la tarjeta menos la cabecera: componentes, escena del área, datos, texto y botones. Lo usan la baraja y la
 * ficha que se abre desde la cuadrícula (`open`: el texto empieza desplegado; `onCast`: tras lanzar, la ficha se cierra).
 */
export function SpellCardBody({ spell: s, en, active, open = false, onCast }: { spell: Spell; en?: SpellEn; active: boolean; open?: boolean; onCast?: () => void }) {
  const { active: c, update } = useStore();
  const options = castOptions(c, s);
  const firstAvailable = options.find((o) => o.current > 0) ?? options[0];
  const [slotKey, setSlotKey] = useState(firstAvailable?.key);
  const [expanded, setExpanded] = useState(open);

  const chosen = options.find((o) => o.key === slotKey) ?? firstAvailable;
  const slotLevel = chosen?.level ?? s.level;
  const prepared = isPrepared(c, s);
  const full = preparedMax(c) > 0 && preparedCount(c) >= preparedMax(c);
  const roll = rollText(c, s);
  const effect = damageText(c, s, slotLevel) ?? healText(c, s, slotLevel);
  const turnUsed = s.time !== "minute" && c.turn[s.time];
  const noSlot = s.level > 0 && (!chosen || chosen.current <= 0);
  const breaksConcentration = s.concentration && c.concentration && c.concentration !== s.id ? lookupSpell(c, c.concentration)?.name : undefined;

  const range = en?.range ?? s.range;
  const area = s.area && (en ? areaWithAlt(s.area, s.areaAlt, "en") + (s.areaFrom === "self" ? " from you" : "") : areaWithAlt(s.area, s.areaAlt) + (s.areaFrom === "self" ? " desde ti" : ""));
  const material = en ? /\bM \((.+)\)$/.exec(en.components)?.[1] : typeof s.components.m === "string" ? s.components.m : undefined;
  const text = en?.text ?? s.text;
  const higher = en ? en.higher : s.higher;
  const L = STAT[en ? "en" : "es"];
  const stats: [string, string, boolean?][] = [];
  if (roll) stats.push([s.save ? L.save : L.attack, roll.replace(/^ATK /, ""), true]);
  if (effect) stats.push([s.heal ? L.heal : L.damage, en ? effectEn(effect) : effect]);
  stats.push(area ? [L.area, area] : [L.range, range]);
  if (s.area && s.areaFrom === "point") stats.push([L.range, range]);
  stats.push([L.duration, (s.concentration ? L.conc : "") + (en ? (s.concentration ? en.duration.toLowerCase() : en.duration) : s.duration)]);

  const cast = (ritual = false) => {
    update((x) => castSpell(x, s, chosen?.key, { ritual }));
    onCast?.();
  };
  // El botón dice «Lanzar» y, debajo, qué marca o gasta (o por qué no se puede).
  const castNote = turnUsed
    ? `ya usaste tu ${TURN_LABEL[s.time as keyof typeof TURN_LABEL]}`
    : s.level === 0
      ? s.time === "minute" ? null : `marca ${TURN_LABEL[s.time]}`
      : noSlot
        ? options.length ? <>sin <i>slots</i> de ese nivel</> : <>no tienes <i>slots</i> para este nivel</>
        : chosen!.key === "pacto"
          ? <>gasta <i>slot</i> de pacto</>
          : chosen!.key.startsWith("libre:")
            ? <>sin <i>slot</i>; quedan {chosen!.current - 1}</>
          : chosen!.key === "enfoque"
            ? "gasta 1 punto de enfoque"
          : <>gasta <i>slot</i> de <span className="digits">{ord(chosen!.level)}</span></>;
  const ritualButton = <button className="btn stacked" onClick={() => cast(true)}>Lanzar como ritual<small>10 min más, sin <i>slot</i></small></button>;

  return (
    <>
      <div className="row wrap gap-3">
        {COMPONENTS.filter((k) => s.components[k.key]).map((k) => (
          <span key={k.key} className="comp-chip"><span className="comp-letter num" aria-hidden>{k.letter}</span>{en ? k.en : k.name}</span>
        ))}
        {s.ritual && <span className="chip">Ritual</span>}
      </div>
      {material && <div className="spell-sub">M: {material}{/[.)]$/.test(material) ? "" : "."}</div>}

      {s.area && (active ? <LazyAoeScene shape={s.area} alt={s.areaAlt} from={s.areaFrom} lang={en ? "en" : "es"} /> : <div className="aoe-scene" aria-hidden />)}

      <div className="spell-stats">
        {stats.map(([k, v, accent]) => (
          <div key={k}><span className="label">{k}</span><b className={accent ? "accent" : undefined}>{v}</b></div>
        ))}
      </div>

      <div className={`spell-text ${expanded ? "open" : ""}`}>
        {/* Cerrado, solo el primer párrafo (las invocaciones traen después el perfil del espíritu). */}
        <RichText text={expanded ? text : text.split(/\n{2,}/)[0]} />
        {expanded && higher && (en
          ? <RichText text={higher} lead={<b>{s.level === 0 ? "Cantrip Upgrade." : "Using a Higher-Level Spell Slot."}</b>} />
          : <RichText text={higher} lead={<b>{s.level === 0 ? "Mejora de truco." : "A niveles superiores."}</b>} />)}
        {(higher || text.length > 150) && (
          <button className="link-btn" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
            {expanded ? "Ocultar texto" : "Leer texto completo"} <Icon name={expanded ? "up" : "down"} size={12} />
          </button>
        )}
      </div>

      {s.level > 0 && !prepared ? (
        <>
          <p className="hint flush">
            {full ? `No está preparado y ya tienes ${preparedMax(c)} preparados: quita uno para prepararlo.` : "No está preparado: prepáralo para poder lanzarlo."}
          </p>
          {s.ritual && c.classId === "mago" && ritualButton}
          <button className="btn" disabled={full} onClick={() => update((x) => togglePrepared(x, s.id))}>Preparar</button>
        </>
      ) : (
        <>
          {options.length > 1 && (
            <div className="cast-with">
              <span className="label">Lanzar con</span>
              <div className="cast-options" role="radiogroup" aria-label="Slot de conjuro">
                {options.map((o) => (
                  <button key={o.key} role="radio" aria-checked={o.key === chosen?.key} className="btn cast-option stacked" disabled={o.current <= 0} onClick={() => setSlotKey(o.key)}>
                    {o.key === "pacto" ? "Pacto" : o.key.startsWith("libre:") ? "Gratis" : o.key === "enfoque" ? "Enfoque" : ord(o.level)}
                    <small>quedan {o.current}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          {breaksConcentration && !turnUsed && !noSlot && <p className="hint flush">Al lanzarlo dejas de concentrarte en {breaksConcentration}.</p>}
          <button className="btn primary stacked" disabled={turnUsed || noSlot} onClick={() => cast()}>Lanzar{castNote && <small>{castNote}</small>}</button>
          {s.ritual && ritualButton}
          {s.level > 0 && <button className="text-btn flush center" onClick={() => update((x) => togglePrepared(x, s.id))}>Quitar de preparados</button>}
        </>
      )}
    </>
  );
}
