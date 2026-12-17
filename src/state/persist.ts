import type { Character } from "../types/character";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "./migrate";

export const KEY = "dnd-sheet:v1";
export const ACTIVE_KEY = "dnd-sheet:active";
/** Copia de lo guardado cuando no se pudo leer entero, para no perderlo al volver a guardar. */
export const BACKUP_KEY = "dnd-sheet:v1:respaldo";

/** Lo que se usa de localStorage (en las pruebas, un objeto en memoria). */
export type KeyValue = Pick<Storage, "getItem" | "setItem">;

export interface Loaded {
  characters: Character[];
  /** Cuántos personajes guardados no se pudieron leer (se guardó una copia en BACKUP_KEY). */
  unreadable: number;
}

const samples = () => SAMPLE_CHARACTERS.map(migrateCharacter);

const backup = (store: KeyValue, raw: string) => {
  try { store.setItem(BACKUP_KEY, raw); } catch { /* sin espacio: no hay más que hacer */ }
};

/**
 * Lee los personajes guardados y los pasa al modelo actual. Un personaje dañado se descarta sin perder
 * a los demás; si hubo alguno, o si no se pudo leer nada, lo guardado se copia en BACKUP_KEY antes de que
 * se sobrescriba. Sin nada guardado (o nada legible) quedan los personajes de ejemplo.
 */
export function loadCharacters(store: KeyValue | undefined): Loaded {
  let raw: string | null = null;
  try { raw = store?.getItem(KEY) ?? null; } catch { /* sin acceso a localStorage */ }
  if (!raw) return { characters: samples(), unreadable: 0 };
  let list: unknown;
  try { list = JSON.parse(raw); } catch { list = null; }
  if (!Array.isArray(list)) {
    backup(store!, raw);
    return { characters: samples(), unreadable: 1 };
  }
  const characters: Character[] = [];
  let unreadable = 0;
  for (const c of list) {
    try { characters.push(migrateCharacter(c as Character)); } catch { unreadable++; }
  }
  if (unreadable) backup(store!, raw);
  return { characters: characters.length ? characters : samples(), unreadable };
}

/** Guarda los personajes. Devuelve false si no se pudo (sin espacio o sin acceso). */
export function saveCharacters(store: KeyValue | undefined, characters: Character[]): boolean {
  try { store!.setItem(KEY, JSON.stringify(characters)); return true; } catch { return false; }
}

export const loadActive = (store: KeyValue | undefined, characters: Character[]) => {
  let id: string | null = null;
  try { id = store?.getItem(ACTIVE_KEY) ?? null; } catch { /* sin acceso */ }
  return id && characters.some((c) => c.id === id) ? id : characters[0].id;
};

export const saveActive = (store: KeyValue | undefined, id: string) => {
  try { store?.setItem(ACTIVE_KEY, id); } catch { /* ignorar: solo es el personaje abierto */ }
};

/** La copia de respaldo, si hay. */
export const readBackup = (): string | null => {
  try { return browserStorage()?.getItem(BACKUP_KEY) ?? null; } catch { return null; }
};

/** localStorage, si existe (en algunos navegadores tocarlo lanza un error). */
export const browserStorage = (): KeyValue | undefined => {
  try { return typeof localStorage === "undefined" ? undefined : localStorage; } catch { return undefined; }
};
