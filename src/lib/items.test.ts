import { describe, expect, it } from "vitest";
import { applyItemUse, attunedCount, canAttune, carryingCapacity, payCoins, receiveCoins, rechargeItems, rollRecharges, spendOne, totalWeight } from "./items";
import type { Item } from "../types/items";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";

const mago = SAMPLE_CHARACTERS.find((c) => c.id === "mago")!;
const item = (id: string) => mago.inventory.items.find((x) => x.id === id)!;

describe("objetos", () => {
  it("peso: objetos por cantidad + monedas (50 = 1 lb) y capacidad STR × 15", () => {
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

describe("recarga de objetos al descansar", () => {
  const wand: Item = { id: "v", name: "Varita", icon: "wand", category: "equipo", control: "charges", text: "", charges: { current: 2, max: 7, recharge: "1d6+1", reset: "dawn" } };
  const ring: Item = { id: "a", name: "Anillo", icon: "ring", category: "equipo", control: "charges", text: "", charges: { current: 0, max: 3, reset: "long" } };
  const cloak: Item = { id: "c", name: "Capa", icon: "cloak", category: "equipo", control: "charges", text: "", charges: { current: 0, max: 1, reset: "short" } };
  const inv = { coins: { po: 0, pp: 0, pc: 0 }, items: [wand, ring, cloak] };
  const cur = (i: typeof inv, id: string) => i.items.find((x) => x.id === id)!.charges!.current;

  it("corto: solo las de descanso corto; largo: todas, y las de tirada suman lo anotado sin pasar del máximo", () => {
    const short = rechargeItems(inv, "short");
    expect([cur(short, "v"), cur(short, "a"), cur(short, "c")]).toEqual([2, 0, 1]);
    const long = rechargeItems(inv, "long", { v: 9 });
    expect([cur(long, "v"), cur(long, "a"), cur(long, "c")]).toEqual([7, 3, 1]);
    expect(cur(rechargeItems(inv, "long"), "v")).toBe(2); // sin anotar la tirada, no recupera
  });

  it("pide la tirada solo de los objetos con dados que no están llenos", () => {
    expect(rollRecharges(inv, "long").map((x) => x.id)).toEqual(["v"]);
    expect(rollRecharges(inv, "short")).toEqual([]);
  });
});

describe("monedas y cantidades", () => {
  it("pagar con cambio de monedas", () => {
    expect(payCoins({ po: 10, pp: 5, pc: 5 }, { po: 2, pp: 1, pc: 0 })).toEqual({ po: 8, pp: 4, pc: 5 });
    expect(payCoins({ po: 1, pp: 0, pc: 0 }, { po: 0, pp: 0, pc: 5 })).toEqual({ po: 0, pp: 9, pc: 5 });
    expect(payCoins({ po: 0, pp: 3, pc: 75 }, { po: 1, pp: 0, pc: 0 })).toEqual({ po: 0, pp: 0, pc: 5 });
    expect(payCoins({ po: 0, pp: 15, pc: 0 }, { po: 1, pp: 0, pc: 0 })).toEqual({ po: 0, pp: 5, pc: 0 });
    expect(payCoins({ po: 0, pp: 0, pc: 50 }, { po: 0, pp: 2, pc: 0 })).toEqual({ po: 0, pp: 0, pc: 30 });
    expect(payCoins({ po: 1, pp: 0, pc: 0 }, { po: 1, pp: 0, pc: 1 })).toBeNull();
    expect(receiveCoins({ po: 1, pp: 2, pc: 3 }, { po: 10, pp: 0, pc: 1 })).toEqual({ po: 11, pp: 2, pc: 4 });
  });

  it("el peso cuenta los objetos que se llevan varios («Jabalina ×8»)", () => {
    const jav: Item = { id: "j", name: "Jabalina", icon: "sword", category: "equipo", control: "toggle", text: "", weight: 2, quantity: 8 };
    const inv = { coins: { po: 0, pp: 0, pc: 0 }, items: [jav] };
    expect(totalWeight(inv)).toBe(16);
    expect(totalWeight({ ...inv, items: [{ ...jav, quantity: undefined }] })).toBe(2);
  });
});
