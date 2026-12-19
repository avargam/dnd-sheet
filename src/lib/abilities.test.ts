import { describe, expect, it } from "vitest";
import { backgroundOf } from "../data/origins";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "../state/migrate";
import type { Character } from "../types/character";
import {
  backgroundBoostValid, baseScores, boostChoicesMissing, boostParts, defaultBackgroundBoost, featBoostSlots, pointsSpent, setBoost, setFeatBoost,
  stepBase, syncBoosts,
} from "./abilities";
import { newCharacter, standardAbilities } from "./character";
import { applyLevelUp, startLevelUp, undoLevelUp, type LevelUpState } from "./levelUp";

const edit = (c: Character, patch: Partial<Character>) => syncBoosts(c, { ...c, ...patch });
const sample = (id: string) => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));

describe("aumentos del trasfondo", () => {
  it("elegir trasfondo suma +2/+1 a las dos que más usa la clase, y cambiarlo lo reemplaza", () => {
    let c = edit(newCharacter("mago"), { background: "Sabio" }); // CON, INT, WIS
    expect(c.abilityBoosts?.background).toEqual({ INT: 2, CON: 1 });
    expect(c.abilities.INT).toBe(17);
    expect(baseScores(c)).toEqual(standardAbilities("mago"));
    c = edit(c, { background: "Criminal" }); // DEX, CON, INT
    expect(c.abilityBoosts?.background).toEqual({ INT: 2, CON: 1 });
    c = edit(c, { background: "Animador" }); // STR, DEX, CHA
    expect(c.abilityBoosts?.background).toEqual({ DEX: 2, CHA: 1 });
    expect(c.abilities).toEqual({ ...standardAbilities("mago"), DEX: standardAbilities("mago").DEX + 2, CHA: standardAbilities("mago").CHA + 1 });
    c = edit(c, { background: "" });
    expect(c.abilities).toEqual(standardAbilities("mago"));
    expect(c.abilityBoosts?.background).toBeUndefined();
  });

  it("cambiar de clase recalcula el sugerido si no se tocó", () => {
    let c = edit(newCharacter("mago"), { background: "Sabio" });
    c = edit(c, { classId: "clerigo" });
    expect(c.abilityBoosts?.background).toEqual(defaultBackgroundBoost("clerigo", backgroundOf("Sabio")!));
    const touched = { ...c, ...setBoost(c, "background", { CON: 1, INT: 1, WIS: 1 }) };
    expect(edit(touched, { classId: "mago" }).abilityBoosts?.background).toEqual({ CON: 1, INT: 1, WIS: 1 });
  });

  it("solo valen +2/+1 o +1/+1/+1 entre las tres del trasfondo, sin pasar de 20", () => {
    const sabio = backgroundOf("Sabio")!;
    expect(backgroundBoostValid(sabio, { INT: 2, WIS: 1 })).toBe(true);
    expect(backgroundBoostValid(sabio, { CON: 1, INT: 1, WIS: 1 })).toBe(true);
    expect(backgroundBoostValid(sabio, { INT: 2 })).toBe(false);
    expect(backgroundBoostValid(sabio, { STR: 2, INT: 1 })).toBe(false);
    const c = { ...newCharacter("mago"), abilities: { ...newCharacter("mago").abilities, INT: 19 } };
    const b = setBoost(c, "background", { INT: 2, WIS: 1 });
    expect(b.abilities.INT).toBe(20);
    expect(b.abilityBoosts?.background).toEqual({ INT: 1, WIS: 1 });
    expect(baseScores(b).INT).toBe(19);
  });

  it("en un personaje guardado, declararlo solo lo anota", () => {
    const c = sample("mago");
    const d = setBoost(c, "background", { INT: 2, CON: 1 }, { declare: true });
    expect(d.abilities).toEqual(c.abilities);
    expect(baseScores(d).INT).toBe(c.abilities.INT - 2);
    // Corregir el reparto declarado solo cambia el desglose.
    const fixed = setBoost(d, "background", { INT: 2, WIS: 1 }, { declare: true });
    expect(fixed.abilities).toEqual(c.abilities);
    expect(baseScores(fixed).CON).toBe(c.abilities.CON);
    expect(baseScores(fixed).WIS).toBe(c.abilities.WIS - 1);
  });
});

