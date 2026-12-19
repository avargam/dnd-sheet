import { describe, expect, it } from "vitest";
import { migrateCharacter } from "./migrate";
import { BACKUP_KEY, KEY, ACTIVE_KEY, loadActive, loadCharacters, saveCharacters, type KeyValue } from "./persist";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { newCharacter } from "../lib/character";
import { addStartingGear } from "../lib/startingEquipment";

const memory = (init: Record<string, string> = {}): KeyValue & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

describe("localStorage", () => {
  it("sin nada guardado: personajes de ejemplo", () => {
    const { characters, unreadable } = loadCharacters(memory());
    expect(characters.map((c) => c.id)).toEqual(SAMPLE_CHARACTERS.map((c) => c.id));
    expect(unreadable).toBe(0);
  });

  it("guardar y volver a leer deja el mismo personaje (con su equipo inicial)", () => {
    const fresh = { ...newCharacter("picaro"), name: "Sombra", background: "Criminal" };
    // Como lo guarda el editor: con la AC ya calculada con la armadura del equipo inicial.
    const c = migrateCharacter({ ...fresh, inventory: addStartingGear(fresh.inventory, "picaro", "Criminal", { classOption: 0, background: "items" }) });
    const store = memory();
    expect(saveCharacters(store, [c])).toBe(true);
    const { characters } = loadCharacters(store);
    expect(characters).toEqual([JSON.parse(JSON.stringify(c))]);
    expect(store.data[BACKUP_KEY]).toBeUndefined();
  });

  it("un personaje dañado se descarta sin perder a los demás, y lo guardado queda respaldado", () => {
    const good = SAMPLE_CHARACTERS[0];
    const raw = JSON.stringify([good, { id: "roto" }]);
    const store = memory({ [KEY]: raw });
    const { characters, unreadable } = loadCharacters(store);
    expect(characters.map((c) => c.id)).toEqual([good.id]);
    expect(unreadable).toBe(1);
    expect(store.data[BACKUP_KEY]).toBe(raw);
  });

  it("JSON ilegible: ejemplos, pero se respalda lo guardado antes de sobrescribirlo", () => {
    const store = memory({ [KEY]: "{no es json" });
    const { characters, unreadable } = loadCharacters(store);
    expect(characters.length).toBe(SAMPLE_CHARACTERS.length);
    expect(unreadable).toBe(1);
    expect(store.data[BACKUP_KEY]).toBe("{no es json");
  });

  it("sin espacio: saveCharacters avisa con false", () => {
    const full: KeyValue = { getItem: () => null, setItem: () => { throw new DOMException("lleno", "QuotaExceededError"); } };
    expect(saveCharacters(full, SAMPLE_CHARACTERS)).toBe(false);
    expect(loadCharacters(undefined).characters.length).toBe(SAMPLE_CHARACTERS.length);
  });

  it("el personaje activo guardado solo vale si existe", () => {
    const cs = SAMPLE_CHARACTERS;
    expect(loadActive(memory({ [ACTIVE_KEY]: cs[2].id }), cs)).toBe(cs[2].id);
    expect(loadActive(memory({ [ACTIVE_KEY]: "borrado" }), cs)).toBe(cs[0].id);
  });
});
