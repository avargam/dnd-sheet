import { describe, expect, it } from "vitest";
import { migrateCharacter } from "./migrate";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { subtitleOf } from "../data/classes";
import type { Character } from "../types/character";

describe("migración del subtítulo", () => {
  it("separa la subclase y la especie del subtítulo antiguo", () => {
    const { subclass: _s, species: _e, ...base } = SAMPLE_CHARACTERS.find((c) => c.id === "monje")!;
    const old = { ...base, subtitle: "Monje · Mano Abierta · Humana" } as unknown as Character;
    const m = migrateCharacter(old);
    expect(m.subclass).toBe("Mano Abierta");
    expect(m.species).toBe("Humano");
    expect("subtitle" in m).toBe(false);
    expect(migrateCharacter(m)).toEqual(m);
  });

  it("un subtítulo incompleto deja vacías las partes que faltan", () => {
    const { subclass: _s, species: _e, ...base } = SAMPLE_CHARACTERS[0];
    const m = migrateCharacter({ ...base, subtitle: "Bárbaro" } as unknown as Character);
    expect([m.subclass, m.species]).toEqual(["", ""]);
    expect(subtitleOf(m)).toBe("Bárbaro");
  });
});

describe("subclase y especie de la lista 2024", () => {
  const base = () => SAMPLE_CHARACTERS.find((c) => c.id === "mago")!;
  it("los nombres antiguos o en femenino pasan al de la lista", () => {
    const m = migrateCharacter({ ...base(), subclass: "Evocación", species: "Elfa" });
    expect([m.subclass, m.species]).toEqual(["Evocador", "Elfo"]);
  });
  it("lo que no está en la lista, o una subclase antes de nivel 3, queda vacío", () => {
    expect(migrateCharacter({ ...base(), subclass: "Inventada", species: "Kobold" })).toMatchObject({ subclass: "", species: "" });
    expect(migrateCharacter({ ...base(), level: 2 }).subclass).toBe("");
    expect(migrateCharacter({ ...base(), subclass: "Campeón" }).subclass).toBe("");
  });
});

describe("claves de atributo en inglés", () => {
  it("pasa FUE/DES/SAB/CAR de personajes guardados antes a STR/DEX/WIS/CHA", () => {
    const base = SAMPLE_CHARACTERS.find((c) => c.id === "clerigo")!;
    const old = {
      ...base,
      abilities: { FUE: 14, DES: 10, CON: 13, INT: 8, SAB: 16, CAR: 12 },
      saveProficiencies: ["SAB", "CAR"],
      customSpells: [{ id: "x", name: "X", level: 1, school: "Evocación", time: "action", range: "60 ft", components: { v: true }, duration: "Instantánea", save: "DES", text: "" }],
    } as unknown as Character;
    const m = migrateCharacter(old);
    expect(m.abilities).toEqual({ STR: 14, DEX: 10, CON: 13, INT: 8, WIS: 16, CHA: 12 });
    expect(m.saveProficiencies).toEqual(["WIS", "CHA"]);
    expect(m.customSpells![0].save).toBe("DEX");
    expect(migrateCharacter(m)).toEqual(m);
  });

  it("conserva el color de acento conocido y descarta uno desconocido", () => {
    const base = SAMPLE_CHARACTERS[0];
    expect(migrateCharacter({ ...base, accent: "siena" }).accent).toBe("siena");
    const unknown = migrateCharacter({ ...base, accent: "azul" as never });
    expect("accent" in unknown).toBe(false);
    expect(migrateCharacter(unknown)).toEqual(unknown);
  });
});
