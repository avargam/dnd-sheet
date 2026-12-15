import { describe, expect, it } from "vitest";
import { FOCUS_TECHNIQUES, focusDC, techniquesFor, unarmedDamage } from "../data/focus";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "../state/migrate";
import { canUseFocus, spendFocus } from "./focus";

const monk = () => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === "monje")!));
const tech = (id: string) => FOCUS_TECHNIQUES.find((t) => t.id === id)!;

describe("enfoque del monje", () => {
  it("CD y daño a nivel 5 (DES 16, SAB 16)", () => {
    const c = monk();
    expect(focusDC(c)).toBe(14);
    expect(unarmedDamage(c)).toBe("1d8+3");
  });

  it("técnicas según nivel", () => {
    const c = monk();
    expect(techniquesFor({ ...c, level: 2 }).map((t) => t.id)).toEqual(["rafaga", "defensa", "viento"]);
    expect(techniquesFor(c).map((t) => t.id)).toContain("aturdidor");
  });

  it("usar gasta puntos y marca el turno; lo gratis no gasta", () => {
    const c = { ...monk(), turn: { action: false, bonus: false, reaction: false } };
    const before = c.resources.enfoque.current;
    const r = spendFocus(c, tech("rafaga").uses[0]);
    expect(r.resources.enfoque.current).toBe(before - 1);
    expect(r.turn.bonus).toBe(true);
    const free = spendFocus(c, tech("viento").uses[0]);
    expect(free.resources.enfoque.current).toBe(before);
    expect(free.turn.bonus).toBe(true);
  });

  it("no se usa sin puntos o con la parte del turno gastada", () => {
    const c = monk();
    const empty = { ...c, resources: { ...c.resources, enfoque: { ...c.resources.enfoque, current: 0 } }, turn: { ...c.turn, bonus: false } };
    expect(canUseFocus(empty, tech("rafaga").uses[0])).toBe(false);
    expect(spendFocus(empty, tech("rafaga").uses[0])).toBe(empty);
    const used = { ...c, turn: { ...c.turn, bonus: true } };
    expect(canUseFocus(used, tech("defensa").uses[0])).toBe(false);
  });

  it("textos sin NaN ni undefined para niveles 2–20", () => {
    for (let level = 2; level <= 20; level++)
      for (const t of techniquesFor({ ...monk(), level }))
        for (const s of [t.text({ ...monk(), level }), ...t.stats({ ...monk(), level }).flat()]) expect(String(s)).not.toMatch(/NaN|undefined/);
  });
});
