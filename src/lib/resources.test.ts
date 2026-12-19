import { describe, expect, it } from "vitest";
import { pactMagic, rageDamage, sneakAttackDice, spellSlots, syncResources } from "./resources";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import type { Character, ClassId } from "../types/character";

const sample = (id: ClassId, level = 5): Character => ({ ...SAMPLE_CHARACTERS.find((c) => c.id === id)!, level });
const maxes = (c: Character) => Object.fromEntries(Object.entries(syncResources(c).resources).map(([k, r]) => [k, r.max]));

describe("recursos por nivel", () => {
  it("los máximos de los personajes de ejemplo (nivel 5) coinciden con las tablas 2024", () => {
    for (const c of SAMPLE_CHARACTERS) {
      const computed = maxes(c);
      for (const [k, r] of Object.entries(c.resources)) expect([c.id, k, computed[k]]).toEqual([c.id, k, r.max]);
    }
  });

  it("espacios de lanzador completo y semilanzador", () => {
    expect(spellSlots(sample("mago", 1))).toEqual([2]);
    expect(spellSlots(sample("mago", 5))).toEqual([4, 3, 2]);
    expect(spellSlots(sample("mago", 20))).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
    expect(spellSlots(sample("paladin", 1))).toEqual([2]);
    expect(spellSlots(sample("paladin", 5))).toEqual([4, 2]);
    expect(spellSlots(sample("explorador", 9))).toEqual([4, 3, 2]);
    expect(spellSlots(sample("guerrero", 5))).toEqual([]);
  });

  it("magia de pacto, furia y ataque furtivo", () => {
    expect(pactMagic(sample("brujo", 1))).toEqual({ slots: 1, level: 1 });
    expect(pactMagic(sample("brujo", 11))).toEqual({ slots: 3, level: 5 });
    expect(maxes(sample("barbaro", 6)).furia).toBe(4);
    expect(rageDamage(sample("barbaro", 9))).toBe(3);
    expect(sneakAttackDice(sample("picaro", 7))).toBe("4d6");
  });

  it("al subir de nivel conserva los usos gastados y los recursos nuevos empiezan llenos", () => {
    const mago = syncResources({ ...sample("mago", 5), resources: { slot1: { current: 1, max: 4 } } });
    const up = syncResources({ ...mago, level: 7 });
    expect(up.resources.slot1).toEqual({ current: 1, max: 4 });
    expect(up.resources.slot4).toEqual({ current: 1, max: 1 });
    expect(up.resources.dadosGolpe).toEqual({ current: 5, max: 7 });
  });

  it("usos de rasgos de subclase, especie y dote", () => {
    const bm = maxes({ ...sample("guerrero", 7), subclass: "Maestro de Batalla" });
    expect(bm["uso:superioridad"]).toBe(5);
    expect(bm["uso:conoceEnemigo"]).toBe(1);
    expect(maxes({ ...sample("guerrero", 3), subclass: "Campeón" })["uso:superioridad"]).toBeUndefined();
    expect(maxes({ ...sample("picaro", 9), subclass: "Alma Afilada" })["uso:psionica"]).toBe(8);
    const orco = maxes({ ...sample("mago", 5), species: "Orco" });
    expect(orco["uso:adrenalina"]).toBe(3);
    expect(orco["uso:aguante"]).toBe(1);
    expect(maxes({ ...sample("mago", 5), feats: ["Afortunado"] })["uso:suerte"]).toBe(3);
  });
});
