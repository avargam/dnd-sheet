import { describe, expect, it } from "vitest";
import { FOCUS_TECHNIQUES, focusDC, techniquesFor, unarmedDamage } from "../data/focus";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "../state/migrate";
import { applyUse, canUse } from "./actions";

const monk = () => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === "monje")!));
const tech = (id: string) => FOCUS_TECHNIQUES.find((t) => t.id === id)!;

describe("enfoque del monje", () => {
  it("DC y daño a nivel 5 (DEX 16, WIS 16)", () => {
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
    const r = applyUse(c, tech("rafaga").uses[0]);
    expect(r.resources.enfoque.current).toBe(before - 1);
    expect(r.turn.bonus).toBe(true);
    const free = applyUse(c, tech("viento").uses[0]);
    expect(free.resources.enfoque.current).toBe(before);
    expect(free.turn.bonus).toBe(true);
  });

  it("no se usa sin puntos o con la parte del turno gastada", () => {
    const c = monk();
    const empty = { ...c, resources: { ...c.resources, enfoque: { ...c.resources.enfoque, current: 0 } }, turn: { ...c.turn, bonus: false } };
    expect(canUse(empty, tech("rafaga").uses[0])).toBe(false);
    expect(applyUse(empty, tech("rafaga").uses[0])).toBe(empty);
    const used = { ...c, turn: { ...c.turn, bonus: true } };
    expect(canUse(used, tech("defensa").uses[0])).toBe(false);
  });

  it("textos sin NaN ni undefined para niveles 2–20", () => {
    for (let level = 2; level <= 20; level++)
      for (const t of techniquesFor({ ...monk(), level }))
        for (const s of [t.text({ ...monk(), level }), ...t.stats({ ...monk(), level }).flat()]) expect(String(s)).not.toMatch(/NaN|undefined/);
  });
});

describe("usar una acción", () => {
  const c = () => ({ ...monk(), turn: { action: false, bonus: false, reaction: false } });

  it("sin recurso que gastar solo marca el turno; sin turno, solo gasta", () => {
    expect(applyUse(c(), { label: "Correr", turn: "action" }).turn.action).toBe(true);
    const r = applyUse(c(), { label: "Golpe aturdidor", spend: { key: "enfoque", n: 1 } });
    expect(r.resources.enfoque.current).toBe(c().resources.enfoque.current - 1);
    expect(r.turn).toEqual(c().turn);
  });

  it("un recurso que el personaje no tiene no se puede gastar", () => {
    expect(canUse(c(), { label: "Maniobra", spend: { key: "uso:superioridad", n: 1 } })).toBe(false);
  });

  it("con objeto gasta una unidad y no se usa sin unidades", () => {
    const potion = { id: "p", name: "Poción de curación", icon: "potion", category: "consumibles", control: "counter", text: "", quantity: 1 } as const;
    const x = { ...c(), inventory: { ...c().inventory, items: [potion] } };
    const used = applyUse(x, { label: "Beber", turn: "bonus", item: "p" });
    expect(used.inventory.items[0].quantity).toBe(0);
    expect(used.turn.bonus).toBe(true);
    expect(canUse({ ...used, turn: c().turn }, { label: "Beber", turn: "bonus", item: "p" })).toBe(false);
  });
});
