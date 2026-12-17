import { useState } from "react";
import { RichText } from "../../components/RichText";
import { Tile } from "../../components/ui/Primitives";
import { FEATS, FEAT_CATEGORIES, type FeatCategory } from "../../data/feats";
import { BACKGROUNDS, SPECIES, SPECIES_INFO, featText } from "../../data/origins";

type Kind = "trasfondos" | "especies" | "dotes";
const KINDS: { id: Kind; label: string }[] = [
  { id: "trasfondos", label: "Trasfondos" }, { id: "especies", label: "Especies" }, { id: "dotes", label: "Dotes" },
];

/** Compendio de orígenes 2024: trasfondos, especies con sus rasgos y todas las dotes. Solo lectura. */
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
            <RichText text={featText(b.feat) ?? ""} className="feature-text" />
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
        {kind === "dotes" && <FeatList />}
      </div>
    </>
  );
}

/** Búsqueda sin tildes ni mayúsculas. */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Dotes por categoría, con buscador por nombre o texto. */
function FeatList() {
  const [cat, setCat] = useState<FeatCategory>("origen");
  const [q, setQ] = useState("");
  const query = norm(q.trim());
  // Al buscar se busca en todas las categorías.
  const list = FEATS.filter((f) => (query ? norm(`${f.name} ${f.prereq ?? ""} ${f.text}`).includes(query) : f.category === cat));
  const info = FEAT_CATEGORIES.find((c) => c.id === cat)!;
  return (
    <>
      <label className="tile search">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar dote" aria-label="Buscar dote" />
      </label>
      {!query && (
        <>
          <div className="chips-scroll" role="group" aria-label="Categorías de dotes">
            {FEAT_CATEGORIES.map((c) => <button key={c.id} className="chip-filter" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
          </div>
          <span className="hint">{info.hint}</span>
        </>
      )}
      {list.length === 0 && <p className="hint" style={{ textAlign: "center" }}>Ninguna dote coincide con «{q}».</p>}
      {list.map((f) => (
        <Tile key={f.name} className="traits-tile">
          <b className="origin-name">{f.name}</b>
          {(f.prereq || f.repeatable || query) && (
            <span className="hint">
              {[query && FEAT_CATEGORIES.find((c) => c.id === f.category)!.label, f.prereq && `Requisito: ${f.prereq}`, f.repeatable && "Repetible"].filter(Boolean).join(" · ")}
            </span>
          )}
          <RichText text={f.text} className="feature-text" />
        </Tile>
      ))}
    </>
  );
}
