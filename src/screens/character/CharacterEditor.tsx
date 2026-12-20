import { useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Label, Tile } from "../../components/ui/Primitives";
import { Stepper } from "../../components/ui/Controls";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { CLASSES } from "../../data/classes";
import { CLASS_OPTIONS, SPECIES, SPECIES_INFO, SUBCLASSES, SUBCLASS_LEVEL, backgroundOf, speciesOptionOf } from "../../data/origins";
import { SPELL_CLASSES, SPELLS_BY_ID, spellsForClass } from "../../data/spells";
import { cantripsMax, toggleKnown } from "../../lib/spells";
import { casting } from "../../lib/resources";
import { grantedSpells, originChoicesMissing } from "../../lib/grants";
import { speciesGivesFeat } from "../../data/feats";
import { SpellGrantsEditor } from "./SpellGrantsEditor";
import { ChipWithInfo } from "../../components/ui/Pickers";
import { useInfoSheet } from "../InfoSheets";
import { acFormula, computeArmorClass } from "../../lib/ac";
import { CLASS_SAVES, applyEdit, standardAbilities, canCast, editError, exportCharacters, maxSpellLevel, suggestedMaxHp } from "../../lib/character";
import { ABILITIES, type AbilityKey, type Character, type ClassId } from "../../types/character";
import { fileName } from "./CharactersSheet";
import { ACCENTS, ACCENT_IDS, DEFAULT_ACCENT, accentVars, type AccentId } from "../../data/accents";
import { useAccent } from "../../lib/useAccent";
import { saveJson } from "../../lib/native";
import { OriginEditor } from "./OriginEditor";
import { CLASS_PROFICIENCIES } from "../../data/origins";
import { DEFAULT_START, addStartingGear, classOptions, type StartChoice } from "../../lib/startingEquipment";
import { StartingGearPicker } from "../StartingGear";
import { SkillsEditor, expertiseCount, expertiseExpected } from "./SkillsEditor";
import { AbilitiesEditor } from "./AbilitiesEditor";
import { boostChoicesMissing, featBoostChoice, featBoostSlots, syncBoosts, withBase, type BaseMethod } from "../../lib/abilities";
import { skillChoicesMissing, syncSkills } from "../../lib/skillSources";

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
  label: string; options: { value: string; label: ReactNode }[]; value: string; onChange: (v: string) => void;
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
export function CharacterEditor({ initial, isNew, canDelete, onSave, onCancel, onDelete, onClassChange, headerAction, intro }: {
  initial: Character;
  isNew: boolean;
  canDelete: boolean;
  onSave: (c: Character) => void;
  /** Sin él no hay «Cancelar» (el primer personaje: no hay a dónde volver); en su lugar va `headerAction`. */
  onCancel?: () => void;
  onDelete: () => void;
  headerAction?: ReactNode;
  /** Texto bajo la cabecera (la bienvenida al crear el primer personaje). */
  intro?: ReactNode;
  /** Avisa al cambiar de clase (para la floritura del pergamino). */
  onClassChange: (id: ClassId) => void;
}) {
  const [d, setD] = useState(initial);
  useAccent(d.accent);
  // En un personaje nuevo, los atributos (matriz estándar) y los HP siguen a la clase hasta que se tocan a mano.
  const [auto, setAuto] = useState({ abilities: isNew, hp: isNew });
  // Cómo se generan las puntuaciones base: al crear, la matriz estándar; al editar, a mano.
  const [method, setMethod] = useState<BaseMethod>(isNew ? "standard" : "free");
  // Aumentos que un personaje guardado ya tenía sumados a mano (trasfondo y dotes sin desglose): al elegirlos solo se anotan.
  const [legacy] = useState(() => (isNew ? [] : [...(backgroundOf(initial.background) && !initial.abilityBoosts?.background ? ["background"] : []),
    ...featBoostSlots(initial).filter((x) => !featBoostChoice(initial, x)).map((x) => x.key)]));
  // Un trasfondo elegido ahora ya no estaba sumado: su aumento se aplica.
  const declared = legacy.filter((k) => k !== "background" || d.background === initial.background);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Personaje nuevo: equipo inicial de clase y trasfondo (se agrega al crear).
  const [start, setStart] = useState<StartChoice>(DEFAULT_START);
  const [tried, setTried] = useState(false);
  // Al crear, hay que elegir lo que da conjuros o trucos: opción de especie y de clase, sus conjuros y los trucos de clase.
  const knownCantrips = d.spells.known.filter((id) => SPELLS_BY_ID[id]?.level === 0).length;
  const missing = [
    ...originChoicesMissing(d),
    ...(speciesGivesFeat(d.species) && !d.speciesFeat ? ["la dote de origen de Versátil"] : []),
    ...boostChoicesMissing(d, declared),
    ...skillChoicesMissing(d),
    ...(expertiseCount(d) < expertiseExpected(d) ? [`${expertiseExpected(d) - expertiseCount(d)} pericia${expertiseExpected(d) - expertiseCount(d) > 1 ? "s" : ""}`] : []),
    ...(canCast(d) && knownCantrips < cantripsMax(d) ? [`${cantripsMax(d) - knownCantrips} truco${cantripsMax(d) - knownCantrips > 1 ? "s" : ""} de clase`] : []),
  ];
  const nameError = editError(d);
  const error = nameError ?? (isNew && missing.length ? `Falta elegir: ${missing.join(", ")}.` : null);
  const nameInput = useRef<HTMLInputElement>(null);
  const info = useInfoSheet();

  const set = (patch: Partial<Character>) =>
    setD((x) => {
      // Cambiar trasfondo, clase, especie o dotes quita las habilidades que daban y marca las nuevas.
      // Y el trasfondo trae su aumento de características; las dotes quitadas pierden el suyo.
      const n = syncBoosts(x, syncSkills(x, { ...x, ...patch }));
      if (auto.hp) n.hp = { ...n.hp, max: suggestedMaxHp(n), current: suggestedMaxHp(n) };
      return n;
    });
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
      // Mientras no se toquen, la matriz estándar se reparte según la clase (los aumentos se mantienen).
      ...(auto.abilities && method === "standard" ? { abilities: withBase(d, standardAbilities(classId)) } : {}),
    });
    // Equipo inicial: si se eligió solo oro, sigue siendo solo oro; si no, la opción A de la nueva clase.
    setStart((x) => {
      if (x.classOption == null) return x;
      const goldOnly = !classOptions(d.classId)[x.classOption]?.items.length;
      return { ...x, classOption: goldOnly ? classOptions(classId).length - 1 : 0 };
    });
    onClassChange(classId);
  };
  const toggleSave = (a: AbilityKey) =>
    set({ saveProficiencies: d.saveProficiencies.includes(a) ? d.saveProficiencies.filter((x) => x !== a) : ABILITIES.filter((x) => x === a || d.saveProficiencies.includes(x)) });
  const toggleSpell = (id: string) => set({ spells: toggleKnown(d, id) });

  const save = () => {
    setTried(true);
    if (nameError) nameInput.current?.focus();
    // Al crear, lo que falta por elegir bloquea (como en el asistente de nivel): el aviso queda bajo el botón.
    else if (error) return;
    // Tras editar a mano ya no se ofrece deshacer la última subida de nivel (podría pisar lo editado).
    else if (!isNew) onSave(applyEdit(initial, { ...d, levelUndo: undefined }));
    else {
      const withGear = { ...d, inventory: addStartingGear(d.inventory, d.classId, d.background, start) };
      onSave(applyEdit(initial, withGear));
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
      // Versátil: vacía hasta elegirla. La habilidad de la especie la ajusta syncSkills (se quita si la nueva no la da).
      speciesFeat: speciesGivesFeat(species) ? d.speciesFeat ?? "" : undefined,
    });
  };
  const hpHint = suggestedMaxHp(d);
  // Los que ya da el origen (especie, dotes, opción de clase) no se eligen otra vez como de clase.
  const fromOrigin = new Map(grantedSpells(d).map((g) => [g.id, g.source]));
  const classSaves = CLASS_SAVES[d.classId];

  return (
    <div className="screen editor">
      <SectionHeader title={isNew ? "Nuevo personaje" : "Editar personaje"} actions={onCancel ? <button className="text-btn" onClick={onCancel}>Cancelar</button> : headerAction} />
      {intro}

      <Tile>
        <Field label="Nombre">{(id) => (
          <input id={id} className="field" value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Cómo se llama" autoComplete="off"
            ref={nameInput} aria-invalid={tried && !!nameError} />
        )}</Field>
        {tried && nameError && <span className="form-error">{nameError}</span>}
        <Choices label="Color" columns={2} wideColumns={3} value={d.accent ?? DEFAULT_ACCENT} onChange={(v) => set({ accent: v as AccentId })}
          options={ACCENT_IDS.map((k) => ({ value: k, label: <><span className="swatch" style={accentVars(k)} aria-hidden="true" />{ACCENTS[k].name}</> }))} />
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
      <AbilitiesEditor d={d} set={set} isNew={isNew} method={method} onMethod={setMethod} onTouch={() => setAuto((x) => ({ ...x, abilities: false }))} declared={declared}
        legacyBackground={legacy.includes("background") && d.background !== initial.background ? initial.background : undefined} />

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
        {(() => {
          // Al crear, la AC se calcula ya con el equipo inicial elegido (se agrega a Objetos al guardar).
          const calc = computeArmorClass(isNew ? { ...d, inventory: addStartingGear(d.inventory, d.classId, d.background, start) } : d);
          const shown = d.acAuto ? calc.value : d.armorClass;
          return (
            <>
              <div className="edit-row">
                <span>AC {d.acAuto && <small className="hint">automática</small>}</span>
                <Stepper value={shown} min={0} max={40} label="clase de armadura"
                  onStep={(s) => setD((x) => ({ ...x, acAuto: false, armorClass: Math.max(0, Math.min(40, shown + s)) }))} />
              </div>
              {d.acAuto
                ? <span className="hint">{acFormula(calc)}{isNew ? ", con el equipo inicial" : ""}. Cambia sola al equipar armadura o escudo en Objetos; con − y + la fijas a mano.</span>
                : (
                  <button className="text-btn suggest" onClick={() => setD((x) => ({ ...x, acAuto: true }))}>
                    Calcularla sola: <span className="digits">{calc.value}</span> ({acFormula(calc)})
                  </button>
                )}
            </>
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

      <SkillsEditor d={d} set={set} />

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
              <span className="heading">{g.level === 0 ? "Trucos" : `Nivel ${g.level}`}</span>
              <div className="spell-pick">
                {g.spells.map((s) => {
                  const on = d.spells.known.includes(s.id);
                  const origin = on ? undefined : fromOrigin.get(s.id);
                  return (
                    <ChipWithInfo key={s.id} name={s.name} pressed={on} disabled={!!origin} onToggle={() => toggleSpell(s.id)} onInfo={() => info.showSpell(s.id)}>
                      {s.name}{origin ? ` (ya lo tienes por ${origin})` : ""}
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
