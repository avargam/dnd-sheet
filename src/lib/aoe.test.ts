import { describe, expect, it } from "vitest";
import { aoeLayout, areaDimension, areaLabel, areaWithAlt, footprintSquares } from "./aoe";

describe("área de efecto", () => {
  it("el tablero abarca el área con margen y en casillas de 5 ft", () => {
    for (const [shape, from] of [
      [{ kind: "cone", length: 15 }, "self"],
      [{ kind: "sphere", radius: 20 }, "point"],
      [{ kind: "line", length: 100, width: 5 }, "self"],
      [{ kind: "cube", side: 15 }, "self"],
      [{ kind: "emanation", radius: 15 }, "self"],
      [{ kind: "cylinder", radius: 10, height: 40 }, "point"],
      [{ kind: "wall", length: 60, height: 20, thickness: 1 }, "point"],
      [{ kind: "ring", diameter: 20, height: 20, thickness: 1 }, "point"],
      [{ kind: "square", side: 20 }, "point"],
      [{ kind: "circle", radius: 100 }, "point"],
    ] as const) {
      const { bounds: b, center } = aoeLayout(shape, from);
      // Cuadrícula en 2,5 + 5k: el lanzador (en el origen) queda en el centro de una casilla, no en un cruce.
      for (const v of [b.minX, b.maxX, b.minZ, b.maxZ]) expect(Math.abs(v % 5)).toBe(2.5);
      expect(b.minX).toBeLessThan(-2.5); // la casilla del lanzador queda dentro
      expect(b.minZ).toBeLessThan(-2.5);
      expect(b.maxZ).toBeGreaterThan(2.5);
      expect(b.maxX).toBeGreaterThan(center[0]);
    }
  });

  it("los conos y líneas nacen en el lanzador; la esfera queda delante", () => {
    // Nacen en el borde delantero de la casilla del lanzador (x = 2,5).
    expect(aoeLayout({ kind: "cone", length: 15 }, "self").center).toEqual([10, 0]);
    expect(aoeLayout({ kind: "line", length: 100, width: 5 }, "self").center).toEqual([52.5, 0]);
    expect(aoeLayout({ kind: "sphere", radius: 20 }).center[0]).toBeGreaterThan(20);
    expect(aoeLayout({ kind: "emanation", radius: 30 }, "self").center).toEqual([0, 0]);
  });

  it("los lados de cubos, líneas y muros caen en la cuadrícula", () => {
    const onGrid = (n: number) => expect(Math.abs((n - 2.5) % 5)).toBe(0);
    for (const side of [5, 10, 15, 20]) {
      const { center: [x, z] } = aoeLayout({ kind: "cube", side }, "self");
      for (const v of [x - side / 2, x + side / 2]) onGrid(v);
      for (const v of [z - side / 2, z + side / 2]) onGrid(v);
    }
    const line = aoeLayout({ kind: "line", length: 30, width: 10 }, "self").center;
    onGrid(line[1] - 5);
    onGrid(line[1] + 5);
  });

  it("etiquetas", () => {
    expect(areaLabel({ kind: "line", length: 100, width: 5 })).toBe("Línea 100 × 5 ft");
    expect(areaLabel({ kind: "sphere", radius: 20 })).toBe("Esfera 20 ft");
    expect(areaLabel({ kind: "cone", length: 15 }, "en")).toBe("Cone 15 ft");
    expect(areaLabel({ kind: "line", length: 60, width: 10 }, "en")).toBe("Line 60 × 10 ft");
    expect(areaDimension({ kind: "cube", side: 20 })).toBe("20 ft");
    expect(areaDimension({ kind: "cylinder", radius: 10, height: 40 })).toBe("10 ft");
  });

  it("muros, anillos y áreas planas", () => {
    expect(areaLabel({ kind: "wall", length: 60, height: 20, thickness: 1 })).toBe("Muro 60 × 20 ft");
    expect(areaLabel({ kind: "ring", diameter: 20, height: 20, thickness: 1 }, "en")).toBe("Ring Ø20 ft");
    expect(areaLabel({ kind: "square", side: 20 })).toBe("Cuadrado 20 ft");
    expect(areaLabel({ kind: "circle", radius: 100 }, "en")).toBe("Circle 100 ft");
    expect(areaLabel({ kind: "sphere", radius: 40, count: 4 })).toBe("Esfera 40 ft ×4");
    expect(areaDimension({ kind: "wall", length: 50, height: 15, thickness: 1 })).toBe("50 ft");
    expect(areaWithAlt({ kind: "wall", length: 60, height: 20, thickness: 1 }, { kind: "ring", diameter: 20, height: 20, thickness: 1 }))
      .toBe("Muro 60 × 20 ft o Anillo Ø20 ft");
    expect(areaWithAlt({ kind: "square", side: 10 }, undefined, "en")).toBe("Square 10 ft");
    expect(footprintSquares({ kind: "wall", length: 60, height: 20, thickness: 1 })).toBe(12);
    expect(footprintSquares({ kind: "square", side: 20 })).toBe(16);
  });

  it("el muro recto queda de frente al lanzador, a lo ancho", () => {
    const { center, bounds: b } = aoeLayout({ kind: "wall", length: 100, height: 10, thickness: 1 });
    expect(center[0]).toBeGreaterThan(0);
    expect(b.maxZ - b.minZ).toBeGreaterThanOrEqual(100);
  });
});
