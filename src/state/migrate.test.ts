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
    expect(m.species).toBe("Humana");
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
