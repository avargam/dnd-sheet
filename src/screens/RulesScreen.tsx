import { useState } from "react";
import { BottomSheet } from "../components/ui/BottomSheet";
import { Glyph } from "../components/ui/Glyph";
import { Inline, RichText, plain } from "../components/RichText";
import { LangToggle } from "../components/ui/LangToggle";
import { Tile } from "../components/ui/Primitives";
import { CATEGORIES, RULES, type Rule, type RuleCategory } from "../data/rules";
import { useStore } from "../state/store";
import { useMediaQuery, WIDE } from "../lib/useMediaQuery";
import { useLangPref } from "../lib/useSpellLang";
import { useRulesEn } from "../lib/useRulesEn";
import { SpellCompendium } from "./compendium/SpellCompendium";
import { OriginCompendium } from "./compendium/OriginCompendium";
import { ItemCompendium } from "./compendium/ItemCompendium";
import { ClassCompendium } from "./ClassFeatures";

type Section = "reglas" | "conjuros" | "objetos" | "clases" | "origenes";
const SECTIONS: { id: Section; label: string }[] = [
  { id: "reglas", label: "Reglas" }, { id: "conjuros", label: "Conjuros" }, { id: "objetos", label: "Objetos" }, { id: "clases", label: "Clases" }, { id: "origenes", label: "Orígenes" },
];

const TURN_LABEL = { action: "acción", bonus: "acción adicional", reaction: "reacción" } as const;

/** Búsqueda sin tildes ni mayúsculas ("agotamiento" encuentra "Agotamiento", "esquivar" encuentra "esquívar"). */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Reglas — buscador + categorías (opción A aprobada). Ref: docs/design-refs/screens/ReglasBuscador.dc.html
 * Cada regla muestra «tu número» y, al desplegarla, los cálculos con tus stats y el botón para marcar la acción.
 * En tablet vertical la lista queda a la izquierda y la regla elegida se lee completa en un panel a la derecha.
 */
export function RulesScreen() {
  const [section, setSection] = useState<Section>("reglas");
  return (
    <div className="screen">
      <header className="screen-header"><h1>Reglas</h1></header>
      <div className="seg-tabs five" role="tablist" aria-label="Compendios">
        {SECTIONS.map((x) => <button key={x.id} role="tab" aria-selected={section === x.id} onClick={() => setSection(x.id)}>{x.label}</button>)}
      </div>
      {section === "reglas" && <RulesList />}
      {section === "conjuros" && <SpellCompendium />}
      {section === "objetos" && <ItemCompendium />}
      {section === "clases" && <ClassCompendium />}
      {section === "origenes" && <OriginCompendium />}
    </div>
  );
}

/**
 * Una regla tal como se muestra: en inglés, con el título y el texto original del Manual (que ocupa el lugar del
 * resumen; no hay «texto completo» aparte). Los números del personaje y los botones no cambian.
 */
type Shown = Rule & { en?: boolean };

