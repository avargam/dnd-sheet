import { describe, expect, it } from "vitest";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "../state/migrate";
import type { Character } from "../types/character";
import {
  applyLevelUp, autoChanges, bookOptions, cantripOptions, compose, decisions, featAbilityBoost, hpGain, improvementAt, newBookSpells, improvementFeats, meetsPrereq, pending, startLevelUp, undoLevelUp,
  type LevelUpState,
} from "./levelUp";
import { applyEdit } from "./character";

const char = (id: string, patch: Partial<Character> = {}) => {
  const base = migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));
  return applyEdit(base, { ...base, ...patch });
};
// Los personajes de ejemplo arrastran conjuros de origen sin elegir: esa decisión no es obligatoria si ya faltaba antes.
const ids = (s: LevelUpState, before: Character) => decisions(before, s).filter((d) => d.id !== "origen" || d.required).map((d) => d.id);
const withDraft = (s: LevelUpState, patch: Partial<Character>): LevelUpState => ({ ...s, draft: { ...s.draft, ...patch } });

describe("subir de nivel: decisiones", () => {
  it("mago 3 → 4: el truco nuevo no ocupa cupo del libro", () => {
    const mago = char("mago", { level: 3 });
    const s = startLevelUp(mago);
    expect(ids(s, mago)).toEqual(expect.arrayContaining(["trucos", "libro"]));
    const truco = cantripOptions(compose(mago, s)).find((o) => !mago.spells.known.includes(o.id))!.id;
    const nuevos = bookOptions(compose(mago, s)).filter((o) => !mago.spells.known.includes(o.id)).slice(0, 2).map((o) => o.id);
    const draft = withDraft({ ...s, hp: { mode: "avg" } }, { spells: { ...s.draft.spells, known: [...s.draft.spells.known, truco, ...nuevos] } });
    expect(newBookSpells(mago, compose(mago, draft))).toEqual(nuevos);
    const open = decisions(mago, draft).filter((d) => d.id === "trucos" || d.id === "libro");
    expect(open.map((d) => d.done)).toEqual([true, true]);
  });

  it("maga 4 → 5: HP y dos conjuros para el libro; preparar es opcional", () => {
    const mago = char("mago", { level: 4, hp: { current: 25, max: 25, temp: 0 } });
    const s = startLevelUp(mago);
    expect(ids(s, mago)).toEqual(["hp", "libro", "preparar"]);
    expect(decisions(mago, s).find((d) => d.id === "preparar")?.required).toBe(false);
    expect(pending(mago, s)).toEqual(["puntos de golpe", "añade 2 conjuros a tu libro"]);

    const done = withDraft({ ...s, hp: { mode: "avg" } }, { spells: { ...s.draft.spells, known: [...s.draft.spells.known, "volar", "acelerar"] } });
    expect(pending(mago, done)).toEqual([]);
    const up = applyLevelUp(mago, done);
    expect(up.level).toBe(5);
    // d6: promedio 4 + CON 14 (+2) = +6.
    expect(up.hp.max).toBe(31);
    expect(up.hp.current).toBe(mago.hp.current + 6);
    expect(up.resources.slot3.max).toBe(2);
  });

  it("los cambios automáticos incluyen bono de competencia, DC, slots nuevos y la escala de trucos", () => {
    const mago = char("mago", { level: 4 });
    const changes = autoChanges(mago, { ...startLevelUp(mago), hp: { mode: "avg" } });
    const by = (label: string) => changes.find((c) => c.label === label);
    expect(by("Bono de competencia")).toMatchObject({ from: "+2", to: "+3" });
    expect(by("DC de conjuros")).toMatchObject({ from: "14", to: "15" });
    expect(by("*Slots* de nivel 3")).toMatchObject({ from: "0", to: "2" });
    expect(by("Conjuros preparados")).toMatchObject({ from: "7", to: "9" });
    expect(by("Dados de golpe")).toMatchObject({ from: "4", to: "5" });
    expect(by("Trucos de clase")).toBeUndefined();
  });

  it("los rasgos nuevos del nivel salen de la lista de rasgos de clase y subclase", () => {
    const mago = char("mago", { level: 4 });
    const changes = autoChanges(mago, startLevelUp(mago), [
      { key: "a", classId: "mago", levels: [5], name: "Memorizar conjuro", text: "Cambias un preparado." },
      { key: "b", classId: "mago", levels: [6], name: "Otro", text: "" },
      { key: "c", classId: "clerigo", levels: [5], name: "Ajeno", text: "" },
    ]);
    expect(changes.filter((c) => c.feature).map((c) => c.label)).toEqual(["Memorizar conjuro"]);
  });

  it("clérigo 3 → 4: mejora o dote y un truco nuevo", () => {
    const clerigo = char("clerigo", { level: 3 });
    const s = startLevelUp(clerigo);
    expect(ids(s, clerigo)).toEqual(["hp", "mejora", "trucos", "preparar"]);
    const known = [...s.draft.spells.known, "taumaturgia"];
    const ready = withDraft({ ...s, hp: { mode: "roll", roll: 6 }, improvement: { mode: "two", abilities: ["WIS"] } }, { spells: { ...s.draft.spells, known } });
    expect(pending(clerigo, ready)).toEqual([]);
    const up = applyLevelUp(clerigo, ready);
    expect(up.abilities.WIS).toBe(20);
    // d8 con tirada 6 + CON 14 (+2) + Dureza enana (+1).
    expect(up.hp.max - clerigo.hp.max).toBe(9);
  });

  it("guerrero 2 → 3: elige subclase; como Caballero arcano además gana trucos", () => {
    const g = char("guerrero", { level: 2, subclass: "" });
    const s = startLevelUp(g);
    expect(ids(s, g)).toEqual(["hp", "subclase"]);
    const ek = withDraft(s, { subclass: "Caballero Arcano" });
    expect(ids(ek, g)).toEqual(["hp", "subclase", "trucos", "preparar"]);
    expect(decisions(g, ek).find((d) => d.id === "trucos")?.count).toBe(2);
  });

  it("pícaro 5 → 6: pericia en dos habilidades y mejora de característica", () => {
    const p = char("picaro", { level: 5 });
    const s = startLevelUp(p);
    expect(ids(s, p)).toEqual(["hp", "pericia"]);
    const p9 = char("picaro", { level: 9 });
    expect(ids(startLevelUp(p9), p9)).toContain("mejora");
  });

  it("lo que ya faltaba elegir del origen no bloquea la subida", () => {
    const mago = char("mago", { level: 4 });
    const origen = decisions(mago, startLevelUp(mago)).find((d) => d.id === "origen");
    expect(origen?.required ?? false).toBe(false);
  });

  it("una dote nueva que da conjuros pide elegirlos", () => {
    const g = char("guerrero", { level: 3, feats: [] });
    const s: LevelUpState = { ...startLevelUp(g), hp: { mode: "avg" }, improvement: { mode: "feat", abilities: [], feat: "Tocado por las hadas", featAbility: "WIS" } };
    const origen = decisions(g, s).find((d) => d.id === "origen");
    expect(origen).toMatchObject({ required: true, done: false });
    expect(compose(g, s).feats).toContain("Tocado por las hadas");
    expect(compose(g, s).abilities.WIS).toBe(g.abilities.WIS + 1);
  });
});

