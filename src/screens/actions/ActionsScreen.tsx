import { useMemo, useState } from "react";
import { Inline, plain } from "../../components/RichText";
import { Deck } from "../../components/ui/Deck";
import { Gems, Tile } from "../../components/ui/Primitives";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { KIND_LABEL, TURN_NAME, actionResources, combatActions, type ActionKind } from "../../data/actions";
import { resourceLabel } from "../../lib/resources";
import { isPrepared, knownSpells } from "../../lib/spells";
import { useStore } from "../../state/store";
import { SpellsSection } from "../spells/SpellsSection";
import { ActionCard } from "./ActionCard";
import { ActionGrid } from "./ActionGrid";
import { ViewToggle } from "../../components/ui/ViewToggle";
import { useCardView } from "../../lib/useCardView";

const KINDS: ActionKind[] = ["action", "bonus", "reaction", "other"];
const FILTER_LABEL: Record<ActionKind, string> = { action: "Acción", bonus: "Adicional", reaction: "Reacción", other: "Sin acción" };

/**
 * Acciones — lo que el personaje puede hacer en combate, en una baraja como la de conjuros (o en fichas, según la
 * vista elegida en la cabecera, que vale también para los conjuros), filtrada por la parte del turno. Debajo, sus
 * conjuros. Usar una acción solo marca la parte del turno y gasta su recurso.
 */
export function ActionsScreen() {
  const { active: c, update } = useStore();
  const [kind, setKind] = useState<ActionKind>("action");
  const { view, setView } = useCardView();
  const all = useMemo(() => combatActions(c), [c]);
  const list = all.filter((a) => a.kind === kind);
  const resources = actionResources(all).filter((k) => c.resources[k]?.max);
  const anyUsed = c.turn.action || c.turn.bonus || c.turn.reaction;
  // Conjuros preparados que se lanzan con esta parte del turno: están en su baraja, debajo.
  const spells = kind === "other" ? [] : knownSpells(c).filter((s) => s.time === kind && isPrepared(c, s));

  return (
    <div className="screen">
      <SectionHeader title="Acciones" actions={<>
        <button className="text-btn" disabled={!anyUsed} onClick={() => update((x) => ({ ...x, turn: { action: false, bonus: false, reaction: false } }))}>Nuevo turno</button>
        <ViewToggle view={view} setView={setView} />
      </>} />

      {resources.length > 0 && (
        <Tile className="spell-summary">
          <div className="slot-row">
            {resources.map((k) => {
              const r = c.resources[k];
              return (
                <span key={k} className="row gap-2" aria-label={`${plain(resourceLabel(k))}: ${r.current} de ${r.max}`}>
                  <span className="slot-lvl"><Inline text={resourceLabel(k)} /></span>
                  {r.max <= 10 ? <Gems current={r.current} max={r.max} small /> : <b className="num">{r.current}/{r.max}</b>}
                </span>
              );
            })}
          </div>
        </Tile>
      )}

      <div className="chips-scroll" role="group" aria-label="Parte del turno">
        {KINDS.map((k) => {
          const used = k !== "other" && c.turn[k];
          return (
            <button key={k} className={`chip-filter action-kind ${used ? "used" : ""}`} aria-pressed={kind === k} onClick={() => setKind(k)}
              aria-label={`${KIND_LABEL[k]}: ${all.filter((a) => a.kind === k).length}${used ? `, ya usaste tu ${TURN_NAME[k]}` : ""}`}>
              {FILTER_LABEL[k]} <span className="digits">{all.filter((a) => a.kind === k).length}</span>
              {used && <span className="action-kind-used" aria-hidden>usada</span>}
            </button>
          );
        })}
      </div>

      {view === "grid" ? (
        <ActionGrid actions={list} />
      ) : (
        <Deck items={list} label="Baraja de acciones" resetKey={`${c.id}:${kind}`}
          renderCard={(a, active, position) => <ActionCard action={a} active={active} position={position} />} />
      )}
      {spells.length > 0 && (
        <p className="hint flush">
          Conjuros de {TURN_NAME[kind as Exclude<ActionKind, "other">]} preparados: {spells.map((s) => s.name).join(", ")}. Están abajo.
        </p>
      )}

      <SpellsSection />
    </div>
  );
}
