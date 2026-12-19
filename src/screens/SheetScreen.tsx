import { CLASSES, subtitleOf } from "../data/classes";
import { useState } from "react";
import { abilityMod, fmt, saveBonus } from "../lib/calc";
import { ABILITIES, type AbilityKey } from "../types/character";
import { Label, Tile } from "../components/ui/Primitives";
import { ClassPanel } from "./ClassPanel";
import { SkillsPanel } from "./SkillsPanel";
import { DeathSaves } from "./DeathSaves";
import { TraitsPanel } from "./TraitsPanel";
import { ClassFeaturesPanel } from "./ClassFeatures";
import { RestDialog } from "./RestDialog";
import { LevelUpSheet } from "./character/LevelUpSheet";
import type { RestKind } from "../lib/rest";
import { useStore } from "../state/store";
import { useHoldRepeat } from "../lib/useHoldRepeat";
import { changeHp, effectiveAc } from "../lib/hp";
import { AcDialog } from "./AcDialog";
import { InitiativeDialog } from "./InitiativeDialog";
import { initiative } from "../lib/initiative";
import { useMediaQuery, WIDE } from "../lib/useMediaQuery";
import { attacks, unarmedStrike } from "../lib/attacks";
import { lookupSpell } from "../lib/spells";

/**
 * Hoja de personaje — LAYOUT ÚNICO para todas las clases (aprobado).
 * Orden: encabezado · HP · panel de clase (primary) · [atributos | AC/SPEED + panel secundario + salvaciones + habilidades] · turno.
 * En tablet vertical la misma información se reparte en una rejilla más ancha (ver .sheet-grid en global.css).
 * Referencia visual: docs/design-refs/screens/Hoja*.dc.html y previews/*.png
 */
