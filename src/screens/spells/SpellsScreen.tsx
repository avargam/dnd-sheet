import { useEffect, useMemo, useRef, useState } from "react";
import { Gems, Tile } from "../../components/ui/Primitives";
import { SPELLS_BY_ID } from "../../data/spells";
import { fmt, spellAttack, spellSaveDC } from "../../lib/calc";
import { knownSpells, isPrepared, ord, spellAbility } from "../../lib/spells";
import { useStore } from "../../state/store";
import { SpellCard } from "./SpellCard";

type Filter = "preparados" | "todos" | number;

/**
 * Conjuros — baraja de tarjetas (aprobada). Refs: docs/design-refs/screens/ConjurosBaraja.dc.html, BarajaMagaTexto.dc.html
 * Arriba, CD/ataque y espacios; filtros por nivel; tarjetas que se deslizan en horizontal.
 * Lanzar solo gasta el espacio y marca la parte del turno: la app no tira dados ni usa datos de rivales.
 */
export function SpellsScreen() {
  const { active: c, update } = useStore();
  const ability = spellAbility(c);
  const [filter, setFilter] = useState<Filter>("preparados");
  const [index, setIndex] = useState(0);
  const deck = useRef<HTMLDivElement>(null);

  const all = useMemo(() => knownSpells(c).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)), [c]);
  const levels = [...new Set(all.map((s) => s.level))];
  const list = all.filter((s) => (filter === "todos" ? true : filter === "preparados" ? isPrepared(c, s) : s.level === filter));

  // Al cambiar de filtro o de personaje, la baraja vuelve a la primera tarjeta.
  useEffect(() => { setIndex(0); deck.current?.scrollTo({ left: 0 }); }, [filter, c.id]);

  const onScroll = () => {
    const el = deck.current;
    if (!el || !el.firstElementChild) return;
    const step = (el.firstElementChild as HTMLElement).offsetWidth + 10;
    setIndex(Math.max(0, Math.min(list.length - 1, Math.round(el.scrollLeft / step))));
  };
  const goTo = (i: number) => {
    const el = deck.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
  };

  if (!ability) {
    return (
      <div className="screen">
        <header className="screen-header"><h1>Conjuros</h1></header>
        <Tile><p className="hint" style={{ margin: 0 }}>Tu clase no lanza conjuros.</p></Tile>
      </div>
    );
  }

  const slots = Object.entries(c.resources).filter(([k]) => k.startsWith("slot") || k === "pacto");
  const concentrating = c.concentration ? SPELLS_BY_ID[c.concentration] : undefined;

  return (
    <div className="screen">
      <header className="screen-header"><h1>Conjuros</h1></header>

      <Tile className="spell-summary">
        <div className="row between">
          <span className="label">{c.classId === "brujo" ? "Magia de pacto" : "Espacios"}</span>
          <span className="row" style={{ gap: 6 }}>
            <span className="chip num">CD {spellSaveDC(c, ability)}</span>
            <span className="chip num">ATQ {fmt(spellAttack(c, ability))}</span>
          </span>
        </div>
        <div className="slot-row">
          {slots.length === 0 && <span className="hint">Sin espacios a este nivel.</span>}
          {slots.map(([k, r]) => (
            <span key={k} className="row" style={{ gap: 2 }} aria-label={`${k === "pacto" ? "Pacto" : ord(+k.slice(4))}: ${r.current} de ${r.max}`}>
              <span className="slot-lvl">{k === "pacto" ? "Pacto" : ord(+k.slice(4))}</span>
              <Gems current={r.current} max={r.max} small />
            </span>
          ))}
        </div>
      </Tile>

      {concentrating && (
        <div className="tile concentration" role="status">
          <span><span className="label">Concentración</span> <b>{concentrating.name}</b></span>
          <button className="text-btn" onClick={() => update((x) => ({ ...x, concentration: undefined }))}>Terminar</button>
        </div>
      )}

      <div className="chips-scroll" role="group" aria-label="Filtrar conjuros">
        {(["preparados", "todos", ...levels] as Filter[]).map((f) => (
          <button key={String(f)} className="chip-filter" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "preparados" ? "Preparados" : f === "todos" ? "Todos" : f === 0 ? "Trucos" : ord(f)}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="hint" style={{ textAlign: "center" }}>No hay conjuros con este filtro.</p>
      ) : (
        <>
          <div className="deck" ref={deck} onScroll={onScroll} aria-label="Baraja de conjuros">
            {list.map((s, i) => <SpellCard key={s.id} spell={s} active={i === index} position={`${i + 1} de ${list.length}`} />)}
          </div>
          <div className="deck-dots" role="group" aria-label="Ir a la tarjeta">
            {list.map((s, i) => (
              <button key={s.id} className="deck-dot" aria-current={i === index} aria-label={s.name} onClick={() => goTo(i)}><span /></button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
