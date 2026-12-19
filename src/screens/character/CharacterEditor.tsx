import { useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Label, Tile } from "../../components/ui/Primitives";
import { Stepper } from "../../components/ui/Controls";
import { CLASSES } from "../../data/classes";
import { CLASS_OPTIONS, SPECIES, SPECIES_INFO, SPECIES_SKILL, SUBCLASSES, SUBCLASS_LEVEL, speciesGivesSkill, speciesOptionOf } from "../../data/origins";
import { SPELL_CLASSES, SPELLS_BY_ID, spellsForClass } from "../../data/spells";
import { cantripsMax, toggleKnown } from "../../lib/spells";
import { casting } from "../../lib/resources";
import { grantedSpells, originChoicesMissing } from "../../lib/grants";
import { speciesGivesFeat } from "../../data/feats";
import { SpellGrantsEditor } from "./SpellGrantsEditor";
import { ChipWithInfo } from "../../components/ui/Pickers";
import { useInfoSheet } from "../InfoSheets";
import { abilityMod, fmt } from "../../lib/calc";
import { armorClassFromItems } from "../../lib/attacks";
import { CLASS_SAVES, withSpeciesSkill, applyEdit, standardAbilities, canCast, editError, exportCharacters, maxSpellLevel, suggestedMaxHp } from "../../lib/character";
import { ABILITIES, SKILLS, SKILL_NAMES, type AbilityKey, type Character, type ClassId, type SkillName } from "../../types/character";
import { fileName } from "./CharactersSheet";
import { saveJson } from "../../lib/native";
import { OriginEditor } from "./OriginEditor";
import { CLASS_PROFICIENCIES } from "../../data/origins";
import { DEFAULT_START, addStartingGear, classOptions, type StartChoice } from "../../lib/startingEquipment";
import { StartingGearPicker } from "../StartingGear";

type Training = "none" | "proficient" | "expertise";
const TRAINING: { id: Training; glyph: string; label: string }[] = [
  { id: "none", glyph: "○", label: "sin competencia" },
  { id: "proficient", glyph: "●", label: "competente" },
  { id: "expertise", glyph: "◆", label: "pericia" },
];
const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="field-wrap">
      <label className="label" htmlFor={id}>{label}</label>
      {children(id)}
    </div>
  );
}

