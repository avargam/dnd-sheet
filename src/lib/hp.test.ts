import { describe, expect, it } from "vitest";
import { changeHp } from "./hp";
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
