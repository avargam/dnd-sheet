import { useId, useState, type CSSProperties } from "react";
import { Label, Tile } from "../../components/ui/Primitives";
import { ChipWithInfo, Select } from "../../components/ui/Pickers";
import { FeatInfoSheet, useInfoSheet } from "../InfoSheets";
import {
  ARMOR_OPTIONS, BACKGROUNDS, RARE_LANGUAGES, SPECIES_INFO, SPECIES_SKILL, STANDARD_LANGUAGES, WEAPON_OPTIONS, backgroundOf, speciesGivesSkill,
} from "../../data/origins";
import { withSpeciesSkill } from "../../lib/character";
import { FEATS, FEAT_CATEGORIES, featChoices, speciesFeatOptions, speciesGivesFeat } from "../../data/feats";
import { SKILLS, type Character, type SkillName } from "../../types/character";

const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

/** Fichas que se activan y desactivan, más un campo para añadir una que no esté en la lista. */
function TagPicker({ label, options, value, onChange, placeholder }: {
  label: string; options: string[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const extra = value.filter((v) => !options.includes(v));
  const add = () => {
    const t = text.trim();
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...value, t]);
    setText("");
  };
  return (
    <div className="field-wrap">
      <span className="label" id={id}>{label}</span>
      <div className="tag-pick" role="group" aria-labelledby={id}>
        {[...options, ...extra].map((o) => (
          <button key={o} className="chip-filter" aria-pressed={value.includes(o)} onClick={() => onChange(toggle(value, o))}>{o}</button>
        ))}
      </div>
      {placeholder && (
        <form className="tag-add" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={`${label}: añadir otra`} />
          <button className="btn" type="submit" disabled={!text.trim()}>Añadir</button>
        </form>
      )}
    </div>
  );
}

/** Dotes elegidas como fichas (tocar para quitar) y un desplegable por categoría para añadir, más una propia. */
function FeatPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const info = useInfoSheet();
  const add = (name: string) => {
    const t = name.trim();
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...value, t]);
  };
  return (
    <div className="field-wrap">
      <span className="label" id={id}>Dotes</span>
      {value.length > 0 && (
        <div className="tag-pick" role="group" aria-labelledby={id}>
          {value.map((f) => (
            <ChipWithInfo key={f} name={f} pressed onToggle={() => onChange(value.filter((x) => x !== f))} onInfo={() => info.showFeat(f)} label={`Quitar ${f}`}>{f} ×</ChipWithInfo>
          ))}
        </div>
      )}
      {info.sheet}
      <Select value="" onChange={add} label="Añadir una dote" placeholder="Añadir dote…"
        groups={FEAT_CATEGORIES.map((cat) => ({
          label: cat.label,
          options: featChoices(FEATS.filter((f) => f.category === cat.id).map((f) => f.name)).filter((n) => !value.includes(n)).map((n) => ({ value: n, label: n })),
        }))}
        info={(name, close) => <FeatInfoSheet name={name} onClose={close} />} />
      <form className="tag-add" onSubmit={(e) => { e.preventDefault(); add(text); setText(""); }}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Otra dote (de otro libro)" aria-label="Dotes: añadir otra" />
        <button className="btn" type="submit" disabled={!text.trim()}>Añadir</button>
      </form>
    </div>
  );
}

/** Versátil (humano): una dote de origen a elección, aparte de la del trasfondo. */
function SpeciesFeatPicker({ d, set }: { d: Character; set: (patch: Partial<Character>) => void }) {
  const id = useId();
  const options = speciesFeatOptions(d);
  return (
    <div className="field-wrap">
      <label className="label" htmlFor={id}>Versátil · dote de origen</label>
      {/* La elegida se mantiene en la lista aunque ahora coincida con otra. */}
      <Select id={id} value={d.speciesFeat ?? ""} onChange={(v) => set({ speciesFeat: v })} placeholder="Elige una dote…"
        groups={[{ options: [...new Set([...(d.speciesFeat ? [d.speciesFeat] : []), ...options])].map((n) => ({ value: n, label: n })) }]}
        info={(name, close) => <FeatInfoSheet name={name} onClose={close} />} />
      <span className="hint">Además de la del trasfondo; cambiar de trasfondo no la toca. Toca «i» para leer cada dote.</span>
    </div>
  );
}

/** Hábil (humano) o Sentidos agudos (elfo): competencia en una habilidad a elección, de las que aún no tiene. */
function SpeciesSkillPicker({ d, set }: { d: Character; set: (patch: Partial<Character>) => void }) {
  const id = useId();
  const has = (n: SkillName) => d.skills.some((s) => s.name === n && s.proficient);
  const { trait, options: all } = SPECIES_SKILL[d.species];
  const options = all.filter((n) => n === d.speciesSkill || !has(n));
  return (
    <div className="field-wrap">
      <label className="label" htmlFor={id}>{trait} · habilidad</label>
      <Select id={id} value={d.speciesSkill ?? ""} onChange={(v) => set(withSpeciesSkill(d, v as SkillName | ""))} placeholder="Elige una habilidad…"
        groups={[{ options: options.map((n) => ({ value: n, label: `${n} (${SKILLS[n]})` })) }]} />
      <span className="hint">Solo las que aún no tienes. Queda marcada en Habilidades.</span>
    </div>
  );
}

