import { Fragment, type ReactNode } from "react";

/** **negrita** y *cursiva* dentro de una línea. */
function inline(text: string): ReactNode[] {
  // La negrita puede llevar cursiva dentro: «***Slot* a puntos:**».
  return text.split(/(\*\*(?:[^*]|\*[^*]+\*)+\*\*|\*[^*]+\*)/).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <b key={i}>{inline(part.slice(2, -2))}</b>
      : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? <i key={i}>{part.slice(1, -1)}</i>
        : <Fragment key={i}>{part}</Fragment>);
}

/** Una línea con **negrita** y *cursiva* (etiquetas y botones: «Gasta un *slot* de nivel 1»). */
export const Inline = ({ text }: { text: string }) => <>{inline(text)}</>;

/** La misma línea sin marcas, para aria-label y title. */
export const plain = (text: string) => text.replace(/\*+/g, "");

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
const isRow = (l: string) => l.trim().startsWith("|");
const isItem = (l: string) => /^[-*] /.test(l.trim());
/** «### Título»: encabezado dentro del texto (los recuadros del Manual lo traen dentro de una cita). */
const HEADING = /^#{1,6} (.+)$/;
/** «Table: Beast Shapes», el rótulo con que el SRD presenta una tabla. */
const CAPTION = /^Table: (.+)$/;

type Run = { kind: "table" | "list" | "heading" | "text"; lines: string[] };

/** Parte un bloque en tramos seguidos de filas de tabla, elementos de lista o texto. */
function runs(lines: string[]): Run[] {
  const out: Run[] = [];
  for (const l of lines) {
    const kind = isRow(l) ? "table" : isItem(l) ? "list" : HEADING.test(l.trim()) ? "heading" : "text";
    const last = out[out.length - 1];
    if (last?.kind === kind) last.lines.push(l);
    else out.push({ kind, lines: [l] });
  }
  return out;
}

/** Tabla con la primera fila de cabecera; a una fila con menos celdas, la última se le estira hasta el final. */
function Table({ lines, caption }: { lines: string[]; caption?: string }) {
  const [head, ...rows] = lines.map(cells);
  const span = (r: string[], j: number) => (j === r.length - 1 && r.length < head.length ? head.length - j : undefined);
  return (
    <div className="rich-table-wrap">
      <table className="rich-table">
        {caption && <caption>{inline(caption)}</caption>}
        <thead><tr>{head.map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j} colSpan={span(r, j)}>{inline(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/**
 * Texto con Markdown simple (el de los compendios): párrafos separados por una línea en blanco, **negrita**, *cursiva*,
 * listas «- » y tablas «| a | b |» con la primera fila de cabecera. Un párrafo puede seguir de una lista o una tabla sin
 * línea en blanco entre medio, y una línea «Table: Nombre» justo antes de una tabla se muestra como su título.
 * Las líneas que empiezan con «>» forman una cita (el recuadro de un texto del Manual), que se lee con las mismas reglas;
 * «### Título» es un encabezado.
 */
export function RichText({ text, className, lead }: { text: string; className?: string; lead?: ReactNode }) {
  // Tramos seguidos de líneas de cita y de texto normal; dentro de la cita, «>» solo es una línea en blanco.
  const chunks: { quote: boolean; lines: string[] }[] = [];
  for (const l of text.split("\n")) {
    const quote = /^\s*>/.test(l);
    const line = quote ? l.replace(/^\s*> ?/, "") : l;
    const last = chunks[chunks.length - 1];
    if (last?.quote === quote) last.lines.push(line);
    else chunks.push({ quote, lines: [line] });
  }
  if (chunks.length > 1 || chunks[0]?.quote) {
    return <>{chunks.map((ch, i) => ch.quote
      ? <blockquote key={i} className="rich-quote"><RichText text={ch.lines.join("\n")} className={className} /></blockquote>
      : ch.lines.some((l) => l.trim()) && <RichText key={i} text={ch.lines.join("\n")} className={className} lead={i === 0 ? lead : undefined} />)}</>;
  }
  const blocks = text.split(/\n{2,}/).map((b) => b.split("\n").filter((l) => l.trim()));
  const parts: ReactNode[] = [];
  let caption: string | undefined;
  blocks.forEach((lines, i) => {
    runs(lines).forEach((run, j) => {
      const key = `${i}.${j}`;
      const first = i === 0 && j === 0 && lead ? <>{lead} </> : null;
      const cap = run.lines.length === 1 && run.kind === "text" ? CAPTION.exec(run.lines[0].trim()) : null;
      if (cap) { caption = cap[1]; return; }
      if (caption && run.kind !== "table") parts.push(<p key={`${key}c`} className={className}><b>{inline(caption)}</b></p>);
      if (run.kind === "table") parts.push(<Table key={key} lines={run.lines} caption={caption} />);
      else if (run.kind === "heading") run.lines.forEach((l, k) => parts.push(<p key={`${key}h${k}`} className={`rich-heading ${className ?? ""}`}><b>{inline(HEADING.exec(l.trim())![1])}</b></p>));
      else if (run.kind === "list") parts.push(<ul key={key} className={`rich-list ${className ?? ""}`}>{run.lines.map((l, k) => <li key={k}>{inline(l.trim().slice(2))}</li>)}</ul>);
      else parts.push(<p key={key} className={className}>{first}{run.lines.map((l, k) => <Fragment key={k}>{k > 0 && <br />}{inline(l)}</Fragment>)}</p>);
      caption = undefined;
    });
  });
  if (caption) parts.push(<p key="caption" className={className}><b>{inline(caption)}</b></p>);
  return <>{parts}</>;
}