describe("subir de nivel: HP", () => {
  const mago = char("mago", { level: 4 });
  it("la tirada anotada debe estar entre 1 y las caras del dado", () => {
    const after = { ...mago, level: 5 };
    expect(hpGain(mago, after, { mode: "roll", roll: null })).toBeNull();
    expect(hpGain(mago, after, { mode: "roll", roll: 7 })).toBeNull();
    expect(hpGain(mago, after, { mode: "roll", roll: 1 })).toBe(3);
  });
  it("si sube la CON, también suman los niveles anteriores", () => {
    const after = { ...mago, level: 5, abilities: { ...mago.abilities, CON: 16 } };
    // Promedio 4 + CON +3, más 1 por cada uno de los 4 niveles anteriores.
    expect(hpGain(mago, after, { mode: "avg" })).toBe(4 + 3 + 4);
  });
});

describe("subir de nivel: mejoras y dotes", () => {
  it("niveles de mejora: los extra del guerrero y del pícaro, y el don épico en el 19", () => {
    expect(improvementAt("guerrero", 6)).toBe("asi");
    expect(improvementAt("mago", 6)).toBeUndefined();
    expect(improvementAt("picaro", 10)).toBe("asi");
    expect(improvementAt("mago", 19)).toBe("epic");
  });
  it("lee el +1 de la dote y comprueba sus requisitos", () => {
    expect(featAbilityBoost("Actor")).toEqual({ options: ["CHA"], max: 20 });
    expect(featAbilityBoost("Atleta")?.options).toEqual(["STR", "DEX"]);
    expect(featAbilityBoost("Alerta")).toBeUndefined();
    const mago = char("mago");
    expect(meetsPrereq(mago, "INT o WIS 13+")).toBe(true);
    expect(meetsPrereq(mago, "STR 13+")).toBe(false);
    expect(meetsPrereq(mago, "Entrenamiento con armadura pesada")).toBe(false);
    expect(meetsPrereq(mago, "Lanzamiento de conjuros")).toBe(true);
  });
  it("las dotes de estilo solo con Estilo de combate; las épicas, en el 19", () => {
    const cats = (c: Character, kind: "asi" | "epic") => new Set(improvementFeats(c, kind).map((f) => f.category));
    expect(cats(char("mago"), "asi").has("estilo")).toBe(false);
    expect(cats(char("guerrero"), "asi").has("estilo")).toBe(true);
    expect(cats(char("mago"), "asi").has("epica")).toBe(false);
    expect(cats(char("mago"), "epic").has("epica")).toBe(true);
  });
});

