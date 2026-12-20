import { DICE_TYPES, type DieType } from "../lib/dice/diceEngine";
import { cssToObject, useDiceTray, MAX_DICE, type AdvMode } from "../lib/dice/useDiceTray";
import { useHoldRepeat } from "../lib/useHoldRepeat";
import { SectionHeader } from "../components/ui/SectionHeader";

const ICONS: Record<DieType, string> = {
  d4: '<path d="M12 4l9 15H3z"/>',
  d6: '<path d="M5 8l7-4 7 4v8l-7 4-7-4z"/><path d="M5 8l7 4 7-4M12 12v8"/>',
  d8: '<path d="M12 3l8 9-8 9-8-9z"/><path d="M4 12h16"/>',
  d10: '<path d="M12 3l7 7-7 11-7-11z"/><path d="M5 10h14"/>',
  d12: '<path d="M12 3l8 6-3 10H7L4 9z"/><path d="M12 8l4 3-1.5 5h-5L8 11z"/>',
  d20: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 7H8z"/>',
  d100: '<path d="M3 7l5-3 5 3v6l-5 3-5-3z"/><path d="M11 11l5-3 5 3v6l-5 3-5-3z"/>',
};
const MODES: { id: AdvMode; label: string }[] = [
  { id: "", label: "Normal" },
  { id: "adv", label: "Ventaja" },
  { id: "dis", label: "Desventaja" },
];
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

/** Modo de dados — opción A (bandeja con selector). Ref: docs/design-refs/screens/DadosBandeja.dc.html */
export function DiceScreen() {
  const t = useDiceTray({ d6: 2, d20: 1 });
  const modDown = useHoldRepeat(() => t.setMod((m) => Math.max(-20, m - 1)));
  const modUp = useHoldRepeat(() => t.setMod((m) => Math.min(20, m + 1)));
  const d20s = t.counts.d20 ?? 0;

  return (
    <div className="screen dice-screen">
      <SectionHeader title="Dados" actions={<button className="btn" onClick={t.clear} disabled={t.rolling || t.count === 0}>Limpiar</button>} />

      <div className="tray" aria-hidden>
        <div className="tray-plane">
          <div className="tray-bed" />
          <div className="tray-inlay" />
          {t.views.map((v) => <div key={`s${v.id}`} style={cssToObject(v.shadow)} />)}
          {t.views.map((v) => (
            <div key={v.id} style={cssToObject(v.style)}>
              {v.faces.map((f, i) => (
                <div key={i} style={cssToObject(f.o)}>
                  <div style={cssToObject(f.i)}>{f.labels.map((l, k) => <span key={k} style={cssToObject(l.style)}>{l.t}</span>)}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="tile dice-result">
        <div className="dice-total">
          <span className="label">Total</span>
          <span className="dice-total-num">{t.result ? t.result.total : t.rolling ? "…" : "—"}</span>
        </div>
        <div className="dice-parts" role="status" aria-live="polite">
          {t.result
            ? t.result.parts.map((p) => <div key={p.label}><b>{p.label}</b> <span>{p.text}</span></div>)
            : <span className="hint">{t.rolling ? "Lanzando…" : t.count ? "Toca Lanzar para tirar" : "Elige dados abajo"}</span>}
          {t.result && t.mod !== 0 && <div><b>mod.</b> <span>{signed(t.mod)}</span></div>}
        </div>
        <div className="dice-mod">
          <span className="label">Modificador</span>
          <div className="row gap-1">
            <button className="btn icon" {...modDown} disabled={t.mod <= -20} aria-label="Bajar modificador">−</button>
            <span className="dice-mod-num">{signed(t.mod)}</span>
            <button className="btn icon" {...modUp} disabled={t.mod >= 20} aria-label="Subir modificador">+</button>
          </div>
        </div>
      </div>

      <div className="dice-modes" role="radiogroup" aria-label="Tirada de d20">
        {MODES.map((m) => (
          <button key={m.id || "normal"} role="radio" aria-checked={t.mode === m.id} className="chip-filter" disabled={m.id !== "" && d20s < 2} onClick={() => t.setMode(m.id)}>{m.label}</button>
        ))}
      </div>
      {t.mode === "" && d20s < 2 && <span className="hint dice-hint">Ventaja y desventaja necesitan dos d20 en la mesa.</span>}

      <div className="dice-grid">
        {DICE_TYPES.map((d) => {
          const n = t.counts[d] ?? 0;
          const full = t.count + (d === "d100" ? 2 : 1) > MAX_DICE;
          return (
            <div key={d} className={`die-tile ${n > 0 ? "on" : ""}`}>
              <button className="die-add" onClick={() => t.add(d)} disabled={t.rolling || full} aria-label={`Añadir ${d}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: ICONS[d] }} />
                <span>{d}</span>
              </button>
              <button className="die-sub" onClick={() => t.sub(d)} disabled={t.rolling || n === 0} aria-label={`Quitar ${d} (hay ${n})`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M5 12h14" /></svg>
                <span className="die-count">{n}</span>
              </button>
            </div>
          );
        })}
        <div className="die-tile table-count">
          <span className="label">En mesa</span>
          <span className="die-count">{t.count} / {MAX_DICE}</span>
        </div>
      </div>

      <button className="btn primary dice-roll" disabled={t.rolling || t.count === 0} onClick={t.roll}>{t.rolling ? "Lanzando…" : "Lanzar"}</button>

      {t.history.length > 0 && (
        <div className="dice-history">
          <span className="label">Últimas</span>
          {t.history.map((h, i) => <span key={i} className={i === 0 ? "latest" : undefined}>{h}</span>)}
        </div>
      )}
    </div>
  );
}
