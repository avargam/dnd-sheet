import { describe, expect, it } from "vitest";
import { SPELLS_BY_ID } from "./spells";
import { SRD_SPELL_CLASSES } from "./spellsSrd";
import { SPELLS_EN } from "./spellsEn";

describe("conjuros del SRD en inglés", () => {
  it("los 339 conjuros del SRD tienen su texto en inglés (los que no son del SRD, como Látigo de espinas, no)", () => {
    expect(Object.keys(SPELLS_EN).sort()).toEqual(Object.keys(SRD_SPELL_CLASSES).sort());
    for (const id of Object.keys(SPELLS_EN)) expect(SPELLS_BY_ID[id]).toBeDefined();
    expect(SPELLS_EN["latigo-espinas"]).toBeUndefined();
    for (const e of Object.values(SPELLS_EN)) expect(e.name && e.text && e.components && e.duration).toBeTruthy();
  });

  it("las tablas quedan una fila por línea, sin filas separadoras", () => {
    const tables = Object.values(SPELLS_EN).flatMap((e) => e.text.split("\n").filter((l) => l.startsWith("|")));
    expect(tables.length).toBeGreaterThan(50);
    for (const row of tables) {
      expect(row).toMatch(/^\|.*\|$/);
      expect(row).not.toMatch(/\| \||---/);
    }
  });

  it("textos conocidos", () => {
    expect(SPELLS_EN["bola-fuego"].name).toBe("Fireball");
    expect(SPELLS_EN["bola-fuego"].higher).toMatch(/1d6 for each spell slot level above 3/);
    expect(SPELLS_EN["augurio"].text).toContain("**Omens**\n\n| Omen |");
  });
});
