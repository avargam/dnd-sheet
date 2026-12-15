import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";

interface HoldOptions {
  /** Espera antes de empezar a repetir (ms). */
  delay?: number;
  /** Intervalo inicial entre repeticiones (ms). */
  interval?: number;
  /** Intervalo mínimo al que acelera (ms). */
  minInterval?: number;
  /** Factor de aceleración por repetición (< 1 acelera). */
  accel?: number;
}

/**
 * Mantener pulsado un botón repite la acción: se ejecuta una vez al tocar y, si se mantiene,
 * se repite cada vez más rápido hasta soltar, salir del botón o cancelar (p. ej. al hacer scroll).
 * Con teclado (Enter/Espacio) se ejecuta una vez por pulsación.
 * Devuelve props para esparcir en el <button>.
 */
export function useHoldRepeat(action: () => void, { delay = 400, interval = 150, minInterval = 40, accel = 0.85 }: HoldOptions = {}) {
  const actionRef = useRef(action);
  actionRef.current = action;
  const timer = useRef<number | undefined>(undefined);

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => stop, []);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    stop();
    // Si el botón se deshabilita mientras se mantiene (p. ej. llega a 0), ya no recibe pointerup:
    // soltar en cualquier parte de la ventana también detiene la repetición.
    window.addEventListener("pointerup", stop, { once: true });
    window.addEventListener("pointercancel", stop, { once: true });
    actionRef.current();
    let wait = interval;
    const tick = () => {
      actionRef.current();
      wait = Math.max(minInterval, wait * accel);
      timer.current = window.setTimeout(tick, wait);
    };
    timer.current = window.setTimeout(tick, delay);
  };

  return {
    onPointerDown,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // Evita el menú contextual de pulsación larga en móviles.
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    // Los clics de ratón/táctiles ya se cuentan en pointerdown; detail === 0 es activación por teclado.
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) actionRef.current();
    },
  };
}
