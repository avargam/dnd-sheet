import type { ReactNode } from "react";

/** Recuadro. `lang` marca su contenido en otro idioma (el original en inglés de los compendios). Sin `style`: el aspecto va en clases. */
export const Tile = ({ children, className = "", ...rest }: { children: ReactNode; className?: string; lang?: string; "aria-live"?: "polite" | "off"; role?: string }) => (
  <div className={`tile ${className}`} {...rest}>{children}</div>
);
/** Cabecera de un grupo (Habilidades, Ataques, Turno): versalitas con una marca dorada.
 *  Las etiquetas de un dato (HP, AC, STR) son `<span className="label">`, en mayúsculas espaciadas. */
export const Label = ({ children }: { children: ReactNode }) => <span className="heading">{children}</span>;

export const Pips = ({ current, max, onToggle }: { current: number; max: number; onToggle?: (i: number) => void }) => (
  <div className="pips">
    {Array.from({ length: max }, (_, i) => (
      <button key={i} className={`pip ${i < current ? "on" : ""}`} aria-label={`Uso ${i + 1}`} onClick={() => onToggle?.(i)} />
    ))}
  </div>
);

export const Gems = ({ current, max, small }: { current: number; max: number; small?: boolean }) => (
  <div className={`row gap-0 ${small ? "gems-small" : ""}`}>{Array.from({ length: max }, (_, i) => <span key={i} className={`gem ${i < current ? "on" : ""}`} />)}</div>
);

/** Barra de progreso (HP, recursos largos, conjuros preparados). El ancho es lo único que va inline: es un dato. */
export const Bar = ({ value, max, thick }: { value: number; max: number; thick?: boolean }) => (
  <div className={`bar ${thick ? "thick" : ""}`} aria-hidden>
    <div style={{ width: `${Math.min(100, (100 * value) / Math.max(1, max))}%` }} />
  </div>
);

/** Botón × de cerrar (hojas, paneles desplegados). */
export const CloseButton = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <button className="tile-close" onClick={onClick} aria-label={label}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
  </button>
);
