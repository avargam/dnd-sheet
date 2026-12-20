/**
 * Color de acento por personaje: pigmentos de manuscrito (docs/PLAN-UI.md, fase 2).
 * Valores fijos, sin color-mix(), para no depender de la versión del WebView. accents.test.ts comprueba los contrastes:
 * el acento como texto sobre la vitela y la crema (--on-accent) sobre el acento y sobre su tono claro.
 */
export type AccentId = "lapis" | "bermellon" | "verdigris" | "purpura" | "siena" | "carbon";

export interface Accent {
  name: { es: string; en: string };
  /** Fondo de los botones principales, texto destacado. */
  base: string;
  /** Pulsado, elegido. */
  strong: string;
  /** Parte alta del degradado de los botones principales. */
  hi: string;
  /** Filete interior de los botones y medallones. */
  rule: string;
}

export const DEFAULT_ACCENT: AccentId = "lapis";

export const ACCENTS: Record<AccentId, Accent> = {
  lapis: { name: { es: "Lapislázuli", en: "Lapis lazuli" }, base: "#27407A", strong: "#1F3466", hi: "#30498A", rule: "#2A4580" },
  bermellon: { name: { es: "Bermellón", en: "Vermilion" }, base: "#9E3320", strong: "#7E291A", hi: "#A64332", rule: "#A33B28" },
  verdigris: { name: { es: "Verdigrís", en: "Verdigris" }, base: "#2D6758", strong: "#245246", hi: "#3E7365", rule: "#356D5E" },
  purpura: { name: { es: "Púrpura tiria", en: "Tyrian purple" }, base: "#672A5B", strong: "#522249", hi: "#733B68", rule: "#6D3362" },
  siena: { name: { es: "Siena tostada", en: "Burnt sienna" }, base: "#8A4A1F", strong: "#6E3B19", hi: "#935831", rule: "#8F5128" },
  carbon: { name: { es: "Tinta de carbón", en: "Lamp black" }, base: "#38342E", strong: "#2D2A25", hi: "#48443F", rule: "#403C36" },
};

export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[];

export const isAccentId = (x: unknown): x is AccentId => typeof x === "string" && x in ACCENTS;

const rgba = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/** Variables CSS del acento (las mismas que tokens.css define para el lapislázuli). Un id desconocido da el de por defecto. */
export function accentVars(id: AccentId | undefined): Record<string, string> {
  const a = ACCENTS[isAccentId(id) ? id : DEFAULT_ACCENT];
  return {
    "--accent": a.base,
    "--accent-strong": a.strong,
    "--accent-hi": a.hi,
    "--accent-text": a.base,
    "--accent-soft": rgba(a.base, 0.12),
    "--accent-line": rgba(a.base, 0.45),
    "--accent-rule": `inset 0 0 0 2px ${a.rule}, inset 0 0 0 3px rgba(222, 184, 98, 0.8)`,
  };
}
