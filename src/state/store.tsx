import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Character } from "../types/character";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "./migrate";

const KEY = "dnd-sheet:v1";
const ACTIVE_KEY = "dnd-sheet:active";

interface Store {
  characters: Character[];
  activeId: string;
  active: Character;
  setActive: (id: string) => void;
  /** Cambia el personaje activo. */
  update: (patch: (c: Character) => Character) => void;
  /** Agrega personajes (nuevos o importados) y deja activo el primero. */
  add: (cs: Character[]) => void;
  /** Reemplaza un personaje por su versión editada. */
  replace: (c: Character) => void;
  /** Borra un personaje. Siempre queda al menos uno. */
  remove: (id: string) => void;
}
const Ctx = createContext<Store | null>(null);

const load = <T,>(key: string, fallback: T, parse: (raw: string) => T): T => {
  try { const raw = localStorage.getItem(key); if (raw) return parse(raw); } catch { /* sin storage o dato dañado */ }
  return fallback;
};

/** Estado con persistencia en localStorage. Sustituir por lo que haga falta (IndexedDB, backend…). */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [characters, setCharacters] = useState<Character[]>(() =>
    load(KEY, SAMPLE_CHARACTERS.map(migrateCharacter), (raw) => (JSON.parse(raw) as Character[]).map(migrateCharacter)),
  );
  const [activeId, setActiveId] = useState(() => load(ACTIVE_KEY, characters[0].id, (raw) => raw));
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(characters)); } catch { /* ignorar */ } }, [characters]);
  useEffect(() => { try { localStorage.setItem(ACTIVE_KEY, activeId); } catch { /* ignorar */ } }, [activeId]);

  const active = characters.find((c) => c.id === activeId) ?? characters[0];
  const update = (patch: (c: Character) => Character) => setCharacters((cs) => cs.map((c) => (c.id === active.id ? patch(c) : c)));
  const add = (added: Character[]) => {
    if (!added.length) return;
    setCharacters((cs) => [...cs, ...added]);
    setActiveId(added[0].id);
  };
  const replace = (next: Character) => setCharacters((cs) => cs.map((c) => (c.id === next.id ? next : c)));
  const remove = (id: string) => {
    if (characters.length <= 1) return;
    const rest = characters.filter((c) => c.id !== id);
    setCharacters(rest);
    if (id === active.id) setActiveId(rest[0].id);
  };
  return <Ctx.Provider value={{ characters, activeId, active, setActive: setActiveId, update, add, replace, remove }}>{children}</Ctx.Provider>;
}
export const useStore = () => { const v = useContext(Ctx); if (!v) throw new Error("StoreProvider falta"); return v; };
