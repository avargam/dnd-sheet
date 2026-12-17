import { describe, expect, it } from "vitest";
import { FEATS, FEAT_CATEGORIES, featOf } from "./feats";
import { BACKGROUNDS, featText } from "./origins";

describe("dotes", () => {
  it("nombres únicos, categoría conocida y texto", () => {
    expect(new Set(FEATS.map((f) => f.name)).size).toBe(FEATS.length);
    const cats = FEAT_CATEGORIES.map((c) => c.id);
    for (const f of FEATS) {
      expect(cats, f.name).toContain(f.category);
      expect(f.text, f.name).toBeTruthy();
    }
  });

  it("las cuentas del Manual 2024: 10 de origen, 10 de estilo y 12 dones épicos", () => {
    const count = (c: string) => FEATS.filter((f) => f.category === c).length;
    expect(count("origen")).toBe(10);
    expect(count("estilo")).toBe(10);
    expect(count("epica")).toBe(12);
    expect(count("general")).toBeGreaterThanOrEqual(40);
  });

  it("la dote de cada trasfondo existe y es de origen, también «Iniciado en la magia (Mago)»", () => {
    for (const b of BACKGROUNDS) {
      expect(featOf(b.feat)?.category, b.name).toBe("origen");
      expect(featText(b.feat), b.name).toBeTruthy();
    }
    expect(featOf("Dote inventada")).toBeUndefined();
  });
});
