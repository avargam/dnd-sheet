import { describe, expect, it } from "vitest";
import { BACKGROUNDS, CLASS_SKILLS, SPECIES_SKILL } from "./origins";
import { SKILLS } from "../types/character";

describe("habilidades de clase y especie", () => {
  it("cada clase elige de una lista de habilidades válidas, sin repetir y con opciones de sobra", () => {
    for (const [id, { count, options }] of Object.entries(CLASS_SKILLS)) {
      expect(options.every((n) => n in SKILLS), id).toBe(true);
      expect(new Set(options).size, id).toBe(options.length);
      expect(options.length, id).toBeGreaterThan(count);
    }
    expect(CLASS_SKILLS.picaro.count).toBe(4);
    expect(CLASS_SKILLS.bardo.options).toHaveLength(18);
  });

  it("el elfo elige entre Perspicacia, Percepción y Supervivencia; el humano, cualquiera", () => {
    expect(SPECIES_SKILL.Elfo.options).toEqual(["Perspicacia", "Percepción", "Supervivencia"]);
    expect(SPECIES_SKILL.Humano.options).toHaveLength(18);
  });

  it("las habilidades de los trasfondos existen", () => {
    expect(BACKGROUNDS.flatMap((b) => b.skills).every((n) => n in SKILLS)).toBe(true);
  });
});
