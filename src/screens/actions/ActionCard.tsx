import { useState } from "react";
import { Inline, RichText, plain } from "../../components/RichText";
import { KIND_LABEL, TURN_NAME, type CombatAction } from "../../data/actions";
import { applyUse, canUse, costsOf } from "../../lib/actions";
import { useStore } from "../../state/store";
import type { Character } from "../../types/character";
import type { ActionUse } from "../../types/actions";
import { Icon } from "../../components/ui/Icon";

/** Letra del círculo de la cabecera: Acción, Adicional, Reacción o sin acción. */
export const ACTION_BADGE: Record<CombatAction["kind"], string> = { action: "A", bonus: "AA", reaction: "R", other: "★" };

/** Por qué no se puede usar: la parte del turno ya gastada o el recurso agotado. */
export const blockedReason = (c: Character, u: ActionUse) =>
  u.turn && c.turn[u.turn] ? `Ya usaste tu ${TURN_NAME[u.turn]}` : costsOf(u).some((x) => (c.resources[x.key]?.current ?? 0) < x.n) ? "No te quedan usos" : u.item ? "No te queda" : undefined;

/**
 * Una tarjeta de la baraja de acciones: de dónde sale, cuándo se usa, sus números y un botón por cada forma de
 * usarla. Usarla marca la parte del turno y gasta su recurso (la app no tira dados).
 */
export function ActionCard({ action: a, active, position }: { action: CombatAction; active: boolean; position: string }) {
  return (
    <article className={`spell-card action-card ${active ? "active" : ""}`} aria-roledescription="tarjeta" aria-label={`${plain(a.name)}, ${position}`}>
      <header className="spell-head">
        <div className="grow">
          <h2 className="spell-name"><Inline text={a.name} /></h2>
          <div className="spell-sub">{a.source}, {KIND_LABEL[a.kind].toLowerCase()}</div>
        </div>
        <span className="spell-level num" aria-hidden>{ACTION_BADGE[a.kind]}</span>
      </header>
      <ActionCardBody action={a} />
    </article>
  );
}

/**
 * Todo lo de la tarjeta menos la cabecera: etiquetas, datos, texto y un botón por uso. Lo usan la baraja y la ficha que
 * se abre desde la cuadrícula (`open`: el texto empieza desplegado; `onUse`: tras usarla, la ficha se cierra).
 */
export function ActionCardBody({ action: a, open = false, onUse }: { action: CombatAction; open?: boolean; onUse?: () => void }) {
  const { active: c, update } = useStore();
  const [expanded, setExpanded] = useState(open);
  const first = a.text.split(/\n{2,}/)[0];
  const long = first !== a.text || a.text.length > 180;

  return (
    <>
      {a.tags.length > 0 && (
        <div className="row wrap gap-3">
          {a.tags.map((t) => <span key={t} className="chip"><Inline text={t} /></span>)}
        </div>
      )}
      {a.stats.length > 0 && (
        <div className="spell-stats">
          {a.stats.map(([k, v, accent]) => (
            <div key={k}><span className="label">{k}</span><b className={accent ? "accent" : undefined}>{v}</b></div>
          ))}
        </div>
      )}
      <div className={`spell-text ${expanded || !long ? "open" : ""}`}>
        <RichText text={expanded ? a.text : first} />
        {long && (
          <button className="link-btn" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
            {expanded ? "Ocultar texto" : "Leer texto completo"} <Icon name={expanded ? "up" : "down"} size={12} />
          </button>
        )}
      </div>
      {a.uses.map((u, i) => {
        const why = !canUse(c, u) ? blockedReason(c, u) : undefined;
        return (
          <button key={`${u.label}|${u.note}`} className={`btn stacked ${i === a.uses.length - 1 ? "primary" : ""}`} disabled={!!why} onClick={() => { update((x) => applyUse(x, u)); onUse?.(); }}>
            <Inline text={u.label} />
            {(why || u.note) && <small><Inline text={why ? why.toLowerCase() : u.note!} /></small>}
          </button>
        );
      })}
    </>
  );
}