describe("aumentos de las dotes", () => {
  it("una dote con +1 queda por elegir; elegirla suma y quitar la dote lo resta", () => {
    let c = newCharacter("guerrero");
    c = edit(c, { feats: ["Atleta"] });
    expect(boostChoicesMissing(c)).toEqual(["el +1 de Atleta"]);
    const [slot] = featBoostSlots(c);
    c = setFeatBoost(c, slot, "DEX");
    expect(c.abilities.DEX).toBe(newCharacter("guerrero").abilities.DEX + 1);
    expect(boostParts(c, "DEX")).toEqual([{ key: "feat:Atleta", label: "Atleta", amount: 1 }]);
    c = edit(c, { feats: [] });
    expect(c.abilities).toEqual(newCharacter("guerrero").abilities);
  });

  it("Resiliente da la salvación de la elegida y la quita con la dote", () => {
    let c = edit(newCharacter("mago"), { feats: ["Resiliente"] });
    c = setFeatBoost(c, featBoostSlots(c)[0], "CON");
    expect(c.saveProficiencies).toEqual(["CON", "INT", "WIS"]);
    c = edit(c, { feats: [] });
    expect(c.saveProficiencies).toEqual(["INT", "WIS"]);
  });

  it("la subida de nivel anota la mejora y deshacerla la quita", () => {
    const g = sample("guerrero");
    const lvl = { ...g, level: 3 };
    const s: LevelUpState = { ...startLevelUp(lvl), hp: { mode: "avg" }, improvement: { mode: "two", abilities: ["DEX"] } };
    const up = applyLevelUp(lvl, s);
    expect(up.abilityBoosts?.["asi:4"]).toEqual({ DEX: 2 });
    expect(boostParts(up, "DEX").map((p) => p.label)).toContain("nivel 4");
    const featUp = applyLevelUp(lvl, { ...s, improvement: { mode: "feat", abilities: [], feat: "Resiliente", featAbility: "WIS" } });
    expect(featUp.abilityBoosts?.["feat:Resiliente"]).toEqual({ WIS: 1 });
    expect(featUp.saveProficiencies).toContain("WIS");
    expect(undoLevelUp(up).abilityBoosts).toEqual(lvl.abilityBoosts);
  });
});

describe("puntuaciones base", () => {
  const base = standardAbilities("mago"); // INT 15, CON 14, DEX 13, WIS 12, CHA 10, STR 8
  it("matriz estándar: subir intercambia con la que tenía el valor siguiente", () => {
    expect(stepBase(base, "DEX", 1, "standard")).toMatchObject({ DEX: 14, CON: 13 });
    expect(stepBase(base, "INT", 1, "standard")).toBeNull();
    expect(stepBase(base, "STR", -1, "standard")).toBeNull();
  });
  it("compra por puntos: de 8 a 15 y sin pasar de 27", () => {
    expect(pointsSpent(base)).toBe(27);
    expect(stepBase(base, "CHA", 1, "pointbuy")).toBeNull();
    expect(stepBase(base, "INT", -1, "pointbuy")).toMatchObject({ INT: 14 });
    expect(stepBase({ ...base, STR: 8 }, "STR", -1, "pointbuy")).toBeNull();
  });
  it("libre: de 1 a 30 contando los aumentos", () => {
    expect(stepBase({ ...base, INT: 28 }, "INT", 1, "free", 2)).toBeNull();
    expect(stepBase(base, "STR", -1, "free")).toMatchObject({ STR: 7 });
  });
});