/**
 * Sección «Origen» del editor (propuesta aprobada, artboard «Editor › Origen»).
 * Elegir un trasfondo marca sus dos habilidades y añade su herramienta y su dote de origen (y quita las del anterior);
 * los aumentos de atributo se suman a mano en Atributos, como en la hoja de papel.
 */
export function OriginEditor({ d, set }: { d: Character; set: (patch: Partial<Character>) => void }) {
  const bg = backgroundOf(d.background);
  const species = SPECIES_INFO[d.species];

  const pickBackground = (name: string) => {
    const prev = backgroundOf(d.background);
    const next = name === d.background ? undefined : backgroundOf(name);
    let feats = d.feats.filter((f) => f !== prev?.feat);
    let tools = d.proficiencies.tools.filter((t) => t !== prev?.tool);
    let skills = d.skills;
    if (next) {
      if (!feats.includes(next.feat)) feats = [next.feat, ...feats];
      if (!tools.includes(next.tool)) tools = [...tools, next.tool];
      skills = [...skills.filter((s) => !next.skills.includes(s.name)), ...next.skills.map((name) => skills.find((s) => s.name === name) ?? { name, proficient: true })];
    }
    // Si el nuevo trasfondo da la misma dote que se eligió con Versátil (y no se repite), o la misma habilidad que con
    // Hábil, hay que elegir otra (la competencia se queda: ahora la da el trasfondo).
    const clash = !!next && d.speciesFeat === next.feat && !speciesFeatOptions({ feats }).includes(next.feat);
    const skillClash = !!next && !!d.speciesSkill && next.skills.includes(d.speciesSkill);
    set({
      background: next?.name ?? "", feats, skills, proficiencies: { ...d.proficiencies, tools },
      ...(clash ? { speciesFeat: "" } : {}), ...(skillClash ? { speciesSkill: "" } : {}),
    });
  };
  const setProf = (k: keyof Character["proficiencies"], v: string[]) => set({ proficiencies: { ...d.proficiencies, [k]: v } });

  return (
    <Tile>
      <Label>Origen</Label>
      <div className="field-wrap">
        <span className="label" id="bg-label">Trasfondo</span>
        <div className="choice-grid" role="radiogroup" aria-labelledby="bg-label" style={{ "--cols": 3, "--cols-wide": 6 } as CSSProperties}>
          {BACKGROUNDS.map((b) => (
            <button key={b.name} role="radio" aria-checked={d.background === b.name} className="chip-filter" onClick={() => pickBackground(b.name)}>{b.name}</button>
          ))}
        </div>
        {bg
          ? <span className="hint">{bg.name}: reparte +2/+1 o +1/+1/+1 entre {bg.abilities.join(", ")} en Atributos. Marca {bg.skills.join(" y ")}, {bg.tool} y la dote {bg.feat}. Tócalo de nuevo para quitarlo.</span>
          : <span className="hint">Sin trasfondo{d.background ? ` (${d.background}, de otro libro)` : ""}.</span>}
      </div>
      {species && (
        <div className="field-wrap">
          <span className="label">Especie · {d.species}</span>
          <span className="hint">{species.size} · {species.speed} ft · {species.traits.map((t) => t.name).join(", ")}. Los rasgos se ven en la hoja, pestaña Rasgos.</span>
        </div>
      )}
      {speciesGivesFeat(d.species) && <SpeciesFeatPicker d={d} set={set} />}
      {speciesGivesSkill(d.species) && <SpeciesSkillPicker d={d} set={set} />}
      <FeatPicker value={d.feats} onChange={(feats) => set({ feats })} />
      <TagPicker label="Idiomas" options={[...STANDARD_LANGUAGES, ...RARE_LANGUAGES]} value={d.languages} onChange={(languages) => set({ languages })} placeholder="Otro idioma" />
      <TagPicker label="Armaduras" options={ARMOR_OPTIONS} value={d.proficiencies.armor} onChange={(v) => setProf("armor", v)} />
      <TagPicker label="Armas" options={WEAPON_OPTIONS} value={d.proficiencies.weapons} onChange={(v) => setProf("weapons", v)} placeholder="Un arma concreta" />
      <TagPicker label="Herramientas" options={[]} value={d.proficiencies.tools} onChange={(v) => setProf("tools", v)} placeholder="Herramienta o instrumento" />
    </Tile>
  );
}
