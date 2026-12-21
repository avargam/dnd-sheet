import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import pieces from "../assets/flourishes/pieces.json";
import { CLASSES } from "../data/classes";

const DIR = join(import.meta.dirname, "../assets/flourishes");

describe("piezas de las florituras (scripts/flourishes/split.mjs)", () => {
  it.each(Object.values(CLASSES).map((c) => c.flourish))("%s: las 12 piezas y sus altos", (id) => {
    for (const side of ["left", "right"] as const) {
      const sizes = (pieces.classes as Record<string, Record<string, { top: number; mid: number; bottom: number }>>)[id][side];
      // Las dos tapas y un tramo caben en el alto del original (784), contando el solape de cada tapa: las tapas
      // pueden quedarse solo con su esquina (el hueco del original lo llena el tramo).
      expect(sizes.top + sizes.mid + sizes.bottom - 2 * pieces.overlap).toBeLessThanOrEqual(784.5);
      expect(Math.min(sizes.top, sizes.bottom)).toBeGreaterThan(pieces.overlap);
      for (const part of ["top", "mid", "bottom"]) for (const suffix of ["", "-accent"])
        expect(existsSync(join(DIR, id, `${part}-${side}${suffix}.svg`)), `${id}/${part}-${side}${suffix}`).toBe(true);
    }
  });

  // El acento es lo que toma el color del personaje: si una clase no tiene nada en él, su floritura queda toda en oro.
  it.each(Object.values(CLASSES).map((c) => c.flourish))("%s: el tramo de cada lado tiene detalle en el color de acento", (id) => {
    for (const side of ["left", "right"] as const) {
      const svg = readFileSync(join(DIR, id, `mid-${side}-accent.svg`), "utf8");
      expect(svg, `${id}/mid-${side}-accent`).toMatch(/<(path|circle|ellipse)\b/);
    }
  });
});