export function SheetScreen({ onCharacters }: { onCharacters: () => void }) {
  const { active: c, update } = useStore();
  const def = CLASSES[c.classId];
  const [selected, setSelected] = useState<AbilityKey | null>(null);
  const wide = useMediaQuery(WIDE);
  const [resting, setResting] = useState<RestKind | null>(null);
  const [levelingUp, setLevelingUp] = useState(false);
  // En teléfono, la hoja se divide en tres pestañas; en tablet cabe todo y los rasgos van al final.
  const [view, setView] = useState<"combate" | "rasgos" | "clase">("combate");
  const showCombat = wide || view === "combate";
  const showTraits = wide || view === "rasgos";
  const showClass = wide || view === "clase";
  const [editingAc, setEditingAc] = useState(false);
  const [showingInit, setShowingInit] = useState(false);
  const ini = initiative(c);
  const iniAdv = ini.advantage.length > 0;
  // El + pasado el máximo suma HP temporales; el − (daño) los gasta primero.
  const hp = (d: number) => update((x) => changeHp(x, d, { overflowToTemp: true }));
  const hpDown = useHoldRepeat(() => hp(-1));
  const hpUp = useHoldRepeat(() => hp(1));
  const turn = (k: keyof typeof c.turn) => update((x) => ({ ...x, turn: { ...x.turn, [k]: !x.turn[k] } }));
  const anyUsed = c.turn.action || c.turn.bonus || c.turn.reaction;
  const newTurn = () => update((x) => ({ ...x, turn: { action: false, bonus: false, reaction: false } }));

  return (
    <div className="screen">
      <header className="screen-header">
        <button className="char-switch" onClick={onCharacters} aria-label={`${c.name}, ${subtitleOf(c)}. Cambiar o editar personaje`}>
          <span style={{ minWidth: 0 }}>
            <h1>{c.name}</h1>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{subtitleOf(c)}</div>
          </span>
          <svg className="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
        </button>
        <div className="row" style={{ gap: 6, marginBottom: -4, flex: "none" }}>
          <button
            className="inspiration"
            aria-pressed={c.heroicInspiration}
            aria-label={`Inspiración heroica: ${c.heroicInspiration ? "la tienes" : "no la tienes"}`}
            title="Inspiración heroica"
            onClick={() => update((x) => ({ ...x, heroicInspiration: !x.heroicInspiration }))}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M12 2.5l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.8l-5.8 3.5 1.6-6.6-5.2-4.4 6.8-.5z" /></svg>
          </button>
          {wide && c.level < 20 && <button className="btn level-up-btn" onClick={() => setLevelingUp(true)}>Subir a nivel {c.level + 1}</button>}
          <button className="tile level-badge" onClick={() => setLevelingUp(true)}
            aria-label={c.level < 20 ? `Nivel ${c.level}. Subir a nivel ${c.level + 1}` : `Nivel ${c.level}`}>
            <span className="label" style={{ color: "inherit", lineHeight: 1 }}>NV</span><span className="num" style={{ fontSize: 20 }}>{c.level}</span>
            {c.level < 20 && <span className="level-badge-plus" aria-hidden>+</span>}
          </button>
        </div>
      </header>

      {!wide && (
        <div className="seg-tabs three" role="tablist" aria-label="Secciones de la hoja">
          {(["combate", "rasgos", "clase"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}>{{ combate: "Combate", rasgos: "Rasgos", clase: "Clase" }[v]}</button>
          ))}
        </div>
      )}

      {showCombat && <>
      {/* Rejilla de la hoja: en teléfono, atributos en columna a la izquierda y el resto a la derecha;
          en tablet (.sheet-grid con @media), HP junto a AC/SPEED, los dos paneles de clase lado a lado,
          atributos en fila con sus salvaciones debajo y todas las habilidades en columnas. */}
      <div className={`sheet-grid ${c.hp.current === 0 ? "dying" : ""}`}>
        <div className="sg-hp">
        <Tile className="sg-hp-tile">
          <Label>HP</Label>
          <div className="row between">
            <span className="num hp-value">
              {c.hp.current} <span className="hp-max">/ {c.hp.max}</span>
              {c.hp.temp > 0 && <span className="hp-temp" aria-label={`y ${c.hp.temp} HP temporales`}> +{c.hp.temp} temp</span>}
            </span>
            <span className="row">
              <button className="btn icon" {...hpDown} aria-label={`Quitar 1 HP${c.hp.temp > 0 ? " (primero los temporales)" : ""} (mantén pulsado para seguir)`}>−</button>
              <button className="btn icon" {...hpUp} aria-label={`Sumar 1 HP${c.hp.current === c.hp.max ? " temporal" : ""} (mantén pulsado para seguir)`}>+</button>
            </span>
          </div>
          <div style={{ height: 6, background: "var(--track)", borderRadius: 8 }}><div style={{ width: `${(100 * c.hp.current) / c.hp.max}%`, height: "100%", background: "var(--lapis)", borderRadius: 8 }} /></div>
          {c.concentration && (
            <span className="hint conc-hint">
              Concentrado en <b>{lookupSpell(c, c.concentration)?.name ?? "un conjuro"}</b>. Si recibes daño: salvación de CON, DC 10 o la mitad del daño (máx. 30). A 0 HP se pierde.
            </span>
          )}
        </Tile>
        {c.hp.current === 0 && <div className="sg-death"><DeathSaves c={c} /></div>}
        </div>

        <div className="sg-primary"><ClassPanel spec={def.primary} c={c} /></div>

        <div className="sg-abilities">
          {ABILITIES.map((a) => (
            <button
              key={a}
              className={`tile ability ${a === def.highlight ? "key" : ""}`}
              aria-pressed={selected === a}
              aria-label={`${a} ${fmt(abilityMod(c.abilities[a]))}: ver sus habilidades`}
              onClick={() => setSelected((x) => (x === a ? null : a))}
            >
              <span className="label" style={{ color: "inherit" }}>{a}</span>
              <span className="num ability-mod">{fmt(abilityMod(c.abilities[a]))}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{c.abilities[a]}</span>
            </button>
          ))}
        </div>
        <div className="sg-side">
          <div className="row sg-stats" style={{ gap: 5 }}>
            {/* AC: al tocarla se ajusta un modificador temporal (Escudo, cobertura…). */}
            <button className="tile ac-tile" style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 6, gap: 1 }}
              onClick={() => setEditingAc(true)} aria-label={`AC ${effectiveAc(c)}${c.acBonus ? `, con ${fmt(c.acBonus)} temporal` : ""}. Ajustar temporalmente`}>
              <Label>AC</Label>
              <span className={`num stat-value ${c.acBonus ? "ac-modified" : ""}`}>{effectiveAc(c)}</span>
              {!!c.acBonus && <span className="ac-temp">{fmt(c.acBonus)} temp</span>}
            </button>
            {/* Iniciativa: DEX y lo que sumen dotes y rasgos; al tocarla, el desglose. */}
            <button className="tile ac-tile" style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 6, gap: 1 }}
              onClick={() => setShowingInit(true)} aria-label={`Iniciativa ${fmt(ini.bonus)}${iniAdv ? " con ventaja" : ""}. Ver desglose`}>
              <Label>INIC</Label>
              <span className="num stat-value">{fmt(ini.bonus)}</span>
              {iniAdv && <span className="ac-temp">VENT</span>}
            </button>
            <Tile style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 6, gap: 1 }}><Label>SPEED</Label><span className="num stat-value">{c.speed}</span></Tile>
          </div>
          <div className="sg-secondary"><ClassPanel spec={def.secondary} c={c} /></div>
          <Tile className="sg-saves">
            <Label>Salvaciones</Label>
            <div className="saves-grid">
              {ABILITIES.map((a) => <div key={a} className={`row between save-row ${selected === a ? "picked" : ""}`}><span>{c.saveProficiencies.includes(a) ? "●" : "○"} {a}</span><b>{fmt(saveBonus(c, a))}</b></div>)}
            </div>
          </Tile>
          <div className="sg-skills"><SkillsPanel c={c} ability={selected} onClear={() => setSelected(null)} all={wide} /></div>
        </div>
      </div>

      <AttacksTile />

      <div className="row between" style={{ marginTop: 4 }}>
        <Label>Turno</Label>
        <button className="text-btn" disabled={!anyUsed} onClick={newTurn}>Nuevo turno</button>
      </div>
      <section aria-label="Turno" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        {([["ACCIÓN", "action"], ["ADICIONAL", "bonus"], ["REACCIÓN", "reaction"]] as const).map(([l, k]) => (
          <button key={k} className={`btn turn-btn ${c.turn[k] ? "spent" : "primary"}`} style={{ height: 56, padding: 0, fontSize: 11, letterSpacing: "0.02em" }} aria-pressed={c.turn[k]} onClick={() => turn(k)}>{l}<br /><small>{c.turn[k] ? "USADA" : "LIBRE"}</small></button>
        ))}
        <div className="tile turn-btn" style={{ alignItems: "center", justifyContent: "center", height: 56 }}><Label>Mover</Label><b>{c.speed} ft</b></div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 4 }}>
        <button className="btn" onClick={() => setResting("short")}>Descanso corto</button>
        <button className="btn" onClick={() => setResting("long")}>Descanso largo</button>
      </div>
      </>}
      {showTraits && <TraitsPanel c={c} />}
      {showClass && <ClassFeaturesPanel c={c} />}
      {resting && <RestDialog kind={resting} onClose={() => setResting(null)} />}
      {editingAc && <AcDialog onClose={() => setEditingAc(false)} />}
      {showingInit && <InitiativeDialog onClose={() => setShowingInit(false)} />}
      {levelingUp && <LevelUpSheet onClose={() => setLevelingUp(false)} />}
    </div>
  );
}

