import { Suspense, lazy, useState } from "react";
import { areaLabel, type AoeShape } from "../../lib/aoe";
import { TIME_LABEL, castOptions, castSpell, damageText, healText, isPrepared, lookupSpell, ord, preparedCount, preparedMax, rollText, togglePrepared } from "../../lib/spells";
import { useStore } from "../../state/store";
import type { Spell } from "../../types/spells";

// three.js pesa ~500 kB: la escena se carga aparte la primera vez que se ve una tarjeta con área.
const AoeScene = lazy(() => import("./AoeScene").then((m) => ({ default: m.AoeScene })));

/** Medida que se acota en la escena: largo del cono o línea, lado del cubo o radio. */
const dimension = (a: AoeShape) => `${a.kind === "cone" || a.kind === "line" ? a.length : a.kind === "cube" ? a.side : a.radius} ft`;

const TURN_LABEL = { action: "acción", bonus: "acción adicional", reaction: "reacción" } as const;
const COMPONENTS = [
  { key: "v", letter: "V", name: "Verbal" },
  { key: "s", letter: "S", name: "Somático" },
  { key: "m", letter: "M", name: "Material" },
] as const;

/** Una tarjeta de la baraja: datos calculados con tus stats, texto plegable y botón de lanzar. */
export function SpellCard({ spell: s, active, position }: { spell: Spell; active: boolean; position: string }) {
  const { active: c, update } = useStore();
  const options = castOptions(c, s);
  const firstAvailable = options.find((o) => o.current > 0) ?? options[0];
  const [slotKey, setSlotKey] = useState(firstAvailable?.key);
  const [expanded, setExpanded] = useState(false);

  const chosen = options.find((o) => o.key === slotKey) ?? firstAvailable;
  const slotLevel = chosen?.level ?? s.level;
  const prepared = isPrepared(c, s);
  const full = preparedMax(c) > 0 && preparedCount(c) >= preparedMax(c);
  const roll = rollText(c, s);
  const effect = damageText(c, s, slotLevel) ?? healText(c, s, slotLevel);
  const turnUsed = s.time !== "minute" && c.turn[s.time];
  const noSlot = s.level > 0 && (!chosen || chosen.current <= 0);
  const breaksConcentration = s.concentration && c.concentration && c.concentration !== s.id ? lookupSpell(c, c.concentration)?.name : undefined;

  const subtitle = [s.school, s.level === 0 ? "Truco" : `Nivel ${s.level}`, s.castTime ?? TIME_LABEL[s.time]].join(" · ");
  const stats: [string, string, boolean?][] = [];
  if (roll) stats.push([s.save ? "Salvación" : "Ataque", roll.replace(/^ATQ /, ""), true]);
  if (effect) stats.push([s.heal ? "Curación" : "Daño", effect]);
  stats.push(s.area ? ["Área", areaLabel(s.area) + (s.areaFrom === "self" ? " desde ti" : "")] : ["Alcance", s.range]);
  if (s.area && s.areaFrom === "point") stats.push(["Alcance", s.range]);
  stats.push(["Duración", (s.concentration ? "Conc., " : "") + s.duration]);

  const cast = (ritual = false) => update((x) => castSpell(x, s, chosen?.key, { ritual }));
  const castLabel = turnUsed
    ? `Ya usaste tu ${TURN_LABEL[s.time as keyof typeof TURN_LABEL]}`
    : s.level === 0
      ? `Lanzar${s.time === "minute" ? "" : ` · marca ${TURN_LABEL[s.time]}`}`
      : noSlot
        ? options.length ? "Sin espacios de ese nivel" : "No tienes espacios para este nivel"
        : chosen!.key === "pacto"
          ? "Lanzar · gasta espacio de pacto"
          : <>Lanzar · gasta espacio de <span className="digits">{ord(chosen!.level)}</span></>;

  return (
    <article className={`spell-card ${active ? "active" : ""}`} aria-roledescription="tarjeta" aria-label={`${s.name}, ${position}`}>
      <header className="spell-head">
        <div style={{ minWidth: 0 }}>
          <h2 className="spell-name">{s.name}</h2>
          <div className="spell-sub">{subtitle}</div>
        </div>
        <span className="spell-level num" aria-label={s.level === 0 ? "Truco" : `Nivel ${s.level}`}>{s.level === 0 ? "T" : s.level}</span>
      </header>

      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        {COMPONENTS.filter((k) => s.components[k.key]).map((k) => (
          <span key={k.key} className="comp-chip"><span className="comp-letter num" aria-hidden>{k.letter}</span>{k.name}</span>
        ))}
        {s.ritual && <span className="chip">Ritual</span>}
      </div>
      {typeof s.components.m === "string" && <div className="spell-sub">M: {s.components.m}.</div>}

      {s.area && (active
        ? <Suspense fallback={<div className="aoe-scene" aria-hidden />}><AoeScene shape={s.area} from={s.areaFrom} label={dimension(s.area)} /></Suspense>
        : <div className="aoe-scene" aria-hidden />)}

      <div className="spell-stats">
        {stats.map(([k, v, accent]) => (
          <div key={k}><span className="label">{k}</span><b className={accent ? "accent" : undefined}>{v}</b></div>
        ))}
      </div>

      <div className={`spell-text ${expanded ? "open" : ""}`}>
        <p>{s.text}</p>
        {expanded && s.higher && <p><b>{s.level === 0 ? "Mejora de truco." : "A niveles superiores."}</b> {s.higher}</p>}
        {(s.higher || s.text.length > 150) && (
          <button className="link-btn" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
            {expanded ? "Ocultar texto ▴" : "Leer texto completo ▾"}
          </button>
        )}
      </div>

      {s.level > 0 && !prepared ? (
        <>
          <p className="hint" style={{ margin: 0 }}>
            {full ? `No está preparado y ya tienes ${preparedMax(c)} preparados: quita uno para prepararlo.` : "No está preparado: prepáralo para poder lanzarlo."}
          </p>
          {s.ritual && c.classId === "mago" && <button className="btn" onClick={() => cast(true)}>Lanzar como ritual · +10 min, sin espacio</button>}
          <button className="btn" disabled={full} onClick={() => update((x) => togglePrepared(x, s.id))}>Preparar</button>
        </>
      ) : (
        <>
          {options.length > 1 && (
            <div className="cast-with">
              <span className="label">Lanzar con</span>
              <div className="cast-options" role="radiogroup" aria-label="Espacio">
                {options.map((o) => (
                  <button key={o.key} role="radio" aria-checked={o.key === chosen?.key} className="btn cast-option" disabled={o.current <= 0} onClick={() => setSlotKey(o.key)}>
                    {o.key === "pacto" ? "Pacto" : ord(o.level)} · {o.current}
                  </button>
                ))}
              </div>
            </div>
          )}
          {breaksConcentration && !turnUsed && !noSlot && <p className="hint" style={{ margin: 0 }}>Al lanzarlo dejas de concentrarte en {breaksConcentration}.</p>}
          <button className="btn primary" disabled={turnUsed || noSlot} onClick={() => cast()}>{castLabel}</button>
          {s.ritual && <button className="btn" onClick={() => cast(true)}>Lanzar como ritual · +10 min, sin espacio</button>}
          {s.level > 0 && <button className="text-btn" style={{ margin: 0, alignSelf: "center" }} onClick={() => update((x) => togglePrepared(x, s.id))}>Quitar de preparados</button>}
        </>
      )}
    </article>
  );
}
