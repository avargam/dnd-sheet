import { useState } from "react";
import { Tile } from "../../components/ui/Primitives";
import { BACKGROUNDS, ORIGIN_FEATS, SPECIES, SPECIES_INFO, featText } from "../../data/origins";

type Kind = "trasfondos" | "especies" | "dotes";
const KINDS: { id: Kind; label: string }[] = [
  { id: "trasfondos", label: "Trasfondos" }, { id: "especies", label: "Especies" }, { id: "dotes", label: "Dotes de origen" },
];

/** Compendio de orígenes 2024: trasfondos, especies con sus rasgos y dotes de origen. Solo lectura. */
export function OriginCompendium() {
  const [kind, setKind] = useState<Kind>("trasfondos");
  return (
    <>
      <div className="chips-scroll" role="group" aria-label="Orígenes">
        {KINDS.map((k) => <button key={k.id} className="chip-filter" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
      </div>
      <div className="origin-list">
        {kind === "trasfondos" && BACKGROUNDS.map((b) => (
          <Tile key={b.name} className="traits-tile">
            <b className="origin-name">{b.name}</b>
            <dl className="prof-list">
              <dt className="label">Atributos</dt><dd>{b.abilities.join(", ")} (+2/+1 o +1/+1/+1)</dd>
              <dt className="label">Habilidades</dt><dd>{b.skills.join(", ")}</dd>
              <dt className="label">Herramienta</dt><dd>{b.tool}</dd>
              <dt className="label">Dote</dt><dd>{b.feat}</dd>
            </dl>
            <span className="hint">{featText(b.feat)}</span>
          </Tile>
        ))}
        {kind === "especies" && SPECIES.map((name) => {
          const sp = SPECIES_INFO[name];
          return (
            <Tile key={name} className="traits-tile">
              <b className="origin-name">{name}</b>
              <span className="hint">{sp.size} · {sp.speed} ft</span>
              {sp.traits.map((t) => <div key={t.name} className="trait"><b>{t.name}</b><span>{t.text}</span></div>)}
            </Tile>
          );
        })}
        {kind === "dotes" && Object.entries(ORIGIN_FEATS).map(([name, text]) => (
          <Tile key={name} className="traits-tile"><b className="origin-name">{name}</b><span className="trait-text">{text}</span></Tile>
        ))}
      </div>
    </>
  );
}
