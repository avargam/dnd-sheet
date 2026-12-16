import { useId, useState, type ReactNode } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Stepper, Switch } from "../../components/ui/Controls";
import { useStore } from "../../state/store";
import type { CastingTime, Spell } from "../../types/spells";

const SCHOOLS = ["Abjuración", "Adivinación", "Conjuración", "Encantamiento", "Evocación", "Ilusión", "Nigromancia", "Transmutación"];
const TIMES: { id: CastingTime; label: string }[] = [
  { id: "action", label: "Acción" }, { id: "bonus", label: "Adicional" }, { id: "reaction", label: "Reacción" }, { id: "minute", label: "1 min o más" },
];

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className="field-wrap"><label className="label" htmlFor={id}>{label}</label>{children(id)}</div>;
}

const blank = (): Spell => ({
  id: "", name: "", level: 1, school: "Evocación", time: "action", range: "60 ft", components: { v: true, s: true }, duration: "Instantánea", text: "",
});

/**
 * Crear o editar un conjuro propio (de otro libro o casero). Se guarda en el personaje activo, que lo conoce
 * (en el libro, si es mago) y lo puede preparar como cualquier otro.
 */
export function CustomSpellForm({ initial, onClose, onSaved }: { initial?: Spell; onClose: () => void; onSaved: (id: string) => void }) {
  const { update } = useStore();
  const [s, setS] = useState<Spell>(initial ?? blank());
  const [confirm, setConfirm] = useState(false);
  const set = (patch: Partial<Spell>) => setS((x) => ({ ...x, ...patch }));
  const comp = (k: "v" | "s", on: boolean) => set({ components: { ...s.components, [k]: on } });
  const ok = s.name.trim() && s.text.trim();

  const save = () => {
    const id = s.id || `propio-${s.name.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
    const spell: Spell = { ...s, id, name: s.name.trim(), text: s.text.trim(), range: s.range.trim() || "Personal", duration: s.duration.trim() || "Instantánea" };
    update((c) => ({
      ...c,
      customSpells: [...(c.customSpells ?? []).filter((x) => x.id !== id), spell],
      spells: { ...c.spells, known: c.spells.known.includes(id) ? c.spells.known : [...c.spells.known, id] },
    }));
    onSaved(id);
    onClose();
  };
  const remove = () => {
    update((c) => ({
      ...c,
      customSpells: (c.customSpells ?? []).filter((x) => x.id !== s.id),
      spells: {
        known: c.spells.known.filter((x) => x !== s.id),
        prepared: c.spells.prepared.filter((x) => x !== s.id),
        ...(c.spells.always ? { always: c.spells.always.filter((x) => x !== s.id) } : {}),
      },
      concentration: c.concentration === s.id ? undefined : c.concentration,
    }));
    onClose();
  };

  return (
    <BottomSheet title={initial ? "Editar conjuro propio" : "Nuevo conjuro propio"} onClose={onClose} wide>
      <Field label="Nombre">{(id) => <input id={id} className="field" value={s.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />}</Field>
      <div className="edit-row">
        <span className="label">Nivel {s.level === 0 ? "(truco)" : ""}</span>
        <Stepper value={s.level} min={0} max={9} label="nivel" onStep={(d) => set({ level: Math.min(9, Math.max(0, s.level + d)) })} />
      </div>
      <div className="field-wrap">
        <span className="label">Escuela</span>
        <div className="tag-pick">{SCHOOLS.map((x) => <button key={x} className="chip-filter" aria-pressed={s.school === x} onClick={() => set({ school: x })}>{x}</button>)}</div>
      </div>
      <div className="field-wrap">
        <span className="label">Lanzamiento</span>
        <div className="tag-pick">{TIMES.map((t) => <button key={t.id} className="chip-filter" aria-pressed={s.time === t.id} onClick={() => set({ time: t.id })}>{t.label}</button>)}</div>
      </div>
      <div className="custom-pair">
        <Field label="Alcance">{(id) => <input id={id} className="field" value={s.range} onChange={(e) => set({ range: e.target.value })} />}</Field>
        <Field label="Duración">{(id) => <input id={id} className="field" value={s.duration} onChange={(e) => set({ duration: e.target.value })} />}</Field>
      </div>
      <div className="custom-switches">
        <label className="row" style={{ gap: 8 }}><Switch on={!!s.components.v} onChange={(on) => comp("v", on)} label="Verbal" /> Verbal</label>
        <label className="row" style={{ gap: 8 }}><Switch on={!!s.components.s} onChange={(on) => comp("s", on)} label="Somático" /> Somático</label>
        <label className="row" style={{ gap: 8 }}><Switch on={!!s.concentration} onChange={(on) => set({ concentration: on || undefined })} label="Concentración" /> Concentración</label>
        <label className="row" style={{ gap: 8 }}><Switch on={!!s.ritual} onChange={(on) => set({ ritual: on || undefined })} label="Ritual" /> Ritual</label>
      </div>
      <Field label="Material (opcional)">{(id) => (
        <input id={id} className="field" value={typeof s.components.m === "string" ? s.components.m : ""} onChange={(e) => set({ components: { ...s.components, m: e.target.value || undefined } })} />
      )}</Field>
      <Field label="Descripción">{(id) => <textarea id={id} className="field textarea" rows={5} value={s.text} onChange={(e) => set({ text: e.target.value })} />}</Field>
      <Field label="A niveles superiores (opcional)">{(id) => <input id={id} className="field" value={s.higher ?? ""} onChange={(e) => set({ higher: e.target.value || undefined })} />}</Field>
      <button className="btn primary" disabled={!ok} onClick={save}>{initial ? "Guardar cambios" : "Crear conjuro"}</button>
      {!ok && <span className="hint">Ponle nombre y descripción.</span>}
      {initial && (confirm
        ? <button className="btn danger" onClick={remove}>Sí, borrar «{initial.name}»</button>
        : <button className="btn" onClick={() => setConfirm(true)}>Borrar conjuro</button>)}
    </BottomSheet>
  );
}
