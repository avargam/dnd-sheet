import { useMemo, useState } from "react";
import { RichText } from "../../components/RichText";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { LangToggle } from "../../components/ui/LangToggle";
import { Tile } from "../../components/ui/Primitives";
import { CLASSES } from "../../data/classes";
import { SPELLS, SPELL_CLASSES } from "../../data/spells";
import { areaWithAlt } from "../../lib/aoe";
import { canCast } from "../../lib/character";
import { casting } from "../../lib/resources";
import { TIME_LABEL, isPrepared, preparedCount, preparedMax, togglePrepared } from "../../lib/spells";
import { useMediaQuery, WIDE } from "../../lib/useMediaQuery";
import { useSpellLang } from "../../lib/useSpellLang";
import { useStore } from "../../state/store";
import type { Character, ClassId } from "../../types/character";
import type { Spell, SpellEn } from "../../types/spells";
import { LazyAoeScene } from "../spells/LazyAoeScene";
import { CustomSpellForm } from "./CustomSpellForm";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const CASTERS = (Object.keys(CLASSES) as ClassId[]).filter((k) => CLASSES[k].caster !== "none");
type Level = "todos" | number;

/** Estado del conjuro para el personaje activo y la acción que se le ofrece en el compendio. */
function relation(c: Character, s: Spell) {
  const custom = c.customSpells?.some((x) => x.id === s.id);
  // Caballero y Embaucador arcanos usan la lista del mago.
  const ofClass = custom || SPELL_CLASSES[s.id]?.includes(casting(c)?.list ?? c.classId);
  const known = c.spells.known.includes(s.id);
  if (!canCast(c) || !ofClass) return { tag: custom ? "Propio" : undefined };
  if (s.level === 0) return { tag: known ? "Truco conocido" : undefined, action: known ? "Quitar truco" : "+ Truco", toggle: "known" as const };
  if (c.classId === "mago" && !known) return { tag: custom ? "Propio" : undefined, action: "+ Al libro", toggle: "known" as const };
  const prepared = isPrepared(c, s);
  return {
    tag: prepared ? "Preparado" : c.classId === "mago" ? "En tu libro" : custom ? "Propio" : undefined,
    action: prepared ? "Quitar" : "Preparar",
    toggle: "prepared" as const,
    full: !prepared && preparedMax(c) > 0 && preparedCount(c) >= preparedMax(c),
  };
}

/**
 * Compendio de conjuros (propuesta aprobada, artboard «Reglas › Compendio de conjuros»): los 339 del SRD 5.2, los 49
 * del Manual del Jugador 2024 que no están en él y los propios del personaje, con buscador y filtros. Desde aquí se añaden al libro del mago, se preparan o se aprenden trucos.
 * En tablet, lista a la izquierda y el conjuro elegido a la derecha. Los del catálogo se pueden leer en español
 * (resumen propio) o en inglés (texto original); la ficha muestra la escena 3D del área si tiene.
 */
