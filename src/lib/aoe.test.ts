import { describe, expect, it } from "vitest";
import { aoeLayout, areaDimension, areaLabel } from "./aoe";

describe("área de efecto", () => {
  it("el tablero abarca el área con margen y en casillas de 5 ft", () => {
    for (const [shape, from] of [
      [{ kind: "cone", length: 15 }, "self"],
      [{ kind: "sphere", radius: 20 }, "point"],
      [{ kind: "line", length: 100, width: 5 }, "self"],
      [{ kind: "cube", side: 15 }, "self"],
      [{ kind: "emanation", radius: 15 }, "self"],
      [{ kind: "cylinder", radius: 10, height: 40 }, "point"],
    ] as const) {
      const { bounds: b, center } = aoeLayout(shape, from);
      for (const v of [b.minX, b.maxX, b.minZ, b.maxZ]) expect(Math.abs(v % 5)).toBe(0);
      expect(b.minX).toBeLessThan(0); // el lanzador queda dentro
      expect(b.maxX).toBeGreaterThan(center[0]);
    }
  });

  it("los conos y líneas nacen en el lanzador; la esfera queda delante", () => {
    expect(aoeLayout({ kind: "cone", length: 15 }, "self").center).toEqual([7.5, 0]);
    expect(aoeLayout({ kind: "sphere", radius: 20 }).center[0]).toBeGreaterThan(20);
    expect(aoeLayout({ kind: "emanation", radius: 30 }, "self").center).toEqual([0, 0]);
  });

  it("etiquetas", () => {
    expect(areaLabel({ kind: "line", length: 100, width: 5 })).toBe("Línea 100 × 5 ft");
    expect(areaLabel({ kind: "sphere", radius: 20 })).toBe("Esfera 20 ft");
    expect(areaLabel({ kind: "cone", length: 15 }, "en")).toBe("Cone 15 ft");
    expect(areaLabel({ kind: "line", length: 60, width: 10 }, "en")).toBe("Line 60 × 10 ft");
    expect(areaDimension({ kind: "cube", side: 20 })).toBe("20 ft");
    expect(areaDimension({ kind: "cylinder", radius: 10, height: 40 })).toBe("10 ft");
  });
});
