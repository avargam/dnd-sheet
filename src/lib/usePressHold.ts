import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

interface PressHoldOptions {
  /** Tiempo que hay que mantener pulsado para que cuente como «mantener» (ms). */
  delay?: number;
  /** Mientras se mantiene, intervalo entre repeticiones de onHold (ms). */
  repeat?: number;
}

/**
 * Un toque llama a onTap y mantener pulsado llama a onHold, que se repite mientras no se suelte.
 * Si el navegador cancela el gesto (porque empieza un desplazamiento) no se hace nada.
 * Con teclado: Enter o Espacio equivalen al toque; Supr, Retroceso o «-» equivalen a mantener.
 * Devuelve props para esparcir en el <button>.
 */
export function usePressHold(onTap: () => void, onHold: () => void, { delay = 450, repeat = 300 }: PressHoldOptions = {}) {
  const tapRef = useRef(onTap);
  const holdRef = useRef(onHold);
  tapRef.current = onTap;
  holdRef.current = onHold;
  const timer = useRef<number | undefined>(undefined);
  const state = useRef<"idle" | "pressed" | "held">("idle");

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    state.current = "idle";
  };
  useEffect(() => stop, []);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    stop();
    state.current = "pressed";
    window.addEventListener("pointercancel", stop, { once: true });
    const tick = () => {
      state.current = "held";
      holdRef.current();
      timer.current = window.setTimeout(tick, repeat);
    };
    timer.current = window.setTimeout(tick, delay);
  };

  const onPointerUp = () => {
    const tapped = state.current === "pressed";
    stop();
    if (tapped) tapRef.current();
  };

  return {
    onPointerDown,
    onPointerUp,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // Evita el menú contextual de pulsación larga en móviles.
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    // Los toques ya se cuentan en pointerup; detail === 0 es activación por teclado.
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) tapRef.current();
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace" || e.key === "-") {
        e.preventDefault();
        holdRef.current();
      }
    },
  };
}
