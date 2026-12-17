/**
 * Áreas de efecto de conjuros (D&D 2024). Solo geometría pura; la escena 3D
 * (three.js) vive en screens/spells/AoeScene.tsx y consume estos descriptores.
 * Unidades: pies (ft). 1 casilla = 5 ft.
 */
export type AoeShape =
  | { kind: "cone"; length: number }
  /** `count`: varias iguales que se reparten a gusto (Lluvia de meteoritos ×4, Tormenta de fuego ×10); se dibuja una. */
  | { kind: "sphere"; radius: number; count?: number }
  | { kind: "cube"; side: number; count?: number }
  | { kind: "cylinder"; radius: number; height: number }
  | { kind: "line"; length: number; width: number }
  | { kind: "emanation"; radius: number }
  /** Muro recto: largo × alto, con su grosor (los de paneles se dan como su largo total). */
  | { kind: "wall"; length: number; height: number; thickness: number }
  /** Muro en anillo: diámetro (como lo da el texto) × alto. */
  | { kind: "ring"; diameter: number; height: number; thickness: number }
  /** Áreas planas sobre el suelo: cuadrado de lado `side`, círculo de radio `radius`. */
  | { kind: "square"; side: number }
  | { kind: "circle"; radius: number };

export const FT_PER_SQUARE = 5;

/** Ancho del cono a una distancia dada del origen: en 2024 el ancho a distancia d es igual a d. */
export const coneWidthAt = (distance: number) => distance;

export const footprintSquares = (s: AoeShape): number => {
  switch (s.kind) {
    case "cone": return Math.round((Math.PI * s.length ** 2) / 4 / FT_PER_SQUARE ** 2 * 0.5);
    case "sphere": case "cylinder": case "emanation": return Math.round((Math.PI * s.radius ** 2) / FT_PER_SQUARE ** 2);
    case "circle": return Math.round((Math.PI * s.radius ** 2) / FT_PER_SQUARE ** 2);
    case "cube": case "square": return (s.side / FT_PER_SQUARE) ** 2;
    case "line": return (s.length / FT_PER_SQUARE) * (s.width / FT_PER_SQUARE);
    case "wall": return (s.length / FT_PER_SQUARE) * Math.max(1, Math.ceil(s.thickness / FT_PER_SQUARE));
    case "ring": return Math.round((Math.PI * s.diameter) / FT_PER_SQUARE) * Math.max(1, Math.ceil(s.thickness / FT_PER_SQUARE));
  }
};

export const EXAMPLES: Record<string, AoeShape> = {
  "Bola de fuego": { kind: "sphere", radius: 20 },
  "Manos ardientes": { kind: "cone", length: 15 },
  "Relámpago": { kind: "line", length: 100, width: 5 },
  "Nube de dagas": { kind: "cube", side: 5 },
};

const SHAPE_NAMES = {
  es: { cone: "Cono", sphere: "Esfera", cube: "Cubo", cylinder: "Cilindro", line: "Línea", emanation: "Emanación", wall: "Muro", ring: "Anillo", square: "Cuadrado", circle: "Círculo" },
  en: { cone: "Cone", sphere: "Sphere", cube: "Cube", cylinder: "Cylinder", line: "Line", emanation: "Emanation", wall: "Wall", ring: "Ring", square: "Square", circle: "Circle" },
} as const;

/** Texto corto del área: "Esfera 20 ft", "Línea 100 × 5 ft", "Muro 60 × 20 ft", "Anillo Ø20 ft", "Esfera 40 ft ×4"… (o en inglés). */
export const areaLabel = (s: AoeShape, lang: "es" | "en" = "es"): string => {
  const name = SHAPE_NAMES[lang][s.kind];
  const size = s.kind === "line" ? `${s.length} × ${s.width} ft` : s.kind === "wall" ? `${s.length} × ${s.height} ft` : areaDimension(s);
  const count = (s.kind === "sphere" || s.kind === "cube") && s.count ? ` ×${s.count}` : "";
  return `${name} ${size}${count}`;
};

