import { useHoldRepeat } from "../../lib/useHoldRepeat";
import { Icon } from "./Icon";

/** Contador −/+ con «mantener pulsado» (monedas, consumibles). `onStep` recibe ±1. */
export function Stepper({ value, onStep, label, min = 0, max = Infinity }: { value: number; onStep: (delta: number) => void; label: string; min?: number; max?: number }) {
  const down = useHoldRepeat(() => onStep(-1));
  const up = useHoldRepeat(() => onStep(1));
  return (
    <span className="row gap-3 stepper">
      <button className="btn icon" {...down} disabled={value <= min} aria-label={`Quitar 1 a ${label}`}><Icon name="minus" size={18} /></button>
      <span className="num stepper-value" aria-live="polite">{value}</span>
      <button className="btn icon" {...up} disabled={value >= max} aria-label={`Sumar 1 a ${label}`}><Icon name="plus" size={18} /></button>
    </span>
  );
}

/** Interruptor accesible (equipar, sintonizar). */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button className="switch" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}>
      <span className="switch-knob" />
    </button>
  );
}
