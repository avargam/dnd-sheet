import { describe, expect, it } from "vitest";
import { DiceSim, summarize, type DieType } from "./diceEngine";

describe("DiceSim", () => {
  it("todos los dados se asientan con resultado válido", () => {
    const types: Record<DieType, number> = { d4: 1, d6: 1, d8: 1, d10: 1, d12: 1, d20: 1, d100: 1 };
    const sim = new DiceSim();
    sim.spawn(types, true);
    let done = false, guard = 0;
    while (!done && guard++ < 20000) done = sim.step(1 / 60);
    sim.finish();
    const res = sim.results();
    expect(res.length).toBe(8); // d100 = 2 dados
    const max: Record<string, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 };
    res.filter((r) => r.type !== "d100").forEach((r) => { expect(r.v).toBeGreaterThanOrEqual(0); expect(r.v).toBeLessThanOrEqual(max[r.type]); });
    expect(summarize(res, 0).total).toBeGreaterThan(0);
  });
  it("ventaja toma el mayor", () => {
    const r = summarize([{ type: "d20", key: "d20", v: 4 }, { type: "d20", key: "d20", v: 17 }], 2, "adv");
    expect(r.total).toBe(19);
  });
});
