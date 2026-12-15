/**
 * Reglas para la pestaña Reglas (buscador + categorías).
 * TEXTO DE EJEMPLO: paráfrasis propia. Cargar el texto final desde el SRD 5.2 (CC-BY-4.0).
 * `formula` permite mostrar los números del personaje (ver lib/calc.ts).
 */
export type RuleCategory = "acciones" | "condiciones" | "combate" | "descanso";
export interface Rule { id: string; title: string; category: RuleCategory; summary: string; formula?: "grappleDC" }

export const RULES: Rule[] = [
  { id: "grapple", title: "Agarrar", category: "acciones", formula: "grappleDC",
    summary: "Ataque desarmado: el objetivo hace una salvación de FUE o DES (a su elección) contra tu CD o queda agarrado." },
  { id: "shove", title: "Empujar", category: "acciones", formula: "grappleDC",
    summary: "Ataque desarmado: salvación de FUE o DES contra tu CD o lo empujas 5 ft o lo derribas." },
  { id: "prone", title: "Derribado", category: "condiciones",
    summary: "Solo puedes arrastrarte. Desventaja en tus ataques; los ataques cuerpo a cuerpo contra ti tienen ventaja." },
  { id: "grappled", title: "Agarrado", category: "condiciones",
    summary: "Velocidad 0. Termina si el agarrador queda incapacitado o te alejan de su alcance." },
];
