/** Parte del turno que consume algo: acción, acción adicional o reacción. */
export type TurnPart = "action" | "bonus" | "reaction";

/** Lo que gasta un uso: n del recurso `key`. */
export interface ActionCost { key: string; n: number }

/**
 * Una forma de usar una acción de la pestaña Acciones (o una técnica de enfoque): marca la parte del turno, gasta un
 * recurso del personaje y/o una unidad o carga de un objeto. La app no resuelve el efecto: no tira dados.
 */
export interface ActionUse {
  /** La acción («Usar», «Reducir»). */
  label: string;
  /** Qué marca o gasta («marca acción adicional»): va debajo, en pequeño. */
  note?: string;
  turn?: TurnPart;
  /** Recurso de `c.resources` que gasta («enfoque», «uso:superioridad»…) y cuánto; varios si gasta más de uno. */
  spend?: ActionCost | ActionCost[];
  /** Objeto del inventario que usa: gasta una unidad o una carga. */
  item?: string;
}
