import { describe, expect, it } from "vitest";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { SPECIES_INFO } from "../data/origins";
import { SPELLS_BY_ID } from "../data/spells";
import { migrateCharacter } from "../state/migrate";
import { applyEdit, canCast, maxSpellLevel } from "./character";
import { freeUses, grantedSpells, originChoicesMissing, pickOptions, spellGrants } from "./grants";
import { casting, spellSlots } from "./resources";
import { abilityFor, alwaysPrepared, cantripsMax, castOptions, castSpell, castingAbility, knownSpells, preparableSpells, preparedMax, rollText } from "./spells";
import type { Character } from "../types/character";

const char = (id: string, patch: Partial<Character> = {}) => migrateCharacter({ ...structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!), ...patch });
const ids = (c: Character) => grantedSpells(c).map((x) => x.id);

describe("conjuros de la especie", () => {
  it("todas las opciones de especie apuntan a conjuros del catálogo", () => {
    for (const sp of Object.values(SPECIES_INFO)) {
      for (const g of [...(sp.spells ?? []), ...(sp.options?.choices.flatMap((o) => o.spells ?? []) ?? [])]) expect(SPELLS_BY_ID[g.id], g.id).toBeDefined();
    }
  });

  it("drow: truco a nivel 1 y los de nivel 3 y 5 según el nivel, con un uso gratis cada uno", () => {
    const drow = (level: number) => char("guerrero", { species: "Elfo", speciesOption: "Drow", originAbility: "CHA", level, feats: [] });
    expect(ids(drow(1))).toEqual(["luces-danzantes"]);
    expect(ids(drow(5))).toEqual(["luces-danzantes", "fuego-feerico", "oscuridad"]);
    const c = drow(5);
    expect(freeUses(c)).toEqual({ "fuego-feerico": 1, oscuridad: 1 });
    expect(c.resources["libre:oscuridad"]).toEqual({ current: 1, max: 1 });
    // Un guerrero sin subclase arcana no lanza por su clase, pero sí sus conjuros de linaje, sin espacio y con CHA.
    expect(canCast(c)).toBe(false);
    expect(castingAbility(c)).toBe("CHA");
    const [free] = castOptions(c, SPELLS_BY_ID.oscuridad);
    expect(free.key).toBe("libre:oscuridad");
    expect(castSpell(c, SPELLS_BY_ID.oscuridad, free.key).resources["libre:oscuridad"].current).toBe(0);
    expect(alwaysPrepared(c).find((x) => x.id === "oscuridad")?.source).toBe("Drow");
  });

  it("gnomo del bosque: Hablar con los animales tantas veces como el PB; el tiefling suma Taumaturgia", () => {
    const gnomo = char("mago", { species: "Gnomo", speciesOption: "Gnomo del bosque", originAbility: "INT", level: 5, feats: [] });
    expect(ids(gnomo)).toEqual(["ilusion-menor", "hablar-con-los-animales"]);
    expect(freeUses(gnomo)["hablar-con-los-animales"]).toBe(3);
    const tiefling = char("brujo", { species: "Tiefling", speciesOption: "Infernal", originAbility: "CHA", level: 3, feats: [] });
    expect(ids(tiefling)).toEqual(["taumaturgia", "rayo-fuego", "represion-infernal"]);
  });

  it("el alto elfo empieza con Prestidigitación y puede cambiarla por otro truco de mago", () => {
    const elfo = char("picaro", { species: "Elfo", speciesOption: "Alto elfo", originAbility: "INT", feats: [] });
    expect(ids(elfo)).toContain("prestidigitacion");
    const pick = spellGrants(elfo)[0].picks[0];
    expect(pickOptions(pick).every((s) => s.level === 0)).toBe(true);
    const cambiado = { ...elfo, spells: { ...elfo.spells, picks: { [pick.key]: ["rayo-de-escarcha"] } } };
    expect(ids(cambiado)).toEqual(["detectar-magia", "paso-brumoso", "rayo-de-escarcha"]); // nivel 5
  });
});

describe("conjuros de dotes y opciones de clase", () => {
  it("Iniciado en la magia pide dos trucos y un conjuro de nivel 1 de su lista", () => {
    const c = char("guerrero", { species: "Humano", feats: ["Iniciado en la magia (Mago)"] });
    expect(originChoicesMissing(c)).toEqual(["dos trucos (Iniciado en la magia (Mago))", "un conjuro de nivel 1 (Iniciado en la magia (Mago))"]);
    const [trucos, nivel1] = spellGrants(c)[0].picks;
    expect(pickOptions(nivel1).map((s) => s.id)).toContain("proyectil-magico");
    expect(pickOptions(nivel1).map((s) => s.id)).not.toContain("curar-heridas");
    const listo = { ...c, spells: { ...c.spells, picks: { [trucos.key]: ["luz", "mano-mago"], [nivel1.key]: ["escudo"] } } };
    expect(originChoicesMissing(listo)).toEqual([]);
    expect(freeUses(listo)).toEqual({ escudo: 1 });
    // Los elegidos se conservan al guardar aunque la clase no lance conjuros.
    expect(applyEdit(listo, listo).spells.picks?.[nivel1.key]).toEqual(["escudo"]);
  });

  it("Tocado por las hadas y Lanzador de rituales filtran por escuela y por ritual", () => {
    const c = char("paladin", { feats: ["Tocado por las hadas", "Lanzador de rituales"], species: "Humano" });
    const [hadas, rituales] = spellGrants(c);
    expect(hadas.fixed).toEqual(["paso-brumoso"]);
    expect(pickOptions(hadas.picks[0]).every((s) => ["Adivinación", "Encantamiento"].includes(s.school) && s.level === 1)).toBe(true);
    expect(pickOptions(rituales.picks[0]).every((s) => s.ritual && s.level === 1)).toBe(true);
    expect(rituales.picks[0].count).toBe(3); // PB a nivel 5
  });

  it("Taumaturgo suma un truco de clérigo; Guerrero bendecido da dos trucos de clérigo al paladín", () => {
    const clerigo = char("clerigo", { level: 1 });
    expect(originChoicesMissing(clerigo)).toContain("Orden divina");
    expect(cantripsMax({ ...clerigo, classOption: "Taumaturgo" })).toBe(cantripsMax(clerigo) + 1);
    const paladin = char("paladin", { classOption: "Guerrero bendecido" });
    const pick = spellGrants(paladin).find((g) => g.source === "Guerrero bendecido")!.picks[0];
    expect(pick.count).toBe(2);
    expect(pickOptions(pick).some((s) => s.id === "llama-sagrada")).toBe(true);
  });

  it("la especie con opciones la pide, y también la característica de sus conjuros", () => {
    const c = char("bardo", { species: "Tiefling", speciesOption: undefined, originAbility: undefined });
    expect(originChoicesMissing(c)).toEqual(expect.arrayContaining(["Legado infernal", "la característica de tu legado infernal"]));
  });
});

