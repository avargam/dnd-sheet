import { describe, expect, it } from "vitest";
import { SRD_GEAR } from "../data/itemsSrd";
import { MAGIC_ITEMS_EN } from "../data/magicItemsEn";
import { GEAR_EN } from "../data/itemsEn";
import { SRD_MAGIC_ITEMS } from "../data/magicItemsSrd";
import { GEAR_BY_KEY, itemFromGear, itemFromMagic, magicItemName } from "./itemCompendium";

const magic = (en: string) => SRD_MAGIC_ITEMS.find((m) => m.nameEn === en)!;

describe("compendio de objetos", () => {
  it("equipo del SRD: 38 armas y 13 armaduras con sus datos, todo con nombre y texto en español", () => {
    expect(SRD_GEAR.filter((g) => g.weapon)).toHaveLength(38);
    expect(SRD_GEAR.filter((g) => g.armor)).toHaveLength(13);
    for (const g of SRD_GEAR) expect(g.name && g.text, g.key).toBeTruthy();
    expect(GEAR_BY_KEY.shield.armor).toEqual({ kind: "shield", ac: 2 });
    expect(GEAR_BY_KEY.rapier.weapon).toMatchObject({ dice: "1d8", damageType: "perforante", finesse: true, mastery: "Vejar" });
  });

  it("equipo del SRD: original en inglés de todos, con los datos de la tabla del libro", () => {
    for (const g of SRD_GEAR) expect(GEAR_EN[g.key]?.meta, g.key).toBeTruthy();
    expect(Object.keys(GEAR_EN)).toHaveLength(SRD_GEAR.length);
    expect(GEAR_EN.longsword).toEqual({ meta: "Martial Melee Weapon", rows: [["Damage", "1d8 Slashing"], ["Properties", "Versatile (1d10)"], ["Mastery", "Sap"], ["Weight", "3 lb."], ["Cost", "15 GP"]] });
    expect(GEAR_EN["thieves-tools"].text).toBe("**Ability:** Dexterity\n**Utilize:** Pick a lock (DC 15), or disarm a trap (DC 15)");
  });

  it("objetos mágicos: resumen en español de todos y el original en inglés por clave", () => {
    for (const m of SRD_MAGIC_ITEMS) {
      const en = MAGIC_ITEMS_EN[m.key];
      expect(en?.meta && en.text, m.key).toBeTruthy();
      expect(m.text, m.key).not.toBe(en.text);
      // Cada variante tiene su nombre en inglés.
      for (const v of m.variants ?? []) expect(en.variants?.[v.key], v.key).toBeTruthy();
      // Sin citas ni encabezados de Markdown sin convertir.
      expect(en.text, m.key).not.toMatch(/^(>|#)/m);
    }
    expect(Object.keys(MAGIC_ITEMS_EN)).toHaveLength(SRD_MAGIC_ITEMS.length);
    // Las figurillas traen el texto de las nueve, y el perfil de la mosca de ébano como tabla.
    const fig = MAGIC_ITEMS_EN["figurine-of-wondrous-power"].text;
    for (const f of ["Bronze Griffon", "Ebony Fly", "Golden Lions", "Goat of Terror", "Marble Elephant", "Obsidian Steed", "Onyx Dog", "Serpentine Owl", "Silver Raven"]) expect(fig).toContain(`**${f}`);
    expect(fig).toContain("| STR | DEX | CON | INT | WIS | CHA |");
    expect(MAGIC_ITEMS_EN["apparatus-of-the-crab"].text).toContain("| The light turns off. |");
    expect(magic("Bag of Holding").text).toMatch(/500 lb/);
  });

  it("objetos mágicos: variantes agrupadas y sus armas o armaduras existen en el equipo", () => {
    expect(SRD_MAGIC_ITEMS.length).toBeGreaterThan(200);
    for (const m of SRD_MAGIC_ITEMS) {
      expect(m.name && m.type && m.rarity && m.text, m.nameEn).toBeTruthy();
      for (const v of m.variants ?? []) {
        if (v.weapon) expect(GEAR_BY_KEY[v.weapon]?.weapon, v.key).toBeDefined();
        if (v.armor) expect(GEAR_BY_KEY[v.armor]?.armor, v.key).toBeDefined();
      }
    }
    expect(magic("Weapon +1, +2, or +3").variants).toHaveLength(114);
    expect(magic("Staff of the Magi").attunement).toBe("por un hechicero, brujo o mago");
  });

  it("al agregarlos al inventario: nombre, bono, datos de combate y cargas", () => {
    const w = magic("Weapon +1, +2, or +3");
    const v = w.variants!.find((x) => x.key === "longsword-plus-2")!;
    expect(magicItemName(w, v)).toBe("Espada larga +2");
    expect(itemFromMagic(w, v)).toMatchObject({ name: "Espada larga +2", bonus: 2, control: "toggle", weapon: { dice: "1d8" } });
    expect(itemFromMagic(w, v).textLang).toBeUndefined(); // resumen en español
    const belt = magic("Belt of Giant Strength");
    expect(magicItemName(belt, belt.variants!.find((x) => x.key.endsWith("hill")))).toBe("Cinturón de fuerza de gigante (Gigante de las colinas)");
    const wand = itemFromMagic(magic("Wand of Magic Missiles"));
    expect(wand).toMatchObject({ control: "charges", charges: { current: 7, max: 7, recharge: "1d6+1", reset: "dawn" }, use: "action" });
    expect(itemFromMagic(magic("Potion of Flying"))).toMatchObject({ category: "consumibles", control: "counter", use: "bonus" });
    expect(itemFromMagic(magic("Cloak of Protection"))).toMatchObject({ control: "toggle", attunement: true, icon: "cloak" });
    const shield = magic("Shield +1, +2, or +3");
    expect(itemFromMagic(shield, shield.variants![0])).toMatchObject({ name: "Escudo +1", armor: { kind: "shield" }, bonus: 1 });
  });

  it("la munición se cuenta por piezas, con el peso de cada una", () => {
    expect(itemFromGear(GEAR_BY_KEY["arrows-20"])).toMatchObject({ name: "Flechas (20)", control: "counter", quantity: 20, weight: 0.05 });
    expect(itemFromGear(GEAR_BY_KEY.longsword)).toMatchObject({ control: "toggle", equipped: false, srd: "longsword" });
  });
});