/** Medida que se acota en la escena 3D: largo del cono, línea o muro; lado del cubo o cuadrado; diámetro del anillo; si no, radio. */
export const areaDimension = (s: AoeShape): string => {
  switch (s.kind) {
    case "cone": case "line": case "wall": return `${s.length} ft`;
    case "cube": case "square": return `${s.side} ft`;
    case "ring": return `Ø${s.diameter} ft`;
    default: return `${s.radius} ft`;
  }
};


/**
 * Colocación del área en el tablero (en pies, plano XZ; el lanzador mira hacia +X).
 * El lanzador ocupa la casilla centrada en el origen ([-2,5, 2,5] en X y Z): las líneas de la cuadrícula caen en
 * 2,5 + 5k, y las áreas se alinean con ellas.
 * - Desde ti (cono, línea, cubo): nace en el borde delantero de tu casilla. La emanación, en tu casilla.
 * - En un punto: el centro queda a cierta distancia delante del lanzador (no a escala con el alcance).
 * `bounds` es el rectángulo que debe abarcar el tablero, ya con margen y ajustado a la cuadrícula.
 */
export interface AoeLayout {
  caster: [number, number];
  center: [number, number];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

const HALF = FT_PER_SQUARE / 2;
/** Desplazamiento a lo ancho para que un lado de `size` pies caiga en la cuadrícula: con un número par de casillas, media. */
const across = (size: number) => (Math.round(size / FT_PER_SQUARE) % 2 === 0 ? HALF : 0);

export function aoeLayout(s: AoeShape, from: "self" | "point" = "point"): AoeLayout {
  // Ajusta a una línea de la cuadrícula (2,5 + 5k) hacia afuera.
  const snap = (n: number, dir: 1 | -1) => (dir > 0 ? Math.ceil((n - HALF) / FT_PER_SQUARE) : Math.floor((n - HALF) / FT_PER_SQUARE)) * FT_PER_SQUARE + HALF;
  const front = HALF; // borde delantero de la casilla del lanzador
  const gap = 15; // distancia de las áreas «en un punto» al lanzador
  let center: [number, number] = [0, 0];
  let half: [number, number]; // semiejes del área alrededor de `center`
  switch (s.kind) {
    case "cone": center = [front + s.length / 2, 0]; half = [s.length / 2, s.length / 2]; break;
    case "line": center = [front + s.length / 2, across(s.width)]; half = [s.length / 2, s.width / 2]; break;
    case "cube": case "square":
      center = [front + (from === "self" ? 0 : gap) + s.side / 2, across(s.side)]; half = [s.side / 2, s.side / 2]; break;
    case "emanation": half = [s.radius + HALF, s.radius + HALF]; break;
    case "sphere": case "cylinder": case "circle": center = [front + gap + s.radius, 0]; half = [s.radius, s.radius]; break;
    // El muro recto queda de frente al lanzador, a lo ancho (eje Z).
    case "wall": center = [front + gap + s.thickness / 2, across(s.length)]; half = [s.thickness / 2, s.length / 2]; break;
    case "ring": center = [front + gap + s.diameter / 2, 0]; half = [s.diameter / 2, s.diameter / 2]; break;
  }
  const margin = 7.5;
  const minX = snap(Math.min(-HALF, center[0] - half[0]) - margin, -1);
  const maxX = snap(Math.max(HALF, center[0] + half[0]) + margin, 1);
  const minZ = snap(Math.min(-HALF, center[1] - half[1]) - margin, -1);
  const maxZ = snap(Math.max(HALF, center[1] + half[1]) + margin, 1);
  return { caster: [0, 0], center, bounds: { minX, maxX, minZ, maxZ } };
}

/** Área con su variante, si la hay: «Muro 60 × 20 ft o Anillo Ø20 ft» («… or …» en inglés). */
export const areaWithAlt = (s: AoeShape, alt?: AoeShape, lang: "es" | "en" = "es") =>
  alt ? `${areaLabel(s, lang)} ${lang === "en" ? "or" : "o"} ${areaLabel(alt, lang)}` : areaLabel(s, lang);
