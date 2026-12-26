import { useMemo, useState } from "react";
import { Deck } from "../../components/ui/Deck";
import { Gems, Tile } from "../../components/ui/Primitives";
import { fmt, spellAttack, spellSaveDC } from "../../lib/calc";
import { castingAbility, knownSpells, isPrepared, lookupSpell, ord, preparedCount, preparedMax, spellAbility } from "../../lib/spells";
import { PrepareSheet } from "./PrepareSheet";
import { useStore } from "../../state/store";
import { LangToggle } from "../../components/ui/LangToggle";
import { useSpellLang } from "../../lib/useSpellLang";
import { SpellCard } from "./SpellCard";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { useCardView } from "../../lib/useCardView";
import { SpellGrid } from "./SpellGrid";

type Filter = "preparados" | "todos" | number;

/**
 * Conjuros — baraja de tarjetas (aprobada), debajo de las acciones en la pestaña Acciones.
 * Refs: docs/design-refs/screens/ConjurosBaraja.dc.html, BarajaMagaTexto.dc.html
 * Arriba, DC/ataque y slots; filtros por nivel; tarjetas que se deslizan en horizontal o, con la vista de fichas
 * elegida en la cabecera de Acciones, una cuadrícula de fichas que abren la tarjeta en una hoja.
 * Lanzar solo gasta el slot y marca la parte del turno: la app no tira dados ni usa datos de rivales.
 * Sin conjuros (ni de la clase ni del origen) no se muestra.
 */
export function SpellsSection() {
  const { active: c, update } = useStore();
  // Sin lanzamiento de clase, la pestaña sigue sirviendo para los conjuros de la especie o de una dote.
  const ability = castingAbility(c);
  const classCaster = !!spellAbility(c);
  const [filter, setFilter] = useState<Filter>("preparados");
  const [preparing, setPreparing] = useState(false);
  const { view } = useCardView();

  // El mismo idioma que el compendio: en inglés, todas las tarjetas muestran el texto original.
  const { lang, setLang, en } = useSpellLang();
  const nameOf = (id: string, name: string) => en?.[id]?.name ?? name;
  const all = useMemo(() => knownSpells(c).sort((a, b) => a.level - b.level || nameOf(a.id, a.name).localeCompare(nameOf(b.id, b.name))), [c, en]);
  const levels = [...new Set(all.map((s) => s.level))];
  const list = all.filter((s) => (filter === "todos" ? true : filter === "preparados" ? isPrepared(c, s) : s.level === filter));

  if (!ability) return null;

  const slots = Object.entries(c.resources).filter(([k]) => k.startsWith("slot") || k === "pacto");
  const concentrating = c.concentration ? lookupSpell(c, c.concentration) : undefined;
  const max = preparedMax(c);

  return (
    <section className="actions-section" aria-labelledby="conjuros-title">
      <SectionHeader level={2} id="conjuros-title" title="Conjuros" actions={<>
        <LangToggle lang={lang} setLang={setLang} label="Idioma de los conjuros" />
        {max > 0 && (
          <button className="btn prep-open" onClick={() => setPreparing(true)} aria-label={`Preparar conjuros: ${preparedCount(c)} de ${max}`}>
            Preparar <span className="digits">{preparedCount(c)}/{max}</span>
          </button>
        )}
      </>} />

      <Tile className="spell-summary">
        <div className="row between">
          <span className="heading">{c.classId === "brujo" ? "Magia de pacto" : classCaster ? <i>Slots</i> : `De tu origen (${ability})`}</span>
          <span className="row gap-3">
            <span className="chip num">DC {spellSaveDC(c, ability)}</span>
            <span className="chip num">ATK {fmt(spellAttack(c, ability))}</span>
          </span>
        </div>
        <div className="slot-row">
          {slots.length === 0 && <span className="hint">{classCaster ? <>Sin <i>slots</i> a este nivel.</> : c.resources.enfoque ? <>Sin <i>slots</i>: los de nivel 1+ se lanzan con sus usos gratis o con enfoque.</> : <>Sin <i>slots</i>: los de nivel 1+ se lanzan con sus usos gratis.</>}</span>}
          {slots.map(([k, r]) => (
            <span key={k} className="row gap-1" aria-label={`${k === "pacto" ? "Pacto" : ord(+k.slice(4))}: ${r.current} de ${r.max}`}>
              <span className="slot-lvl">{k === "pacto" ? "Pacto" : ord(+k.slice(4))}</span>
              <Gems current={r.current} max={r.max} small />
            </span>
          ))}
        </div>
      </Tile>

      {concentrating && (
        <div className="tile concentration" role="status">
          <span><span className="label">Concentración</span> <b>{en?.[concentrating.id]?.name ?? concentrating.name}</b></span>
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
        <p className="hint empty">No hay conjuros con este filtro.</p>
      ) : view === "grid" ? (
        <SpellGrid spells={list} en={en} />
      ) : (
        <Deck items={list} label="Baraja de conjuros" resetKey={`${c.id}:${filter}`}
          renderCard={(s, active, position) => <SpellCard spell={s} en={en?.[s.id]} active={active} position={position} />} />
      )}
      {preparing && <PrepareSheet onClose={() => setPreparing(false)} />}
    </section>
  );
}
