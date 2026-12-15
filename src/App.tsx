import { useState } from "react";
import { Nav, type Tab } from "./components/Nav";
import { Parchment } from "./components/Parchment";
import { CLASSES } from "./data/classes";
import { StoreProvider, useStore } from "./state/store";
import { SheetScreen } from "./screens/SheetScreen";
import { SpellsScreen } from "./screens/spells/SpellsScreen";
import { FocusScreen } from "./screens/spells/FocusScreen";
import { ItemsScreen } from "./screens/ItemsScreen";
import { RulesScreen } from "./screens/RulesScreen";
import { DiceScreen } from "./screens/DiceScreen";

function Shell() {
  const [tab, setTab] = useState<Tab>("hoja");
  const { active, characters, setActive } = useStore();
  return (
    <div className="app">
      <Parchment key={tab} flourish={CLASSES[active.classId].flourish}>
        {tab === "hoja" && <SheetScreen />}
        {tab === "conjuros" && (active.classId === "monje" ? <FocusScreen /> : <SpellsScreen />)}
        {tab === "objetos" && <ItemsScreen />}
        {tab === "reglas" && <RulesScreen />}
        {tab === "dados" && <DiceScreen />}
      </Parchment>
      {/* Selector provisional para ver los 12 personajes de ejemplo (quitar al tener datos reales). */}
      <select value={active.id} onChange={(e) => setActive(e.target.value)} aria-label="Personaje de ejemplo" style={{ position: "absolute", right: 4, top: 4, zIndex: 3, fontSize: 11, opacity: 0.6 }}>
        {characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <Nav tab={tab} onChange={setTab} focus={active.classId === "monje"} />
    </div>
  );
}
export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
