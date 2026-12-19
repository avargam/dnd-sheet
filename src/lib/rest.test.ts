import { describe, expect, it } from "vitest";
import { longRest, restPreview, shortRest, spendHitDie } from "./rest";
import { migrateCharacter } from "../state/migrate";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import type { Character, ClassId } from "../types/character";

const get = (id: ClassId): Character => migrateCharacter(SAMPLE_CHARACTERS.find((c) => c.id === id)!);
const withRes = (c: Character, res: Record<string, number>): Character => ({
  ...c,
  resources: Object.fromEntries(Object.entries(c.resources).map(([k, r]) => [k, { ...r, current: res[k] ?? r.current }])),
});

describe("descansos", () => {
  it("corto: el brujo recupera la magia de pacto y el mago no recupera espacios", () => {
    expect(shortRest(withRes(get("brujo"), { pacto: 0 })).resources.pacto.current).toBe(2);
    expect(shortRest(withRes(get("mago"), { slot1: 0 })).resources.slot1.current).toBe(0);
  });

  it("corto: furia y canalizar recuperan solo un uso; el bardo de nivel 5 recupera toda la inspiración", () => {
    expect(shortRest(withRes(get("barbaro"), { furia: 0 })).resources.furia.current).toBe(1);
    expect(shortRest(withRes(get("clerigo"), { canalizar: 0 })).resources.canalizar.current).toBe(1);
    expect(shortRest(withRes(get("bardo"), { inspiracion: 0 })).resources.inspiracion.current).toBe(4);
  });

  it("usos de rasgos: el corto devuelve un dado psiónico y llena Impulso de adrenalina; Arma de aliento espera al largo", () => {
    const psi = migrateCharacter({ ...SAMPLE_CHARACTERS.find((c) => c.id === "guerrero")!, subclass: "Guerrero Psiónico" });
    expect(shortRest(withRes(psi, { "uso:psionica": 0 })).resources["uso:psionica"].current).toBe(1);
    const orco = migrateCharacter({ ...SAMPLE_CHARACTERS.find((c) => c.id === "mago")!, species: "Orco" });
    expect(shortRest(withRes(orco, { "uso:adrenalina": 0 })).resources["uso:adrenalina"].current).toBe(3);
    const draco = withRes(migrateCharacter({ ...SAMPLE_CHARACTERS.find((c) => c.id === "mago")!, species: "Dracónido" }), { "uso:aliento": 0 });
    expect(shortRest(draco).resources["uso:aliento"].current).toBe(0);
    expect(longRest(draco).resources["uso:aliento"].current).toBe(3);
  });

  it("largo: todo al máximo, HP llenos, sin HP temporales ni salvaciones contra muerte", () => {
    const c = withRes({ ...get("mago"), hp: { current: 0, max: 31, temp: 5 }, deathSaves: { successes: 1, failures: 2 }, turn: { action: true, bonus: true, reaction: true } }, { slot1: 0, dadosGolpe: 1 });
    const r = longRest(c);
    expect(r.hp).toEqual({ current: 31, max: 31, temp: 0 });
    expect(r.resources.slot1.current).toBe(4);
    expect(r.resources.dadosGolpe.current).toBe(5);
    expect(r.deathSaves).toEqual({ successes: 0, failures: 0 });
    expect(r.turn).toEqual({ action: false, bonus: false, reaction: false });
  });

  it("gastar dados de golpe no baja de 0", () => {
    let c = withRes(get("mago"), { dadosGolpe: 1 });
    c = spendHitDie(c);
    expect(c.resources.dadosGolpe.current).toBe(0);
    expect(spendHitDie(c)).toBe(c);
  });

  it("la vista previa lista solo lo que cambia", () => {
    const prev = restPreview(withRes(get("barbaro"), { furia: 1 }), "short");
    expect(prev).toEqual([{ key: "furia", label: "Furia", from: 1, to: 2, max: 3 }]);
    expect(restPreview(get("barbaro"), "long").map((x) => x.key)).toEqual(["hp"]);
  });

  it("largo: la varita del mago recupera las cargas que se anotaron de la tirada (sin pasar del máximo)", () => {
    const c = get("mago");
    const wand = c.inventory.items.find((x) => x.id === "varita-proyectiles")!;
    const spent = { ...c, inventory: { ...c.inventory, items: c.inventory.items.map((x) => (x === wand ? { ...x, charges: { ...x.charges!, current: 1 } } : x)) } };
    const after = (rolled?: Record<string, number>) => longRest(spent, rolled).inventory.items.find((x) => x.id === wand.id)!.charges!.current;
    expect(after({ [wand.id]: 4 })).toBe(5);
    expect(after({ [wand.id]: 99 })).toBe(7);
    expect(restPreview(spent, "long").some((ch) => ch.key.startsWith("item:"))).toBe(false); // la de tirada se anota aparte
  });
});

describe("Ingenioso (humano)", () => {
  it("el descanso largo da Inspiración heroica al humano; el corto no, ni a otras especies", () => {
    const humano = { ...get("mago"), heroicInspiration: false };
    expect(humano.species).toBe("Humano");
    expect(longRest(humano).heroicInspiration).toBe(true);
    expect(shortRest(humano).heroicInspiration).toBe(false);
    const orco = { ...get("barbaro"), heroicInspiration: false };
    expect(orco.species).not.toBe("Humano");
    expect(longRest(orco).heroicInspiration).toBe(false);
    // La que ya tenía no se pierde.
    expect(longRest({ ...orco, heroicInspiration: true }).heroicInspiration).toBe(true);
  });
});
