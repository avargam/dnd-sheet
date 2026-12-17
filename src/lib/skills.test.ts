import { describe, expect, it } from "vitest";
import { abilityCheckBonus, skillBonus, skillTraining, skillsFor } from "./calc";
import { migrateCharacter } from "../state/migrate";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { SKILL_NAMES, type Character } from "../types/character";

const byId = (id: string) => SAMPLE_CHARACTERS.find((c) => c.id === id)!;

describe("habilidades", () => {
  it("cada atributo tiene sus habilidades y todas suman 18", () => {
    expect(skillsFor("WIS")).toEqual(["Medicina", "Percepción", "Perspicacia", "Supervivencia", "Trato con animales"]);
    expect(skillsFor("CON")).toEqual([]);
    expect(skillsFor("STR")).toEqual(["Atletismo"]);
    expect(SKILL_NAMES).toHaveLength(18);
  });

  it("mod + competencia, y sin competencia solo el mod", () => {
    const mago = byId("mago"); // INT 18, WIS 12, nivel 5 (comp. +3)
    expect(skillBonus(mago, "Arcanos")).toBe(7);
    expect(skillBonus(mago, "Naturaleza")).toBe(4);
    expect(skillBonus(mago, "Perspicacia")).toBe(4);
    expect(skillBonus(mago, "Medicina")).toBe(1);
  });

  it("pericia duplica la competencia", () => {
    const picaro = byId("picaro"); // DEX 18
    expect(skillTraining(picaro, "Sigilo")).toBe("expertise");
    expect(skillBonus(picaro, "Sigilo")).toBe(10);
  });

  it("Polivalencia del bardo suma media competencia sin competencia", () => {
    const bardo = byId("bardo"); // WIS 12, comp. +3
    expect(skillTraining(bardo, "Medicina")).toBe("half");
    expect(skillBonus(bardo, "Medicina")).toBe(2);
    expect(abilityCheckBonus(bardo, "CON")).toBe(3);
    expect(abilityCheckBonus(byId("mago"), "CON")).toBe(2);
  });
});

describe("migración", () => {
  it("renombra habilidades antiguas, quita el bono guardado y es idempotente", () => {
    const old = { ...byId("barbaro"), skills: [{ name: "Trato animal", bonus: "+1", proficient: false }, { name: "Inventada", bonus: "+0", proficient: true }] } as unknown as Character;
    const once = migrateCharacter(old);
    expect(once.skills).toEqual([{ name: "Trato con animales", proficient: false }]);
    expect(migrateCharacter(once)).toEqual(once);
  });
});
