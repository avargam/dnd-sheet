import { describe, expect, it } from "vitest";
import { CLASS_FEATURES } from "../data/classFeatures";
import { CLASS_FEATURES_EN } from "../data/classFeaturesEn";
import { PHB_SUBCLASS_FEATURES } from "../data/subclassFeatures";
import { SUBCLASSES } from "../data/origins";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { SRD_SUBCLASS, byLevel, characterFeatures, hasSubclassFeatures, levelsLabel } from "./classFeatures";
import type { ClassId } from "../types/character";

const sample = (id: ClassId) => SAMPLE_CHARACTERS.find((c) => c.id === id)!;

describe("rasgos de clase (datos)", () => {
  it("cada rasgo tiene clave única, texto en los dos idiomas y niveles entre 1 y 20", () => {
    const keys = new Set<string>();
    for (const f of CLASS_FEATURES) {
      expect(keys.has(f.key), f.key).toBe(false);
      keys.add(f.key);
      expect(f.name && f.text, f.key).toBeTruthy();
      expect(f.text).not.toContain("{tabla}");
      expect(CLASS_FEATURES_EN[f.key]?.text, f.key).toBeTruthy();
      for (const l of f.levels) expect(l >= 1 && l <= 20, `${f.key} ${l}`).toBe(true);
    }
  });

  it("todas las clases tienen rasgos de nivel 1 y su subclase del SRD está en la lista de la app", () => {
    for (const [id, sub] of Object.entries(SRD_SUBCLASS) as [ClassId, string][]) {
      expect(CLASS_FEATURES.some((f) => f.classId === id && !f.subclass && f.levels[0] === 1), id).toBe(true);
      expect(SUBCLASSES[id]).toContain(sub);
      expect(CLASS_FEATURES.some((f) => f.subclass === sub), sub).toBe(true);
    }
  });

  it("correcciones de nivel sobre Open5e (monje 2024)", () => {
    const monk = (k: string) => CLASS_FEATURES.find((f) => f.key === `monk_${k}`)!.levels;
    expect(monk("deflect-attacks")).toEqual([3]);
    expect(monk("stunning-strike")).toEqual([5]);
  });
});

describe("rasgos de las subclases del Manual (datos)", () => {
  const ALL = [...CLASS_FEATURES, ...PHB_SUBCLASS_FEATURES];

  it("claves únicas (también frente al SRD), subclase de la lista de su clase, texto y niveles 3 a 20", () => {
    const keys = new Set(CLASS_FEATURES.map((f) => f.key));
    for (const f of PHB_SUBCLASS_FEATURES) {
      expect(keys.has(f.key), f.key).toBe(false);
      keys.add(f.key);
      expect(SUBCLASSES[f.classId], f.key).toContain(f.subclass);
      expect(f.subclass, f.key).not.toBe(SRD_SUBCLASS[f.classId]);
      expect(f.name && f.text, f.key).toBeTruthy();
      for (const l of f.levels) expect(l >= 3 && l <= 20, `${f.key} ${l}`).toBe(true);
    }
  });

  it("las 48 subclases tienen rasgos, empezando en el nivel 3", () => {
    for (const [id, subs] of Object.entries(SUBCLASSES) as [ClassId, string[]][]) {
      for (const sub of subs) {
        expect(hasSubclassFeatures(ALL, id, sub), sub).toBe(true);
        expect(ALL.some((f) => f.subclass === sub && f.levels[0] === 3), sub).toBe(true);
      }
    }
  });
});

describe("rasgos del personaje", () => {
  it("bárbaro berserker nivel 5: los de clase y subclase hasta 5, el resto como próximos", () => {
    const { gained, upcoming, missingSubclass } = characterFeatures(CLASS_FEATURES, sample("barbaro"));
    const names = gained.map((f) => f.name);
    expect(names).toEqual(expect.arrayContaining(["Furia", "Ataque temerario", "Frenesí", "Ataque adicional", "Mejora de característica"]));
    expect(names).not.toContain("Instinto salvaje"); // nivel 7
    expect(upcoming.map((f) => f.name)).toContain("Furia ciega");
    expect(missingSubclass).toBeUndefined();
    expect(byLevel(gained).map(([l]) => l)).toEqual([1, 2, 3, 4, 5]);
  });

  it("una subclase del Manual (fuera del SRD): sus rasgos junto a los de clase", () => {
    const all = [...CLASS_FEATURES, ...PHB_SUBCLASS_FEATURES];
    const { gained, missingSubclass } = characterFeatures(all, sample("guerrero")); // Maestro de Batalla
    expect(missingSubclass).toBeUndefined();
    expect(gained.map((f) => f.name)).toEqual(expect.arrayContaining(["Superioridad en combate", "Opciones de maniobra"]));
    expect(gained.filter((f) => f.subclass).every((f) => f.subclass === "Maestro de Batalla")).toBe(true);
  });

  it("una subclase sin rasgos en la app: solo los de clase y el aviso", () => {
    const { gained, missingSubclass } = characterFeatures(CLASS_FEATURES, sample("guerrero"));
    expect(missingSubclass).toBe("Maestro de Batalla");
    expect(gained.every((f) => !f.subclass)).toBe(true);
  });

  it("niveles repetidos", () => {
    expect(levelsLabel([4, 8, 12, 16])).toBe("Niveles 4, 8, 12 y 16");
    expect(levelsLabel([2])).toBe("Nivel 2");
  });
});
