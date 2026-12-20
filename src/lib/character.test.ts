import { describe, expect, it } from "vitest";
import { applyEdit, editError, exportCharacters, importCharacters, maxSpellLevel, newCharacter, suggestedMaxHp, withSpeciesSkill } from "./character";
import { migrateCharacter } from "../state/migrate";
import { allFeats, speciesFeatOptions } from "../data/feats";
import { spellGrants } from "./grants";
import { toggleKnown } from "./spells";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { syncSkills } from "./skillSources";

const sample = (id: string) => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));

describe("personaje nuevo", () => {
  it("reparte la matriz estándar según la clase y usa sus salvaciones", () => {
    const c = newCharacter("mago");
    expect(c.abilities).toEqual({ INT: 15, CON: 14, DEX: 13, WIS: 12, CHA: 10, STR: 8 });
    expect(c.saveProficiencies).toEqual(["INT", "WIS"]);
    expect(c.hp).toEqual({ current: 8, max: 8, temp: 0 }); // d6 + CON 2
    expect(c.armorClass).toBe(11);
    expect(c.resources.slot1).toEqual({ current: 2, max: 2 });
    expect(editError(c)).not.toBeNull();
  });

  it("HP sugeridos: dado entero a nivel 1 y la media hacia arriba después", () => {
    expect(suggestedMaxHp({ classId: "barbaro", level: 5, abilities: { ...newCharacter("barbaro").abilities, CON: 16 } })).toBe(12 + 4 * 7 + 5 * 3);
    expect(suggestedMaxHp({ classId: "mago", level: 1, abilities: { ...newCharacter("mago").abilities, CON: 1 } })).toBe(1);
  });

  it("nivel de conjuro máximo por tipo de lanzador", () => {
    expect(maxSpellLevel({ ...newCharacter("mago"), level: 5 })).toBe(3);
    expect(maxSpellLevel({ ...newCharacter("paladin"), level: 5 })).toBe(2);
    expect(maxSpellLevel({ ...newCharacter("brujo"), level: 5 })).toBe(3);
    expect(maxSpellLevel(newCharacter("guerrero"))).toBe(0);
  });
});

describe("guardar lo editado", () => {
  it("subir el máximo de HP sube también los actuales y los recursos siguen al nivel", () => {
    const before = { ...sample("barbaro"), hp: { current: 40, max: 59, temp: 0 } };
    const after = applyEdit(before, { ...before, level: 6, hp: { ...before.hp, max: 69 } });
    expect(after.hp.current).toBe(50);
    expect(after.resources.furia.max).toBe(4);
  });

  it("limita valores y quita espacios en los textos", () => {
    const c = sample("guerrero");
    const after = applyEdit(c, { ...c, name: "  Ana ", level: 40, abilities: { ...c.abilities, STR: 99 }, hp: { ...c.hp, max: 0 } });
    expect([after.name, after.level, after.abilities.STR, after.hp.max]).toEqual(["Ana", 20, 30, 1]);
  });

  it("cambiar a una clase sin conjuros los quita", () => {
    const c = sample("mago");
    expect(applyEdit(c, { ...c, classId: "guerrero" }).spells).toEqual({ known: [], prepared: [] });
  });
});

describe("exportar e importar", () => {
  it("lo exportado se importa igual, con id nuevo si ya existe", () => {
    const c = sample("bardo");
    const [same] = importCharacters(exportCharacters([c]));
    expect(same).toEqual(c);
    const [copy] = importCharacters(exportCharacters([c]), [c.id]);
    expect(copy.id).not.toBe(c.id);
    expect({ ...copy, id: c.id }).toEqual(c);
  });

  it("el color de acento viaja con el personaje", () => {
    const c = { ...sample("bardo"), accent: "verdigris" as const };
    expect(importCharacters(exportCharacters([c]))[0].accent).toBe("verdigris");
  });

  it("completa lo que falta de un personaje mínimo", () => {
    const [c] = importCharacters(JSON.stringify({ name: "Lía", classId: "clerigo", abilities: { STR: 10, DEX: 10, CON: 12, INT: 10, WIS: 16, CHA: 10 } }));
    expect(c.level).toBe(1);
    expect(c.saveProficiencies).toEqual(["WIS", "CHA"]);
    expect(c.inventory.items).toEqual([]);
  });

  it("rechaza archivos que no son personajes", () => {
    expect(() => importCharacters("hola")).toThrow("JSON válido");
    expect(() => importCharacters('{"name":"X","classId":"artifice"}')).toThrow("Clase desconocida");
    expect(() => importCharacters('{"classId":"mago","abilities":{}}')).toThrow("Falta el nombre");
    expect(() => importCharacters('{"name":"X","classId":"mago"}')).toThrow("Faltan atributos");
  });
});

describe("listas de conjuros por clase", () => {
  it("todos los conjuros tienen lista y los de ejemplo son de su clase", async () => {
    const { SPELLS, SPELL_CLASSES } = await import("../data/spells");
    expect(SPELLS.filter((s) => !SPELL_CLASSES[s.id]).map((s) => s.id)).toEqual([]);
    for (const c of SAMPLE_CHARACTERS.map((x) => sample(x.id))) {
      expect(c.spells.known.filter((id) => !SPELL_CLASSES[id].includes(c.classId)), c.id).toEqual([]);
    }
  });
});

