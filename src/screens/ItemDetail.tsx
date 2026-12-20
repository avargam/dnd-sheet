import { BottomSheet } from "../components/ui/BottomSheet";
import { Stepper, Switch } from "../components/ui/Controls";
import { Glyph } from "../components/ui/Glyph";
import { Gems } from "../components/ui/Primitives";
import { RichText } from "../components/RichText";
import { MAX_ATTUNED, applyItemUse, attunedCount, canAttune, patchItem } from "../lib/items";
import { attacks, untrainedNote } from "../lib/attacks";
import { computeArmorClass } from "../lib/ac";
import { fmt } from "../lib/calc";
import type { Item } from "../types/items";
import { useStore } from "../state/store";

const USE_LABEL = { action: "acción", bonus: "acción adicional", reaction: "reacción" } as const;

/** Modal con el texto completo de un objeto y sus controles (ref: ObjetosModalCapa/Pocion/Varita). */
export function ItemDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (it: Item) => void }) {
  const { active: c } = useStore();
  const it = c.inventory.items.find((x) => x.id === id);
  if (!it) return null;
  return (
    <BottomSheet title={it.name} onClose={onClose} variant="card" icon={<Glyph name={it.icon} active />}>
      <ItemDetailBody id={id} onEdit={onEdit} />
    </BottomSheet>
  );
}

/** Contenido del detalle: etiquetas, datos, texto, controles y el botón de usar. En tablet va en el panel derecho. */
export function ItemDetailBody({ id, onEdit }: { id: string; onEdit: (it: Item) => void }) {
  const { active: c, update } = useStore();
  const it = c.inventory.items.find((x) => x.id === id);
  if (!it) return null;
  const patch = (f: Parameters<typeof patchItem>[2]) => update((x) => ({ ...x, inventory: patchItem(x.inventory, id, f) }));

  const empty = (it.control === "counter" && !it.quantity) || (it.control === "charges" && !it.charges?.current);
  const stats: [string, string][] = [];
  if (it.charges) stats.push(["Cargas", `${it.charges.current} / ${it.charges.max}`]);
  if (it.charges?.recharge) stats.push(["Recupera", it.charges.recharge]);
  if (it.control === "counter") stats.push(["Cantidad", String(it.quantity ?? 0)]);
  else if ((it.quantity ?? 1) > 1) stats.push(["Llevas", String(it.quantity)]);
  if (it.weight) stats.push(["Peso", `${it.weight} lb`]);
  // Arma: el ataque con tus números; armadura: la AC que darían si la equipas.
  const atk = it.weapon && attacks({ ...c, inventory: { ...c.inventory, items: [{ ...it, equipped: true }] } })[0];
  if (atk) stats.unshift(["Ataque", fmt(atk.toHit)], ["Daño", atk.damage]);
  // La AC que tendrías al equiparla, con tus rasgos, dotes y objetos.
  const ac = it.armor && computeArmorClass({ ...c, inventory: { ...c.inventory, items: c.inventory.items.map((x) => (x.id === it.id ? { ...x, equipped: true } : x)) } }).value;
  if (ac != null) stats.unshift(["AC equipada", String(ac)]);
  const untrained = untrainedNote(c, it);

  return (
    <>
      {it.tags && <div className="row wrap gap-3">{it.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>}
      {stats.length > 0 && (
        <div className="item-stats">
          {stats.map(([k, v]) => <div key={k}><span className="label">{k}</span><b>{v}</b></div>)}
        </div>
      )}
      {untrained && <span className="hint untrained-note">{untrained}</span>}
      {it.text && <div lang={it.textLang}><RichText text={it.text} className="item-text" /></div>}

      {it.control === "charges" && it.charges && (
        <div className="row between">
          <span className="row"><span className="label">Cargas</span><Gems current={it.charges.current} max={it.charges.max} /></span>
          <Stepper value={it.charges.current} max={it.charges.max} label="cargas" onStep={(d) => patch((x) => ({ ...x, charges: { ...x.charges!, current: Math.max(0, Math.min(x.charges!.max, x.charges!.current + d)) } }))} />
        </div>
      )}
      {it.control === "counter" && (
        <div className="row between">
          <span className="label">Cantidad</span>
          <Stepper value={it.quantity ?? 0} label={it.name} onStep={(d) => patch((x) => ({ ...x, quantity: Math.max(0, (x.quantity ?? 0) + d) }))} />
        </div>
      )}
      {it.control === "toggle" && (
        <div className="row between"><span className="label">Equipado</span><Switch on={!!it.equipped} label={`Equipar ${it.name}`} onChange={(on) => patch((x) => ({ ...x, equipped: on }))} /></div>
      )}
      {it.attunement && (
        <div className="row between">
          <span className="label">Sintonía <span className="label-value">{attunedCount(c.inventory)} de {MAX_ATTUNED}</span></span>
          <Switch on={!!it.attuned} label={`Sintonizar ${it.name}`} disabled={!canAttune(c.inventory, it)} onChange={(on) => patch((x) => ({ ...x, attuned: on }))} />
        </div>
      )}
      {it.attunement && !canAttune(c.inventory, it) && <span className="hint">Ya tienes {MAX_ATTUNED} objetos sintonizados: desintoniza uno primero.</span>}

      {it.use && (
        <button className="btn primary stacked" disabled={empty || c.turn[it.use]} onClick={() => update((x) => applyItemUse(x, id))}>
          Usar
          <small>{c.turn[it.use] ? `ya usaste tu ${USE_LABEL[it.use]}` : `${it.control === "charges" ? "gasta una carga" : "gasta una"} y marca ${USE_LABEL[it.use]}`}</small>
        </button>
      )}
      <button className="btn" onClick={() => onEdit(it)}>Editar o quitar</button>
    </>
  );
}
