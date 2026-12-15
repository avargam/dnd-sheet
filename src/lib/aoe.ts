/**
 * Áreas de efecto de conjuros (D&D 2024). Solo geometría pura; la escena 3D
 * (three.js) vive en screens/spells/AoeScene.tsx y consume estos descriptores.
 * Unidades: pies (ft). 1 casilla = 5 ft.
 */
export type AoeShape =
  | { kind: "cone"; length: number }
  | { kind: "sphere"; radius: number }
  | { kind: "cube"; side: number }
  | { kind: "cylinder"; radius: number; height: number }
  | { kind: "line"; length: number; width: number }
  | { kind: "emanation"; radius: number };

export const FT_PER_SQUARE = 5;

/** Ancho del cono a una distancia dada del origen: en 2024 el ancho a distancia d es igual a d. */
export const coneWidthAt = (distance: number) => distance;

export const footprintSquares = (s: AoeShape): number => {
  switch (s.kind) {
    case "cone": return Math.round((Math.PI * s.length ** 2) / 4 / FT_PER_SQUARE ** 2 * 0.5);
    case "sphere": case "cylinder": case "emanation": return Math.round((Math.PI * s.radius ** 2) / FT_PER_SQUARE ** 2);
    case "cube": return (s.side / FT_PER_SQUARE) ** 2;
    case "line": return (s.length / FT_PER_SQUARE) * (s.width / FT_PER_SQUARE);
  }
};

export const EXAMPLES: Record<string, AoeShape> = {
  "Bola de fuego": { kind: "sphere", radius: 20 },
  "Manos ardientes": { kind: "cone", length: 15 },
  "Relámpago": { kind: "line", length: 100, width: 5 },
  "Nube de dagas": { kind: "cube", side: 5 },
};

/** Texto corto del área: "Esfera 20 ft", "Línea 100 × 5 ft"… */
export const areaLabel = (s: AoeShape): string => {
  switch (s.kind) {
    case "cone": return `Cono ${s.length} ft`;
    case "sphere": return `Esfera ${s.radius} ft`;
    case "cube": return `Cubo ${s.side} ft`;
    case "cylinder": return `Cilindro ${s.radius} ft`;
    case "line": return `Línea ${s.length} × ${s.width} ft`;
    case "emanation": return `Emanación ${s.radius} ft`;
  }
};
