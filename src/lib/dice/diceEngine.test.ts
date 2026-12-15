import { describe, expect, it } from "vitest";
import { DiceSim, summarize, type DieType } from "./diceEngine";

const MAX: Record<string, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 };

describe("DiceSim", () => {
  it("todos los dados se asientan con resultado válido", () => {
    const types: Record<DieType, number> = { d4: 1, d6: 1, d8: 1, d10: 1, d12: 1, d20: 1, d100: 1 };
    const sim = new DiceSim();
    sim.spawn(types, true);
    expect(sim.length).toBeGreaterThan(0.4);
    expect(sim.length).toBeLessThan(6);
    let done = false, guard = 0;
    while (!done && guard++ < 2000) done = sim.step(1 / 60);
    const res = sim.results();
    expect(res.length).toBe(8); // d100 = 2 dados
    res.filter((r) => r.type !== "d100").forEach((r) => { expect(r.v).toBeGreaterThanOrEqual(1); expect(r.v).toBeLessThanOrEqual(MAX[r.type]); });
    expect(summarize(res, 0).total).toBeGreaterThan(0);
  });

  it("12 dados se simulan en un tiempo razonable", () => {
    const sim = new DiceSim();
    const t0 = performance.now();
    sim.spawn({ d6: 6, d20: 6 }, true);
    expect(performance.now() - t0).toBeLessThan(1500);
  });

  it("los resultados se reparten (todas las caras del d6 salen)", () => {
    const sim = new DiceSim();
    const seen = new Set<number>();
    for (let i = 0; i < 40 && seen.size < 6; i++) { sim.spawn({ d6: 3 }, true); sim.results().forEach((r) => seen.add(r.v)); }
    expect(seen.size).toBe(6);
  });

  it("ventaja toma el mayor; d100 con 00 + 0 vale 100", () => {
    expect(summarize([{ type: "d20", key: "d20", v: 4 }, { type: "d20", key: "d20", v: 17 }], 2, "adv").total).toBe(19);
    expect(summarize([{ type: "d100", key: "d10t", v: 0 }, { type: "d100", key: "d10u", v: 0 }], 0).total).toBe(100);
  });
});

describe("duración", () => {
  it("las tiradas terminan antes del límite aunque un dado quede encima de otro", () => {
    for (let i = 0; i < 15; i++) {
      const sim = new DiceSim();
      sim.spawn({ d6: 6, d20: 6 }, true);
      expect(sim.length).toBeLessThan(4);
    }
  });
});
