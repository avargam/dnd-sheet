import { describe, expect, it } from "vitest";
import { armorClassFromItems, attacks, unarmedStrike, untrainedNote } from "./attacks";
import { migrateCharacter } from "../state/migrate";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { GEAR_BY_KEY, itemFromGear } from "./itemCompendium";
import type { Character, ClassId } from "../types/character";
import type { Item } from "../types/items";

const get = (id: ClassId): Character => migrateCharacter(SAMPLE_CHARACTERS.find((c) => c.id === id)!);
const only = (c: Character, items: Item[]): Character => ({ ...c, inventory: { ...c.inventory, items } });
const equipped = (key: string, extra: Partial<Item> = {}): Item => ({ ...itemFromGear(GEAR_BY_KEY[key]), equipped: true, ...extra });

describe("ataques", () => {
  it("las armas de los inventarios de ejemplo reciben sus datos del SRD al migrar", () => {
    const f = get("guerrero");
    const a = attacks(f);
    const sword = a.find((x) => x.name === "Espada larga")!;
    // STR 18 (+4), nivel 5 (PB +3)
    expect(sword).toMatchObject({ ability: "STR", proficient: true, toHit: 7, damage: "1d8+4 cortante", twoHanded: "1d10+4" });
    const bow = a.find((x) => x.name === "Arco largo")!;
    expect(bow).toMatchObject({ ability: "DEX", toHit: 4, damage: "1d8+1 perforante", range: "150/600" });
  });

  it("sutil usa la mejor entre STR y DEX; el pícaro tiene competencia con el estoque", () => {
    const a = attacks(get("picaro")).find((x) => x.name === "Estoque")!;
    expect(a).toMatchObject({ ability: "DEX", proficient: true, toHit: 7, damage: "1d8+4 perforante" });
  });

  it("el monje usa DEX con sus armas de monje", () => {
    const m = get("monje");
    const a = attacks(only(m, [equipped("quarterstaff")]))[0];
    expect(a).toMatchObject({ ability: "DEX", toHit: 6, damage: "1d6+3 contundente" });
  });

  it("sin competencia no suma el bonificador; el bono mágico suma a ataque y daño", () => {
    const w = get("mago"); // solo armas sencillas
    const sword = attacks(only(w, [equipped("longsword")]))[0];
    expect(sword.proficient).toBe(false);
    const f = get("guerrero");
    const magic = attacks(only(f, [equipped("longsword", { bonus: 2 })]))[0];
    expect(magic).toMatchObject({ toHit: 9, damage: "1d8+6 cortante" });
  });

  it("solo cuentan las armas equipadas", () => {
    const f = get("guerrero");
    expect(attacks(only(f, [{ ...equipped("longsword"), equipped: false }]))).toEqual([]);
  });
});

describe("AC según el equipo", () => {
  it("ligera suma DEX, intermedia hasta +2, pesada nada; el escudo y los bonos mágicos suman", () => {
    const r = get("picaro"); // DEX 18 (+4)
    expect(armorClassFromItems(only(r, [equipped("leather-armor")]))).toBe(15);
    expect(armorClassFromItems(only(r, [equipped("breastplate")]))).toBe(16);
    expect(armorClassFromItems(only(r, [equipped("plate-armor", { bonus: 1 })]))).toBe(19);
    // El pícaro no tiene entrenamiento con escudos: no le da su bono (2024). Con él, 10 + 4 + 2.
    expect(armorClassFromItems(only(r, [equipped("shield")]))).toBe(14);
    const trained = { ...r, proficiencies: { ...r.proficiencies, armor: [...r.proficiencies.armor, "Escudos"] } };
    expect(armorClassFromItems(only(trained, [equipped("shield")]))).toBe(16);
    expect(armorClassFromItems(only(r, [{ ...equipped("leather-armor"), equipped: false }]))).toBeNull();
  });

  it("el clérigo de ejemplo: cota de escamas + escudo", () => {
    expect(armorClassFromItems(get("clerigo"))).toBe(16);
  });
});

describe("competencia con lo equipado", () => {
  it("aviso con armas, armaduras y escudos sin competencia", () => {
    const wiz = get("mago"), ftr = get("guerrero");
    expect(untrainedNote(wiz, equipped("longsword"))).toMatch(/no suma tu bonificador/);
    expect(untrainedNote(wiz, equipped("chain-mail"))).toMatch(/no puedes lanzar conjuros/);
    expect(untrainedNote(wiz, equipped("shield"))).toMatch(/no te da su bono/);
    expect(untrainedNote(wiz, equipped("dagger"))).toBeNull();
    for (const k of ["longsword", "chain-mail", "shield"]) expect(untrainedNote(ftr, equipped(k))).toBeNull();
  });
});

describe("golpe sin armas", () => {
  const set = (c: Character, patch: Partial<Character>) => ({ ...c, ...patch });
  const abil = (c: Character, STR: number, DEX: number) => set(c, { abilities: { ...c.abilities, STR, DEX } });

  it("básico: STR + PB al ataque, 1 + STR de daño y DC 8 + STR + PB para Agarrar y Empujar", () => {
    const g = abil(set(get("guerrero"), { level: 1, feats: [], speciesFeat: "" }), 16, 14);
    const u = unarmedStrike(g);
    expect(u).toMatchObject({ ability: "STR", toHit: 5, damage: "4 contundente", dc: 13, dcAbility: "STR", notes: [], grappleNotes: [] });
    expect(u.source).toBeUndefined();
  });

  it("monje: dado de Artes marciales con la mejor entre STR y DEX, también para la DC; desde nivel 6, de fuerza", () => {
    const m = abil(set(get("monje"), { level: 5, feats: [], speciesFeat: "" }), 10, 16);
    const u = unarmedStrike(m);
    expect(u).toMatchObject({ ability: "DEX", toHit: 6, damage: "1d8+3 contundente", source: "Artes marciales", dc: 14, dcAbility: "DEX" });
    expect(unarmedStrike({ ...m, level: 6 }).damage).toBe("1d8+3 contundente o de fuerza");
    expect(unarmedStrike({ ...m, level: 1 }).damage).toBe("1d6+3 contundente");
  });

  it("Bravucón de taberna (1d4) y Combate sin armas (1d8, 1d6 con arma o escudo); se queda el de más daño", () => {
    const g = abil(set(get("guerrero"), { level: 1, feats: ["Bravucón de taberna"], speciesFeat: "" }), 16, 10);
    expect(unarmedStrike(g)).toMatchObject({ damage: "1d4+3 contundente", source: "Bravucón de taberna" });
    expect(unarmedStrike(g).notes[0]).toMatch(/repites los 1/);
    const both = unarmedStrike({ ...g, feats: ["Bravucón de taberna", "Combate sin armas"] });
    expect(both).toMatchObject({ damage: "1d8+3 contundente", alt: "1d6+3 con arma o escudo", source: "Combate sin armas" });
    expect(both.notes).toHaveLength(2);
  });

  it("Forcejeador permite daño y agarre a la vez; la dote de especie también cuenta", () => {
    const g = set(get("guerrero"), { feats: [], speciesFeat: "Bravucón de taberna" });
    expect(unarmedStrike(g).source).toBe("Bravucón de taberna");
    expect(unarmedStrike({ ...g, feats: ["Forcejeador"] }).grappleNotes[0]).toMatch(/daño y agarras/);
  });
});
