import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Character } from "../types/character";
import { SAMPLE_CHARACTERS } from "../data/sampleCharacters";
import { migrateCharacter } from "./migrate";

const KEY = "dnd-sheet:v1";
interface Store { characters: Character[]; activeId: string; active: Character; setActive: (id: string) => void; update: (patch: (c: Character) => Character) => void }
const Ctx = createContext<Store | null>(null);

/** Estado mínimo con persistencia en localStorage. Sustituir por lo que haga falta (IndexedDB, backend…). */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [characters, setCharacters] = useState<Character[]>(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) return (JSON.parse(raw) as Character[]).map(migrateCharacter); } catch { /* sin storage */ }
    return SAMPLE_CHARACTERS.map(migrateCharacter);
  });
  const [activeId, setActiveId] = useState(characters[0].id);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(characters)); } catch { /* ignorar */ } }, [characters]);
  const active = characters.find((c) => c.id === activeId) ?? characters[0];
  const update = (patch: (c: Character) => Character) => setCharacters((cs) => cs.map((c) => (c.id === active.id ? patch(c) : c)));
  return <Ctx.Provider value={{ characters, activeId, active, setActive: setActiveId, update }}>{children}</Ctx.Provider>;
}
export const useStore = () => { const v = useContext(Ctx); if (!v) throw new Error("StoreProvider falta"); return v; };
