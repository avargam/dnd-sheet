import type { SkillTraining } from "../../lib/calc";

/**
 * Marca de competencia: rombo vacío (sin competencia), medio (Polivalencia), lleno (competente)
 * y doble (pericia). Sustituye a ○ ◐ ● ◆. Toma el color del texto; `label` lo lee el lector de pantalla.
 */
export function ProfMark({ kind, label }: { kind: SkillTraining; label?: string }) {
  return (
    <svg className={`prof-mark ${kind}`} viewBox="0 0 16 16" width="1em" height="1em" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {kind === "expertise" && <path d="M8 .6 15.4 8 8 15.4.6 8z" fill="none" stroke="currentColor" strokeWidth="1.2" />}
      <path d="M8 3.2 12.8 8 8 12.8 3.2 8z" fill={kind === "proficient" || kind === "expertise" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      {kind === "half" && <path d="M8 3.2 3.2 8 8 12.8z" fill="currentColor" />}
    </svg>
  );
}
