import { DICE_TYPES, type DieType } from "../lib/dice/diceEngine";
import { cssToObject, useDiceTray, MAX_DICE, type AdvMode } from "../lib/dice/useDiceTray";
import { useLayoutEffect, useRef } from "react";
import { useHoldRepeat } from "../lib/useHoldRepeat";
import { usePressHold } from "../lib/usePressHold";
import { SectionHeader } from "../components/ui/SectionHeader";
import { Icon } from "../components/ui/Icon";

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
/** Alto de la bandeja a escala 1 (la física trabaja sobre un plano de 320 px). */
const TRAY_H = 270;

/** Ficha del selector: tocar añade un dado, mantener pulsado lo quita. */
function DieTile({ d, n, full, onAdd, onSub }: { d: DieType; n: number; full: boolean; onAdd: () => void; onSub: () => void }) {
  const press = usePressHold(onAdd, onSub);
  return (
    <button className={`die-tile${n > 0 ? " on" : ""}${full ? " full" : ""}`} {...press}
      aria-label={`${d}: ${n} en la mesa. Toca para añadir; mantén pulsado o pulsa Supr para quitar.`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: ICONS[d] }} />
      <span>{d}</span>
      {n > 0 && <span className="die-count" aria-hidden>{n}</span>}
    </button>
  );
}

/**
 * Modo de dados: bandeja con física, selector en una fila y barra de lanzar fija al pie.
 * La bandeja se adapta al alto de la pantalla y tocarla también lanza.
 * Ref. original: docs/design-refs/screens/DadosBandeja.dc.html
 */
export function DiceScreen() {
  const t = useDiceTray({ d6: 2, d20: 1 });
  const modDown = useHoldRepeat(() => t.setMod((m) => Math.max(-20, m - 1)));
  const modUp = useHoldRepeat(() => t.setMod((m) => Math.min(20, m + 1)));
  const d20s = t.counts.d20 ?? 0;
  const canRoll = !t.rolling && t.count > 0;

  // El alto de la bandeja lo decide el CSS (según el alto de pantalla); el plano se escala con zoom para llenarlo.
  const tray = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = tray.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--tray-k", String(el.clientHeight / TRAY_H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="screen dice-screen">
      <SectionHeader title="Dados" actions={<button className="btn" onClick={t.clear} disabled={t.rolling || t.count === 0}>Limpiar</button>} />

      {/* Tocar la mesa es un atajo del botón Lanzar, que es el control accesible. */}
      <div className={`tray${canRoll ? " ready" : ""}`} ref={tray} onClick={canRoll ? t.roll : undefined} aria-hidden>
        <div className="tray-stage">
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
        {canRoll && !t.result && <span className="tray-hint">Toca la mesa para lanzar</span>}
      </div>

      <div className="dice-parts" role="status" aria-live="polite">
        {t.result
          ? <>
              {t.result.parts.map((p) => <div key={p.label}><b>{p.label}</b> <span>{p.text}</span></div>)}
              {t.mod !== 0 && <div><b>mod.</b> <span>{signed(t.mod)}</span></div>}
            </>
          : <span className="hint">{t.rolling ? "Lanzando…" : "Toca un dado para añadirlo y mantenlo pulsado para quitarlo."}</span>}
      </div>

      <div className="dice-modes" role="radiogroup" aria-label="Tirada de d20">
        {MODES.map((m) => {
          const off = m.id !== "" && d20s < 2;
          return (
            <button key={m.id || "normal"} role="radio" aria-checked={t.mode === m.id} disabled={off} onClick={() => t.setMode(m.id)}>
              {m.label}
              {off && <small>con 2 d20</small>}
            </button>
          );
        })}
      </div>

      <div className="dice-grid">
        {DICE_TYPES.map((d) => (
          <DieTile key={d} d={d} n={t.counts[d] ?? 0} full={t.count + (d === "d100" ? 2 : 1) > MAX_DICE} onAdd={() => t.add(d)} onSub={() => t.sub(d)} />
        ))}
        <div className="die-tile table-count">
          <span className="label">Mesa</span>
          <span className="die-total">{t.count}/{MAX_DICE}</span>
        </div>
      </div>

      {t.history.length > 0 && (
        <div className="dice-history">
          <span className="label">Últimas</span>
          {t.history.map((h, i) => <span key={i} className={i === 0 ? "latest" : undefined}>{h}</span>)}
        </div>
      )}

      <div className="dice-bar">
        <div className="dice-total">
          <span className="label">Total</span>
          <span className="dice-total-num">{t.result ? t.result.total : t.rolling ? "…" : "—"}</span>
        </div>
        <div className="dice-mod" role="group" aria-label="Modificador">
          <button className="btn icon" {...modDown} disabled={t.mod <= -20} aria-label="Bajar modificador"><Icon name="minus" size={18} /></button>
          <span className="dice-mod-num">{signed(t.mod)}</span>
          <button className="btn icon" {...modUp} disabled={t.mod >= 20} aria-label="Subir modificador"><Icon name="plus" size={18} /></button>
        </div>
        <button className="btn primary dice-roll" disabled={!canRoll} onClick={t.roll}>Lanzar</button>
      </div>
    </div>
  );
}
