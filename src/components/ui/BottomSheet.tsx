import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Panel modal que sube desde abajo (descansos, detalle de objetos, reglas…).
 * Se cierra con Escape, tocando fuera o con la ×; devuelve el foco al elemento que lo abrió.
 */
export function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div className="sheet-overlay" onClick={() => close.current()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel} onClick={(e) => e.stopPropagation()}>
        <header className="screen-header">
          <h1 style={{ fontSize: 17 }}>{title}</h1>
          <button className="tile-close" onClick={() => close.current()} aria-label="Cerrar">×</button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  );
}
