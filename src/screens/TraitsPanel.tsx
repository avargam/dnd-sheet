import { RichText } from "../components/RichText";
import { Label, Tile } from "../components/ui/Primitives";
import { featKey } from "../data/feats";
import { CLASS_OPTIONS, SPECIES_INFO, backgroundOf, classOptionOf, featText, speciesOptionOf } from "../data/origins";
import { useFeatsEn } from "../lib/useFeatsEn";
import type { Character } from "../types/character";

/**
 * Rasgos de la hoja (propuesta aprobada, artboard «Hoja › Rasgos»): origen y su dote, rasgos de especie, dotes,
 * idiomas y competencias. En teléfono es la pestaña «Rasgos»; en tablet va debajo del resto de la hoja.
 * Se rellena desde el editor de personaje.
 */
export function TraitsPanel({ c }: { c: Character }) {
  const bg = backgroundOf(c.background);
  const species = SPECIES_INFO[c.species];
  const { armor, weapons, tools } = c.proficiencies;
  // Las dotes siguen el idioma de los compendios (se cambia en Reglas o en los rasgos de clase).
  const { en } = useFeatsEn();
  const featEn = (f: string) => en?.[featKey(f) ?? ""];

  return (
    <div className="traits-grid">
      <Tile className="traits-tile">
        <Label>Origen</Label>
        <div className="traits-pair">
          <div><span className="label">Trasfondo</span><b>{c.background || "—"}</b></div>
          <div><span className="label">Tamaño · Speed</span><b>{species ? `${species.size} · ${c.speed} ft` : `${c.speed} ft`}</b></div>
        </div>
        {bg && (
          <div className="trait">
            <b>Del trasfondo</b>
            <span>Atributos {bg.abilities.join(", ")} (+2/+1 o +1/+1/+1) · {bg.skills.join(", ")} · {bg.tool}</span>
          </div>
        )}
        {!c.background && <span className="hint">Elige el trasfondo en el editor de personaje.</span>}
      </Tile>

      <Tile className="traits-tile">
        <Label>{c.species ? `Rasgos de especie · ${c.species}` : "Rasgos de especie"}</Label>
        {species
          ? species.traits.map((t) => <div key={t.name} className="trait"><b>{t.name}</b><RichText text={t.text} className="feature-text" /></div>)
          : <span className="hint">Elige la especie en el editor de personaje.</span>}
        {species?.options && (() => {
          const opt = speciesOptionOf(c.species, c.speciesOption);
          return opt
            ? <div className="trait"><b>{species.options.label} · {opt.name}{c.originAbility ? ` (${c.originAbility})` : ""}</b><RichText text={opt.text} className="feature-text" /></div>
            : <span className="hint">Elige tu {species.options.label.toLowerCase()} en el editor de personaje.</span>;
        })()}
        {(() => {
          const co = classOptionOf(c.classId, c.classOption);
          return co && <div className="trait"><b>{CLASS_OPTIONS[c.classId]!.label} · {co.name}</b><span>{co.text}</span></div>;
        })()}
      </Tile>

      <Tile className="traits-tile">
        <Label>Dotes</Label>
        {c.feats.length
          ? c.feats.map((f) => {
              const orig = featEn(f);
              const text = orig?.text ?? featText(f);
              return (
                <div key={f} className="trait" lang={orig ? "en" : undefined}>
                  <b>{orig?.name ?? f}{bg?.feat === f ? " · de origen" : ""}</b>
                  {text && <RichText text={text} className="feature-text" />}
                </div>
              );
            })
          : <span className="hint">Sin dotes. Se agregan en el editor.</span>}
      </Tile>

      <Tile className="traits-tile">
        <Label>Idiomas</Label>
        <div className="tag-row">{c.languages.length ? c.languages.map((l) => <span key={l} className="tag">{l}</span>) : <span className="hint">Ninguno</span>}</div>
        <Label>Competencias</Label>
        <dl className="prof-list">
          <dt className="label">Armaduras</dt><dd>{armor.length ? armor.join(", ") : "Ninguna"}</dd>
          <dt className="label">Armas</dt><dd>{weapons.length ? weapons.join(", ") : "Ninguna"}</dd>
          <dt className="label">Herramientas</dt><dd>{tools.length ? tools.join(", ") : "Ninguna"}</dd>
        </dl>
      </Tile>
    </div>
  );
}
