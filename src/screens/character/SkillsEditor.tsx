import { Label, Tile } from "../../components/ui/Primitives";
import { ProfMark } from "../../components/ui/ProfMark";
import { CLASSES } from "../../data/classes";
import { backgroundOf } from "../../data/origins";
import { classExpertise } from "../../lib/levelUp";
import { backgroundSkills, dropPick, picksOf, skillSlots, skillSources, togglePick, type SkillSlot } from "../../lib/skillSources";
import { SKILLS, SKILL_NAMES, type Character, type SkillName } from "../../types/character";

type Training = "none" | "proficient" | "expertise";
const TRAINING: { id: Training; label: string }[] = [
  { id: "none", label: "sin competencia" },
  { id: "proficient", label: "competente" },
  { id: "expertise", label: "pericia" },
];

/** Pericias que corresponden: las de la clase hasta su nivel y las de Experto en habilidades. */
export const expertiseExpected = (c: Character) => classExpertise(c) + skillSlots(c).reduce((n, s) => n + (s.expertise ?? 0), 0);
export const expertiseCount = (c: Character) => c.skills.filter((s) => s.expertise).length;

/** Una elección de habilidades como fichas: las que ya da otra fuente se ven, pero no se pueden elegir. */
function SlotPicker({ d, set, slot, sources }: {
  d: Character; set: (patch: Partial<Character>) => void; slot: SkillSlot; sources: Map<SkillName, string[]>;
}) {
  const picked = picksOf(d, slot);
  const full = picked.length >= slot.count;
  const title = slot.key === "class" ? `Clase: ${CLASSES[d.classId].name}` : slot.key === "species" ? `${slot.label}: ${d.species}` : slot.label;
  const what = slot.optional ? `${slot.count} habilidades o herramientas` : slot.count === 1 ? "una" : String(slot.count);
  return (
    <div className="field-wrap skill-slot">
      <div className="row between">
        <span className="heading" id={`slot-${slot.key}`}>{title}</span>
        <span className={`hint ${!full && !slot.optional ? "pending" : ""}`}>{picked.length} de {slot.count}</span>
      </div>
      <span className="hint">
        Elige {what}{slot.options.length < SKILL_NAMES.length ? " de su lista" : ""}.
        {slot.optional ? " Las herramientas se anotan en Origen." : ""}
        {slot.expertise ? ` Además, pericia en ${slot.expertise === 1 ? "una habilidad" : `${slot.expertise} habilidades`} con competencia (◆ en la lista).` : ""}
      </span>
      <div className="tag-pick" role="group" aria-labelledby={`slot-${slot.key}`}>
        {slot.options.map((n) => {
          const on = picked.includes(n);
          // Ya la da otra fuente (el trasfondo, otra elección): no se elige dos veces.
          const other = on ? undefined : sources.get(n)?.[0];
          return (
            <button key={n} className="chip-filter" aria-pressed={on} disabled={!!other || (!on && full && slot.count > 1)}
              onClick={() => set(togglePick(d, slot, n))}>
              {n}{other ? ` (${other})` : ""}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Habilidades del editor: primero lo que da el origen (fijas del trasfondo y lo que se elige por clase, especie y dotes),
 * y debajo la lista completa con la fuente de cada competencia, para ajustar a mano y marcar pericias.
 */
export function SkillsEditor({ d, set }: { d: Character; set: (patch: Partial<Character>) => void }) {
  const sources = skillSources(d);
  const bg = backgroundOf(d.background);
  const expected = expertiseExpected(d);
  const expertise = expertiseCount(d);
  const training = (n: SkillName): Training => {
    const s = d.skills.find((x) => x.name === n);
    return s?.expertise ? "expertise" : s?.proficient ? "proficient" : "none";
  };
  const setTraining = (name: SkillName, t: Training) =>
    set({
      skills: [...d.skills.filter((x) => x.name !== name), ...(t === "none" ? [] : [{ name, proficient: true, ...(t === "expertise" ? { expertise: true } : {}) }])],
      // Quitar la competencia de una habilidad elegida deja esa elección pendiente.
      ...(t === "none" ? dropPick(d, name) : {}),
    });

  return (
    <Tile>
      <Label>Habilidades</Label>
      <div className="field-wrap">
        <span className="heading">Trasfondo{bg && <span className="label-value">{bg.name}</span>}</span>
        <span className="hint">{bg ? `${backgroundSkills(d).join(" y ")}, fijas.` : "Elige un trasfondo en Origen: da dos habilidades fijas."}</span>
      </div>
      {skillSlots(d).map((slot) => <SlotPicker key={slot.key} d={d} set={set} slot={slot} sources={sources} />)}
      {expected > 0 && (
        <div className="field-wrap">
          <div className="row between">
            <span className="label">Pericia</span>
            <span className={`hint ${expertise < expected ? "pending" : ""}`}>{expertise} de {expected}</span>
          </div>
          <span className="hint">Márcala con <ProfMark kind="expertise" /> en la lista, entre las habilidades con competencia.</span>
        </div>
      )}

      <span className="label skill-all-label">Todas</span>
      <span className="hint"><ProfMark kind="none" /> sin competencia, <ProfMark kind="proficient" /> competente, <ProfMark kind="expertise" /> pericia. Debajo de cada una, de dónde sale.</span>
      <div className="skill-edit-list">
        {SKILL_NAMES.map((n) => {
          const from = sources.get(n);
          const t = training(n);
          return (
            <div key={n} className="edit-row skill-edit" role="radiogroup" aria-label={n}>
              <span>{n} <small className="hint">{SKILLS[n]}{from ? `, ${from.join(", ")}` : t !== "none" ? ", a mano" : ""}</small></span>
              <span className="row gap-0">
                {TRAINING.map((x) => (
                  <button key={x.id} role="radio" className="train-btn" aria-checked={t === x.id} aria-label={`${n}: ${x.label}`} onClick={() => setTraining(n, x.id)}><ProfMark kind={x.id} /></button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </Tile>
  );
}
