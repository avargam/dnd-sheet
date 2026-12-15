import { useRef, useState } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { subtitleOf } from "../../data/classes";
import { exportCharacters, importCharacters } from "../../lib/character";
import { useStore } from "../../state/store";
import type { Character } from "../../types/character";

/** Descarga un texto como archivo (exportar personajes). */
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
export const fileName = (c: Character | null) =>
  `${c ? c.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w-]+/g, "-").toLowerCase() : "personajes"}.json`;

/**
 * Lista de personajes: cambiar el activo, crear uno nuevo, editar, importar y exportar.
 * Se abre tocando el nombre en la hoja.
 */
export function CharactersSheet({ onClose, onEdit, onNew }: { onClose: () => void; onEdit: (id: string) => void; onNew: () => void }) {
  const { characters, active, setActive, add } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const imported = importCharacters(await f.text(), characters.map((c) => c.id));
      add(imported);
      setMsg({ ok: true, text: imported.length === 1 ? `Importado: ${imported[0].name}` : `Importados ${imported.length} personajes` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "No se pudo importar" });
    }
    if (file.current) file.current.value = "";
  };

  return (
    <BottomSheet title="Personajes" onClose={onClose}>
      <button className="btn primary" onClick={onNew}>Nuevo personaje</button>
      <div className="char-io">
        <button className="btn" onClick={() => file.current?.click()}>Importar</button>
        <button className="btn" onClick={() => download(fileName(null), exportCharacters(characters))}>Exportar todos</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </div>
      {msg && <p className={msg.ok ? "hint" : "form-error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <div className="char-list" role="list">
        {characters.map((c) => (
          <div key={c.id} role="listitem" className={`tile char-row ${c.id === active.id ? "on" : ""}`}>
            <button className="char-pick" aria-current={c.id === active.id ? "true" : undefined} onClick={() => { setActive(c.id); onClose(); }}>
              <span className="char-lvl" aria-label={`nivel ${c.level}`}>{c.level}</span>
              <span className="char-names">
                <b>{c.name}</b>
                <span>{subtitleOf(c)}</span>
              </span>
            </button>
            <button className="text-btn" onClick={() => onEdit(c.id)} aria-label={`Editar a ${c.name}`}>Editar</button>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}
