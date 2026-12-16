import { useMemo, useState } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Switch } from "../../components/ui/Controls";
import { maxSpellLevel } from "../../lib/character";
import { PREP_RULE, alwaysPrepared, cantripsMax, isPrepared, lookupSpell, preparableSpells, preparedCount, preparedMax, toggleAlways, togglePrepared } from "../../lib/spells";
import { useStore } from "../../state/store";
import type { Spell } from "../../types/spells";

type Filter = "todos" | "preparados" | "sin";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "preparados", label: "Preparados" },
  { id: "sin", label: "Sin preparar" },
];

const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Preparar conjuros (propuesta aprobada, artboard «Conjuros › Preparar»): contador con el tope de la clase,
 * un interruptor por conjuro agrupado por nivel y los siempre preparados con candado, que no cuentan.
 * El mago prepara de su libro; el resto, de toda la lista de su clase hasta su nivel de espacio más alto.
 */
export function PrepareSheet({ onClose }: { onClose: () => void }) {
  const { active: c, update } = useStore();
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");

  const max = preparedMax(c);
  const count = preparedCount(c);
  const full = count >= max;
  const always = alwaysPrepared(c);
  const source = (id: string) => always.find((x) => x.id === id)?.source;
  const all = useMemo(() => preparableSpells(c, maxSpellLevel(c)), [c]);
  const cantrips = c.spells.known.filter((id) => lookupSpell(c, id)?.level === 0).length;

  const q = key(query.trim());
  const list = all.filter((s) => {
    if (q && !key(s.name).includes(q)) return false;
    if (filter === "preparados") return isPrepared(c, s);
    if (filter === "sin") return !isPrepared(c, s);
    return true;
  });
  const groups = [...new Set(list.map((s) => s.level))].map((level) => ({ level, spells: list.filter((s) => s.level === level) }));

  const status = full
    ? "Lleno: quita uno para preparar otro."
    : `Puedes preparar ${max - count} más.`;

  return (
    <BottomSheet title="Preparar conjuros" onClose={onClose} variant="sheet" wide>
      <div className="tile prep-summary">
        <div className="row between">
          <span className="label">Preparados</span>
          <span className={`num prep-count ${full ? "full" : ""}`}>{count} / {max}</span>
        </div>
        <div className="prep-bar" aria-hidden><div style={{ width: `${Math.min(100, (100 * count) / Math.max(1, max))}%` }} /></div>
        <span className="hint" role="status">{status} {PREP_RULE[c.classId]}</span>
        {cantripsMax(c) > 0 && <span className="hint">Trucos: {cantrips} de {cantripsMax(c)}, se eligen en el editor y siempre están listos.</span>}
      </div>

      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        <input className="field prep-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar conjuros" />
        <div className="row" role="group" aria-label="Filtrar" style={{ gap: 6 }}>
          {FILTERS.map((f) => (
            <button key={f.id} className="chip-filter" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
      </div>

      {groups.length === 0 && <p className="hint" style={{ textAlign: "center" }}>{all.length ? "Ningún conjuro con este filtro." : c.classId === "mago" ? "Tu libro está vacío: añade conjuros desde el editor o el compendio." : "Aún no tienes espacios de conjuro."}</p>}

      <div className="prep-groups">
        {groups.map((g) => (
          <section key={g.level} className="tile prep-group" aria-label={`Nivel ${g.level}`}>
            <div className="row between">
              <span className="label">Nivel {g.level}</span>
              <span className="label">{g.spells.filter((s) => isPrepared(c, s)).length} listos</span>
            </div>
            {g.spells.map((s) => (
              <PrepRow
                key={s.id}
                spell={s}
                on={isPrepared(c, s)}
                locked={source(s.id)}
                disabled={full}
                onToggle={() => update((x) => togglePrepared(x, s.id))}
                onLock={() => update((x) => toggleAlways(x, s.id))}
              />
            ))}
          </section>
        ))}
      </div>
    </BottomSheet>
  );
}

function PrepRow({ spell: s, on, locked, disabled, onToggle, onLock }: {
  spell: Spell; on: boolean; locked?: string; disabled: boolean; onToggle: () => void; onLock: () => void;
}) {
  const meta = [s.school, s.concentration && "Concentración", s.ritual && "Ritual"].filter(Boolean).join(" · ");
  const fromClass = locked && locked !== "Marcado por ti";
  return (
    <div className={`prep-row ${on ? "on" : ""}`}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="prep-name">{s.name}</div>
        <div className="prep-meta">{meta}{locked && <span className="prep-badge">Siempre · {locked}</span>}</div>
      </div>
      {!fromClass && (
        <button className="lock-btn" aria-pressed={!!locked} onClick={onLock}
          aria-label={locked ? `${s.name}: quitar de siempre preparados` : `${s.name}: marcar como siempre preparado (subclase, dote…)`}
          title={locked ? "Quitar de siempre preparados" : "Siempre preparado (no cuenta)"}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d={locked ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.5-2"} />
          </svg>
        </button>
      )}
      {locked
        ? <span className="prep-locked" aria-label="Siempre preparado">Fijo</span>
        : <Switch on={on} onChange={onToggle} label={`Preparar ${s.name}`} disabled={!on && disabled} />}
    </div>
  );
}
