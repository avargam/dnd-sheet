import { describe, expect, it } from "vitest";
import { SPELLS, SPELLS_BY_ID, SPELL_CLASSES } from "./spells";
import { PHB_SPELLS, PHB_SPELL_CLASSES } from "./spellsPhb";
import { PHB_SPELLS_EN } from "./spellsPhbEn";
import { SPELLS_EN } from "./spellsEn";
import { LAND_SPELLS, SUBCLASS_SPELLS } from "./subclassSpells";
import { areaWithAlt } from "../lib/aoe";
import { damageText, healText } from "../lib/spells";
import { SAMPLE_CHARACTERS } from "./sampleCharacters";

describe("conjuros del Manual 2024 fuera del SRD", () => {
  it("son 49, con id único en todo el catálogo y su lista de clases", () => {
    expect(PHB_SPELLS).toHaveLength(49);
    expect(new Set(SPELLS.map((s) => s.id)).size).toBe(SPELLS.length);
    for (const s of PHB_SPELLS) expect(PHB_SPELL_CLASSES[s.id]?.length, s.id).toBeGreaterThan(0);
    expect(SPELL_CLASSES["latigo-espinas"]).toEqual(["druida"]);
  });

  it("todos tienen su texto original en inglés, también Látigo de espinas, sin pisar los del SRD", () => {
    expect(Object.keys(PHB_SPELLS_EN).sort()).toEqual([...PHB_SPELLS.map((s) => s.id), "latigo-espinas"].sort());
    for (const id of Object.keys(PHB_SPELLS_EN)) expect(SPELLS_EN[id], id).toBeUndefined();
    for (const [id, e] of Object.entries(PHB_SPELLS_EN)) {
      expect(e.name && e.text && e.components && e.duration, id).toBeTruthy();
      expect(`${e.text} ${e.higher ?? ""}`, id).not.toMatch(/\bl ?d\d|\dd ?l0|[~·]|\bS ?d\d/); // restos del OCR («ld6», «SdlO»)
    }
    expect(PHB_SPELLS_EN["latigo-espinas"].name).toBe("Thorn Whip");
    expect(PHB_SPELLS_EN["invocar-constructo"].text).toContain("**Berserk Lashing (Clay Only).**");
  });

  it("los dados se pueden tirar con cualquier espacio", () => {
    const c = SAMPLE_CHARACTERS[0];
    for (const s of PHB_SPELLS) {
      expect(() => damageText(c, s, Math.max(s.level, 1) + 1), s.id).not.toThrow();
      expect(() => healText(c, s, Math.max(s.level, 1)), s.id).not.toThrow();
    }
    expect(damageText(c, SPELLS_BY_ID["tormenta-radiante-de-jallarzi"], 6)).toBe("2 × 3d10 radiante / trueno");
  });

  it("los de área tienen su diagrama", () => {
    const area = (id: string) => {
      const s = SPELLS_BY_ID[id];
      return s.area && areaWithAlt(s.area, s.areaAlt);
    };
    expect(area("nube-de-dagas")).toBe("Cubo 5 ft");
    expect(area("conjurar-andanada")).toBe("Cono 60 ft");
    expect(area("conjurar-descarga")).toBe("Cilindro 40 ft");
    expect(area("tormenta-radiante-de-jallarzi")).toBe("Cilindro 10 ft");
    expect(area("hambre-de-hadar")).toBe("Esfera 20 ft");
    expect(area("palmada-atronadora")).toBe("Emanación 5 ft");
    for (const id of ["aura-de-pureza", "aura-de-vitalidad", "circulo-de-poder", "manto-del-cruzado", "onda-destructora"]) {
      expect(area(id), id).toBe("Emanación 30 ft");
    }
    expect(area("invocar-feerico")).toBeUndefined();
  });

  it("los conjuros de subclase están todos en el catálogo", () => {
    const ids = [...Object.values(SUBCLASS_SPELLS), ...Object.values(LAND_SPELLS)].flatMap((x) => Object.values(x.levels).flat());
    for (const id of ids) expect(SPELLS_BY_ID[id], id).toBeDefined();
    expect(SUBCLASS_SPELLS["Dominio de la Guerra"].levels[9]).toContain("golpe-del-viento-de-acero");
  });
  it("las invocaciones del SRD llevan el perfil de su criatura, en español y en inglés", async () => {
    expect(SPELLS_BY_ID["invocar-dragon"].text).toContain("**Espíritu dracónico (dragón Grande)**");
    expect(SPELLS_BY_ID["insecto-gigante"].text).toContain("Aguijón venenoso");
    const { SRD_STAT_BLOCKS_EN } = await import("./spellsPhbEn");
    expect(SRD_STAT_BLOCKS_EN["invocar-dragon"]).toContain("**Shared Resistances.**");
    for (const id of Object.keys(SRD_STAT_BLOCKS_EN)) expect(SPELLS_EN[id], id).toBeDefined();
  });
});
