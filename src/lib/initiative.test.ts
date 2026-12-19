import { describe, expect, it } from "vitest";
import { initiative } from "./initiative";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import type { Character } from "../types/character";

const base = (patch: Partial<Character>): Character => {
  const c = SAMPLE_CHARACTERS[0];
  return {
    ...c, feats: [], speciesFeat: undefined, subclass: "", level: 1,
    abilities: { STR: 10, DEX: 14, CON: 10, INT: 10, WIS: 16, CHA: 10 },
    inventory: { ...c.inventory, items: [] },
    ...patch,
  };
};

describe("iniciativa", () => {
  it("sin nada más es el modificador de DEX", () => {
    const ini = initiative(base({ classId: "mago" }));
    expect(ini.bonus).toBe(2);
    expect(ini.advantage).toEqual([]);
  });

  it("Alerta suma la competencia, venga del trasfondo o de Versátil del humano", () => {
    expect(initiative(base({ classId: "mago", level: 5, feats: ["Alerta"] })).bonus).toBe(5);
    expect(initiative(base({ classId: "mago", level: 9, speciesFeat: "Alerta" })).bonus).toBe(6);
  });

  it("el Acechador en la Penumbra suma WIS desde nivel 3", () => {
    expect(initiative(base({ classId: "explorador", subclass: "Acechador en la Penumbra", level: 3 })).bonus).toBe(5);
    expect(initiative(base({ classId: "explorador", subclass: "Cazador", level: 3 })).bonus).toBe(2);
  });

  it("Aprendiz de mucho no cuenta (la iniciativa no usa habilidad)", () => {
    expect(initiative(base({ classId: "bardo", level: 5 })).bonus).toBe(2);
  });

  it("ventaja: bárbaro 7, Campeón y Asesino 3, Arma de advertencia sintonizada", () => {
    expect(initiative(base({ classId: "barbaro", level: 6 })).advantage).toEqual([]);
    expect(initiative(base({ classId: "barbaro", level: 7 })).advantage.map((a) => a.label)).toEqual(["Instinto salvaje"]);
    expect(initiative(base({ classId: "guerrero", subclass: "Campeón", level: 3 })).advantage).toHaveLength(1);
    expect(initiative(base({ classId: "picaro", subclass: "Asesino", level: 3 })).advantage).toHaveLength(1);
    const warning = { id: "w", name: "Arma de advertencia", icon: "sword", category: "arma", control: "none", text: "", srd: "weapon-of-warning-longsword", attunement: true } as unknown as Character["inventory"]["items"][number];
    const c = base({ classId: "mago" });
    expect(initiative({ ...c, inventory: { ...c.inventory, items: [warning] } }).advantage).toEqual([]);
    expect(initiative({ ...c, inventory: { ...c.inventory, items: [{ ...warning, attuned: true }] } }).advantage).toHaveLength(1);
  });

  it("recuerda lo que pasa al tirarla", () => {
    expect(initiative(base({ classId: "monje", level: 2 })).onRoll.map((a) => a.label)).toEqual(["Metabolismo asombroso"]);
    expect(initiative(base({ classId: "bardo", subclass: "Colegio de la Danza", level: 6 })).onRoll.map((a) => a.label)).toEqual(["Pasos en tándem"]);
  });
});
