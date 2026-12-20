import { describe, expect, it } from "vitest";
import { actionResources, combatActions, type CombatAction } from "./actions";
import { FEATS } from "./feats";
import { SPECIES, SPECIES_INFO, SUBCLASSES } from "./origins";
import { SAMPLE_CHARACTERS } from "./sampleCharacters";
import { costsOf } from "../lib/actions";
import { syncResources } from "../lib/resources";
import { migrateCharacter } from "../state/migrate";
import type { Character, ClassId } from "../types/character";
import type { Item } from "../types/items";

const sample = (id: ClassId) => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));
/** El personaje de ejemplo con otros datos y los recursos recalculados (como al guardarlo en el editor). */
const as = (id: ClassId, patch: Partial<Character>) => syncResources({ ...sample(id), ...patch });
const names = (c: Character, kind?: CombatAction["kind"]) => combatActions(c).filter((a) => !kind || a.kind === kind).map((a) => a.name);
const byId = (c: Character, id: string) => combatActions(c).find((a) => a.id === id);

const weapon = (id: string, name: string, extra: Partial<NonNullable<Item["weapon"]>> = {}, quantity?: number): Item => ({
  id, name, icon: "dagger", category: "equipo", control: "toggle", equipped: true, text: "", quantity,
  weapon: { dice: "1d4", damageType: "perforante", martial: false, ranged: false, properties: [], ...extra },
});

describe("acciones de combate", () => {
  it("todas las clases, subclases, niveles, especies y dotes: ids únicos, textos completos y recursos que existen", () => {
    const classes = Object.keys(SUBCLASSES) as ClassId[];
    const feats = FEATS.map((f) => f.name);
    for (const classId of classes) {
      for (const subclass of ["", ...SUBCLASSES[classId]]) {
        for (let level = 1; level <= 20; level++) {
          const species = SPECIES[level % SPECIES.length];
          const option = SPECIES_INFO[species]?.options?.choices[level % (SPECIES_INFO[species]?.options?.choices.length ?? 1)]?.name;
          const c = as(classId, { subclass, level, species, speciesOption: option, feats });
          const list = combatActions(c);
          expect(new Set(list.map((a) => a.id)).size).toBe(list.length);
          for (const a of list) {
            const strings = [a.name, a.source, a.text, ...a.tags, ...a.stats.flat().map(String), ...a.uses.flatMap((u) => [u.label, u.note ?? ""])];
            for (const s of strings) expect(`${classId}/${subclass}/${level}/${a.id}: ${s}`).not.toMatch(/NaN|undefined|null|\[object/);
            for (const u of a.uses) for (const x of costsOf(u)) expect([a.id, x.key, !!c.resources[x.key]]).toEqual([a.id, x.key, true]);
          }
        }
      }
    }
  }, 20_000); // barrido de todas las combinaciones: ~4 s solo, más con la suite en paralelo

  it("Atacar es una sola acción con todas las armas, el golpe sin armas y la DC de Agarrar", () => {
    const c = sample("guerrero");
    const atacar = combatActions(c).filter((a) => a.name === "Atacar");
    expect(atacar).toHaveLength(1);
    expect(atacar[0].stats[0]).toEqual(["Ataques", "2", true]);
    expect(atacar[0].stats.map((s) => s[0])).toEqual(expect.arrayContaining(["Sin armas", "Agarrar / Empujar"]));
  });

  it("las acciones de cualquiera están, con Ataque de oportunidad como reacción", () => {
    const c = sample("mago");
    expect(names(c, "action")).toEqual(expect.arrayContaining(["Correr", "Esquivar", "Destrabarse", "Ayudar", "Esconderse", "Magia"]));
    expect(names(c, "reaction")).toContain("Ataque de oportunidad");
    expect(names(c, "action")).not.toContain("Agarrar");
  });

  it("rasgos de clase y subclase según el nivel", () => {
    expect(names(as("picaro", { level: 1 }), "bonus")).not.toContain("Acción astuta");
    expect(names(as("picaro", { level: 2 }), "bonus")).toContain("Acción astuta");
    expect(names(as("picaro", { level: 5 }), "reaction")).toContain("Esquiva asombrosa");
    expect(names(as("guerrero", { level: 2 }), "other")).toContain("Oleada de acción");
    expect(names(as("guerrero", { subclass: "Maestro de Batalla", level: 3 }), "reaction")).toContain("Maniobra de reacción");
    expect(names(as("clerigo", { subclass: "Dominio de la Guerra", level: 3 }), "bonus")).toContain("Sacerdote de guerra");
  });

  it("las técnicas de enfoque del monje son acciones con su parte del turno", () => {
    const c = sample("monje");
    expect(names(c, "bonus")).toEqual(expect.arrayContaining(["Ráfaga de golpes", "Defensa paciente", "Paso del viento", "Golpe sin armas adicional"]));
    expect(names(c, "reaction")).toEqual(expect.arrayContaining(["Desviar ataques", "Caída lenta"]));
    expect(names(c, "other")).toContain("Golpe aturdidor");
    expect(actionResources(combatActions(c))).toContain("enfoque");
  });

  it("especie y dotes: Orco, Goliat según su gigante y Duradero", () => {
    expect(names(as("mago", { species: "Orco" }), "bonus")).toContain("Impulso de adrenalina");
    expect(names(as("mago", { species: "Goliat", speciesOption: "Gigante de piedra" }), "reaction")).toContain("Aguante de piedra");
    expect(names(as("mago", { species: "Goliat", speciesOption: "Gigante de piedra" }))).not.toContain("Salto de las nubes");
    expect(byId(as("mago", { feats: ["Duradero"] }), "duradero")?.uses[0].spend).toEqual({ key: "dadosGolpe", n: 1 });
  });

  it("dos armas ligeras dan el ataque de acción adicional; una sola, no", () => {
    const base = sample("guerrero");
    const withItems = (items: Item[]) => ({ ...base, inventory: { ...base.inventory, items } });
    expect(byId(withItems([weapon("d", "Daga", { light: true })]), "arma-ligera")).toBeUndefined();
    expect(byId(withItems([weapon("d", "Dagas", { light: true }, 2)]), "arma-ligera")?.kind).toBe("bonus");
    const nick = byId(withItems([weapon("h", "Hoz", { light: true, mastery: "Mellar" }), weapon("d", "Daga", { light: true })]), "arma-ligera");
    expect(nick?.text).toContain("Mellar");
    const dual = withItems([weapon("d", "Daga", { light: true }), weapon("e", "Espada larga", { dice: "1d8", martial: true })]);
    expect(byId(dual, "arma-ligera")).toBeUndefined();
    expect(byId({ ...dual, feats: ["Combatiente con dos armas"] }, "arma-ligera")).toBeDefined();
  });

  it("las pociones se beben con acción adicional y gastan una unidad", () => {
    const c = sample("guerrero");
    const potion: Item = { id: "p", name: "Poción de curación", icon: "potion", category: "consumibles", control: "counter", quantity: 2, text: "Recuperas 2d4 + 2 HP." };
    const a = byId({ ...c, inventory: { ...c.inventory, items: [potion] } }, "objeto:p");
    expect(a?.kind).toBe("bonus");
    expect(a?.uses[0]).toMatchObject({ turn: "bonus", item: "p" });
  });
});
