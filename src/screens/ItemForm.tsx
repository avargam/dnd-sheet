import { useId, useState, type ReactNode } from "react";
import { BottomSheet } from "../components/ui/BottomSheet";
import { Stepper, Switch } from "../components/ui/Controls";
import { Glyph } from "../components/ui/Glyph";
import { newItemId } from "../lib/itemCompendium";
import { useStore } from "../state/store";
import type { ArmorStats, ChargeReset, Item, ItemCategory, ItemControl, ItemIconName, WeaponStats } from "../types/items";

const ICONS: ItemIconName[] = ["sword", "axe", "dagger", "bow", "staff", "shield", "armor", "cloak", "ring", "amulet", "wand", "potion", "scroll", "bag", "book", "instrument", "tool", "gem", "holy"];
const ICON_LABEL: Record<ItemIconName, string> = {
  sword: "Espada", axe: "Hacha o maza", dagger: "Daga", bow: "Arco", staff: "Bastón", shield: "Escudo", armor: "Armadura", cloak: "Capa o ropa",
  ring: "Anillo", amulet: "Amuleto", wand: "Varita", potion: "Poción", scroll: "Pergamino", bag: "Bolsa", book: "Libro", instrument: "Instrumento",
  tool: "Herramienta", gem: "Gema", holy: "Símbolo sagrado",
};
const CATEGORIES: { id: ItemCategory; label: string }[] = [{ id: "equipo", label: "Equipo" }, { id: "consumibles", label: "Consumible" }, { id: "tesoro", label: "Tesoro" }];
const CONTROLS: { id: ItemControl; label: string }[] = [
  { id: "toggle", label: "Se equipa" }, { id: "counter", label: "Cantidad" }, { id: "charges", label: "Cargas" }, { id: "none", label: "Nada" },
];
const USES: { id: Item["use"]; label: string }[] = [
  { id: undefined, label: "No se usa" }, { id: "action", label: "Acción" }, { id: "bonus", label: "Adicional" }, { id: "reaction", label: "Reacción" },
];
const RESETS: { id: ChargeReset; label: string }[] = [{ id: "short", label: "Descanso corto" }, { id: "long", label: "Descanso largo" }, { id: "dawn", label: "Al amanecer" }];
const DAMAGE = ["contundente", "cortante", "perforante", "ácido", "frío", "fuego", "fuerza", "necrótico", "psíquico", "radiante", "relámpago", "trueno", "veneno"];
const ARMOR_KINDS: { id: ArmorStats["kind"]; label: string }[] = [
  { id: "light", label: "Ligera" }, { id: "medium", label: "Intermedia" }, { id: "heavy", label: "Pesada" }, { id: "shield", label: "Escudo" },
];

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className="field-wrap"><label className="label" htmlFor={id}>{label}</label>{children(id)}</div>;
}

function Chips<T>({ label, options, value, onPick }: { label: string; options: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="field-wrap">
      <span className="label">{label}</span>
      <div className="tag-pick" role="group" aria-label={label}>
        {options.map((o) => <button key={String(o.id)} className="chip-filter" aria-pressed={value === o.id} onClick={() => onPick(o.id)}>{o.label}</button>)}
      </div>
    </div>
  );
}

const blank = (): Item => ({ id: "", name: "", icon: "bag", category: "equipo", control: "none", text: "" });
const newWeapon = (): WeaponStats => ({ dice: "1d6", damageType: "cortante", martial: false, ranged: false, properties: [] });

/** Número decimal de un campo («0,5» o «0.5»); vacío = sin valor. */
const decimal = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" || !Number.isFinite(n) || n < 0 ? undefined : n;
};

/**
 * Crear o editar un objeto del inventario (propio, o uno del compendio para ajustarlo) y quitarlo.
 * Las armas y armaduras guardan sus datos de combate para los ataques de la hoja y la AC sugerida.
 */
