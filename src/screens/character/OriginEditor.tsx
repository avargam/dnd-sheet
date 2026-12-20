import { useId, useState, type CSSProperties } from "react";
import { Label, Tile } from "../../components/ui/Primitives";
import { ChipWithInfo, Select } from "../../components/ui/Pickers";
import { FeatInfoSheet, useInfoSheet } from "../InfoSheets";
import {
  ARMOR_OPTIONS, BACKGROUNDS, RARE_LANGUAGES, SPECIES_INFO, STANDARD_LANGUAGES, WEAPON_OPTIONS, backgroundOf,
} from "../../data/origins";
import { FEATS, FEAT_CATEGORIES, featChoices, speciesFeatOptions, speciesGivesFeat } from "../../data/feats";
import type { Character } from "../../types/character";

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
      <label className="label" htmlFor={id}>Versátil: dote de origen</label>
      {/* La elegida se mantiene en la lista aunque ahora coincida con otra. */}
      <Select id={id} value={d.speciesFeat ?? ""} onChange={(v) => set({ speciesFeat: v })} placeholder="Elige una dote…"
        groups={[{ options: [...new Set([...(d.speciesFeat ? [d.speciesFeat] : []), ...options])].map((n) => ({ value: n, label: n })) }]}
        info={(name, close) => <FeatInfoSheet name={name} onClose={close} />} />
      <span className="hint">Además de la del trasfondo; cambiar de trasfondo no la toca. Toca «i» para leer cada dote.</span>
    </div>
  );
}

/**
 * Sección «Origen» del editor (propuesta aprobada, artboard «Editor › Origen»).
 * Elegir un trasfondo añade su herramienta y su dote de origen (y quita las del anterior); sus habilidades se ven en Habilidades;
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
    if (next) {
      if (!feats.includes(next.feat)) feats = [next.feat, ...feats];
      if (!tools.includes(next.tool)) tools = [...tools, next.tool];
    }
    // Si el nuevo trasfondo da la misma dote que se eligió con Versátil (y no se repite), hay que elegir otra. Las
    // habilidades las ajusta el editor (lib/skillSources.ts): se quitan las del anterior y lo elegido que ahora da el
    // trasfondo queda por elegir de nuevo.
    const clash = !!next && d.speciesFeat === next.feat && !speciesFeatOptions({ feats }).includes(next.feat);
    set({ background: next?.name ?? "", feats, proficiencies: { ...d.proficiencies, tools }, ...(clash ? { speciesFeat: "" } : {}) });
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
          ? <span className="hint">{bg.name}: reparte +2/+1 o +1/+1/+1 entre {bg.abilities.join(", ")} en Atributos. Da {bg.skills.join(" y ")}, {bg.tool} y la dote {bg.feat}. Tócalo de nuevo para quitarlo.</span>
          : <span className="hint">Sin trasfondo{d.background ? ` (${d.background}, de otro libro)` : ""}.</span>}
      </div>
      {species && (
        <div className="field-wrap">
          <span className="heading">Especie<span className="label-value">{d.species}</span></span>
          <span className="hint">{species.size}, {species.speed} ft. {species.traits.map((t) => t.name).join(", ")}. Los rasgos se ven en la hoja, pestaña Rasgos.</span>
        </div>
      )}
      {speciesGivesFeat(d.species) && <SpeciesFeatPicker d={d} set={set} />}
      <FeatPicker value={d.feats} onChange={(feats) => set({ feats })} />
      <TagPicker label="Idiomas" options={[...STANDARD_LANGUAGES, ...RARE_LANGUAGES]} value={d.languages} onChange={(languages) => set({ languages })} placeholder="Otro idioma" />
      <TagPicker label="Armaduras" options={ARMOR_OPTIONS} value={d.proficiencies.armor} onChange={(v) => setProf("armor", v)} />
      <TagPicker label="Armas" options={WEAPON_OPTIONS} value={d.proficiencies.weapons} onChange={(v) => setProf("weapons", v)} placeholder="Un arma concreta" />
      <TagPicker label="Herramientas" options={[]} value={d.proficiencies.tools} onChange={(v) => setProf("tools", v)} placeholder="Herramienta o instrumento" />
    </Tile>
  );
}
