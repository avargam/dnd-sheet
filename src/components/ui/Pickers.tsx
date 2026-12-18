import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Icono «i» de los botones que abren la explicación de un conjuro o una dote. */
const InfoGlyph = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.6v.01" />
  </svg>
);

/** Botón redondo que abre la explicación de algo (Preparar conjuros, listas). */
export function InfoButton({ label, onClick, className = "", data }: { label: string; onClick: () => void; className?: string; data?: string }) {
  return (
    <button type="button" className={`info-btn ${className}`} onClick={onClick} aria-label={label} title={label} data-info={data}>
      <InfoGlyph />
    </button>
  );
}

/**
 * Ficha que se marca o desmarca, con un botón «i» pegado a la derecha para leer su explicación antes de elegirla.
 * El botón de la explicación sigue activo aunque la ficha esté bloqueada.
 */
export function ChipWithInfo({ name, pressed, disabled, onToggle, onInfo, children, role, label }: {
  /** Nombre para el botón de la explicación («Ver Escudo»). */
  name: string;
  pressed: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onInfo: () => void;
  children: ReactNode;
  role?: "radio";
  label?: string;
}) {
  return (
    <span className="chip-pair">
      <button type="button" className="chip-filter" role={role} aria-checked={role ? pressed : undefined} aria-pressed={pressed} disabled={disabled} onClick={onToggle} aria-label={label}>
        {children}
      </button>
      <button type="button" className="chip-info" onClick={onInfo} aria-label={`Ver ${name}`} title={`Ver ${name}`}><InfoGlyph /></button>
    </span>
  );
}

export interface SelectOption { value: string; label: string; disabled?: boolean }
export interface SelectGroup { label?: string; options: SelectOption[] }

/**
 * Desplegable propio (en lugar del del sistema), con el estilo de la app: el campo abre una lista flotante por grupos.
 * Con `info`, cada opción lleva un botón «i» que abre su explicación sin cerrar la lista.
 * Teclado: flechas para moverse, Enter para elegir, Escape para cerrar.
 */
export function Select({ id, value, onChange, groups, placeholder, label, info }: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  groups: SelectGroup[];
  placeholder: string;
  /** Nombre accesible si no hay un <label htmlFor>. */
  label?: string;
  /** Explicación de una opción (un BottomSheet), con cómo cerrarla. */
  info?: (value: string, close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [infoFor, setInfoFor] = useState<string | null>(null);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const all = groups.flatMap((g) => g.options);
  const current = all.find((o) => o.value === value && o.value !== "");

  // Debajo del campo, o encima si abajo no cabe; se recoloca al hacer scroll o cambiar el tamaño.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = trigger.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 12;
      const above = r.top - 12;
      const up = below < 220 && above > below;
      const width = Math.min(Math.max(r.width, 240), window.innerWidth - 16);
      const left = Math.min(r.left, window.innerWidth - width - 8);
      setPos(up
        ? { left, width, bottom: window.innerHeight - r.top + 4, maxHeight: Math.min(360, above) }
        : { left, width, top: r.bottom + 4, maxHeight: Math.min(360, below) });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Al abrir, el foco va a la opción elegida (o a la primera).
  useEffect(() => {
    if (!open || !pos) return;
    const opts = pop.current?.querySelectorAll<HTMLButtonElement>("[role=option]:not(:disabled)");
    const sel = pop.current?.querySelector<HTMLButtonElement>("[role=option][aria-selected=true]");
    (sel ?? opts?.[0])?.focus();
  }, [open, !!pos]); // solo al abrir (no en cada scroll)

  // Escape la cierra aunque el foco no esté en la lista, antes que el panel en el que está el campo (fase de captura).
  useEffect(() => {
    if (!open || infoFor) return;
    const onEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      setPos(null);
      trigger.current?.focus();
    };
    window.addEventListener("keydown", onEsc, true);
    return () => window.removeEventListener("keydown", onEsc, true);
  }, [open, infoFor]);

  // Al cerrar una explicación, el foco vuelve a su «i» en la lista.
  const lastInfo = useRef<string | null>(null);
  useEffect(() => {
    if (infoFor) { lastInfo.current = infoFor; return; }
    if (!open || !lastInfo.current) return;
    const v = lastInfo.current;
    lastInfo.current = null;
    requestAnimationFrame(() => pop.current?.querySelector<HTMLButtonElement>(`[data-info="${CSS.escape(v)}"]`)?.focus());
  }, [infoFor, open]);

  // Tocar fuera la cierra (salvo mientras se lee una explicación, que está en su propio panel).
  useEffect(() => {
    if (!open || infoFor) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!pop.current?.contains(t) && !trigger.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, infoFor]);

  const close = (refocus = true) => {
    setOpen(false);
    setPos(null);
    if (refocus) trigger.current?.focus();
  };
  const pick = (v: string) => {
    onChange(v);
    close();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Tab") close(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const opts = [...(pop.current?.querySelectorAll<HTMLButtonElement>("[role=option]:not(:disabled)") ?? [])];
      const i = opts.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.key === "ArrowDown" ? Math.min(opts.length - 1, i + 1) : Math.max(0, i - 1);
      opts[i < 0 ? 0 : next]?.focus();
    }
  };

  return (
    <>
      <button
        ref={trigger} id={id} type="button" className="field select-trigger" aria-haspopup="listbox" aria-expanded={open} aria-label={label}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={(e) => { if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) { e.preventDefault(); setOpen(true); } }}
      >
        <span className={current ? "select-value" : "select-value placeholder"}>{current?.label ?? placeholder}</span>
        <svg className="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && pos && !infoFor && createPortal(
        <div ref={pop} className="select-pop" role="listbox" aria-label={label ?? placeholder} onKeyDown={onKey}
          style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}>
          {groups.filter((g) => g.options.length).map((g, gi) => (
            <div key={g.label ?? gi} role="group" aria-label={g.label}>
              {g.label && <div className="select-group label">{g.label}</div>}
              {g.options.map((o) => (
                <div key={o.value} className="select-row">
                  <button type="button" role="option" aria-selected={o.value === value} disabled={o.disabled} className="select-option" onClick={() => pick(o.value)}>
                    {o.label}
                  </button>
                  {info && o.value && <InfoButton label={`Ver ${o.label}`} className="select-info" data={o.value} onClick={() => setInfoFor(o.value)} />}
                </div>
              ))}
            </div>
          ))}
        </div>,
        document.body,
      )}
      {/* La lista se oculta mientras se lee la explicación y vuelve al cerrarla. */}
      {infoFor && info?.(infoFor, () => setInfoFor(null))}
    </>
  );
}