export function ItemForm({ initial, onClose }: { initial?: Item; onClose: () => void }) {
  const { update } = useStore();
  const [it, setIt] = useState<Item>(initial ?? blank());
  const [weightText, setWeightText] = useState(initial?.weight != null ? String(initial.weight).replace(".", ",") : "");
  const [confirm, setConfirm] = useState(false);
  const set = (patch: Partial<Item>) => setIt((x) => ({ ...x, ...patch }));
  const setWeapon = (patch: Partial<WeaponStats>) => setIt((x) => ({ ...x, weapon: { ...(x.weapon ?? newWeapon()), ...patch } }));
  const ok = it.name.trim() !== "";

  const setControl = (control: ItemControl) =>
    set({
      control,
      quantity: control === "counter" ? it.quantity ?? 1 : it.quantity || undefined,
      charges: control === "charges" ? it.charges ?? { current: 3, max: 3, reset: "long" } : it.charges,
    });

  const save = () => {
    const id = it.id || newItemId("propio");
    const weapon = it.weapon && { ...it.weapon, properties: weaponProps(it.weapon) };
    const clean: Item = {
      ...it,
      id,
      name: it.name.trim(),
      text: it.text.trim(),
      weight: decimal(weightText),
      weapon,
      // Los consumibles cuentan desde 0; el resto solo guarda la cantidad si lleva varios («Jabalina ×8»).
      quantity: it.control === "counter" ? it.quantity ?? 0 : it.control !== "charges" && (it.quantity ?? 1) > 1 ? it.quantity : undefined,
      charges: it.control === "charges" && it.charges ? { ...it.charges, current: Math.min(it.charges.current, it.charges.max), recharge: it.charges.recharge?.trim() || undefined } : undefined,
      equipped: it.control === "toggle" ? !!it.equipped : undefined,
      attuned: it.attunement ? it.attuned : undefined,
    };
    update((c) => {
      const exists = c.inventory.items.some((x) => x.id === id);
      const items = exists ? c.inventory.items.map((x) => (x.id === id ? clean : x)) : [...c.inventory.items, clean];
      return { ...c, inventory: { ...c.inventory, items } };
    });
    onClose();
  };
  const remove = () => {
    update((c) => ({ ...c, inventory: { ...c.inventory, items: c.inventory.items.filter((x) => x.id !== it.id) } }));
    onClose();
  };

  const kind = it.weapon ? "arma" : it.armor ? "armadura" : "otro";
  const setKind = (k: typeof kind) =>
    set({
      weapon: k === "arma" ? it.weapon ?? newWeapon() : undefined,
      armor: k === "armadura" ? it.armor ?? { kind: "light", ac: 11 } : undefined,
      ...(k !== "otro" ? { control: "toggle" as const, category: "equipo" as const } : {}),
    });

  return (
    <BottomSheet title={initial ? "Editar objeto" : "Nuevo objeto"} onClose={onClose} wide>
      <Field label="Nombre">{(id) => <input id={id} className="field" value={it.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />}</Field>
      <div className="field-wrap">
        <span className="label">Icono</span>
        <div className="icon-pick" role="radiogroup" aria-label="Icono">
          {ICONS.map((g) => (
            <button key={g} role="radio" aria-checked={it.icon === g} aria-label={ICON_LABEL[g]} title={ICON_LABEL[g]} className="icon-choice" onClick={() => set({ icon: g })}><Glyph name={g} active={it.icon === g} /></button>
          ))}
        </div>
      </div>
      <Chips label="Tipo" options={[{ id: "otro" as const, label: "Objeto" }, { id: "arma" as const, label: "Arma" }, { id: "armadura" as const, label: "Armadura o escudo" }]} value={kind} onPick={setKind} />
      {it.weapon && <WeaponFields w={it.weapon} bonus={it.bonus} onChange={setWeapon} onBonus={(bonus) => set({ bonus: bonus || undefined })} />}
      {it.armor && (
        <>
          <Chips label="Armadura" options={ARMOR_KINDS} value={it.armor.kind} onPick={(k) => set({ armor: { ...it.armor!, kind: k, ac: k === "shield" ? 2 : it.armor!.kind === "shield" ? 11 : it.armor!.ac } })} />
          <div className="edit-row"><span className="label">{it.armor.kind === "shield" ? "Bono a la AC" : "AC base"}</span><Stepper value={it.armor.ac} min={0} max={30} label="AC" onStep={(d) => set({ armor: { ...it.armor!, ac: Math.max(0, it.armor!.ac + d) } })} /></div>
          <div className="edit-row"><span className="label">Bono mágico</span><Stepper value={it.bonus ?? 0} min={0} max={3} label="bono mágico" onStep={(d) => set({ bonus: Math.max(0, (it.bonus ?? 0) + d) || undefined })} /></div>
          {it.armor.kind !== "shield" && (
            <label className="row edit-row" style={{ gap: 8 }}><span className="label">Desventaja en Sigilo</span><Switch on={!!it.armor.stealthDisadvantage} label="Desventaja en Sigilo" onChange={(on) => set({ armor: { ...it.armor!, stealthDisadvantage: on || undefined } })} /></label>
          )}
        </>
      )}
      <Chips label="Categoría" options={CATEGORIES} value={it.category} onPick={(category) => set({ category })} />
      <Chips label="Control en la lista" options={CONTROLS} value={it.control} onPick={setControl} />
      {it.control === "counter" && (
        <div className="edit-row"><span className="label">Cantidad</span><Stepper value={it.quantity ?? 0} label="cantidad" onStep={(d) => set({ quantity: Math.max(0, (it.quantity ?? 0) + d) })} /></div>
      )}
      {(it.control === "toggle" || it.control === "none") && (
        <div className="edit-row"><span className="label">Cuántos llevas</span><Stepper value={it.quantity ?? 1} min={1} label="cuántos llevas" onStep={(d) => set({ quantity: Math.max(1, (it.quantity ?? 1) + d) })} /></div>
      )}
      {it.control === "charges" && it.charges && (
        <>
          <div className="edit-row"><span className="label">Cargas máximas</span><Stepper value={it.charges.max} min={1} max={50} label="cargas máximas" onStep={(d) => {
            const ch = it.charges!, max = Math.max(1, ch.max + d);
            set({ charges: { ...ch, max, current: ch.current >= ch.max ? max : Math.min(ch.current, max) } }); // si estaba lleno, sigue lleno
          }} /></div>
          <Chips label="Se recargan" options={RESETS} value={it.charges.reset ?? "long"} onPick={(reset) => set({ charges: { ...it.charges!, reset } })} />
          <Field label="Recupera (vacío = todas; o una tirada como 1d6+1)">{(id) => <input id={id} className="field" value={it.charges!.recharge ?? ""} onChange={(e) => set({ charges: { ...it.charges!, recharge: e.target.value } })} placeholder="1d6+1" />}</Field>
        </>
      )}
      <Chips label="Usarlo gasta" options={USES} value={it.use} onPick={(use) => set({ use })} />
      <div className="custom-pair">
        <Field label="Peso por unidad (lb)">{(id) => <input id={id} className="field" inputMode="decimal" value={weightText} onChange={(e) => setWeightText(e.target.value)} />}</Field>
        <label className="row" style={{ gap: 8, alignSelf: "end", minHeight: "var(--touch)" }}><Switch on={!!it.attunement} label="Requiere sintonía" onChange={(on) => set({ attunement: on || undefined, attuned: on ? it.attuned : undefined })} /> Sintonía</label>
      </div>
      <Field label="Descripción">{(id) => <textarea id={id} className="field textarea" rows={4} value={it.text} lang={it.textLang} onChange={(e) => set({ text: e.target.value })} />}</Field>
      <button className="btn primary" disabled={!ok} onClick={save}>{initial ? "Guardar cambios" : "Agregar al inventario"}</button>
      {!ok && <span className="hint">Ponle un nombre.</span>}
      {initial && (confirm
        ? <button className="btn danger" onClick={remove}>Sí, quitar «{initial.name}»</button>
        : <button className="btn" onClick={() => setConfirm(true)}>Quitar del inventario</button>)}
    </BottomSheet>
  );
}

/** Propiedades que se muestran, recalculadas desde los datos editados (conserva las que el formulario no toca, como Alcance). */
function weaponProps(w: WeaponStats): string[] {
  const keep = w.properties.filter((p) => !/^(Sutil|Ligera|Versátil|Arrojadiza|Munición)/.test(p));
  return [
    ...(w.finesse ? ["Sutil"] : []),
    ...(w.light ? ["Ligera"] : []),
    ...(w.versatile ? [`Versátil (${w.versatile})`] : []),
    ...(w.range ? [w.ranged ? `Munición (${w.range})` : `Arrojadiza (${w.range})`] : []),
    ...keep,
  ];
}

function WeaponFields({ w, bonus, onChange, onBonus }: { w: WeaponStats; bonus?: number; onChange: (p: Partial<WeaponStats>) => void; onBonus: (n: number) => void }) {
  return (
    <>
      <div className="custom-pair">
        <Field label="Daño">{(id) => <input id={id} className="field" value={w.dice} onChange={(e) => onChange({ dice: e.target.value.trim() })} placeholder="1d8" />}</Field>
        <Field label="A dos manos (versátil)">{(id) => <input id={id} className="field" value={w.versatile ?? ""} onChange={(e) => onChange({ versatile: e.target.value.trim() || undefined })} placeholder="1d10" />}</Field>
      </div>
      <div className="field-wrap">
        <span className="label">Tipo de daño</span>
        <div className="tag-pick">{DAMAGE.map((d) => <button key={d} className="chip-filter" aria-pressed={w.damageType === d} onClick={() => onChange({ damageType: d })}>{d}</button>)}</div>
      </div>
      <div className="custom-switches">
        <label className="row" style={{ gap: 8 }}><Switch on={w.martial} onChange={(on) => onChange({ martial: on })} label="Marcial" /> Marcial</label>
        <label className="row" style={{ gap: 8 }}><Switch on={w.ranged} onChange={(on) => onChange({ ranged: on })} label="A distancia" /> A distancia</label>
        <label className="row" style={{ gap: 8 }}><Switch on={!!w.finesse} onChange={(on) => onChange({ finesse: on || undefined })} label="Sutil" /> Sutil</label>
        <label className="row" style={{ gap: 8 }}><Switch on={!!w.light} onChange={(on) => onChange({ light: on || undefined })} label="Ligera" /> Ligera</label>
      </div>
      <div className="custom-pair">
        <Field label="Alcance (ft)">{(id) => <input id={id} className="field" value={w.range ?? ""} onChange={(e) => onChange({ range: e.target.value.trim() || undefined })} placeholder="80/320" />}</Field>
        <Field label="Maestría">{(id) => <input id={id} className="field" value={w.mastery ?? ""} onChange={(e) => onChange({ mastery: e.target.value.trim() || undefined })} placeholder="Vejar" />}</Field>
      </div>
      <div className="edit-row"><span className="label">Bono mágico</span><Stepper value={bonus ?? 0} min={0} max={3} label="bono mágico" onStep={(d) => onBonus(Math.max(0, (bonus ?? 0) + d))} /></div>
    </>
  );
}