/** Opciones como botones del estilo de la página (en lugar de los menús nativos). Tocar la elegida no la quita. */
function Choices({ label, options, value, onChange, columns, wideColumns }: {
  label: string; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void;
  /** Columnas en teléfono y en tablet vertical (ver .choice-grid en global.css). */
  columns: number; wideColumns: number;
}) {
  return (
    <div className="field-wrap">
      <span className="label" id={`choices-${label}`}>{label}</span>
      <div className="choice-grid" role="radiogroup" aria-labelledby={`choices-${label}`} style={{ "--cols": columns, "--cols-wide": wideColumns } as CSSProperties}>
        {options.map((o) => (
          <button key={o.value} role="radio" aria-checked={o.value === value} className="chip-filter" onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * Editor de personaje (nuevo o existente). Trabaja sobre una copia y solo guarda al tocar «Guardar».
 * Lo que se juega en la mesa (HP actuales, recursos gastados, objetos, conjuros preparados) se maneja
 * desde las otras pestañas; aquí se define el personaje.
 */
export function CharacterEditor({ initial, isNew, canDelete, onSave, onCancel, onDelete, onClassChange }: {
  initial: Character;
  isNew: boolean;
  canDelete: boolean;
  onSave: (c: Character) => void;
  onCancel: () => void;
  onDelete: () => void;
  /** Avisa al cambiar de clase (para la floritura del pergamino). */
  onClassChange: (id: ClassId) => void;
}) {
  const [d, setD] = useState(initial);
  // En un personaje nuevo, los atributos (matriz estándar), los HP y la AC siguen a la clase hasta que se tocan a mano.
  const [auto, setAuto] = useState({ abilities: isNew, hp: isNew, ac: isNew });
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Personaje nuevo: equipo inicial de clase y trasfondo (se agrega al crear).
  const [start, setStart] = useState<StartChoice>(DEFAULT_START);
  const [tried, setTried] = useState(false);
  // Al crear, hay que elegir lo que da conjuros o trucos: opción de especie y de clase, sus conjuros y los trucos de clase.
  const knownCantrips = d.spells.known.filter((id) => SPELLS_BY_ID[id]?.level === 0).length;
  const missing = [
    ...originChoicesMissing(d),
    ...(speciesGivesFeat(d.species) && !d.speciesFeat ? ["la dote de origen de Versátil"] : []),
    ...(speciesGivesSkill(d.species) && !d.speciesSkill ? [`la habilidad de ${SPECIES_SKILL[d.species].trait}`] : []),
    ...(canCast(d) && knownCantrips < cantripsMax(d) ? [`${cantripsMax(d) - knownCantrips} truco${cantripsMax(d) - knownCantrips > 1 ? "s" : ""} de clase`] : []),
  ];
  const nameError = editError(d);
  const error = nameError ?? (isNew && missing.length ? `Falta elegir: ${missing.join(", ")}.` : null);
  const nameInput = useRef<HTMLInputElement>(null);
  const info = useInfoSheet();

  const set = (patch: Partial<Character>) =>
    setD((x) => {
      const n = { ...x, ...patch };
      if (auto.hp) n.hp = { ...n.hp, max: suggestedMaxHp(n), current: suggestedMaxHp(n) };
      if (auto.ac) n.armorClass = 10 + abilityMod(n.abilities.DEX);
      return n;
    });
  const setAbility = (a: AbilityKey, v: number) => {
    setAuto((x) => ({ ...x, abilities: false }));
    set({ abilities: { ...d.abilities, [a]: Math.min(30, Math.max(1, v)) } });
  };
  const setClass = (classId: ClassId) => {
    // Los conjuros que la nueva clase no tiene en su lista se quitan.
    const known = d.spells.known.filter((id) => SPELL_CLASSES[id]?.includes(classId) || d.customSpells?.some((x) => x.id === id));
    set({
      classId,
      subclass: "",
      classOption: undefined,
      saveProficiencies: [...CLASS_SAVES[classId]],
      // Las competencias de armadura y armas pasan a las de la nueva clase; las herramientas se quedan.
      proficiencies: { ...structuredClone(CLASS_PROFICIENCIES[classId]), tools: d.proficiencies.tools },
      // Lo elegido para la especie y las dotes (spells.picks) no depende de la clase: se conserva.
      spells: { ...d.spells, known, prepared: d.spells.prepared.filter((id) => known.includes(id)) },
      ...(auto.abilities ? { abilities: standardAbilities(classId) } : {}),
    });
    // Equipo inicial: si se eligió solo oro, sigue siendo solo oro; si no, la opción A de la nueva clase.
    setStart((x) => {
      if (x.classOption == null) return x;
      const goldOnly = !classOptions(d.classId)[x.classOption]?.items.length;
      return { ...x, classOption: goldOnly ? classOptions(classId).length - 1 : 0 };
    });
    onClassChange(classId);
  };
  const training = (n: SkillName): Training => {
    const s = d.skills.find((x) => x.name === n);
    return s?.expertise ? "expertise" : s?.proficient ? "proficient" : "none";
  };
  const setTraining = (name: SkillName, t: Training) =>
    set({
      skills: [...d.skills.filter((x) => x.name !== name), ...(t === "none" ? [] : [{ name, proficient: true, ...(t === "expertise" ? { expertise: true } : {}) }])],
      // Quitar la competencia de Hábil deja su elección pendiente.
      ...(t === "none" && name === d.speciesSkill ? { speciesSkill: "" as const } : {}),
    });
  const toggleSave = (a: AbilityKey) =>
    set({ saveProficiencies: d.saveProficiencies.includes(a) ? d.saveProficiencies.filter((x) => x !== a) : ABILITIES.filter((x) => x === a || d.saveProficiencies.includes(x)) });
  const toggleSpell = (id: string) => set({ spells: toggleKnown(d, id) });

  const save = () => {
    setTried(true);
    if (nameError) nameInput.current?.focus();
    // Tras editar a mano ya no se ofrece deshacer la última subida de nivel (podría pisar lo editado).
    else if (!isNew) onSave(applyEdit(initial, { ...d, levelUndo: undefined }));
    else {
      const withGear = { ...d, inventory: addStartingGear(d.inventory, d.classId, d.background, start) };
      // Si la AC sigue la automática, pasa a la de la armadura y el escudo del equipo inicial.
      const gearAc = auto.ac ? armorClassFromItems(withGear) : null;
      onSave(applyEdit(initial, gearAc != null ? { ...withGear, armorClass: gearAc } : withGear));
    }
  };

  const caster = canCast(d);
  const spellLevel = caster ? maxSpellLevel(d) : 0;
  // Caballero y Embaucador arcanos eligen de la lista del mago.
  const listClass = casting(d)?.list ?? d.classId;
  const spellGroups = useMemo(() => {
    const list = spellsForClass(listClass);
    const groups: { level: number; spells: typeof list }[] = [];
    for (let l = 0; l <= spellLevel; l++) groups.push({ level: l, spells: list.filter((s) => s.level === l).sort((a, b) => a.name.localeCompare(b.name)) });
    return groups.filter((g) => g.spells.length);
  }, [spellLevel, listClass]);
  const book = d.classId === "mago";
  const speciesInfo = SPECIES_INFO[d.species];
  const classOption = CLASS_OPTIONS[d.classId];
  /** Elegir especie u opción ajusta la velocidad a la suya (elfo silvano 35 ft, goliat 35 ft). */
  const pickSpecies = (species: string, option?: string) => {
    const info = SPECIES_INFO[species];
    set({
      species, speciesOption: option, speed: speciesOptionOf(species, option)?.speed ?? info?.speed ?? d.speed,
      // Versátil y Hábil: vacías hasta elegirlas; otra especie no da dote ni habilidad (y se quita su competencia).
      speciesFeat: speciesGivesFeat(species) ? d.speciesFeat ?? "" : undefined,
      ...withSpeciesSkill(d, speciesGivesSkill(species) ? d.speciesSkill ?? "" : undefined),
    });
  };
  const hpHint = suggestedMaxHp(d);
  // Los que ya da el origen (especie, dotes, opción de clase) no se eligen otra vez como de clase.
  const fromOrigin = new Map(grantedSpells(d).map((g) => [g.id, g.source]));
  const classSaves = CLASS_SAVES[d.classId];

  return (
    <div className="screen editor">
      <header className="screen-header">
        <h1>{isNew ? "Nuevo personaje" : "Editar personaje"}</h1>
        <button className="text-btn" style={{ marginBottom: -6 }} onClick={onCancel}>Cancelar</button>
      </header>

      <Tile>
        <Field label="Nombre">{(id) => (
          <input id={id} className="field" value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Cómo se llama" autoComplete="off"
            ref={nameInput} aria-invalid={tried && !!nameError} />
        )}</Field>
        {tried && nameError && <span className="form-error">{nameError}</span>}
        <Choices label="Clase" columns={3} wideColumns={6} options={CLASS_IDS.map((k) => ({ value: k, label: CLASSES[k].name }))} value={d.classId} onChange={(v) => setClass(v as ClassId)} />
        <div className="edit-row">
          <span className="label">Nivel</span>
          <Stepper value={d.level} min={1} max={20} label="nivel" onStep={(s) => set({ level: Math.min(20, Math.max(1, d.level + s)) })} />
        </div>
        {d.level >= SUBCLASS_LEVEL
          ? <Choices label="Subclase" columns={2} wideColumns={4} options={SUBCLASSES[d.classId].map((x) => ({ value: x, label: x }))} value={d.subclass} onChange={(v) => set({ subclass: v })} />
          : <div className="field-wrap"><span className="label">Subclase</span><span className="hint">Se elige al llegar a nivel {SUBCLASS_LEVEL}.</span></div>}
        {d.level >= (classOption?.level ?? 99) && classOption && (
          <Choices label={classOption.label} columns={2} wideColumns={2} options={classOption.choices.map((x) => ({ value: x.name, label: x.name }))} value={d.classOption ?? ""} onChange={(v) => set({ classOption: v })} />
        )}
        {classOption && d.classOption && <span className="hint">{classOption.choices.find((x) => x.name === d.classOption)?.text}</span>}
        <Choices label="Especie" columns={3} wideColumns={5} options={SPECIES.map((x) => ({ value: x, label: x }))} value={d.species}
          onChange={(v) => v !== d.species && pickSpecies(v)} />
        {speciesInfo?.options && (
          <Choices label={speciesInfo.options.label} columns={speciesInfo.options.choices.length > 4 ? 3 : 2} wideColumns={speciesInfo.options.choices.length > 4 ? 5 : 3}
            options={speciesInfo.options.choices.map((x) => ({ value: x.name, label: x.name }))} value={d.speciesOption ?? ""} onChange={(v) => pickSpecies(d.species, v)} />
        )}
        {speciesInfo?.options?.ability && (
          <Choices label="Característica de sus conjuros" columns={3} wideColumns={3} options={["INT", "WIS", "CHA"].map((x) => ({ value: x, label: x }))}
            value={d.originAbility ?? ""} onChange={(v) => set({ originAbility: v as AbilityKey })} />
        )}
      </Tile>

      <OriginEditor d={d} set={set} />

      {/* En tablet: atributos a la izquierda, combate y salvaciones a la derecha. En teléfono los envoltorios no cuentan. */}
      <div className="editor-pair">
      <Tile>
        <Label>Atributos</Label>
        <div className="ability-grid">
          {ABILITIES.map((a) => (
            <div key={a} className={`ability-edit ${a === CLASSES[d.classId].highlight ? "key" : ""}`}>
              <span className="ability-edit-name"><b>{a}</b> <span className="digits">{fmt(abilityMod(d.abilities[a]))}</span></span>
              <Stepper value={d.abilities[a]} min={1} max={30} label={a} onStep={(s) => setAbility(a, d.abilities[a] + s)} />
            </div>
          ))}
        </div>
      </Tile>

      <div className="editor-col">
      <Tile>
        <Label>Combate</Label>
        <div className="edit-row">
          <span>HP máximos</span>
          <Stepper value={d.hp.max} min={1} max={999} label="HP máximos" onStep={(s) => { setAuto((x) => ({ ...x, hp: false })); setD((x) => ({ ...x, hp: { ...x.hp, max: Math.max(1, x.hp.max + s) } })); }} />
        </div>
        {d.hp.max !== hpHint && (
          <button className="text-btn suggest" onClick={() => { setAuto((x) => ({ ...x, hp: true })); setD((x) => ({ ...x, hp: { ...x.hp, max: hpHint } })); }}>
            Usar la media: <span className="digits">{hpHint}</span>
          </button>
        )}
        <div className="edit-row">
          <span>AC</span>
          <Stepper value={d.armorClass} min={0} max={40} label="clase de armadura" onStep={(s) => { setAuto((x) => ({ ...x, ac: false })); setD((x) => ({ ...x, armorClass: x.armorClass + s })); }} />
        </div>
        {(() => {
          // Sugerencia según la armadura y el escudo equipados en Objetos (no cuenta rasgos como Defensa sin armadura).
          const gearAc = armorClassFromItems(d);
          return gearAc != null && gearAc !== d.armorClass && (
            <button className="text-btn suggest" onClick={() => { setAuto((x) => ({ ...x, ac: false })); setD((x) => ({ ...x, armorClass: gearAc })); }}>
              Usar la de tu armadura equipada: <span className="digits">{gearAc}</span>
            </button>
          );
        })()}
        <div className="edit-row">
          <span>Speed <small className="hint">(ft)</small></span>
          <Stepper value={d.speed} min={0} max={200} label="velocidad" onStep={(s) => set({ speed: Math.max(0, d.speed + 5 * s) })} />
        </div>
      </Tile>

      <Tile>
        <Label>Salvaciones con competencia</Label>
        <div className="save-grid">
          {ABILITIES.map((a) => (
            <button key={a} className="chip-filter" aria-pressed={d.saveProficiencies.includes(a)} onClick={() => toggleSave(a)}>{a}</button>
          ))}
        </div>
        <span className="hint">{CLASSES[d.classId].name}: {classSaves.join(" y ")}</span>
      </Tile>
      </div>
      </div>

      <Tile>
        <Label>Habilidades</Label>
        <span className="hint">○ sin competencia · ● competente · ◆ pericia</span>
        <div className="skill-edit-list">
        {SKILL_NAMES.map((n) => (
          <div key={n} className="edit-row skill-edit" role="radiogroup" aria-label={n}>
            <span>{n} <small className="hint">{SKILLS[n]}{n === d.speciesSkill ? ` · ${SPECIES_SKILL[d.species]?.trait}` : ""}</small></span>
            <span className="row" style={{ gap: 0 }}>
              {TRAINING.map((t) => (
                <button key={t.id} role="radio" className="train-btn" aria-checked={training(n) === t.id} aria-label={`${n}: ${t.label}`} onClick={() => setTraining(n, t.id)}>{t.glyph}</button>
              ))}
            </span>
          </div>
        ))}
        </div>
      </Tile>

      <SpellGrantsEditor d={d} set={set} />

      {caster && (
        <Tile>
          <div className="row between"><Label>{book ? "Trucos y libro de conjuros" : "Trucos"}</Label><span className="hint">{knownCantrips} de {cantripsMax(d) || "–"} trucos</span></div>
          <span className="hint">
            {book
              ? `Lista de mago hasta nivel ${spellLevel}. Los preparas desde Conjuros › Preparar.`
              : listClass !== d.classId
                ? "Trucos de la lista del mago. Los conjuros de nivel 1 o más se eligen en Conjuros › Preparar."
                : "Los conjuros de nivel 1 o más se eligen en Conjuros › Preparar, de toda la lista de tu clase."}
          </span>
          {spellGroups.filter((g) => book || g.level === 0).map((g) => (
            <div key={g.level} className="spell-pick-group">
              <span className="label">{g.level === 0 ? "Trucos" : `Nivel ${g.level}`}</span>
              <div className="spell-pick">
                {g.spells.map((s) => {
                  const on = d.spells.known.includes(s.id);
                  const origin = on ? undefined : fromOrigin.get(s.id);
                  return (
                    <ChipWithInfo key={s.id} name={s.name} pressed={on} disabled={!!origin} onToggle={() => toggleSpell(s.id)} onInfo={() => info.showSpell(s.id)}>
                      {s.name}{origin ? ` · ya lo tienes (${origin})` : ""}
                    </ChipWithInfo>
                  );
                })}
              </div>
            </div>
          ))}
          {info.sheet}
        </Tile>
      )}

      {isNew && (
        <Tile>
          <Label>Equipo inicial</Label>
          <StartingGearPicker classId={d.classId} background={d.background} value={start} onChange={setStart} />
          <span className="hint">Se agrega a Objetos al crear el personaje, con las armas y la armadura equipadas.</span>
        </Tile>
      )}

      <button className="btn primary" onClick={save}>{isNew ? "Crear personaje" : "Guardar cambios"}</button>
      {tried && error && <span className="form-error" role="alert">{error}</span>}
      {!isNew && missing.length > 0 && <span className="hint">Falta elegir: {missing.join(", ")}.</span>}
      {!isNew && (
        <div className="char-io">
          <button className="btn" onClick={() => saveJson(fileName(initial), exportCharacters([initial])).catch(() => {})}>Exportar</button>
          {confirmDelete
            ? <button className="btn danger" onClick={onDelete}>Sí, borrar</button>
            : <button className="btn" disabled={!canDelete} onClick={() => setConfirmDelete(true)}>Borrar</button>}
        </div>
      )}
      {confirmDelete && <span className="hint" role="status">Se borrará {initial.name} con su inventario y conjuros. Toca «Sí, borrar» para confirmar.</span>}
      {!isNew && !canDelete && <span className="hint">Es tu único personaje: crea otro antes de borrarlo.</span>}
    </div>
  );
}
