import { useState, type ReactNode } from "react";
import { Deck } from "../../components/ui/Deck";
import { Gems, Tile } from "../../components/ui/Primitives";
import { focusDC, techniquesFor, unarmedAttack, unarmedDamage, type FocusTechnique } from "../../data/focus";
import { fmt } from "../../lib/calc";
import { canUseFocus, spendFocus } from "../../lib/focus";
import { martialArtsDie } from "../../lib/resources";
import { knownSpells } from "../../lib/spells";
import { useStore } from "../../state/store";
import { SpellsScreen } from "./SpellsScreen";

/**
 * Pestaña del monje: Enfoque y, si tiene conjuros (de su especie, una dote, su subclase o añadidos a mano), Conjuros.
 */
export function MonkTab() {
  const { active: c } = useStore();
  const [view, setView] = useState<"enfoque" | "conjuros">("enfoque");
  if (knownSpells(c).length === 0) return <FocusScreen />;
  const tabs = (
    <div className="seg-tabs" role="tablist" aria-label="Enfoque o conjuros">
      {(["enfoque", "conjuros"] as const).map((v) => (
        <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}>{v === "enfoque" ? "Enfoque" : "Conjuros"}</button>
      ))}
    </div>
  );
  return view === "enfoque" ? <FocusScreen tabs={tabs} /> : <SpellsScreen tabs={tabs} />;
}

/**
 * Enfoque — la pestaña Conjuros del monje. Refs: docs/design-refs/screens/BarajaMonjeRafaga.dc.html, BarajaMonjeViento.dc.html
 * Misma baraja que los conjuros, con las técnicas que gastan puntos de enfoque.
 */
export function FocusScreen({ tabs }: { tabs?: ReactNode } = {}) {
  const { active: c } = useStore();
  const focus = c.resources.enfoque;
  const list = techniquesFor(c);

  return (
    <div className="screen">
      <header className="screen-header"><h1>Enfoque</h1></header>
      {tabs}

      <Tile className="spell-summary">
        <div className="row between">
          <span className="row" style={{ gap: 8 }}>
            <span className="label">Enfoque {focus ? `· ${focus.current} de ${focus.max}` : ""}</span>
            {focus && <Gems current={focus.current} max={focus.max} small />}
          </span>
          <span className="row" style={{ gap: 6 }}>
            <span className="chip num">DC {focusDC(c)}</span>
            <span className="chip num">ATK {fmt(unarmedAttack(c))}</span>
          </span>
        </div>
      </Tile>

      {list.length === 0 ? (
        <Tile><p className="hint" style={{ margin: 0 }}>Las técnicas de enfoque llegan a nivel 2.</p></Tile>
      ) : (
        <Deck items={list} label="Técnicas de enfoque" resetKey={c.id}
          renderCard={(t, active, position) => <FocusCard tech={t} active={active} position={position} />} />
      )}

      <Tile className="item-row">
        <span className="spell-level num digits" style={{ width: 30, height: 30, fontSize: 13 }} aria-hidden>◎</span>
        <span style={{ flex: 1 }}><b>Golpe sin armas</b> <span className="spell-sub">· dado {martialArtsDie(c)}</span></span>
        <span className="rule-badge">{fmt(unarmedAttack(c))}</span>
        <b>{unarmedDamage(c)}</b>
      </Tile>
    </div>
  );
}

function FocusCard({ tech: t, active, position }: { tech: FocusTechnique; active: boolean; position: string }) {
  const { active: c, update } = useStore();
  return (
    <article className={`spell-card ${active ? "active" : ""}`} aria-roledescription="tarjeta" aria-label={`${t.name}, ${position}`}>
      <header className="spell-head">
        <div style={{ minWidth: 0 }}>
          <h2 className="spell-name">{t.name}</h2>
          <div className="spell-sub">Monje · Nivel {t.level}</div>
        </div>
        <span className="spell-level num" aria-hidden>PE</span>
      </header>
      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        {t.tags.map((tag, i) => <span key={tag} className={i === 0 ? "comp-chip" : "chip"} style={i === 0 ? { paddingLeft: 10 } : undefined}>{tag}</span>)}
      </div>
      <div className="spell-stats">
        {t.stats(c).map(([k, v, accent]) => (
          <div key={k}><span className="label">{k}</span><b className={accent ? "accent" : undefined}>{v}</b></div>
        ))}
      </div>
      <div className="spell-text open"><p>{t.text(c)}</p></div>
      {t.uses.map((u) => (
        <button key={u.label} className={`btn ${u === t.uses[t.uses.length - 1] ? "primary" : ""}`} disabled={!canUseFocus(c, u)} onClick={() => update((x) => spendFocus(x, u))}>
          {u.turn && c.turn[u.turn] ? `${u.label.split(" · ")[0]} · ya usaste tu ${u.turn === "bonus" ? "acción adicional" : u.turn === "reaction" ? "reacción" : "acción"}` : u.label}
        </button>
      ))}
    </article>
  );
}
