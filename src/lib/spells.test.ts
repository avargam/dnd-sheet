import { describe, expect, it } from "vitest";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { SPELLS, SPELLS_BY_ID, SPELL_CLASSES } from "../data/spells";
import { migrateCharacter } from "../state/migrate";
import { alwaysPrepared, castOptions, castSpell, damageText, effectEn, healText, isPrepared, preparableSpells, preparedCount, preparedMax, rollText, toggleAlways, togglePrepared } from "./spells";
import { spellSaveDC } from "./calc";
import { SUBCLASSES } from "../data/origins";
import { LAND_SPELLS, SUBCLASS_SPELLS } from "../data/subclassSpells";

const char = (id: string) => migrateCharacter(structuredClone(SAMPLE_CHARACTERS.find((c) => c.id === id)!));
const spell = (id: string) => SPELLS_BY_ID[id];

describe("conjuros", () => {
  it("ids únicos y los de los ejemplos existen; los preparados están entre los conocidos", () => {
    expect(new Set(SPELLS.map((s) => s.id)).size).toBe(SPELLS.length);
    for (const c of SAMPLE_CHARACTERS) {
      for (const id of c.spells.known) expect(SPELLS_BY_ID[id], `${c.id}: ${id}`).toBeDefined();
      for (const id of c.spells.prepared) expect(c.spells.known, `${c.id}: ${id}`).toContain(id);
    }
  });

  it("el catálogo completo (SRD 5.2) tiene lista de clase y dados que se pueden calcular", () => {
    expect(SPELLS.length).toBeGreaterThanOrEqual(339);
    const mago = char("mago");
    for (const s of SPELLS) {
      expect(SPELL_CLASSES[s.id]?.length, s.id).toBeGreaterThan(0);
      for (let slot = Math.max(1, s.level); slot <= 9; slot++) {
        expect(() => damageText(mago, s, slot), s.id).not.toThrow();
        expect(() => healText(mago, s, slot), s.id).not.toThrow();
      }
    }
    expect(damageText(mago, spell("cono-de-frio"), 6)).toBe("9d8 frío");
    expect(damageText(mago, spell("desintegrar"), 6)).toBe("10d6+40 fuerza");
  });

  it("escala el daño con el slot", () => {
    const mago = char("mago");
    expect(damageText(mago, spell("bola-fuego"), 3)).toBe("8d6 fuego");
    expect(damageText(mago, spell("bola-fuego"), 4)).toBe("9d6 fuego");
    expect(damageText(mago, spell("proyectil-magico"), 1)).toBe("3 × 1d4+1 fuerza");
    expect(damageText(mago, spell("proyectil-magico"), 3)).toBe("5 × 1d4+1 fuerza");
  });

  it("dos daños, HP temporales y bono fijo por nivel de slot", () => {
    const mago = char("mago");
    expect(damageText(mago, spell("tormenta-de-hielo"), 5)).toBe("3d10 contundente + 4d6 frío");
    expect(damageText(mago, spell("columna-flamigera"), 6)).toBe("6d6 fuego + 6d6 radiante");
    expect(damageText(mago, spell("cuchillo-de-hielo"), 2)).toBe("1d10 perforante + 3d6 frío");
    expect(healText(mago, spell("falsa-vida"), 1)).toBe("2d4+4 HP temporales");
    expect(healText(mago, spell("falsa-vida"), 3)).toBe("2d4+14 HP temporales");
    // Escudo de fuego no es un ataque de conjuro: no muestra bono de ataque.
    expect(rollText(mago, spell("escudo-de-fuego"))).toBeUndefined();
  });

  it("los trucos escalan con el nivel del personaje", () => {
    const mago = char("mago");
    expect(damageText({ ...mago, level: 4 }, spell("rayo-fuego"), 0)).toBe("1d10 fuego");
    expect(damageText(mago, spell("rayo-fuego"), 0)).toBe("2d10 fuego");
    expect(damageText({ ...char("brujo"), level: 11 }, spell("descarga-sobrenatural"), 0)).toBe("3 × 1d10 fuerza");
  });

  it("curación suma el modificador de lanzamiento", () => {
    const clerigo = char("clerigo");
    expect(healText(clerigo, spell("curar-heridas"), 1)).toMatch(/^2d8\+\d+ HP$/);
  });

  it("muestra la DC o el ataque según el conjuro", () => {
    const mago = char("mago");
    expect(rollText(mago, spell("bola-fuego"))).toBe(`DEX DC ${spellSaveDC(mago, "INT")}`);
    expect(rollText(mago, spell("rayo-fuego"))).toMatch(/^ATK \+\d+$/);
    expect(rollText(mago, spell("escudo"))).toBeUndefined();
  });

  it("opciones de lanzamiento: slots de nivel igual o superior; el brujo usa la magia de pacto", () => {
    expect(castOptions(char("mago"), spell("paso-brumoso")).map((o) => o.level)).toEqual([2, 3]);
    expect(castOptions(char("mago"), spell("rayo-fuego"))).toEqual([]);
    expect(castOptions(char("brujo"), spell("maleficio")).map((o) => o.key)).toEqual(["pacto"]);
  });

  it("lanzar gasta el slot, marca el turno y fija la concentración", () => {
    const mago = char("mago");
    const before = mago.resources.slot3.current;
    const after = castSpell(mago, spell("bola-fuego"), "slot3");
    expect(after.resources.slot3.current).toBe(before - 1);
    expect(after.turn.action).toBe(true);
    const web = castSpell(mago, spell("telarana"), "slot2");
    expect(web.concentration).toBe("telarana");
    expect(castSpell(mago, spell("escudo"), "slot1").turn.reaction).toBe(true);
  });

  it("sin slots no se lanza; los trucos no gastan nada", () => {
    const mago = char("mago");
    const empty = { ...mago, resources: { ...mago.resources, slot3: { ...mago.resources.slot3, current: 0 } } };
    expect(castSpell(empty, spell("bola-fuego"), "slot3")).toBe(empty);
    const cantrip = castSpell(mago, spell("rayo-fuego"));
    expect(cantrip.resources).toBe(mago.resources);
    expect(cantrip.turn.action).toBe(true);
  });

  it("la migración descarta conjuros desconocidos y preparados que no se conocen", () => {
    const mago = char("mago");
    const m = migrateCharacter({ ...mago, spells: { known: ["bola-fuego", "inventado"], prepared: ["bola-fuego", "escudo"] }, concentration: "telarana" });
    expect(m.spells).toEqual({ known: ["bola-fuego"], prepared: ["bola-fuego"] });
    expect(m.concentration).toBeUndefined();
  });
});

