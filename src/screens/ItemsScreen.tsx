import { useState } from "react";
import { Stepper, Switch } from "../components/ui/Controls";
import { Glyph } from "../components/ui/Glyph";
import { Gems, Label, Tile } from "../components/ui/Primitives";
import { MAX_ATTUNED, attunedCount, carryingCapacity, patchItem, totalWeight } from "../lib/items";
import { useStore } from "../state/store";
import { untrainedNote } from "../lib/attacks";
import type { Coins, Item, ItemCategory } from "../types/items";
import { ItemDetail, ItemDetailBody } from "./ItemDetail";
import { ItemForm } from "./ItemForm";
import { ItemCompendium } from "./compendium/ItemCompendium";
import { BottomSheet } from "../components/ui/BottomSheet";
import { useMediaQuery, WIDE } from "../lib/useMediaQuery";
import { CoinsForm } from "./CoinsForm";
import { StartingGearSheet } from "./StartingGear";

const COINS: { key: keyof Coins; name: string }[] = [
  { key: "po", name: "Piezas de oro" },
  { key: "pp", name: "Piezas de plata" },
  { key: "pc", name: "Piezas de cobre" },
];
const FILTERS: { id: ItemCategory | "todo"; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "equipo", label: "Equipo" },
  { id: "consumibles", label: "Consumibles" },
  { id: "tesoro", label: "Tesoro" },
];

/**
 * Objetos — lista (opción A aprobada). Ref: docs/design-refs/screens/ObjetosListaV2.dc.html
 * Monedas arriba; filas de una línea con el control según el tipo; tocar el nombre abre el detalle.
 * En tablet vertical las monedas van en una fila y el detalle del objeto elegido queda fijo a la derecha de la lista.
 */
