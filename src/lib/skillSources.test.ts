import { describe, expect, it } from "vitest";
import { migrateCharacter } from "../state/migrate";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { newCharacter } from "./character";
import { dropPick, inferSkillPicks, skillChoicesMissing, skillSlots, skillSources, syncSkills, togglePick } from "./skillSources";
import type { Character, SkillName } from "../types/character";

const sample = (id: string) => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));
const prof = (c: Character) => c.skills.filter((s) => s.proficient).map((s) => s.name).sort();
/** Aplica un cambio como el editor: con syncSkills sobre el estado anterior. */
const edit = (c: Character, patch: Partial<Character>) => syncSkills(c, { ...c, ...patch });
const pick = (c: Character, key: string, ...names: SkillName[]) =>
  names.reduce((x, n) => edit(x, togglePick(x, skillSlots(x).find((s) => s.key === key)!, n)), c);

describe("habilidades por fuente", () => {
  it("un personaje nuevo elige las de su clase; el trasfondo da las suyas fijas", () => {
    const c = edit(newCharacter("picaro"), { background: "Criminal" });
    expect(prof(c)).toEqual(["Juego de manos", "Sigilo"]);
    expect(skillChoicesMissing(c)).toEqual(["4 habilidades de clase"]);
    const done = pick(c, "class", "Acrobacias", "Engaño", "Percepción", "Investigación");
    expect(skillChoicesMissing(done)).toEqual([]);
    expect(prof(done)).toHaveLength(6);
    expect(skillSources(done).get("Sigilo")).toEqual(["Trasfondo"]);
    expect(skillSources(done).get("Engaño")).toEqual(["Clase"]);
  });

  it("cambiar de trasfondo quita las habilidades del anterior y marca las del nuevo", () => {
    let c = edit(newCharacter("mago"), { background: "Sabio" });
    expect(prof(c)).toEqual(["Arcanos", "Historia"]);
    c = edit(c, { background: "Criminal" });
    expect(prof(c)).toEqual(["Juego de manos", "Sigilo"]);
    c = edit(c, { background: "" });
    expect(prof(c)).toEqual([]);
  });

  it("lo marcado a mano y las pericias de las que siguen no se tocan", () => {
    let c = edit(newCharacter("picaro"), { background: "Criminal" });
    c = { ...c, skills: [...c.skills.map((s) => (s.name === "Sigilo" ? { ...s, expertise: true } : s)), { name: "Medicina", proficient: true }] };
    c = pick(c, "class", "Acrobacias");
    expect(c.skills.find((s) => s.name === "Sigilo")?.expertise).toBe(true);
    expect(prof(c)).toContain("Medicina");
  });

  it("si el trasfondo nuevo da una habilidad ya elegida, esa elección queda por hacer y la competencia sigue", () => {
    let c = pick(edit(newCharacter("guerrero"), { background: "Granjero" }), "class", "Atletismo", "Percepción");
    c = edit(c, { background: "Guardia" }); // Atletismo y Percepción
    expect(c.skillPicks?.class ?? []).toEqual([]);
    expect(prof(c)).toEqual(["Atletismo", "Percepción"]);
    expect(skillChoicesMissing(c)).toEqual(["2 habilidades de clase"]);
  });

  it("cambiar de clase descarta lo elegido que no está en la lista nueva", () => {
    let c = pick(newCharacter("picaro"), "class", "Juego de manos", "Perspicacia");
    c = edit(c, { classId: "mago" });
    expect(c.skillPicks?.class).toEqual(["Perspicacia"]);
    expect(prof(c)).toEqual(["Perspicacia"]);
  });

  it("el elfo elige con Sentidos agudos; cambiar de especie la quita", () => {
    let c = edit(newCharacter("mago"), { species: "Elfo" });
    expect(skillChoicesMissing(c)).toEqual(["2 habilidades de clase", "la habilidad de Sentidos agudos"]);
    c = pick(c, "species", "Percepción");
    expect(c.speciesSkill).toBe("Percepción");
    expect(prof(c)).toEqual(["Percepción"]);
    c = edit(c, { species: "Humano" });
    expect(c.speciesSkill).toBe("Percepción"); // el humano puede elegir cualquiera: se conserva
    c = edit(c, { species: "Orco" });
    expect(c.speciesSkill).toBeUndefined();
    expect(prof(c)).toEqual([]);
  });

  it("la dote Hábil del trasfondo da tres a elegir (o herramientas: no bloquea), y se va con el trasfondo", () => {
    let c = edit(newCharacter("bardo"), { background: "Noble", feats: ["Hábil"] });
    const slot = skillSlots(c).find((s) => s.key === "feat:bg")!;
    expect(slot).toMatchObject({ count: 3, optional: true, label: "Dote Hábil (trasfondo)" });
    c = pick(c, "feat:bg", "Sigilo", "Medicina");
    expect(skillChoicesMissing(c)).toEqual(["3 habilidades de clase"]);
    expect(prof(c)).toEqual(["Historia", "Medicina", "Persuasión", "Sigilo"]);
    c = edit(c, { background: "Sabio", feats: ["Iniciado en la magia (Mago)"] });
    expect(prof(c)).toEqual(["Arcanos", "Historia"]);
    expect(c.skillPicks?.["feat:bg"]).toBeUndefined();
  });

  it("quitar la competencia de una elegida deja esa elección pendiente", () => {
    let c = pick(newCharacter("mago"), "class", "Arcanos", "Historia");
    c = edit(c, { skills: c.skills.filter((s) => s.name !== "Arcanos"), ...dropPick(c, "Arcanos") });
    expect(c.skillPicks?.class).toEqual(["Historia"]);
    expect(skillChoicesMissing(c)).toEqual(["la habilidad de clase"]);
  });

  it("los guardados antes reparten sus competencias entre la clase y las dotes, sin cambiar la lista", () => {
    const h = sample("hechicero"); // Charlatán: Engaño y Juego de manos; Hábil del trasfondo
    expect(h.skillPicks).toEqual({ class: ["Persuasión", "Arcanos"], "feat:bg": ["Intimidación"] });
    const raw = { ...h, skillPicks: undefined };
    expect(inferSkillPicks(raw)).toEqual(h.skillPicks);
    expect(migrateCharacter(raw).skills).toEqual(h.skills);
    expect(sample("druida").speciesSkill).toBe("Percepción");
  });
});
