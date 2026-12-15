import { describe, expect, it } from "vitest";
import { DiceSim, symmetryRotation } from "./diceEngine";

// Accede a los sólidos construidos por el motor para comprobar que cualquier cara puede llevarse a cualquier otra.
const solidOf = (key: string) => {
  const sim = new DiceSim() as unknown as { geom(k: string): { solid: { verts: [number, number, number][]; faces: { n: [number, number, number] }[] } } };
  return sim.geom(key).solid;
};

describe("simetrías de los dados", () => {
  for (const key of ["d6", "d8", "d10", "d12", "d20"]) {
    it(`${key}: existe una rotación entre cualquier par de caras`, () => {
      const s = solidOf(key);
      for (const a of s.faces) for (const b of s.faces) expect(symmetryRotation(s.verts, a.n, b.n), key).not.toBeNull();
    });
  }
  it("d4: existe una rotación entre cualquier par de vértices", () => {
    const s = solidOf("d4");
    for (const a of s.verts) for (const b of s.verts) expect(symmetryRotation(s.verts, a, b)).not.toBeNull();
  });
});
