import { useEffect, useRef, useState } from "react";
import { onBackButton } from "./lib/native";
import { Nav, type Tab } from "./components/Nav";
import { Parchment } from "./components/Parchment";
import { CLASSES } from "./data/classes";
import { StoreProvider, useStore } from "./state/store";
import { SheetScreen } from "./screens/SheetScreen";
import { ActionsScreen } from "./screens/actions/ActionsScreen";
import { ItemsScreen } from "./screens/ItemsScreen";
import { RulesScreen } from "./screens/RulesScreen";
import { DiceScreen } from "./screens/DiceScreen";
import { CharactersSheet } from "./screens/character/CharactersSheet";
import { CharacterEditor } from "./screens/character/CharacterEditor";
import { importCharacters, newCharacter } from "./lib/character";
import { useAccent } from "./lib/useAccent";
import type { Character, ClassId } from "./types/character";

/** Personaje en edición: uno nuevo (aún no guardado) o una copia de uno existente. */
type Editing = { character: Character; isNew: boolean };

/** Sin personajes (la primera vez) se crea uno propio; con alguno, la app. */
function Shell() {
  const { characters } = useStore();
  return characters.length ? <Main /> : <FirstCharacter />;
}

/** Primera vez: el editor de un personaje nuevo, sin «Cancelar», y la opción de importar uno ya guardado. */
function FirstCharacter() {
  const { add } = useStore();
  const [initial] = useState(() => newCharacter());
  const [cls, setCls] = useState<ClassId>(initial.classId);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try { add(importCharacters(await f.text(), [])); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo importar"); }
    if (file.current) file.current.value = "";
  };
  return (
    <div className="app editing">
      <StorageWarning />
      <Parchment key="primer-personaje" flourish={CLASSES[cls].flourish}>
        <CharacterEditor
          initial={initial}
          isNew
          canDelete={false}
          onClassChange={setCls}
          onSave={(c) => add([c])}
          onDelete={() => {}}
          headerAction={<>
            <button className="text-btn" onClick={() => file.current?.click()}>Importar</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          </>}
          intro={<>
            <p className="hint">Crea tu personaje para empezar, o importa uno que hayas exportado antes.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
          </>}
        />
      </Parchment>
    </div>
  );
}

function Main() {
  const [tab, setTab] = useState<Tab>("hoja");
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [editClass, setEditClass] = useState<ClassId | null>(null);
  const { active, characters, add, replace, remove, setActive } = useStore();

  // Botón «atrás» de Android: cierra el panel abierto (los paneles se cierran con Escape), sale del editor
  // o vuelve a la hoja. En la hoja, la app se minimiza.
  const back = useRef<() => boolean>(() => false);
  back.current = () => {
    if (document.querySelector(".sheet-overlay")) { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return true; }
    if (editing) { close(); return true; }
    if (tab !== "hoja") { setTab("hoja"); return true; }
    return false;
  };
  useEffect(() => onBackButton(() => back.current()), []);
  // El editor pone el acento del personaje que se edita (se ve el cambio en vivo).
  useAccent(editing ? null : active.accent);

  const startEdit = (e: Editing) => { setPicker(false); setEditClass(e.character.classId); setEditing(e); };
  const close = () => { setEditing(null); setEditClass(null); };

  if (editing) {
    return (
      <div className="app editing">
        <Parchment key={`edit-${editing.character.id}`} flourish={CLASSES[editClass ?? editing.character.classId].flourish}>
          <CharacterEditor
            initial={editing.character}
            isNew={editing.isNew}
            canDelete={characters.length > 1}
            onClassChange={setEditClass}
            onCancel={close}
            onSave={(c) => { if (editing.isNew) add([c]); else { replace(c); setActive(c.id); } setTab("hoja"); close(); }}
            onDelete={() => { remove(editing.character.id); close(); }}
          />
        </Parchment>
      </div>
    );
  }

  return (
    <div className="app">
      <StorageWarning />
      <Parchment key={tab} flourish={CLASSES[active.classId].flourish}>
        {tab === "hoja" && <SheetScreen onCharacters={() => setPicker(true)} />}
        {tab === "acciones" && <ActionsScreen />}
        {tab === "objetos" && <ItemsScreen />}
        {tab === "reglas" && <RulesScreen />}
        {tab === "dados" && <DiceScreen />}
      </Parchment>
      <Nav tab={tab} onChange={setTab} />
      {picker && (
        <CharactersSheet
          onClose={() => setPicker(false)}
          onNew={() => startEdit({ character: newCharacter(), isNew: true })}
          onEdit={(id) => startEdit({ character: characters.find((c) => c.id === id)!, isNew: false })}
        />
      )}
    </div>
  );
}
/** Aviso si lo guardado no se pudo leer entero o si no se pudo guardar (sin espacio o sin acceso). */
function StorageWarning() {
  const { storageIssue: { unreadable, saveFailed }, dismissStorageIssue } = useStore();
  if (!unreadable && !saveFailed) return null;
  return (
    <div className="storage-warning" role="alert">
      {saveFailed
        ? <span>No se pudieron guardar los cambios en este dispositivo. Exporta tus personajes para no perderlos.</span>
        : <span>Parte de lo guardado no se pudo leer y se dejó fuera. Quedó una copia intacta en este dispositivo.</span>}
      {!saveFailed && <button className="text-btn" onClick={dismissStorageIssue}>Entendido</button>}
    </div>
  );
}

export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
