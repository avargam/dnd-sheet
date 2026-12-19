import { useState } from "react";
import { Inline, RichText } from "../../components/RichText";
import { LangToggle } from "../../components/ui/LangToggle";
import { Tile } from "../../components/ui/Primitives";
import { FEATS, FEAT_CATEGORIES, featKey, type Feat, type FeatCategory, type FeatEn } from "../../data/feats";
import { useFeatsEn } from "../../lib/useFeatsEn";
import { useOriginsEn } from "../../lib/useOriginsEn";
import { BACKGROUNDS, SPECIES, SPECIES_INFO, featText, type OriginEn } from "../../data/origins";

type Kind = "trasfondos" | "especies" | "dotes";
const KINDS: { id: Kind; label: string }[] = [
  { id: "trasfondos", label: "Trasfondos" }, { id: "especies", label: "Especies" }, { id: "dotes", label: "Dotes" },
];

/** Compendio de orígenes 2024: trasfondos, especies con sus rasgos y todas las dotes. Solo lectura. */
export function OriginCompendium() {
  const [kind, setKind] = useState<Kind>("trasfondos");
  const { lang, setLang, en } = useFeatsEn();
  const origins = useOriginsEn(lang);
  const loading = lang === "en" && (!en || !origins);
  return (
    <>
      <div className="row" style={{ gap: 6 }}>
        <div className="chips-scroll" role="group" aria-label="Orígenes" style={{ flex: 1, minWidth: 0 }}>
          {KINDS.map((k) => <button key={k.id} className="chip-filter" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
        </div>
        <LangToggle lang={lang} setLang={setLang} label="Idioma de los orígenes" />
      </div>
      <div className="origin-list">
        {loading && kind !== "dotes" && <span className="hint">Cargando el texto en inglés…</span>}
        {kind === "trasfondos" && BACKGROUNDS.map((b) => {
          const orig = origins?.backgrounds[b.name];
          const feat = en?.[featKey(b.feat) ?? ""];
          if (orig) return (
            <Tile key={b.name} className="traits-tile" lang="en">
              <OriginEnBody o={orig} />
              {feat && <RichText text={`**${feat.name}.** ${feat.text}`} className="feature-text" />}
            </Tile>
          );
          return (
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
          );
        })}
        {kind === "especies" && SPECIES.map((name) => {
          const orig = origins?.species[name];
          if (orig) return <Tile key={name} className="traits-tile" lang="en"><OriginEnBody o={orig} /></Tile>;
          const sp = SPECIES_INFO[name];
          return (
            <Tile key={name} className="traits-tile">
              <b className="origin-name">{name}</b>
              <span className="hint">{sp.size} · {sp.speed} ft</span>
              {sp.traits.map((t) => <div key={t.name} className="trait"><b>{t.name}</b><RichText text={t.text} className="feature-text" /></div>)}
              {sp.options && (
                <div className="trait">
                  <b>{sp.options.label}</b>
                  {sp.options.choices.every((o) => o.text.length < 90)
                    ? <RichText text={sp.options.choices.map((o) => `- **${o.name}:** ${o.text}`).join("\n")} className="feature-text" />
                    : sp.options.choices.map((o) => <RichText key={o.name} text={`**${o.name}.** ${o.text}`} className="feature-text" />)}
                </div>
              )}
            </Tile>
          );
        })}
        {kind === "dotes" && <FeatList en={en} loading={lang === "en" && !en} />}
      </div>
    </>
  );
}

/** Especie o trasfondo como en el libro: nombre, datos del encabezado y texto. */
function OriginEnBody({ o }: { o: OriginEn }) {
  return (
    <>
      <b className="origin-name">{o.name}</b>
      <dl className="prof-list">{o.rows.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt className="label">{k}</dt><dd><Inline text={v} /></dd></div>)}</dl>
      <RichText text={o.text} className="feature-text" />
    </>
  );
}

/** Búsqueda sin tildes ni mayúsculas. */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Una dote: nombre, requisito y texto (resumen en español o el original en inglés). */
function FeatTile({ f, en, showCat }: { f: Feat; en?: Record<string, FeatEn>; showCat: boolean }) {
  const orig = en?.[f.name];
  const meta = orig
    ? [orig.category]
    : [showCat && FEAT_CATEGORIES.find((c) => c.id === f.category)!.label, f.prereq && `Requisito: ${f.prereq}`, f.repeatable && "Repetible"];
  const line = meta.filter(Boolean).join(" · ");
  return (
    <Tile className="traits-tile" lang={orig ? "en" : undefined}>
      <b className="origin-name">{orig?.name ?? f.name}</b>
      {line && <span className="hint">{orig ? <i>{line}</i> : line}</span>}
      <RichText text={orig?.text ?? f.text} className="feature-text" />
    </Tile>
  );
}

/** Dotes por categoría, con buscador por nombre o texto (en español y, si está cargado, en inglés). */
function FeatList({ en, loading }: { en?: Record<string, FeatEn>; loading: boolean }) {
  const [cat, setCat] = useState<FeatCategory>("origen");
  const [q, setQ] = useState("");
  const query = norm(q.trim());
  // Al buscar se busca en todas las categorías.
  const haystack = (f: Feat) => `${f.name} ${f.prereq ?? ""} ${f.text} ${en?.[f.name]?.name ?? ""} ${en?.[f.name]?.text ?? ""}`;
  const list = FEATS.filter((f) => (query ? norm(haystack(f)).includes(query) : f.category === cat));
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
      {loading && <span className="hint">Cargando el texto en inglés…</span>}
      {list.length === 0 && <p className="hint" style={{ textAlign: "center" }}>Ninguna dote coincide con «{q}».</p>}
      {list.map((f) => <FeatTile key={f.name} f={f} en={en} showCat={!!query} />)}
    </>
  );
}
