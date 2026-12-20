import type { ReactNode } from "react";

/**
 * Cabecera única de pantallas, secciones, paneles y hojas inferiores: título a la izquierda (con un icono
 * opcional delante), acciones a la derecha y el filete doble debajo. `children` sustituye al título cuando
 * hace falta otro elemento (el selector de personaje de la hoja).
 */
export function SectionHeader({ title, level = 1, id, lang, icon, actions, children }: {
  title?: ReactNode;
  /** h1 en pantallas y hojas; h2 en secciones y paneles dentro de una pantalla. */
  level?: 1 | 2;
  id?: string;
  lang?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const H = level === 1 ? "h1" : "h2";
  return (
    <header className="section-header">
      {icon}
      {children ?? <H className="section-title" id={id} lang={lang}>{title}</H>}
      {actions && <div className="section-actions">{actions}</div>}
    </header>
  );
}
