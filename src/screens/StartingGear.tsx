import { useState } from "react";
import { BottomSheet } from "../components/ui/BottomSheet";
import { CLASSES } from "../data/classes";
import { BACKGROUND_GOLD } from "../data/startingEquipment";
import { DEFAULT_START, addStartingGear, startingGear, backgroundOption, classOptions, optionLetter, optionSummary, type StartChoice } from "../lib/startingEquipment";
import { useStore } from "../state/store";
import type { ClassId } from "../types/character";

function Pick<T>({ label, options, value, onPick, hint }: { label: string; options: { id: T; label: string }[]; value: T; onPick: (v: T) => void; hint?: string }) {
  return (
    <div className="field-wrap">
      <span className="label">{label}</span>
      <div className="tag-pick" role="radiogroup" aria-label={label}>
        {options.map((o) => <button key={String(o.id)} role="radio" className="chip-filter" aria-checked={value === o.id} onClick={() => onPick(o.id)}>{o.label}</button>)}
      </div>
      {hint && <span className="hint start-summary">{hint}</span>}
    </div>
  );
}

/** Elegir el equipo inicial: una opción de la clase (la última es solo oro) y el equipo del trasfondo o sus 50 po. */
export function StartingGearPicker({ classId, background, value, onChange }: {
  classId: ClassId; background: string; value: StartChoice; onChange: (v: StartChoice) => void;
}) {
  const opts = classOptions(classId);
  const bg = backgroundOption(background);
  const classPicked = value.classOption != null ? opts[value.classOption] : undefined;
  return (
    <>
      <Pick
        label={`De clase (${CLASSES[classId].name})`}
        value={value.classOption}
        onPick={(classOption) => onChange({ ...value, classOption })}
        options={[
          ...opts.map((o, i) => ({ id: i as number | null, label: o.items.length ? `Opción ${optionLetter(i)}` : `${o.gp} po` })),
          { id: null, label: "Nada" },
        ]}
        hint={classPicked?.items.length ? optionSummary(classPicked) : undefined}
      />
      {bg ? (
        <Pick
          label={`De trasfondo (${background})`}
          value={value.background}
          onPick={(b) => onChange({ ...value, background: b })}
          options={[{ id: "items" as const, label: "Su equipo" }, { id: "gold" as const, label: `${BACKGROUND_GOLD} po` }, { id: null, label: "Nada" }]}
          hint={value.background === "items" ? optionSummary(bg) : undefined}
        />
      ) : (
        <div className="field-wrap"><span className="label">De trasfondo</span><span className="hint">Elige un trasfondo para sumar su equipo.</span></div>
      )}
    </>
  );
}

/** Objetos: agregar el equipo inicial a un personaje que aún no tiene objetos. */
export function StartingGearSheet({ onClose }: { onClose: () => void }) {
  const { active: c, update } = useStore();
  const [choice, setChoice] = useState<StartChoice>(DEFAULT_START);
  const gear = startingGear(c.classId, c.background, choice);
  const add = () => {
    update((x) => ({ ...x, inventory: addStartingGear(x.inventory, x.classId, x.background, choice) }));
    onClose();
  };
  return (
    <BottomSheet title="Equipo inicial" onClose={onClose} wide>
      <StartingGearPicker classId={c.classId} background={c.background} value={choice} onChange={setChoice} />
      <span className="hint">Las armas, armaduras y escudos quedan equipados. Si cambia tu AC, ajústala en Editar personaje.</span>
      <button className="btn primary" onClick={add} disabled={!gear.items.length && !gear.gp}>Agregar al inventario</button>
    </BottomSheet>
  );
}
