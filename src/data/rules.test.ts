import { describe, expect, it } from "vitest";
import { RULES, attacksPerAction } from "./rules";
import { SAMPLE_CHARACTERS } from "./sampleCharacters";
import { grappleDC } from "../lib/calc";
import { SRD_GEAR } from "./itemsSrd";

describe("reglas", () => {
  it("ids únicos", () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  });

  it("insignias y cálculos funcionan con los 12 personajes (sin NaN ni undefined)", () => {
    for (const c of SAMPLE_CHARACTERS)
      for (const r of RULES) {
        const texts = [r.badge?.(c), ...(r.stats?.(c) ?? []).flatMap((s) => [s.value, s.detail])].filter((x) => x !== undefined);
        for (const t of texts) expect(t, `${c.id} · ${r.id}`).not.toMatch(/NaN|undefined/);
      }
  });

  it("DC de agarrar del bárbaro: 8 + STR 3 + comp. 3", () => {
    const barbaro = SAMPLE_CHARACTERS.find((c) => c.id === "barbaro")!;
    expect(grappleDC(barbaro)).toBe(14);
    expect(RULES.find((r) => r.id === "agarrar")!.badge!(barbaro)).toBe("DC 14");
  });

  it("están las 15 condiciones de 2024", () => {
    expect(RULES.filter((r) => r.category === "condiciones")).toHaveLength(15);
  });

  it("cada maestría y propiedad de las armas del SRD tiene su regla en Armas", () => {
    const titles = RULES.filter((r) => r.category === "armas").map((r) => r.title);
    const has = (name: string) => titles.some((t) => t.startsWith(`${name} (`));
    for (const g of SRD_GEAR) {
      if (!g.weapon) continue;
      if (g.weapon.mastery) expect(has(g.weapon.mastery), `${g.key}: ${g.weapon.mastery}`).toBe(true);
      for (const p of g.weapon.properties) expect(has(p.replace(/\s*\(.*$/, "")), `${g.key}: ${p}`).toBe(true);
    }
  });

  it("Ataque adicional según clase y nivel", () => {
    const base = SAMPLE_CHARACTERS.find((c) => c.id === "guerrero")!;
    expect([1, 5, 11, 20].map((level) => attacksPerAction({ ...base, level }))).toEqual([1, 2, 3, 4]);
    expect(attacksPerAction({ ...base, classId: "paladin", level: 11 })).toBe(2);
    expect(attacksPerAction({ ...base, classId: "mago", level: 20 })).toBe(1);
  });
});
