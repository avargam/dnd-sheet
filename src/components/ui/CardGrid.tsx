import type { ReactNode } from "react";

/**
 * Vista de fichas de Acciones: las tarjetas de la baraja, resumidas en una cuadrícula para ver muchas a la vez.
 * Dos columnas en teléfono; desde tablet, tantas como quepan (`--mini-card-min`). Tocar una ficha abre la tarjeta
 * completa en una hoja (lo decide quien la usa).
 */
export function CardGrid<T extends { id: string }>({ items, label, renderTile }: {
  items: T[];
  label: string;
  renderTile: (item: T) => ReactNode;
}) {
  return (
    <ul className="card-grid" aria-label={label}>
      {items.map((it) => <li key={it.id}>{renderTile(it)}</li>)}
    </ul>
  );
}

/**
 * Una ficha: título y círculo como la tarjeta, una línea de subtítulo, una nota opcional de dos líneas (lo que hace,
 * si no hay datos), el dato principal y una línea de detalle con una etiqueta opcional («Conc.», «Usada»…).
 * `muted`: ahora no se puede usar (parte del turno gastada, sin recursos).
 */
export function MiniCard({ title, label, badge, sub, note, main, accent, meta, tag, muted, lang, onOpen }: {
  title: ReactNode;
  /** Nombre para el lector de pantalla (sin marcas de formato). */
  label: string;
  badge: ReactNode;
  sub: ReactNode;
  note?: ReactNode;
  main?: ReactNode;
  /** El dato principal es una tirada del personaje: va en el color de acento. */
  accent?: boolean;
  meta?: ReactNode;
  tag?: string;
  muted?: boolean;
  lang?: string;
  onOpen: () => void;
}) {
  return (
    <button className={`mini-card ${muted ? "muted" : ""}`} onClick={onOpen} aria-haspopup="dialog" lang={lang}
      aria-label={`${label}${tag ? `, ${tag.toLowerCase()}` : ""}: ver tarjeta`}>
      <span className="mini-head">
        <span className="mini-title">{title}</span>
        {badge}
      </span>
      <span className="mini-sub">{sub}</span>
      {note && <span className="mini-note">{note}</span>}
      {main && <b className={`mini-main ${accent ? "accent" : ""}`}>{main}</b>}
      {(meta || tag) && (
        <span className="mini-meta">
          <span className="mini-meta-text">{meta}</span>
          {tag && <span className="prep-badge" lang="es">{tag}</span>}
        </span>
      )}
    </button>
  );
}
