import { useHoldRepeat } from "../../lib/useHoldRepeat";

/** Contador −/+ con «mantener pulsado» (monedas, consumibles). `onStep` recibe ±1. */
export function Stepper({ value, onStep, label, min = 0 }: { value: number; onStep: (delta: number) => void; label: string; min?: number }) {
  const down = useHoldRepeat(() => onStep(-1));
  const up = useHoldRepeat(() => onStep(1));
  return (
    <span className="row stepper" style={{ gap: 6 }}>
      <button className="btn icon" {...down} disabled={value <= min} aria-label={`Quitar 1 a ${label}`}>−</button>
      <span className="num stepper-value" aria-live="polite">{value}</span>
      <button className="btn icon" {...up} aria-label={`Sumar 1 a ${label}`}>+</button>
    </span>
  );
}

/** Interruptor accesible (equipar). */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <span className="switch-knob" />
    </button>
  );
}
