import { useState } from "react";
import { Stepper, Switch } from "../components/ui/Controls";
import { ItemIcon } from "../components/ui/ItemIcon";
import { Gems, Label, Tile } from "../components/ui/Primitives";
import { MAX_ATTUNED, attunedCount, carryingCapacity, patchItem, totalWeight } from "../lib/items";
import { useStore } from "../state/store";
import type { Coins, Item, ItemCategory } from "../types/items";
import { ItemDetail } from "./ItemDetail";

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
 */
export function ItemsScreen() {
  const { active: c, update } = useStore();
  const [filter, setFilter] = useState<ItemCategory | "todo">("todo");
  const [open, setOpen] = useState<string | null>(null);
  const inv = c.inventory;
  const patch = (id: string, f: (it: Item) => Item) => update((x) => ({ ...x, inventory: patchItem(x.inventory, id, f) }));
  const setCoin = (k: keyof Coins, d: number) =>
    update((x) => ({ ...x, inventory: { ...x.inventory, coins: { ...x.inventory.coins, [k]: Math.max(0, x.inventory.coins[k] + d) } } }));

  const items = inv.items.filter((it) => filter === "todo" || it.category === filter);
  const weight = totalWeight(inv);
  const capacity = carryingCapacity(c);

  return (
    <div className="screen">
      <header className="screen-header"><h1>Objetos</h1></header>

      <Tile>
        <Label>Monedas</Label>
        {COINS.map(({ key, name }) => (
          <div key={key} className="row between">
            <span className="row"><span className={`coin ${key}`} aria-hidden>{key}</span><span style={{ fontWeight: 700, fontSize: 14 }}>{name}</span></span>
            <Stepper value={inv.coins[key]} label={name} onStep={(d) => setCoin(key, d)} />
          </div>
        ))}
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

      {items.length === 0 && <p className="hint" style={{ textAlign: "center" }}>No hay objetos en esta categoría.</p>}
      {items.map((it) => (
        <Tile key={it.id} className="item-row">
          <ItemIcon name={it.icon} active={it.equipped} />
          <button className="item-name" onClick={() => setOpen(it.id)} aria-label={`${it.name}: ver detalle`}>
            <span>{it.name}</span>
            {it.attunement && <span className={`attune-gem ${it.attuned ? "on" : ""}`} title={it.attuned ? "Sintonizado" : "Requiere sintonía"} />}
          </button>
          {it.control === "toggle" && <Switch on={!!it.equipped} label={`Equipar ${it.name}`} onChange={(on) => patch(it.id, (x) => ({ ...x, equipped: on }))} />}
          {it.control === "counter" && <Stepper value={it.quantity ?? 0} label={it.name} onStep={(d) => patch(it.id, (x) => ({ ...x, quantity: Math.max(0, (x.quantity ?? 0) + d) }))} />}
          {it.control === "charges" && it.charges && <span aria-label={`${it.charges.current} de ${it.charges.max} cargas`}><Gems current={it.charges.current} max={it.charges.max} small /></span>}
        </Tile>
      ))}

      {open && <ItemDetail id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