/** Ataques con las armas equipadas: bono de ataque y daño ya calculados (la app no tira dados). Se equipan en Objetos. */
function AttacksTile() {
  const { active: c } = useStore();
  const list = attacks(c);
  // El golpe sin armas siempre está: con su daño y las opciones de Agarrar y Empujar.
  const u = unarmedStrike(c);
  // El monje puede usar DEX para la DC (Artes marciales).
  const save = `Salvación STR o DEX${u.dcAbility === "DEX" ? " · DC con DEX" : ""}`;
  return (
    <Tile className="attacks">
      <Label>Ataques</Label>
      {list.map((a) => (
        <div key={a.id} className="attack-row">
          <span className="attack-name">
            {a.name}
            <small>
              {a.ability}{a.proficient ? "" : " · sin competencia"}{a.range ? ` · ${a.range} ft` : ""}{a.mastery ? ` · ${a.mastery}` : ""}
            </small>
          </span>
          <b className="num attack-hit" aria-label={`ataque ${fmt(a.toHit)}`}>{fmt(a.toHit)}</b>
          <span className="attack-dmg">{a.damage}{a.twoHanded && <small>{a.twoHanded} a dos manos</small>}</span>
        </div>
      ))}
      <div className="attack-row">
        <span className="attack-name">Golpe sin armas<small>{u.ability}{u.source ? ` · ${u.source}` : ""}</small></span>
        <b className="num attack-hit" aria-label={`ataque ${fmt(u.toHit)}`}>{fmt(u.toHit)}</b>
        <span className="attack-dmg">{u.damage}{u.alt && <small>{u.alt}</small>}</span>
      </div>
      <div className="attack-row">
        <span className="attack-name">Agarrar<small>{save}</small></span>
        <b className="num attack-hit attack-dc" aria-label={`DC ${u.dc}`}>DC {u.dc}</b>
        <span className="attack-dmg">Agarrado<small>Hasta una talla más que tú</small></span>
      </div>
      <div className="attack-row">
        <span className="attack-name">Empujar<small>{save}</small></span>
        <b className="num attack-hit attack-dc" aria-label={`DC ${u.dc}`}>DC {u.dc}</b>
        <span className="attack-dmg">5 ft o derribado<small>Hasta una talla más que tú</small></span>
      </div>
      {[...u.notes, ...u.grappleNotes].map((n) => <span key={n} className="hint attack-note">{n}</span>)}
    </Tile>
  );
}
