import { useState } from "react";
import { RULES } from "../data/rules";
import { grappleDC } from "../lib/calc";
import { Tile } from "../components/ui/Primitives";
import { useStore } from "../state/store";

/**
 * Reglas — buscador + categorías (opción A aprobada). Versión mínima: solo búsqueda.
 * TODO: chips de categoría, modal/detalle, más reglas (SRD 5.2). Ref: docs/design-refs/screens/ReglasBuscador.dc.html
 */
export function RulesScreen() {
  const { active } = useStore();
  const [q, setQ] = useState("");
  const list = RULES.filter((r) => (r.title + r.summary).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="screen">
      <header className="screen-header"><h1>Reglas</h1></header>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar regla…" aria-label="Buscar regla" className="tile" style={{ minHeight: 44, font: "inherit" }} />
      {list.map((r) => (
        <Tile key={r.id}>
          <b>{r.title}</b>
          <span style={{ fontSize: 12 }}>{r.summary}</span>
          {r.formula === "grappleDC" && <span className="label">Tu CD: {grappleDC(active)}</span>}
        </Tile>
      ))}
    </div>
  );
}
