import { RichText } from "../components/RichText";
import { Label, Tile } from "../components/ui/Primitives";
import { CLASS_OPTIONS, SPECIES_INFO, SPECIES_SKILL, backgroundOf, classOptionOf, featText, speciesOptionOf } from "../data/origins";
import { allFeats, speciesGivesFeat } from "../data/feats";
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
  const feats = allFeats(c);

  return (
    <div className="traits-grid">
      <Tile className="traits-tile">
        <Label>Origen</Label>
        <div className="traits-pair">
          <div><span className="label">Trasfondo</span><b>{c.background || "—"}</b></div>
          <div><span className="label">Tamaño y speed</span><b>{species ? `${species.size}, ${c.speed} ft` : `${c.speed} ft`}</b></div>
        </div>
        {bg && (
          <div className="trait">
            <b>Del trasfondo</b>
            <span>Atributos {bg.abilities.join(", ")} (+2/+1 o +1/+1/+1). Habilidades: {bg.skills.join(", ")}. Herramienta: {bg.tool}.</span>
          </div>
        )}
        {!c.background && <span className="hint">Elige el trasfondo en el editor de personaje.</span>}
      </Tile>

      <Tile className="traits-tile">
        <Label>Rasgos de especie{c.species && <span className="label-value">{c.species}</span>}</Label>
        {species
          ? species.traits.map((t) => (
              <div key={t.name} className="trait">
                <b>{t.name}</b>
                <RichText text={t.text} className="feature-text" />
                {/* Lo elegido para Hábil o Sentidos agudos y Versátil (la dote se ve también en Dotes). */}
                {t.name === SPECIES_SKILL[c.species]?.trait && c.speciesSkill !== undefined && <span className={c.speciesSkill ? undefined : "hint"}>{c.speciesSkill || "Elígela en el editor de personaje."}</span>}
                {t.name === "Versátil" && c.speciesFeat !== undefined && <span className={c.speciesFeat ? undefined : "hint"}>{c.speciesFeat || "Elígela en el editor de personaje."}</span>}
              </div>
            ))
          : <span className="hint">Elige la especie en el editor de personaje.</span>}
        {species?.options && (() => {
          const opt = speciesOptionOf(c.species, c.speciesOption);
          return opt
            ? <div className="trait"><b>{species.options.label}: {opt.name}{c.originAbility ? ` (${c.originAbility})` : ""}</b><RichText text={opt.text} className="feature-text" /></div>
            : <span className="hint">Elige tu {species.options.label.toLowerCase()} en el editor de personaje.</span>;
        })()}
        {(() => {
          const co = classOptionOf(c.classId, c.classOption);
          return co && <div className="trait"><b>{CLASS_OPTIONS[c.classId]!.label}: {co.name}</b><span>{co.text}</span></div>;
        })()}
      </Tile>

      <Tile className="traits-tile">
        <Label>Dotes</Label>
        {feats.length
          ? feats.map((f, i) => {
              // Siempre en español en la hoja (el original en inglés queda en el compendio). Plegadas: el texto completo es largo.
              const text = featText(f);
              return (
                <details key={`${f}-${i}`} className="trait trait-fold">
                  <summary>
                    <b>{f}</b>
                    {/* La de la especie va al final de la lista. */}
                    {c.speciesFeat && i === feats.length - 1 ? <span className="tag">Versátil</span> : bg?.feat === f && <span className="tag">de origen</span>}
                  </summary>
                  {text && <RichText text={text} className="feature-text" />}
                </details>
              );
            })
          : <span className="hint">Sin dotes. Se agregan en el editor.</span>}
        {speciesGivesFeat(c.species) && !c.speciesFeat && <span className="hint">Falta la dote de Versátil: elígela en el editor de personaje.</span>}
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
