import { Fragment, type ReactNode } from "react";

/** **negrita** y *cursiva* dentro de una línea. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <b key={i}>{part.slice(2, -2)}</b>
      : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? <i key={i}>{part.slice(1, -1)}</i>
        : <Fragment key={i}>{part}</Fragment>);
}

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/**
 * Texto con Markdown simple (el de los conjuros del SRD en inglés, data/spellsEn.ts): párrafos separados por
 * una línea en blanco, **negrita**, *cursiva*, listas «- » y tablas «| a | b |» con la primera fila de cabecera.
 */
export function RichText({ text, className, lead }: { text: string; className?: string; lead?: ReactNode }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.split("\n").filter((l) => l.trim()));
  return (
    <>
      {blocks.map((lines, i) => {
        const first = i === 0 && lead ? <>{lead} </> : null;
        if (lines.every((l) => l.trim().startsWith("|"))) {
          const [head, ...rows] = lines.map(cells);
          return (
            <div key={i} className="rich-table-wrap">
              <table className="rich-table">
                <thead><tr>{head.map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead>
                <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        if (lines.every((l) => /^[-*] /.test(l.trim()))) {
          return <ul key={i} className={`rich-list ${className ?? ""}`}>{lines.map((l, k) => <li key={k}>{inline(l.trim().slice(2))}</li>)}</ul>;
        }
        return <p key={i} className={className}>{first}{lines.map((l, k) => <Fragment key={k}>{k > 0 && <br />}{inline(l)}</Fragment>)}</p>;
      })}
    </>
  );
}
