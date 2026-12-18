import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Paneles abiertos, del de más abajo al de arriba. */
const open: symbol[] = [];

/**
 * Panel modal (descansos, detalle de objetos, reglas…).
 * Se cierra con Escape, tocando fuera o con la ×; devuelve el foco al elemento que lo abrió.
 */
export function BottomSheet({ title, onClose, children, variant = "sheet", icon, wide }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** "sheet": sube desde abajo · "card": tarjeta centrada (detalle de objetos, ref. ObjetosModal*). */
  variant?: "sheet" | "card";
  icon?: ReactNode;
  /** Más ancho en tablet (listas largas, como Preparar conjuros). */
  wide?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    // Con un panel encima de otro (la ficha de un conjuro sobre Subir de nivel), Escape cierra solo el de arriba.
    const me = Symbol();
    open.push(me);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && open[open.length - 1] === me && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      open.splice(open.indexOf(me), 1);
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div className="sheet-overlay" onClick={() => close.current()}>
      <div className={`sheet ${variant}${wide ? " wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel} onClick={(e) => e.stopPropagation()}>
        <header className="screen-header" style={{ alignItems: "center", gap: 10 }}>
          {icon}
          <h1 style={{ fontSize: 17, flex: 1, paddingBottom: 6 }}>{title}</h1>
          <button className="tile-close" onClick={() => close.current()} aria-label="Cerrar">×</button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  );
}
