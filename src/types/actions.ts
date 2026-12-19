/** Parte del turno que consume algo: acción, acción adicional o reacción. */
export type TurnPart = "action" | "bonus" | "reaction";

/**
 * Una forma de usar una acción de la pestaña Acciones (o una técnica de enfoque): marca la parte del turno, gasta un
 * recurso del personaje y/o una unidad o carga de un objeto. La app no resuelve el efecto: no tira dados.
 */
export interface ActionUse {
  label: string;
  turn?: TurnPart;
  /** Recurso de `c.resources` que gasta («enfoque», «uso:superioridad»…) y cuánto. */
  spend?: { key: string; n: number };
  /** Objeto del inventario que usa: gasta una unidad o una carga. */
  item?: string;
}
