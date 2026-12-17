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

const SHAPE_NAMES = {
  es: { cone: "Cono", sphere: "Esfera", cube: "Cubo", cylinder: "Cilindro", line: "Línea", emanation: "Emanación" },
  en: { cone: "Cone", sphere: "Sphere", cube: "Cube", cylinder: "Cylinder", line: "Line", emanation: "Emanation" },
} as const;

/** Texto corto del área: "Esfera 20 ft", "Línea 100 × 5 ft"… (o en inglés: "Sphere 20 ft"). */
export const areaLabel = (s: AoeShape, lang: "es" | "en" = "es"): string => {
  const name = SHAPE_NAMES[lang][s.kind];
  return s.kind === "line" ? `${name} ${s.length} × ${s.width} ft` : `${name} ${areaDimension(s)}`;
};

/** Medida que se acota en la escena 3D: largo del cono o línea, lado del cubo o radio. */
export const areaDimension = (s: AoeShape) =>
  `${s.kind === "cone" || s.kind === "line" ? s.length : s.kind === "cube" ? s.side : s.radius} ft`;

/**
 * Colocación del área en el tablero (en pies, plano XZ; el lanzador mira hacia +X).
 * - Desde ti (cono, línea, cubo, emanación): nace en el lanzador.
 * - En un punto: el centro queda a cierta distancia delante del lanzador (no a escala con el alcance).
 * `bounds` es el rectángulo que debe abarcar el tablero, ya con margen y ajustado a casillas de 5 ft.
 */
export interface AoeLayout {
  caster: [number, number];
  center: [number, number];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export function aoeLayout(s: AoeShape, from: "self" | "point" = "point"): AoeLayout {
  const snap = (n: number, dir: 1 | -1) => (dir > 0 ? Math.ceil(n / FT_PER_SQUARE) : Math.floor(n / FT_PER_SQUARE)) * FT_PER_SQUARE + 0;
  let center: [number, number] = [0, 0];
  let half: [number, number]; // semiejes del área alrededor de `center`
  switch (s.kind) {
    case "cone": center = [s.length / 2, 0]; half = [s.length / 2, s.length / 2]; break;
    case "line": center = [s.length / 2, 0]; half = [s.length / 2, s.width / 2]; break;
    case "cube": center = from === "self" ? [s.side / 2 + 2.5, 0] : [s.side / 2 + 15, 0]; half = [s.side / 2, s.side / 2]; break;
    case "emanation": half = [s.radius, s.radius]; break;
    case "sphere": case "cylinder": center = [s.radius + 15, 0]; half = [s.radius, s.radius]; break;
  }
  const margin = 7.5;
  const minX = snap(Math.min(-2.5, center[0] - half[0]) - margin, -1);
  const maxX = snap(Math.max(2.5, center[0] + half[0]) + margin, 1);
  const minZ = snap(center[1] - half[1] - margin, -1);
  const maxZ = snap(center[1] + half[1] + margin, 1);
  return { caster: [0, 0], center, bounds: { minX, maxX, minZ, maxZ } };
}
