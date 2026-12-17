import type { ClassId } from "./character";

/** Rasgo de clase o de subclase del SRD 5.2 (data/classFeatures.ts, generado). */
export interface ClassFeature {
  /** Clave de Open5e sin «srd-2024_». */
  key: string;
  classId: ClassId;
  /** Nombre de la subclase en la app (data/origins.ts); sin él es un rasgo de la clase. */
  subclass?: string;
  /** Niveles a los que se gana (la Mejora de característica se repite). */
  levels: number[];
  name: string;
  /** Resumen en español. Markdown simple, como los conjuros. */
  text: string;
}

/** Texto original en inglés de un rasgo (data/classFeaturesEn.ts, generado). */
export interface ClassFeatureEn { name: string; text: string }
