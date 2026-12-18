import { describe, expect, it } from "vitest";
import { changeHp, effectiveAc } from "./hp";
import { longRest, shortRest } from "./rest";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";

const mago = SAMPLE_CHARACTERS.find((c) => c.id === "mago")!; // 28 / 31

describe("HP", () => {
  it("se limitan entre 0 y el máximo", () => {
    expect(changeHp(mago, -100).hp.current).toBe(0);
    expect(changeHp(mago, 100).hp.current).toBe(31);
  });
  it("con 0 HP conserva las salvaciones contra muerte y al curarse se reinician", () => {
    const down = { ...changeHp(mago, -100), deathSaves: { successes: 2, failures: 1 } };
    expect(changeHp(down, -1).deathSaves).toEqual({ successes: 2, failures: 1 });
    expect(changeHp(down, 1)).toMatchObject({ hp: { current: 1 }, deathSaves: { successes: 0, failures: 0 } });
  });
});

describe("concentración", () => {
  it("se pierde al caer a 0 HP y con el descanso largo, no con daño que deja en pie", () => {
    const c = { ...mago, concentration: "x" };
    expect(changeHp(c, -1).concentration).toBe("x");
    expect(changeHp(c, -1000).concentration).toBeUndefined();
    expect(longRest(c).concentration).toBeUndefined();
    expect(shortRest(c).concentration).toBe("x");
  });
});

describe("HP temporales y AC temporal", () => {
  it("con el + pasado el máximo se suman como temporales; sin la opción, no", () => {
    const full = changeHp(mago, 100);
    expect(changeHp(full, 1).hp.temp).toBe(0);
    const t = changeHp(changeHp(full, 3, { overflowToTemp: true }), 2, { overflowToTemp: true });
    expect(t.hp).toMatchObject({ current: 31, temp: 5 });
    // Desde 28/31, +5 cura 3 y deja 2 temporales.
    expect(changeHp(mago, 5, { overflowToTemp: true }).hp).toMatchObject({ current: 31, temp: 2 });
  });

  it("el daño gasta primero los temporales", () => {
    const t = { ...mago, hp: { current: 28, max: 31, temp: 4 } };
    expect(changeHp(t, -1).hp).toMatchObject({ current: 28, temp: 3 });
    expect(changeHp(t, -6).hp).toMatchObject({ current: 26, temp: 0 });
    // Curar no los toca.
    expect(changeHp(t, 2).hp).toMatchObject({ current: 30, temp: 4 });
  });

  it("el modificador de AC se suma a la base y el descanso largo lo quita", () => {
    const c = { ...mago, acBonus: 5 };
    expect(effectiveAc(c)).toBe(mago.armorClass + 5);
    expect(longRest(c).acBonus).toBeUndefined();
    expect(shortRest(c).acBonus).toBe(5);
  });
});
