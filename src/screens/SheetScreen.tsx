import { CLASSES, subtitleOf } from "../data/classes";
import { useState } from "react";
import { abilityMod, fmt, saveBonus } from "../lib/calc";
import { ABILITIES, type AbilityKey } from "../types/character";
import { Label, Tile } from "../components/ui/Primitives";
import { ClassPanel } from "./ClassPanel";
import { SkillsPanel } from "./SkillsPanel";
import { DeathSaves } from "./DeathSaves";
import { RestDialog } from "./RestDialog";
import type { RestKind } from "../lib/rest";
import { useStore } from "../state/store";
import { useHoldRepeat } from "../lib/useHoldRepeat";
import { changeHp } from "../lib/hp";

/**
 * Hoja de personaje — LAYOUT ÚNICO para todas las clases (aprobado).
 * Orden: encabezado · PG · panel de clase (primary) · [atributos | CA/INIC/VEL + panel secundario + salvaciones + habilidades] · turno.
 * Referencia visual: docs/design-refs/screens/Hoja*.dc.html y previews/*.png
 */
export function SheetScreen({ onCharacters }: { onCharacters: () => void }) {
  const { active: c, update } = useStore();
  const def = CLASSES[c.classId];
  const [selected, setSelected] = useState<AbilityKey | null>(null);
  const [resting, setResting] = useState<RestKind | null>(null);
  const hp = (d: number) => update((x) => changeHp(x, d));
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
          <div className="tile" style={{ width: 44, height: 44, background: "var(--lapis)", color: "var(--on-lapis)", alignItems: "center", justifyContent: "center", padding: 0, gap: 0 }}>
            <span className="label" style={{ color: "inherit", lineHeight: 1 }}>NV</span><span className="num" style={{ fontSize: 20 }}>{c.level}</span>
          </div>
        </div>
      </header>

      <Tile>
        <Label>Puntos de golpe</Label>
        <div className="row between">
          <span className="num" style={{ fontSize: 26 }}>{c.hp.current} <span style={{ fontSize: 13, color: "var(--muted)" }}>/ {c.hp.max}</span></span>
          <span className="row"><button className="btn icon" {...hpDown} aria-label="Quitar 1 PG (mantén pulsado para seguir)">−</button><button className="btn icon" {...hpUp} aria-label="Sumar 1 PG (mantén pulsado para seguir)">+</button></span>
        </div>
        <div style={{ height: 6, background: "var(--track)", borderRadius: 8 }}><div style={{ width: `${(100 * c.hp.current) / c.hp.max}%`, height: "100%", background: "var(--lapis)", borderRadius: 8 }} /></div>
      </Tile>

      {c.hp.current === 0 && <DeathSaves c={c} />}

      <ClassPanel spec={def.primary} c={c} />

      <div style={{ display: "grid", gridTemplateColumns: "74px 1fr", gap: 8 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {ABILITIES.map((a) => (
            <button
              key={a}
              className={`tile ability ${a === def.highlight ? "key" : ""}`}
              aria-pressed={selected === a}
              aria-label={`${a} ${fmt(abilityMod(c.abilities[a]))}: ver sus habilidades`}
              onClick={() => setSelected((x) => (x === a ? null : a))}
            >
              <span className="label" style={{ color: "inherit" }}>{a}</span>
              <span className="num" style={{ fontSize: 22 }}>{fmt(abilityMod(c.abilities[a]))}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{c.abilities[a]}</span>
            </button>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
          <div className="row" style={{ gap: 5 }}>
            {([["CA", c.armorClass], ["VEL.", c.speed]] as const).map(([l, v]) => (
              <Tile key={l} style={{ flex: 1, alignItems: "center", padding: 6, gap: 1 }}><Label>{l}</Label><span className="num" style={{ fontSize: 22 }}>{v}</span></Tile>
            ))}
          </div>
          <ClassPanel spec={def.secondary} c={c} />
          <Tile>
            <Label>Salvaciones</Label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 12 }}>
              {ABILITIES.map((a) => <div key={a} className={`row between ${selected === a ? "picked" : ""}`} style={{ fontSize: 12 }}><span>{c.saveProficiencies.includes(a) ? "●" : "○"} {a}</span><b>{fmt(saveBonus(c, a))}</b></div>)}
            </div>
          </Tile>
          <SkillsPanel c={c} ability={selected} onClear={() => setSelected(null)} />
        </div>
      </div>

      <div className="row between" style={{ marginTop: 4 }}>
        <Label>Turno</Label>
        <button className="text-btn" disabled={!anyUsed} onClick={newTurn}>Nuevo turno</button>
      </div>
      <section aria-label="Turno" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        {([["ACCIÓN", "action"], ["ADICIONAL", "bonus"], ["REACCIÓN", "reaction"]] as const).map(([l, k]) => (
          <button key={k} className={`btn ${c.turn[k] ? "spent" : "primary"}`} style={{ height: 56, padding: 0, fontSize: 11, letterSpacing: "0.02em" }} aria-pressed={c.turn[k]} onClick={() => turn(k)}>{l}<br /><small>{c.turn[k] ? "USADA" : "LIBRE"}</small></button>
        ))}
        <div className="tile" style={{ alignItems: "center", justifyContent: "center", height: 56 }}><Label>Mover</Label><b>{c.speed} ft</b></div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 4 }}>
        <button className="btn" onClick={() => setResting("short")}>Descanso corto</button>
        <button className="btn" onClick={() => setResting("long")}>Descanso largo</button>
      </div>
      {resting && <RestDialog kind={resting} onClose={() => setResting(null)} />}
    </div>
  );
}
