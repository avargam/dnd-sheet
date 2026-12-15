import { useState } from "react";
import { BottomSheet } from "../components/ui/BottomSheet";
import { Glyph } from "../components/ui/Glyph";
import { Tile } from "../components/ui/Primitives";
import { CATEGORIES, RULES, type Rule, type RuleCategory } from "../data/rules";
import { useStore } from "../state/store";

const TURN_LABEL = { action: "acción", bonus: "acción adicional", reaction: "reacción" } as const;

/** Búsqueda sin tildes ni mayúsculas ("agotamiento" encuentra "Agotamiento", "esquivar" encuentra "esquívar"). */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Reglas — buscador + categorías (opción A aprobada). Ref: docs/design-refs/screens/ReglasBuscador.dc.html
 * Cada regla muestra «tu número» y, al desplegarla, los cálculos con tus stats y el botón para marcar la acción.
 */
export function RulesScreen() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<RuleCategory | "todo">("todo");
  const [openId, setOpenId] = useState<string | null>(null);
  const [fullText, setFullText] = useState<Rule | null>(null);

  const query = norm(q.trim());
  const list = RULES.filter((r) => (cat === "todo" || r.category === cat) && (!query || norm(r.title + " " + r.summary).includes(query)));

  return (
    <div className="screen">
      <header className="screen-header"><h1>Reglas</h1></header>

      <label className="tile search">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar regla o condición" aria-label="Buscar regla o condición" />
      </label>

      <div className="chips-scroll" role="group" aria-label="Categorías">
        {[{ id: "todo" as const, label: "Todo" }, ...CATEGORIES].map((c) => (
          <button key={c.id} className="chip-filter" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
        ))}
      </div>

      {list.length === 0 && <p className="hint" style={{ textAlign: "center" }}>Ninguna regla coincide con «{q}».</p>}
      {list.map((r) => (
        <RuleRow key={r.id} rule={r} open={openId === r.id} onToggle={() => setOpenId((x) => (x === r.id ? null : r.id))} onFullText={() => setFullText(r)} />
      ))}

      {fullText && (
        <BottomSheet title={fullText.title} onClose={() => setFullText(null)}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>{fullText.text ?? fullText.summary}</p>
        </BottomSheet>
      )}
    </div>
  );
}

function RuleRow({ rule: r, open, onToggle, onFullText }: { rule: Rule; open: boolean; onToggle: () => void; onFullText: () => void }) {
  const { active: c, update } = useStore();
  const badge = r.badge?.(c);
  const used = r.turn ? c.turn[r.turn] : false;
  const bodyId = `regla-${r.id}`;

  return (
    <Tile className="rule">
      <button className="rule-head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        <Glyph name={r.icon} active={open} />
        <span className="rule-title">{r.title}</span>
        {badge && <span className="rule-badge">{badge}</span>}
        <svg className="chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <div id={bodyId} className="rule-body">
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
          <p className="rule-summary">{r.summary}</p>
          <div style={{ display: "grid", gridTemplateColumns: r.turn ? "1fr 1fr" : "1fr", gap: 8 }}>
            {r.text && <button className="btn" onClick={onFullText}>Ver texto completo</button>}
            {r.turn && (
              <button className="btn primary" disabled={used} onClick={() => update((x) => ({ ...x, turn: { ...x.turn, [r.turn!]: true } }))}>
                {used ? `${TURN_LABEL[r.turn]} usada` : `Marcar ${TURN_LABEL[r.turn]}`}
              </button>
            )}
          </div>
        </div>
      )}
    </Tile>
  );
}
