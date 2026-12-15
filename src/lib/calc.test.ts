import { describe, expect, it } from "vitest";
import { abilityMod, proficiencyBonus, fmt } from "./calc";

describe("calc", () => {
  it("modificadores", () => {
    expect(abilityMod(8)).toBe(-1);
    expect(abilityMod(10)).toBe(0);
    expect(abilityMod(18)).toBe(4);
  });
  it("competencia por nivel", () => {
    expect(proficiencyBonus(1)).toBe(2);
    expect(proficiencyBonus(5)).toBe(3);
    expect(proficiencyBonus(9)).toBe(4);
  });
  it("formato", () => {
    expect(fmt(3)).toBe("+3");
    expect(fmt(-1)).toBe("−1");
  });
});
