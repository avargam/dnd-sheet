import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACCENTS, ACCENT_IDS, accentVars, isAccentId } from "./accents";

const tokens = readFileSync(join(import.meta.dirname, "../styles/tokens.css"), "utf8");
const token = (name: string) => tokens.match(new RegExp(`--${name}:\\s*([^;]+);`))![1].trim();

/** Contraste WCAG 2 entre dos colores #RRGGBB. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe("colores de acento", () => {
  const bg = token("bg");
  const onAccent = token("on-accent");
  // El fondo más oscuro sobre el que va texto de acento: un botón pulsado.
  const pressed = "#ECDEBA";

  it.each(ACCENT_IDS)("%s: se lee como texto sobre la vitela y lleva texto crema encima", (id) => {
    const a = ACCENTS[id];
    expect(contrast(a.base, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(a.base, pressed)).toBeGreaterThanOrEqual(4.5);
    for (const fill of [a.base, a.strong, a.hi]) expect(contrast(onAccent, fill)).toBeGreaterThanOrEqual(4.5);
  });

  it("el lapislázuli coincide con tokens.css", () => {
    for (const [name, value] of Object.entries(accentVars("lapis"))) expect(value, name).toBe(token(name.slice(2)));
  });

  it("un id desconocido o ausente da el de por defecto", () => {
    expect(accentVars(undefined)).toEqual(accentVars("lapis"));
    expect(accentVars("azul" as never)).toEqual(accentVars("lapis"));
    expect(isAccentId("siena")).toBe(true);
    expect(isAccentId(3)).toBe(false);
  });
});
