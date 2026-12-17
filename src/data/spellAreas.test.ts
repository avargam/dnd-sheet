import { describe, expect, it } from "vitest";
import { SPELLS_BY_ID } from "./spells";
import { areaWithAlt } from "../lib/aoe";

const area = (id: string) => {
  const s = SPELLS_BY_ID[id];
  expect(s, id).toBeDefined();
  return s.area && areaWithAlt(s.area, s.areaAlt);
};

describe("áreas de los conjuros", () => {
  it("los muros tienen su diagrama, con la variante en anillo o cúpula cuando la hay", () => {
    expect(area("muro-de-viento")).toBe("Muro 50 × 15 ft");
    expect(area("muro-de-fuego")).toBe("Muro 60 × 20 ft o Anillo Ø20 ft");
    expect(area("barrera-de-cuchillas")).toBe("Muro 100 × 20 ft o Anillo Ø60 ft");
    expect(area("muro-de-fuerza")).toBe("Muro 100 × 10 ft o Esfera 10 ft");
    expect(area("muro-prismatico")).toBe("Muro 90 × 30 ft o Esfera 15 ft");
    expect(area("tsunami")).toBe("Muro 300 × 300 ft");
  });

  it("los «cuadrados» y «círculos» en el suelo son planos", () => {
    expect(area("enmaranar")).toBe("Cuadrado 20 ft");
    expect(area("tentaculos-negros")).toBe("Cuadrado 20 ft");
    expect(area("grasa")).toBe("Cuadrado 10 ft");
    expect(area("terremoto")).toBe("Círculo 100 ft");
  });

  it("áreas que antes faltaban", () => {
    expect(area("cuchillo-de-hielo")).toBe("Esfera 5 ft");
    expect(area("circulo-magico")).toBe("Cilindro 10 ft");
    expect(area("simbolo")).toBe("Esfera 60 ft");
    expect(area("lluvia-de-meteoritos")).toBe("Esfera 40 ft ×4");
    expect(area("tormenta-de-fuego")).toBe("Cubo 10 ft ×10");
  });

  it("las ilusiones y creaciones no muestran su límite de tamaño como área", () => {
    for (const id of ["imagen-silenciosa", "imagen-mayor", "fabricar", "creacion"]) if (SPELLS_BY_ID[id]) expect(SPELLS_BY_ID[id].area, id).toBeUndefined();
  });
});
