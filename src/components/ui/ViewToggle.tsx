import type { CardView } from "../../lib/useCardView";
import { Icon } from "./Icon";

const VIEWS: { id: CardView; label: string }[] = [
  { id: "deck", label: "Baraja" },
  { id: "grid", label: "Fichas" },
];

/** Selector de vista de Acciones (baraja o fichas): el mismo segmentado compacto que ES / EN, con iconos. */
export function ViewToggle({ view, setView }: { view: CardView; setView: (v: CardView) => void }) {
  return (
    <div className="row lang-toggle view-toggle" role="group" aria-label="Vista de las tarjetas">
      {VIEWS.map((v) => (
        <button key={v.id} aria-pressed={view === v.id} aria-label={v.label} title={v.label} onClick={() => setView(v.id)}>
          <Icon name={v.id} size={18} />
        </button>
      ))}
    </div>
  );
}