describe("origen: trasfondo, dotes, idiomas y competencias", () => {
  it("un personaje nuevo tiene las competencias de su clase y habla Común", () => {
    const c = newCharacter("paladin");
    expect(c.proficiencies.armor).toEqual(["Ligeras", "Medias", "Pesadas", "Escudos"]);
    expect(c.languages).toEqual(["Común"]);
    expect(c.background).toBe("");
  });

  it("los guardados antes de existir el origen lo reciben (los de ejemplo, el suyo)", () => {
    const raw = structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === "mago")!) as Partial<ReturnType<typeof sample>>;
    delete raw.background; delete raw.feats; delete raw.languages; delete raw.proficiencies;
    const m = migrateCharacter(raw as ReturnType<typeof sample>);
    expect(m.background).toBe("Sabio");
    expect(m.feats).toContain("Iniciado en la magia (Mago)");
    expect(m.proficiencies.tools).toEqual(["Útiles de caligrafía"]);
    const otro = migrateCharacter({ ...(raw as ReturnType<typeof sample>), id: "pj-x" });
    expect(otro.background).toBe("");
    expect(otro.languages).toEqual(["Común"]);
  });

  it("al guardar limpia las listas", () => {
    const c = sample("mago");
    const e = applyEdit(c, { ...c, languages: ["Común", " élfico ", "Élfico", ""], feats: ["Alerta", "alerta"] });
    expect(e.languages).toEqual(["Común", "élfico"]);
    expect(e.feats).toEqual(["Alerta"]);
  });
});

describe("Versátil: la dote de origen del humano", () => {
  it("los humanos guardados con la dote en `feats` la pasan a `speciesFeat`, una sola vez", () => {
    const g = sample("guerrero");
    expect(g.species).toBe("Humano");
    expect(g.speciesFeat).toBe("Duro");
    expect(g.feats).not.toContain("Duro");
    expect(allFeats(g)).toContain("Duro");
    expect(migrateCharacter(structuredClone(g))).toEqual(g);
    // Mago Sabio: la del trasfondo (Iniciado en la magia) se queda; la de Versátil es Alerta.
    const m = sample("mago");
    expect(m.feats).toEqual(["Iniciado en la magia (Mago)"]);
    expect(m.speciesFeat).toBe("Alerta");
  });

  it("un humano sin dote extra queda con la elección pendiente; otra especie no tiene ninguna", () => {
    const g = sample("guerrero");
    const sinDote = migrateCharacter({ ...g, feats: ["Atacante salvaje"], speciesFeat: undefined });
    expect(sinDote.speciesFeat).toBe("");
    expect(migrateCharacter({ ...g, species: "Orco" }).speciesFeat).toBeUndefined();
  });

  it("las opciones no repiten la del trasfondo, salvo Hábil o Iniciado en la magia con otra lista", () => {
    const m = sample("mago");
    const opts = speciesFeatOptions(m);
    expect(opts).not.toContain("Iniciado en la magia (Mago)");
    expect(opts).toContain("Iniciado en la magia (Clérigo)");
    expect(speciesFeatOptions({ feats: ["Hábil"] })).toContain("Hábil");
    expect(speciesFeatOptions({ feats: ["Alerta"] })).not.toContain("Alerta");
  });

  it("cuenta para los conjuros de origen", () => {
    const g = sample("guerrero");
    const c = { ...g, speciesFeat: "Iniciado en la magia (Clérigo)" };
    expect(spellGrants(c).map((x) => x.source)).toContain("Iniciado en la magia (Clérigo)");
  });

  it("marcar trucos de clase no borra los elegidos para las dotes", () => {
    const m = sample("mago");
    const [trucos] = spellGrants(m).find((g) => g.source === "Iniciado en la magia (Mago)")!.picks;
    const c = { ...m, spells: { ...m.spells, picks: { [trucos.key]: ["luz", "mano-mago"] } } };
    const next = toggleKnown(c, "rayo-de-escarcha");
    expect(next.picks?.[trucos.key]).toEqual(["luz", "mano-mago"]);
  });
});

describe("Hábil: la habilidad del humano", () => {
  it("los humanos de ejemplo tienen la suya entre sus competencias; otros guardados quedan por elegir", () => {
    const g = sample("guerrero");
    expect(g.speciesSkill).toBe("Percepción");
    expect(g.skills.find((s) => s.name === "Percepción")?.proficient).toBe(true);
    expect(migrateCharacter({ ...g, id: "pj-x", speciesSkill: undefined }).speciesSkill).toBe("");
    expect(migrateCharacter({ ...g, species: "Orco" }).speciesSkill).toBeUndefined();
    expect(sample("barbaro").speciesSkill).toBeUndefined();
  });

  it("cambiarla quita la competencia de la anterior y marca la nueva; quitar la especie la quita", () => {
    const g = sample("guerrero");
    const prof = (c: Pick<typeof g, "skills">, n: string) => !!c.skills.find((s) => s.name === n)?.proficient;
    const otra = withSpeciesSkill(g, "Sigilo");
    expect(otra.speciesSkill).toBe("Sigilo");
    expect(prof(otra, "Sigilo")).toBe(true);
    expect(prof(otra, "Percepción")).toBe(false);
    // Las demás competencias no se tocan.
    expect(otra.skills.filter((s) => s.proficient).length).toBe(g.skills.filter((s) => s.proficient).length);
    const orco = syncSkills(g, { ...g, species: "Orco" });
    expect(orco.speciesSkill).toBeUndefined();
    expect(prof(orco, "Percepción")).toBe(false);
    expect(withSpeciesSkill(g, "Percepción").skills).toEqual(g.skills);
  });
});
