import { describe, expect, it } from "vitest";
import { BACKGROUND_START, CLASS_START, type StartEntry } from "../data/startingEquipment";
import { BACKGROUNDS } from "../data/origins";
import { GEAR_BY_KEY } from "./itemCompendium";
import { addStartingGear, mergeItems, optionSummary, startingGear, itemFromEntry } from "./startingEquipment";
import { armorClassFromItems, attacks } from "./attacks";
import { newCharacter } from "./character";
import { migrateCharacter } from "../state/migrate";
import { emptyInventory } from "../data/sampleInventories";
import { totalWeight } from "./items";
import type { ClassId } from "../types/character";

const entries = (): StartEntry[] => [...Object.values(CLASS_START).flat(), ...Object.values(BACKGROUND_START)].flatMap((o) => o.items);

describe("equipo inicial", () => {
  it("todas las claves existen en el SRD y todos los trasfondos tienen equipo", () => {
    for (const e of entries()) if ("key" in e) expect(GEAR_BY_KEY[e.key], e.key).toBeDefined();
    for (const b of BACKGROUNDS) expect(BACKGROUND_START[b.name], b.name).toBeDefined();
    for (const opts of Object.values(CLASS_START)) expect(opts[opts.length - 1].items).toEqual([]); // la última es solo oro
  });

  it("guerrero A + soldado: objetos, oro y repetidos juntos", () => {
    const { items, gp } = startingGear("guerrero", "Soldado", { classOption: 0, background: "items" });
    expect(gp).toBe(4 + 14);
    const names = items.map((it) => it.name);
    expect(names).toContain("Cota de mallas");
    expect(items.find((it) => it.name === "Jabalina")).toMatchObject({ quantity: 8, equipped: true, control: "toggle" });
    expect(items.find((it) => it.srd === "arrows-20")).toMatchObject({ quantity: 20, control: "counter" });
    expect(names.filter((n) => n === "Ropa de viaje")).toHaveLength(1);
  });

  it("pícaro + criminal: las dagas se suman (2 + 2)", () => {
    const { items } = startingGear("picaro", "Criminal", { classOption: 0, background: "items" });
    expect(items.find((it) => it.srd === "dagger")?.quantity).toBe(4);
    expect(items.find((it) => it.srd === "pouch")?.quantity).toBe(2);
  });

  it("solo oro, 50 po del trasfondo y nada", () => {
    expect(startingGear("guerrero", "Soldado", { classOption: 2, background: "gold" })).toEqual({ items: [], gp: 155 + 50 });
    expect(startingGear("mago", "", { classOption: null, background: "items" })).toEqual({ items: [], gp: 0 });
    expect(startingGear("mago", "", { classOption: 1, background: "gold" }).gp).toBe(55); // sin trasfondo no hay 50 po
  });

  it("los consumibles cuentan por unidad: 10 hojas de pergamino, 3 frascos de aceite", () => {
    expect(itemFromEntry({ key: "parchment", qty: 10 })).toMatchObject({ control: "counter", quantity: 10 });
    const { items } = startingGear("mago", "Ermitaño", { classOption: null, background: "items" });
    expect(items.find((it) => it.srd === "oil")?.quantity).toBe(3);
  });

  it("resumen legible de una opción", () => {
    expect(optionSummary(CLASS_START.barbaro[0])).toBe("Gran hacha, Hacha de mano ×4, Paquete de explorador y 15 po");
    expect(optionSummary(CLASS_START.barbaro[1])).toBe("75 po");
  });

  it("un personaje nuevo con su equipo inicial: ataques, AC y peso, y la migración no lo cambia", () => {
    const cases: [ClassId, string, number | null][] = [["guerrero", "Soldado", 16], ["clerigo", "Acólito", 15], ["mago", "Sabio", null]];
    for (const [cls, bg, ac] of cases) {
      const base = { ...newCharacter(cls), name: "X", background: bg };
      const c = { ...base, inventory: addStartingGear(emptyInventory(), cls, bg, { classOption: 0, background: "items" }) };
      expect(attacks(c).length).toBeGreaterThan(0);
      // Cota de mallas 16; camisote 13 + DEX (máx. 2) + escudo 2 con la DEX de la matriz estándar del clérigo (+0).
      expect(armorClassFromItems(c)).toBe(ac);
      expect(totalWeight(c.inventory)).toBeGreaterThan(0);
      const m = migrateCharacter(c);
      expect(migrateCharacter(m)).toEqual(m);
      expect(m.inventory).toEqual(c.inventory);
    }
  });

  it("mergeItems no toca objetos distintos con el mismo origen (bastón y «Bastón (canalizador arcano)»)", () => {
    const a = itemFromEntry({ key: "quarterstaff" });
    const b = itemFromEntry({ key: "quarterstaff", name: "Bastón (canalizador arcano)" });
    expect(mergeItems([a, b])).toHaveLength(2);
    expect(mergeItems([a, a])[0].quantity).toBe(2);
  });
});