describe("Caballero y Embaucador arcanos", () => {
  it("lanzan de la lista del mago con INT desde nivel 3, con espacios de un tercio de lanzador", () => {
    const ek = (level: number) => char("guerrero", { subclass: level >= 3 ? "Caballero Arcano" : "", level });
    expect(casting(ek(2))).toBeUndefined();
    expect(casting(ek(3))).toEqual({ ability: "INT", list: "mago", kind: "third" });
    expect(spellSlots(ek(3))).toEqual([2]);
    expect(spellSlots(ek(7))).toEqual([4, 2]);
    expect(spellSlots(ek(19))).toEqual([4, 3, 3, 1]);
    expect(maxSpellLevel(ek(13))).toBe(3);
    expect([3, 4, 10, 20].map((l) => preparedMax(ek(l)))).toEqual([3, 4, 7, 13]);
    expect([3, 10].map((l) => cantripsMax(ek(l)))).toEqual([2, 3]);
    expect(preparableSpells(ek(7), 2).every((s) => s.level <= 2)).toBe(true);
    expect(preparableSpells(ek(7), 2).some((s) => s.id === "proyectil-magico")).toBe(true);
    expect(ek(3).resources.slot1).toEqual({ current: 2, max: 2 });
  });

  it("el Embaucador arcano sabe siempre Mano de mago, aparte de sus trucos", () => {
    const at = char("picaro", { subclass: "Embaucador Arcano", level: 3, species: "Humano", feats: [] });
    expect(ids(at)).toEqual(["mano-mago"]);
    expect(cantripsMax(at)).toBe(2);
  });
});

describe("el monje y sus conjuros", () => {
  const monk = (patch: Partial<Character> = {}) => char("monje", { species: "Humano", feats: [], subclass: "Mano Abierta", ...patch });

  it("sin especie, dote ni subclase que los dé, no tiene conjuros", () => {
    expect(knownSpells(monk())).toEqual([]);
  });

  it("Guerrero de la Sombra: Ilusión menor y Oscuridad con WIS; Oscuridad gasta 1 punto de enfoque", () => {
    const c = monk({ subclass: "Guerrero de la Sombra", level: 3 });
    expect(ids(c)).toEqual(["ilusion-menor", "oscuridad"]);
    const darkness = SPELLS_BY_ID.oscuridad;
    expect(abilityFor(c, darkness)).toBe("WIS");
    expect(castOptions(c, darkness).map((o) => o.key)).toEqual(["enfoque"]);
    const before = c.resources.enfoque.current;
    expect(castSpell(c, darkness, "enfoque").resources.enfoque.current).toBe(before - 1);
    expect(freeUses(c)).toEqual({});
  });

  it("Guerrero de los Elementos: Elementalismo con WIS desde nivel 3", () => {
    expect(ids(monk({ subclass: "Guerrero de los Elementos", level: 2 }))).toEqual([]);
    const c = monk({ subclass: "Guerrero de los Elementos", level: 3 });
    expect(ids(c)).toEqual(["elementalismo"]);
    expect(castingAbility(c)).toBe("WIS");
  });

  it("también los de su especie y sus dotes, cada uno con su característica", () => {
    const c = monk({ subclass: "Guerrero de la Sombra", level: 5, species: "Tiefling", speciesOption: "Infernal", originAbility: "CHA", feats: ["Telépata"] });
    expect(ids(c)).toEqual(["taumaturgia", "rayo-fuego", "represion-infernal", "oscuridad", "ilusion-menor", "detectar-pensamientos"]);
    // Oscuridad le llega por el legado (un uso gratis) y por la subclase (con enfoque): puede lanzarla de las dos formas.
    expect(castOptions(c, SPELLS_BY_ID.oscuridad).map((o) => o.key)).toEqual(["libre:oscuridad", "enfoque"]);
    expect(rollText(c, SPELLS_BY_ID["rayo-fuego"])).toMatch(/^ATK /);
    expect(abilityFor(c, SPELLS_BY_ID["ilusion-menor"])).toBe("WIS");
  });

  it("el guerrero psiónico tiene Telequinesis con INT a nivel 18, una vez sin espacio", () => {
    const c = char("guerrero", { subclass: "Guerrero Psiónico", level: 18, species: "Humano", feats: [] });
    expect(ids(c)).toEqual(["telequinesis"]);
    expect(abilityFor(c, SPELLS_BY_ID.telequinesis)).toBe("INT");
    expect(freeUses(c)).toEqual({ telequinesis: 1 });
  });
});