export function ItemsScreen() {
  const { active: c, update } = useStore();
  const [filter, setFilter] = useState<ItemCategory | "todo">("todo");
  const [open, setOpen] = useState<string | null>(null);
  // Formulario de objeto: nuevo («new») o el objeto a editar.
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [sheet, setSheet] = useState<"coins" | "start" | null>(null);
  const wide = useMediaQuery(WIDE);
  const inv = c.inventory;
  const patch = (id: string, f: (it: Item) => Item) => update((x) => ({ ...x, inventory: patchItem(x.inventory, id, f) }));
  const setCoin = (k: keyof Coins, d: number) =>
    update((x) => ({ ...x, inventory: { ...x.inventory, coins: { ...x.inventory.coins, [k]: Math.max(0, x.inventory.coins[k] + d) } } }));

  const items = inv.items.filter((it) => filter === "todo" || it.category === filter);
  const weight = totalWeight(inv);
  const capacity = carryingCapacity(c);

  return (
    <div className="screen">
      <header className="screen-header">
        <h1>Objetos</h1>
        <span className="row" style={{ gap: 6 }}>
          <button className="btn" onClick={() => setBrowsing(true)}>Compendio</button>
          <button className="btn primary" onClick={() => setEditing("new")} aria-label="Nuevo objeto propio">+ Nuevo</button>
        </span>
      </header>

      <Tile>
        <div className="row between"><Label>Monedas</Label><button className="text-btn" onClick={() => setSheet("coins")}>Recibir o pagar</button></div>
        <div className="coins">
        {COINS.map(({ key, name }) => (
          <div key={key} className="row between coin-row">
            <span className="row"><span className={`coin ${key}`} aria-hidden>{key}</span><span style={{ fontWeight: 700, fontSize: 14 }}>{name}</span></span>
            <Stepper value={inv.coins[key]} label={name} onStep={(d) => setCoin(key, d)} />
          </div>
        ))}
        </div>
      </Tile>

      <div className="row between" style={{ fontSize: 12, padding: "0 2px" }}>
        <span>Carga <b style={{ color: weight > capacity ? "#8A2A1A" : undefined }}>{weight}</b> / {capacity} lb</span>
        <span className="row" style={{ gap: 4 }}>Sintonía <b>{attunedCount(inv)} / {MAX_ATTUNED}</b></span>
      </div>

      <div className="chips-scroll" role="group" aria-label="Filtrar objetos">
        {FILTERS.map((f) => (
          <button key={f.id} className="chip-filter" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
        ))}
      </div>

      {items.length === 0 && (
        <p className="hint" style={{ textAlign: "center" }}>
          {inv.items.length ? "No hay objetos en esta categoría." : "Aún no tienes objetos. Agrega el equipo inicial de tu clase y trasfondo, búscalos en el compendio o crea uno propio."}
        </p>
      )}
      {inv.items.length === 0 && <button className="btn" style={{ alignSelf: "center" }} onClick={() => setSheet("start")}>Equipo inicial</button>}
      {wide ? (
        <WideItems items={items} openId={open} onPick={setOpen} patch={patch} onEdit={setEditing} />
      ) : (
        items.map((it) => <ItemRow key={it.id} it={it} onOpen={() => setOpen(it.id)} patch={patch} />)
      )}

      {open && !wide && <ItemDetail id={open} onClose={() => setOpen(null)} onEdit={(it) => { setOpen(null); setEditing(it); }} />}
      {editing && <ItemForm initial={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      {sheet === "coins" && <CoinsForm onClose={() => setSheet(null)} />}
      {sheet === "start" && <StartingGearSheet onClose={() => setSheet(null)} />}
      {browsing && <BottomSheet title="Compendio de objetos" onClose={() => setBrowsing(false)} wide><ItemCompendium /></BottomSheet>}
    </div>
  );
}

type Patch = (id: string, f: (it: Item) => Item) => void;

/** Fila de una línea: icono, nombre (abre el detalle) y el control según el tipo de objeto. */
function ItemRow({ it, onOpen, patch, current }: { it: Item; onOpen: () => void; patch: Patch; current?: boolean }) {
  const { active: c } = useStore();
  // Aviso al equipar un arma o armadura sin competencia (el detalle explica qué implica).
  const untrained = it.equipped && untrainedNote(c, it);
  return (
    <Tile className={`item-row ${current ? "picked-tile" : ""}`}>
      <Glyph name={it.icon} active={it.equipped} />
      <button className="item-name" onClick={onOpen} aria-current={current ? "true" : undefined} aria-label={`${it.name}: ver detalle`}>
        <span>{it.name}</span>
        {it.control !== "counter" && (it.quantity ?? 1) > 1 && <span className="item-count digits">×{it.quantity}</span>}
        {untrained && <span className="untrained-tag" title={untrained}>Sin competencia</span>}
        {it.attunement && <span className={`attune-gem ${it.attuned ? "on" : ""}`} title={it.attuned ? "Sintonizado" : "Requiere sintonía"} />}
      </button>
      {it.control === "toggle" && <Switch on={!!it.equipped} label={`Equipar ${it.name}`} onChange={(on) => patch(it.id, (x) => ({ ...x, equipped: on }))} />}
      {it.control === "counter" && <Stepper value={it.quantity ?? 0} label={it.name} onStep={(d) => patch(it.id, (x) => ({ ...x, quantity: Math.max(0, (x.quantity ?? 0) + d) }))} />}
      {it.control === "charges" && it.charges && <span aria-label={`${it.charges.current} de ${it.charges.max} cargas`}><Gems current={it.charges.current} max={it.charges.max} small /></span>}
    </Tile>
  );
}

/** Tablet: lista a la izquierda y el detalle del objeto elegido (o el primero de la lista) a la derecha. */
function WideItems({ items, openId, onPick, patch, onEdit }: { items: Item[]; openId: string | null; onPick: (id: string) => void; patch: Patch; onEdit: (it: Item) => void }) {
  const shown = items.find((it) => it.id === openId) ?? items[0];
  if (!shown) return null;
  return (
    <div className="split list-first">
      <div className="split-list">
        {items.map((it) => <ItemRow key={it.id} it={it} onOpen={() => onPick(it.id)} patch={patch} current={it.id === shown.id} />)}
      </div>
      <Tile className="split-pane" aria-live="polite">
        <header className="screen-header pane-header">
          <Glyph name={shown.icon} active />
          <h2>{shown.name}</h2>
        </header>
        <ItemDetailBody id={shown.id} onEdit={onEdit} />
      </Tile>
    </div>
  );
}
