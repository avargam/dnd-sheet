import { describe, expect, it } from "vitest";
import { applyItemUse, attunedCount, canAttune, carryingCapacity, spendOne, totalWeight } from "./items";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";

const mago = SAMPLE_CHARACTERS.find((c) => c.id === "mago")!;
const item = (id: string) => mago.inventory.items.find((x) => x.id === id)!;

describe("objetos", () => {
  it("peso: objetos por cantidad + monedas (50 = 1 lb) y capacidad FUE × 15", () => {
    // bastón 4 + daga 1 + capa 1 + varita 1 + 2 pociones × 0,5 + bolsa 2 + libro 3 = 13; monedas 174 / 50 = 3,48
    expect(totalWeight(mago.inventory)).toBe(16.5);
    expect(carryingCapacity(mago)).toBe(120);
  });

  it("sintonía: máximo 3", () => {
    expect(attunedCount(mago.inventory)).toBe(2);
    const full = { ...mago.inventory, items: mago.inventory.items.map((x) => (x.id === "daga" ? { ...x, attunement: true, attuned: true } : x)) };
    const other = { ...item("baston"), attunement: true, attuned: false };
    expect(canAttune(full, other)).toBe(false);
    expect(canAttune(full, item("capa-proteccion"))).toBe(true); // ya sintonizado: se puede quitar
  });

  it("usar la varita gasta una carga y marca la acción", () => {
    const r = applyItemUse(mago, "varita-proyectiles");
    expect(r.inventory.items.find((x) => x.id === "varita-proyectiles")!.charges!.current).toBe(4);
    expect(r.turn.action).toBe(true);
  });

  it("usar una poción gasta una y marca la acción adicional; sin unidades no hace nada", () => {
    const r = applyItemUse(mago, "pocion-curacion");
    expect(r.inventory.items.find((x) => x.id === "pocion-curacion")!.quantity).toBe(1);
    expect(r.turn.bonus).toBe(true);
    const none = { ...mago, inventory: spendOne(spendOne(mago.inventory, "pocion-curacion"), "pocion-curacion") };
    expect(applyItemUse(none, "pocion-curacion")).toBe(none);
  });
});