/** Reglas y condiciones con los números del personaje. */
function RulesList() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<RuleCategory | "todo">("todo");
  const [openId, setOpenId] = useState<string | null>(null);
  const [fullText, setFullText] = useState<Rule | null>(null);
  const wide = useMediaQuery(WIDE);
  const { lang, setLang } = useLangPref();
  const en = useRulesEn(lang);

  const query = norm(q.trim());
  const shown: Shown[] = RULES.map((r) => {
    const o = en?.[r.id];
    return o ? { ...r, title: o.title, summary: o.text, text: undefined, en: true } : r;
  });
  // En inglés también se encuentra una regla por su título en español.
  const haystack = (r: Shown) => `${r.title} ${r.summary} ${r.en ? RULES.find((x) => x.id === r.id)!.title : ""}`;
  const list = shown.filter((r) => (cat === "todo" || r.category === cat) && (!query || norm(haystack(r)).includes(query)));

  return (
    <>
      <label className="tile search">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar regla o condición" aria-label="Buscar regla o condición" />
      </label>

      <div className="row" style={{ gap: 6 }}>
        <div className="chips-scroll" role="group" aria-label="Categorías" style={{ flex: 1, minWidth: 0 }}>
          {[{ id: "todo" as const, label: "Todo" }, ...CATEGORIES].map((c) => (
            <button key={c.id} className="chip-filter" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>
        <LangToggle lang={lang} setLang={setLang} label="Idioma de las reglas" />
      </div>
      {lang === "en" && !en && <span className="hint">Cargando el texto en inglés…</span>}

      {list.length === 0 && <p className="hint" style={{ textAlign: "center" }}>Ninguna regla coincide con «{q}».</p>}
      {wide ? (
        <WideRules list={list} openId={openId} onPick={setOpenId} />
      ) : (
        list.map((r) => (
          <RuleRow key={r.id} rule={r} open={openId === r.id} onToggle={() => setOpenId((x) => (x === r.id ? null : r.id))} onFullText={() => setFullText(r)} />
        ))
      )}

      {fullText && (
        <BottomSheet title={plain(fullText.title)} onClose={() => setFullText(null)}>
          <RichText text={fullText.text ?? fullText.summary} className="rule-summary rule-text" />
        </BottomSheet>
      )}
    </>
  );
}

/** Tablet: lista de reglas a la izquierda y la elegida (o la primera de la lista) completa a la derecha. */
function WideRules({ list, openId, onPick }: { list: Shown[]; openId: string | null; onPick: (id: string) => void }) {
  const { active: c } = useStore();
  const shown = list.find((r) => r.id === openId) ?? list[0];
  if (!shown) return null;
  return (
    <div className="split">
      <div className="split-list" role="list">
        {list.map((r) => {
          const badge = r.badge?.(c);
          return (
            <Tile key={r.id} className={`rule ${r.id === shown.id ? "picked-tile" : ""}`}>
              <button className="rule-head" aria-current={r.id === shown.id ? "true" : undefined} onClick={() => onPick(r.id)}>
                <Glyph name={r.icon} active={r.id === shown.id} />
                <span className="rule-title" lang={r.en ? "en" : undefined}><Inline text={r.title} /></span>
                {badge && <span className="rule-badge">{badge}</span>}
              </button>
            </Tile>
          );
        })}
      </div>
      <Tile className="split-pane" aria-live="polite">
        <header className="screen-header pane-header">
          <Glyph name={shown.icon} active />
          <h2 lang={shown.en ? "en" : undefined}><Inline text={shown.title} /></h2>
        </header>
        <RuleBody rule={shown} />
        {shown.text && <RichText text={shown.text} className="rule-summary rule-text" />}
      </Tile>
    </div>
  );
}

function RuleRow({ rule: r, open, onToggle, onFullText }: { rule: Shown; open: boolean; onToggle: () => void; onFullText: () => void }) {
  const { active: c } = useStore();
  const badge = r.badge?.(c);
  const bodyId = `regla-${r.id}`;

  return (
    <Tile className="rule">
      <button className="rule-head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        <Glyph name={r.icon} active={open} />
        <span className="rule-title" lang={r.en ? "en" : undefined}><Inline text={r.title} /></span>
        {badge && <span className="rule-badge">{badge}</span>}
        <svg className="chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && <div id={bodyId} className="rule-body"><RuleBody rule={r} onFullText={onFullText} /></div>}
    </Tile>
  );
}

/** Cálculos con tus stats, resumen y botones. Sin onFullText (tablet) el texto completo se muestra aparte, sin botón. */
function RuleBody({ rule: r, onFullText }: { rule: Shown; onFullText?: () => void }) {
  const { active: c, update } = useStore();
  const used = r.turn ? c.turn[r.turn] : false;
  const showFull = r.text && onFullText;
  return (
    <>
      {r.stats && (
        <div className="rule-stats">
          {r.stats(c).map((s) => (
            <div key={s.label} className="rule-stat">
              <span className="label">{s.label}</span>
              <span className="num">{s.value}</span>
              {s.detail && <span className="rule-stat-detail">{s.detail}</span>}
            </div>
          ))}
        </div>
      )}
      <div lang={r.en ? "en" : undefined}><RichText text={r.summary} className="rule-summary" /></div>
      {(showFull || r.turn) && (
        <div style={{ display: "grid", gridTemplateColumns: showFull && r.turn ? "1fr 1fr" : "1fr", gap: 8 }}>
          {showFull && <button className="btn" onClick={onFullText}>Ver texto completo</button>}
          {r.turn && (
            <button className="btn primary" disabled={used} onClick={() => update((x) => ({ ...x, turn: { ...x.turn, [r.turn!]: true } }))}>
              {used ? `${TURN_LABEL[r.turn]} usada` : `Marcar ${TURN_LABEL[r.turn]}`}
            </button>
          )}
        </div>
      )}
    </>
  );
}
