import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Character } from "../types/character";
import { browserStorage, loadActive, loadCharacters, saveActive, saveCharacters } from "./persist";

/** Problemas con lo guardado: personajes que no se pudieron leer y si el último guardado falló. */
export interface StorageIssue { unreadable: number; saveFailed: boolean }

interface Store {
  characters: Character[];
  activeId: string;
  /** El personaje abierto. Sin personajes no existe: App muestra entonces la creación del primero y nada lo lee. */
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
  storageIssue: StorageIssue;
  /** Oculta el aviso de personajes ilegibles (el de guardado vuelve si falla otra vez). */
  dismissStorageIssue: () => void;
}
const Ctx = createContext<Store | null>(null);

/** Estado con persistencia en localStorage (ver persist.ts). Sustituir por lo que haga falta (IndexedDB, backend…). */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(() => loadCharacters(browserStorage()));
  const [characters, setCharacters] = useState<Character[]>(loaded.characters);
  const [activeId, setActiveId] = useState(() => loadActive(browserStorage(), loaded.characters));
  const [issue, setIssue] = useState<StorageIssue>({ unreadable: loaded.unreadable, saveFailed: false });
  useEffect(() => {
    const ok = saveCharacters(browserStorage(), characters);
    setIssue((x) => (x.saveFailed === !ok ? x : { ...x, saveFailed: !ok }));
  }, [characters]);
  useEffect(() => saveActive(browserStorage(), activeId), [activeId]);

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
  return <Ctx.Provider value={{
    characters, activeId, active, setActive: setActiveId, update, add, replace, remove,
    storageIssue: issue, dismissStorageIssue: () => setIssue((x) => ({ ...x, unreadable: 0 })),
  }}>{children}</Ctx.Provider>;
}
export const useStore = () => { const v = useContext(Ctx); if (!v) throw new Error("StoreProvider falta"); return v; };