export function SpellCompendium() {
  const { active: c, update } = useStore();
  const wide = useMediaQuery(WIDE);
  const [q, setQ] = useState("");
  const [cls, setCls] = useState<ClassId | "todas">(casting(c)?.list ?? "todas");
  const [level, setLevel] = useState<Level>("todos");
  const [ritual, setRitual] = useState(false);
  const [noConc, setNoConc] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [editing, setEditing] = useState<Spell | "new" | null>(null);
  const { lang, setLang, en } = useSpellLang();
  const nameOf = (s: Spell) => en?.[s.id]?.name ?? s.name;

  const all = useMemo(() => [...(c.customSpells ?? []), ...SPELLS], [c.customSpells]);
  const query = norm(q.trim());
  const list = all
    .filter((s) => {
      const custom = c.customSpells?.includes(s);
      if (cls !== "todas" && !custom && !SPELL_CLASSES[s.id]?.includes(cls)) return false;
      if (level !== "todos" && s.level !== level) return false;
      if (ritual && !s.ritual) return false;
      if (noConc && s.concentration) return false;
      if (!query) return true;
      const e = en?.[s.id];
      return [s.name, s.text, e?.name, e?.text].some((t) => t && norm(t).includes(query));
    })
    .sort((a, b) => a.level - b.level || nameOf(a).localeCompare(nameOf(b)));
  const shown = list.find((s) => s.id === picked) ?? (wide ? list[0] : undefined);

  const act = (s: Spell) => {
    const r = relation(c, s);
    if (r.toggle === "prepared") update((x) => togglePrepared(x, s.id));
    else if (r.toggle === "known") update((x) => {
      const known = x.spells.known.includes(s.id) ? x.spells.known.filter((id) => id !== s.id) : [...x.spells.known, s.id];
      return { ...x, spells: { ...x.spells, known, prepared: x.spells.prepared.filter((id) => known.includes(id)) } };
    });
  };

  const detail = shown && <SpellDetail spell={shown} en={en?.[shown.id]} onAct={() => act(shown)} onEdit={c.customSpells?.includes(shown) ? () => setEditing(shown) : undefined} />;

  return (
    <>
      <div className="row" style={{ gap: 6 }}>
        <label className="tile search" style={{ flex: 1, minWidth: 0 }}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === "en" ? "Buscar: «fire», «heal», «curar»…" : "Buscar: «fuego», «curar», «invisible»…"} aria-label="Buscar conjuros" />
        </label>
        <LangToggle lang={lang} setLang={setLang} label="Idioma de los conjuros" />
      </div>
      <div className="chips-scroll" role="group" aria-label="Clase">
        {(["todas", ...CASTERS] as const).map((k) => (
          <button key={k} className="chip-filter" aria-pressed={cls === k} onClick={() => setCls(k)}>{k === "todas" ? "Todas las clases" : CLASSES[k].name}</button>
        ))}
      </div>
      <div className="chips-scroll" role="group" aria-label="Nivel y etiquetas">
        {(["todos", 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as Level[]).map((l) => (
          <button key={l} className="chip-filter" aria-pressed={level === l} onClick={() => setLevel(l)}>{l === "todos" ? "Todos" : l === 0 ? "Trucos" : `${l}.º`}</button>
        ))}
        <button className="chip-filter" aria-pressed={ritual} onClick={() => setRitual((x) => !x)}>Ritual</button>
        <button className="chip-filter" aria-pressed={noConc} onClick={() => setNoConc((x) => !x)}>Sin concentración</button>
      </div>
      <div className="row between">
        <span className="label" role="status">{list.length} conjuros{cls !== "todas" ? ` · lista de ${CLASSES[cls].name.toLowerCase()}` : ""}</span>
        <button className="text-btn" style={{ margin: 0 }} onClick={() => setEditing("new")}>+ Conjuro propio</button>
      </div>

      {list.length === 0 && <p className="hint" style={{ textAlign: "center" }}>Ningún conjuro con estos filtros.</p>}
      <div className={wide ? "split list-first" : undefined}>
        <div className="split-list compendium-list" role="list">
          {list.map((s) => {
            const r = relation(c, s);
            return (
              <div key={s.id} role="listitem" className={`tile compendium-row ${wide && s.id === shown?.id ? "picked-tile" : ""}`}>
                <button className="compendium-pick" aria-current={s.id === shown?.id ? "true" : undefined} onClick={() => setPicked(s.id)}>
                  <span className="compendium-name">{nameOf(s)}</span>
                  <span className="compendium-meta">
                    {en?.[s.id]
                      ? `${s.level === 0 ? "Cantrip" : `Level ${s.level}`} · ${en[s.id].school}`
                      : `${s.level === 0 ? "Truco" : `${s.level}.º`} · ${s.school}`}
                    {s.concentration ? " · Conc." : ""}{s.ritual ? " · Ritual" : ""}
                    {r.tag && <span className="prep-badge">{r.tag}</span>}
                  </span>
                </button>
                {r.action && !wide && <button className="btn compendium-act" disabled={r.full} onClick={() => act(s)}>{r.action}</button>}
              </div>
            );
          })}
        </div>
        {wide && shown && (
          <Tile className="split-pane" aria-live="polite">
            <header className="screen-header pane-header"><h2>{nameOf(shown)}</h2></header>
            {detail}
          </Tile>
        )}
      </div>
      <p className="hint">
        {lang === "en"
          ? "Conjuros del SRD 5.2 (Wizards of the Coast, CC-BY-4.0) y del Manual del Jugador 2024, con su texto original en inglés. Los conjuros propios se ven como los escribiste."
          : "Conjuros del SRD 5.2 (Wizards of the Coast, CC-BY-4.0) y del Manual del Jugador 2024, con textos resumidos en español."}
        {" "}Lo que no está aquí se crea como conjuro propio.
      </p>

      {!wide && shown && <BottomSheet title={nameOf(shown)} onClose={() => setPicked(null)}>{detail}</BottomSheet>}
      {editing && <CustomSpellForm initial={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={(id) => setPicked(id)} />}
    </>
  );
}

/** Filas de datos de la ficha, en español o (con `en`) como en el SRD en inglés. */
function detailRows(s: Spell, en?: SpellEn): [string, string][] {
  if (en) {
    const rows: [string, string][] = [
      ["Casting Time", en.time + (s.ritual ? " or Ritual" : "")],
      ["Range", en.range],
      ["Components", en.components],
      ["Duration", s.concentration ? `Concentration, up to ${en.duration.toLowerCase()}` : en.duration],
    ];
    if (s.save) rows.push(["Saving Throw", s.save]);
    if (s.attack) rows.push(["Attack", "Spell attack"]);
    if (s.area) rows.push(["Area", areaWithAlt(s.area, s.areaAlt, "en")]);
    return rows;
  }
  const comps = [s.components.v && "V", s.components.s && "S", s.components.m && "M"].filter(Boolean).join(", ");
  const rows: [string, string][] = [
    ["Lanzamiento", s.castTime ?? TIME_LABEL[s.time]],
    ["Alcance", s.range],
    ["Componentes", comps + (typeof s.components.m === "string" ? ` (${s.components.m})` : "")],
    ["Duración", (s.concentration ? "Concentración, " : "") + s.duration],
  ];
  if (s.save) rows.push(["Salvación", s.save]);
  if (s.attack) rows.push(["Ataque", "Ataque de conjuro"]);
  if (s.area) rows.push(["Área", areaWithAlt(s.area, s.areaAlt)]);
  return rows;
}

/** Ficha de un conjuro del compendio: datos, escena 3D del área, texto completo y la acción para el personaje activo. */
function SpellDetail({ spell: s, en, onAct, onEdit }: { spell: Spell; en?: SpellEn; onAct: () => void; onEdit?: () => void }) {
  const { active: c } = useStore();
  const r = relation(c, s);
  const classes = (SPELL_CLASSES[s.id] ?? []).map((k) => CLASSES[k].name).join(", ");
  const rows = detailRows(s, en);
  const sub = en
    ? (s.level === 0 ? `${en.school} Cantrip` : `Level ${s.level} ${en.school}`) // el ritual va en Casting Time, como en el SRD
    : `${s.level === 0 ? "Truco" : `Nivel ${s.level}`} · ${s.school}${s.ritual ? " · Ritual" : ""}`;
  return (
    <div className="spell-detail">
      <div className="spell-sub">{sub}{classes ? ` · ${classes}` : " · Propio"}</div>
      <dl className="prof-list">{rows.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt className="label">{k}</dt><dd>{v}</dd></div>)}</dl>
      {s.area && <LazyAoeScene shape={s.area} alt={s.areaAlt} from={s.areaFrom} lang={en ? "en" : "es"} />}
      {en ? (
        <div className="spell-detail" lang="en">
          <RichText text={en.text} className="rule-summary" />
          {en.higher && <RichText text={en.higher} className="rule-summary" lead={<b>{s.level === 0 ? "Cantrip Upgrade." : "Using a Higher-Level Spell Slot."}</b>} />}
        </div>
      ) : (
        <>
          <RichText text={s.text} className="rule-summary" />
          {s.higher && <p className="rule-summary"><b>{s.level === 0 ? "Mejora de truco." : "A niveles superiores."}</b> {s.higher}</p>}
        </>
      )}
      {r.action && <button className={`btn ${r.action === "Preparar" || r.action.startsWith("+") ? "primary" : ""}`} disabled={r.full} onClick={onAct}>{r.full ? `Ya tienes ${preparedMax(c)} preparados` : r.action}</button>}
      {onEdit && <button className="btn" onClick={onEdit}>Editar conjuro propio</button>}
    </div>
  );
}
