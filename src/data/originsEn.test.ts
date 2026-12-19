import { describe, expect, it } from "vitest";
import { BACKGROUNDS, SPECIES } from "./origins";
import { BACKGROUNDS_EN, SPECIES_EN } from "./originsEn";
import { FEATS_EN } from "./featsEn";
import { featKey } from "./feats";

describe("orígenes en inglés", () => {
  it("cada especie tiene su original: tipo de criatura, tamaño, velocidad y rasgos", () => {
    for (const s of SPECIES) {
      const en = SPECIES_EN[s];
      expect(en?.rows.map(([k]) => k), s).toEqual(["Creature Type", "Size", "Speed"]);
      expect(en.text, s).toMatch(/^As an? .+, you have these special traits\./);
    }
    expect(Object.keys(SPECIES_EN).sort()).toEqual([...SPECIES].sort());
  });

  it("cada trasfondo tiene su original, y su dote coincide con la del trasfondo", () => {
    for (const b of BACKGROUNDS) {
      const en = BACKGROUNDS_EN[b.name];
      expect(en?.rows.map(([k]) => k), b.name).toEqual(["Ability Scores", "Feat", "Skill Proficiencies", "Tool Proficiency", "Equipment"]);
      expect(en.text.length, b.name).toBeGreaterThan(100);
      const feat = FEATS_EN[featKey(b.feat) ?? ""];
      expect(en.rows[1][1].startsWith(feat.name), b.name).toBe(true);
    }
    expect(Object.keys(BACKGROUNDS_EN)).toHaveLength(BACKGROUNDS.length);
  });
});
