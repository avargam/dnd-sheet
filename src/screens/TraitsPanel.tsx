import { RichText } from "../components/RichText";
import { Label, Tile } from "../components/ui/Primitives";
import { SPECIES_INFO, backgroundOf, featText } from "../data/origins";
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
          ? species.traits.map((t) => <div key={t.name} className="trait"><b>{t.name}</b><span>{t.text}</span></div>)
          : <span className="hint">Elige la especie en el editor de personaje.</span>}
      </Tile>

      <Tile className="traits-tile">
        <Label>Dotes</Label>
        {c.feats.length
          ? c.feats.map((f) => <div key={f} className="trait"><b>{f}{bg?.feat === f ? " · de origen" : ""}</b>{featText(f) && <RichText text={featText(f)!} className="feature-text" />}</div>)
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