describe("rituales y preparación", () => {
  it("como ritual no gasta slot ni turno", () => {
    const mago = char("mago");
    const r = castSpell(mago, spell("detectar-magia"), undefined, { ritual: true });
    expect(r.resources).toBe(mago.resources);
    expect(r.turn).toBe(mago.turn);
    expect(r.concentration).toBe("detectar-magia");
    expect(castSpell(mago, spell("bola-fuego"), undefined, { ritual: true })).toBe(mago); // no es ritual: sin slot no se lanza
  });

  it("preparar y quitar", () => {
    const mago = char("mago");
    const a = togglePrepared(mago, "relampago");
    expect(isPrepared(a, spell("relampago"))).toBe(true);
    expect(isPrepared(togglePrepared(a, "relampago"), spell("relampago"))).toBe(false);
    expect(isPrepared(mago, spell("rayo-fuego"))).toBe(true); // trucos siempre
  });
});

describe("preparación 2024", () => {
  it("el tope sale de la tabla de la clase", () => {
    expect(preparedMax(char("mago"))).toBe(9);
    expect(preparedMax({ ...char("mago"), level: 1 })).toBe(4);
    expect(preparedMax(char("paladin"))).toBe(6);
    expect(preparedMax(char("brujo"))).toBe(6);
    expect(preparedMax(char("guerrero"))).toBe(0);
  });

  it("no deja preparar más allá del tope", () => {
    let mago = char("mago");
    expect(preparedCount(mago)).toBe(8);
    mago = togglePrepared(mago, "relampago");
    expect(preparedCount(mago)).toBe(9);
    expect(togglePrepared(mago, "rayo-abrasador")).toBe(mago);
  });

  it("los siempre preparados no cuentan y la clase da los suyos", () => {
    const paladin = char("paladin");
    expect(alwaysPrepared(paladin).map((x) => x.id)).toContain("castigo-divino");
    expect(isPrepared({ ...paladin, spells: { ...paladin.spells, prepared: [] } }, spell("castigo-divino"))).toBe(true);
    const mago = toggleAlways(char("mago"), "caida-de-pluma");
    expect(isPrepared(mago, spell("caida-de-pluma"))).toBe(true);
    expect(preparedCount(mago)).toBe(8);
  });

  it("conjuros de subclase: existen en el catálogo y sus subclases en la lista", () => {
    const subclasses = Object.values(SUBCLASSES).flat();
    for (const [sub, list] of Object.entries(SUBCLASS_SPELLS)) {
      expect(subclasses, sub).toContain(sub);
      for (const id of Object.values(list.levels).flat()) expect(SPELLS_BY_ID[id], `${sub}: ${id}`).toBeDefined();
    }
    for (const list of Object.values(LAND_SPELLS)) for (const id of Object.values(list.levels).flat()) expect(SPELLS_BY_ID[id], id).toBeDefined();
  });

  it("los de la subclase quedan siempre preparados según el nivel, sin contar para el tope", () => {
    const clerigo = char("clerigo"); // Dominio de la Vida, nivel 5
    const ids = alwaysPrepared(clerigo).filter((x) => x.source === "Dominio de la Vida").map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["bendecir", "revivir"]));
    expect(ids).not.toContain("aura-de-vida"); // nivel 7
    expect(isPrepared({ ...clerigo, spells: { ...clerigo.spells, prepared: [] } }, spell("bendecir"))).toBe(true);
    expect(alwaysPrepared({ ...clerigo, level: 2 }).some((x) => x.id === "bendecir")).toBe(false);
    // Otra subclase o una que no es de la clase: nada.
    expect(alwaysPrepared({ ...clerigo, subclass: "Juramento de Devoción" }).some((x) => x.id === "escudo-fe")).toBe(false);
    expect(alwaysPrepared(char("paladin")).map((x) => x.id)).toEqual(expect.arrayContaining(["escudo-fe", "ayuda", "encontrar-montura"]));
  });

  it("Círculo de la Tierra según la tierra elegida, y los de subclase que no están en el SRD", () => {
    const druida = { ...char("druida"), subclass: "Círculo de la Tierra" };
    expect(alwaysPrepared(druida).map((x) => x.id)).toEqual(["hablar-con-los-animales"]);
    const polar = { ...druida, spells: { ...druida.spells, land: "polar" as const } };
    expect(alwaysPrepared(polar).filter((x) => x.source === "Tierra polar").map((x) => x.id))
      .toEqual(["nube-niebla", "inmovilizar-persona", "rayo-de-escarcha", "tormenta-de-aguanieve"]);
    const brujo = { ...char("brujo"), subclass: "Patrón Primigenio", level: 5 };
    expect(alwaysPrepared(brujo).find((x) => x.id === "hambre-de-hadar")?.source).toBe("Patrón Primigenio");
    expect(alwaysPrepared(brujo).some((x) => x.id === "invocar-aberracion")).toBe(false); // nivel 7
  });

  it("el mago prepara de su libro; el resto, de toda su lista", () => {
    const mago = char("mago");
    expect(preparableSpells(mago, 3).every((s) => mago.spells.known.includes(s.id))).toBe(true);
    const clerigo = char("clerigo");
    const list = preparableSpells(clerigo, 3);
    expect(list.length).toBeGreaterThan(30);
    const nuevo = list.find((s) => !clerigo.spells.known.includes(s.id))!;
    const sinUno = togglePrepared(clerigo, clerigo.spells.prepared[0]);
    const listo = togglePrepared(sinUno, nuevo.id);
    expect(listo.spells.known).toContain(nuevo.id);
    expect(isPrepared(listo, nuevo)).toBe(true);
  });
});

describe("conjuros propios", () => {
  it("se conservan al migrar, se buscan por id y se pueden preparar", () => {
    const propio = { id: "propio-chispa", name: "Chispa", level: 1, school: "Evocación", time: "action" as const, range: "60 ft", components: { v: true }, duration: "Instantánea", text: "…" };
    const mago = char("mago");
    const m = migrateCharacter({ ...mago, customSpells: [propio], spells: { ...mago.spells, known: [...mago.spells.known, propio.id] } });
    expect(m.spells.known).toContain(propio.id);
    expect(preparableSpells(m, 3).map((s) => s.id)).toContain(propio.id);
    expect(isPrepared(togglePrepared(m, propio.id), propio)).toBe(true);
    const sin = migrateCharacter({ ...m, customSpells: [] });
    expect(sin.spells.known).not.toContain(propio.id);
  });
});

describe("efecto en inglés", () => {
  it("traduce los tipos de daño y los HP temporales", () => {
    expect(effectEn("2 × 1d10 fuego + 1d6 radiante")).toBe("2 × 1d10 Fire + 1d6 Radiant");
    expect(effectEn("1d4 + 3 HP temporales")).toBe("1d4 + 3 Temporary HP");
  });
});