describe("deshacer la subida", () => {
  it("devuelve nivel, características, conjuros y HP máximos, pero respeta lo jugado después", () => {
    const clerigo = char("clerigo", { level: 3 });
    const s = startLevelUp(clerigo);
    const up = applyLevelUp(clerigo, withDraft({ ...s, hp: { mode: "avg" }, improvement: { mode: "split", abilities: ["WIS", "CON"] } }, { spells: { ...s.draft.spells, known: [...s.draft.spells.known, "taumaturgia"] } }));
    expect(up.levelUndo?.level).toBe(3);
    const played = { ...up, hp: { ...up.hp, current: up.hp.current - 5 }, heroicInspiration: true };
    const back = undoLevelUp(played);
    expect(back.level).toBe(3);
    expect(back.abilities).toEqual(clerigo.abilities);
    expect(back.spells.known).toEqual(clerigo.spells.known);
    expect(back.hp.max).toBe(clerigo.hp.max);
    expect(back.hp.current).toBe(clerigo.hp.current - 5);
    expect(back.heroicInspiration).toBe(true);
    expect(back.levelUndo).toBeUndefined();
  });
});

describe("subir de nivel: habilidades de una dote", () => {
  it("Hábil anota las habilidades elegidas como suyas, y deshacer las devuelve", () => {
    const g = char("guerrero", { level: 3 });
    const s: LevelUpState = { ...startLevelUp(g), hp: { mode: "avg" }, improvement: { mode: "feat", abilities: [], feat: "Hábil" } };
    const nuevas = ["Medicina", "Historia"] as const;
    const draft = withDraft(s, { skills: [...g.skills, ...nuevas.map((name) => ({ name, proficient: true }))] });
    const up = applyLevelUp(g, draft);
    expect(up.skillPicks?.["feat:Hábil"]).toEqual(nuevas);
    expect(undoLevelUp(up).skillPicks).toEqual(g.skillPicks);
  });
});
