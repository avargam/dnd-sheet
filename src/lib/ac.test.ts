import { describe, expect, it } from "vitest";
import { acFormula, baseArmorClass, computeArmorClass } from "./ac";
import { effectiveAc } from "./hp";
import { applyEdit, importCharacters, exportCharacters, newCharacter } from "./character";
import { GEAR_BY_KEY, itemFromGear } from "./itemCompendium";
import { migrateCharacter } from "../state/migrate";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import type { AbilityKey, Character, ClassId } from "../types/character";
import type { Item } from "../types/items";

const equipped = (key: string, extra: Partial<Item> = {}): Item => ({ ...itemFromGear(GEAR_BY_KEY[key]), equipped: true, ...extra });
const magic = (srd: string, name: string, extra: Partial<Item> = {}): Item =>
  ({ id: srd, name, srd, icon: "ring", category: "equipo", control: "toggle", text: "", attunement: true, attuned: true, ...extra });
/** Personaje nuevo con atributos y objetos dados. */
const pj = (classId: ClassId, abilities: Partial<Record<AbilityKey, number>>, items: Item[] = [], patch: Partial<Character> = {}): Character => {
  const c = newCharacter(classId);
  return { ...c, abilities: { ...c.abilities, ...abilities }, inventory: { ...c.inventory, items }, ...patch };
};

describe("AC calculada", () => {
  it("armadura ligera, intermedia (DEX máx. 2) y pesada, con escudo y bono mágico", () => {
    expect(computeArmorClass(pj("guerrero", { DEX: 16 }, [equipped("leather-armor")])).value).toBe(14);
    expect(computeArmorClass(pj("guerrero", { DEX: 16 }, [equipped("breastplate")])).value).toBe(16);
    const plate = computeArmorClass(pj("guerrero", { DEX: 16 }, [equipped("plate-armor", { bonus: 1 }), equipped("shield")]));
    expect(plate.value).toBe(21);
    expect(acFormula(plate)).toMatch(/^Armadura de placas 19 \+ Escudo 2$/);
  });

  it("Defensa sin armadura del bárbaro (con escudo) y del monje (sin escudo)", () => {
    expect(computeArmorClass(pj("barbaro", { DEX: 14, CON: 16 })).value).toBe(15);
    expect(computeArmorClass(pj("barbaro", { DEX: 14, CON: 16 }, [equipped("shield")])).value).toBe(17);
    expect(computeArmorClass(pj("monje", { DEX: 16, WIS: 14 })).value).toBe(15);
    // Con escudo, el monje pierde su Defensa sin armadura (y sin entrenamiento el escudo no suma).
    expect(computeArmorClass(pj("monje", { DEX: 16, WIS: 14 }, [equipped("shield")])).value).toBe(13);
    // Con armadura, la de la armadura.
    expect(computeArmorClass(pj("barbaro", { DEX: 14, CON: 16 }, [equipped("hide-armor")])).value).toBe(14);
  });

  it("Resistencia dracónica y Juego de pies deslumbrante desde nivel 3", () => {
    const sorc = pj("hechicero", { DEX: 14, CHA: 16 }, [], { level: 3, subclass: "Hechicería Dracónica" });
    expect(computeArmorClass(sorc).value).toBe(15);
    expect(computeArmorClass({ ...sorc, level: 2, subclass: "" }).value).toBe(12);
    expect(computeArmorClass(pj("bardo", { DEX: 16, CHA: 16 }, [], { level: 3, subclass: "Colegio de la Danza" })).value).toBe(16);
  });

  it("la dote Defensa con armadura, Maestro en armadura media y los objetos de protección sintonizados", () => {
    expect(computeArmorClass(pj("guerrero", { DEX: 10 }, [equipped("chain-mail")], { feats: ["Defensa"] })).value).toBe(17);
    expect(computeArmorClass(pj("guerrero", { DEX: 16 }, [], { feats: ["Defensa"] })).value).toBe(13);
    expect(computeArmorClass(pj("guerrero", { DEX: 16 }, [equipped("breastplate")], { feats: ["Maestro en armadura media"] })).value).toBe(17);
    const ring = magic("ring-of-protection", "Anillo de protección");
    expect(computeArmorClass(pj("mago", { DEX: 14 }, [ring])).value).toBe(13);
    expect(computeArmorClass(pj("mago", { DEX: 14 }, [{ ...ring, attuned: false }])).value).toBe(12);
    const bracers = magic("bracers-of-defense", "Brazales de defensa");
    expect(computeArmorClass(pj("monje", { DEX: 16, WIS: 14 }, [bracers])).value).toBe(17);
    expect(computeArmorClass(pj("guerrero", { DEX: 14 }, [bracers, equipped("leather-armor")])).value).toBe(13);
    expect(computeArmorClass(pj("mago", { DEX: 14 }, [magic("robe-of-the-archmagi", "Túnica de los archimagos")])).value).toBe(17);
  });
});

describe("AC en la hoja", () => {
  it("automática: sigue a lo equipado; fijada a mano: la guardada", () => {
    const c = pj("guerrero", { DEX: 14 }, [equipped("chain-mail", { equipped: false })]);
    expect(c.acAuto).toBe(true);
    expect(effectiveAc(c)).toBe(12);
    const armed = { ...c, inventory: { ...c.inventory, items: [equipped("chain-mail")] } };
    expect(effectiveAc({ ...armed, acBonus: 2 })).toBe(18);
    expect(baseArmorClass({ ...armed, acAuto: false, armorClass: 20 })).toBe(20);
  });

  it("los guardados siguen automáticos si su AC coincidía; si no, quedan fijados a mano", () => {
    const sample = (id: string) => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));
    expect(sample("picaro")).toMatchObject({ acAuto: true, armorClass: 15 });
    expect(sample("guerrero")).toMatchObject({ acAuto: false, armorClass: 19 });
  });

  it("guardar en automática anota la calculada; importar uno de antes no la cambia", () => {
    const c = pj("guerrero", { DEX: 14 }, [equipped("chain-mail")]);
    expect(applyEdit(c, c).armorClass).toBe(16);
    const old = { ...SAMPLE_CHARACTERS.find((x) => x.id === "guerrero")!, id: "otro" } as Partial<Character>;
    delete old.acAuto;
    const [imported] = importCharacters(exportCharacters([old as Character]));
    expect(imported).toMatchObject({ acAuto: false, armorClass: 19 });
  });
});
