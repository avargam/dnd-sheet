import { useState } from "react";
import { RichText } from "../components/RichText";
import { BottomSheet } from "../components/ui/BottomSheet";
import { LangToggle } from "../components/ui/LangToggle";
import { CLASSES } from "../data/classes";
import { FEAT_CATEGORIES, featOf } from "../data/feats";
import { SPELL_CLASSES } from "../data/spells";
import { areaWithAlt } from "../lib/aoe";
import { TIME_LABEL, lookupSpell } from "../lib/spells";
import { useFeatsEn } from "../lib/useFeatsEn";
import { useSpellLang } from "../lib/useSpellLang";
import { useStore } from "../state/store";
import type { Spell, SpellEn } from "../types/spells";
import { LazyAoeScene } from "./spells/LazyAoeScene";

/** Filas de datos de la ficha, en español o (con `en`) como en el SRD en inglés. */
function detailRows(s: Spell, en?: SpellEn): [string, string][] {
  if (en) {
    const rows: [string, string][] = [
      ["Casting Time", en.time + (s.ritual ? " or Ritual" : "")],
      ["Range", en.range],
      ["Components", en.components],
      ["Duration", s.concentration ? `Concentration, up to ${en.duration.toLowerCase()}` : en.duration],
    ];
    if (s.save) rows.push(["Saving Throw", s.save]);
    if (s.attack) rows.push(["Attack", "Spell attack"]);
    if (s.area) rows.push(["Area", areaWithAlt(s.area, s.areaAlt, "en")]);
    return rows;
  }
  const comps = [s.components.v && "V", s.components.s && "S", s.components.m && "M"].filter(Boolean).join(", ");
  const rows: [string, string][] = [
    ["Lanzamiento", s.castTime ?? TIME_LABEL[s.time]],
    ["Alcance", s.range],
    ["Componentes", comps + (typeof s.components.m === "string" ? ` (${s.components.m})` : "")],
    ["Duración", (s.concentration ? "Concentración, " : "") + s.duration],
  ];
  if (s.save) rows.push(["Salvación", s.save]);
  if (s.attack) rows.push(["Ataque", "Ataque de conjuro"]);
  if (s.area) rows.push(["Área", areaWithAlt(s.area, s.areaAlt)]);
  return rows;
}

/** Ficha de un conjuro: nivel y escuela, datos, escena 3D del área y texto completo (el del compendio). */
export function SpellBody({ spell: s, en }: { spell: Spell; en?: SpellEn }) {
  const classes = (SPELL_CLASSES[s.id] ?? []).map((k) => CLASSES[k].name).join(", ");
  const sub = en
    ? (s.level === 0 ? `${en.school} Cantrip` : `Level ${s.level} ${en.school}`) // el ritual va en Casting Time, como en el SRD
    : `${s.level === 0 ? "Truco" : `Nivel ${s.level}`} · ${s.school}${s.ritual ? " · Ritual" : ""}`;
  return (
    <>
      <div className="spell-sub">{sub}{classes ? ` · ${classes}` : " · Propio"}</div>
      <dl className="prof-list">{detailRows(s, en).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt className="label">{k}</dt><dd>{v}</dd></div>)}</dl>
      {s.area && <LazyAoeScene shape={s.area} alt={s.areaAlt} from={s.areaFrom} lang={en ? "en" : "es"} />}
      {en ? (
        <div className="spell-detail" lang="en">
          <RichText text={en.text} className="rule-summary" />
          {en.higher && <RichText text={en.higher} className="rule-summary" lead={<b>{s.level === 0 ? "Cantrip Upgrade." : "Using a Higher-Level Spell Slot."}</b>} />}
        </div>
      ) : (
        <>
          <RichText text={s.text} className="rule-summary" />
          {s.higher && <RichText text={s.higher} className="rule-summary" lead={<b>{s.level === 0 ? "Mejora de truco." : "A niveles superiores."}</b>} />}
        </>
      )}
    </>
  );
}

/** Explicación de un conjuro en un panel, para leerlo antes de elegirlo (editor, Subir de nivel, Preparar). */
export function SpellInfoSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { active: c } = useStore();
  const { lang, setLang, en } = useSpellLang();
  const s = lookupSpell(c, id);
  if (!s) return null;
  const e = en?.[s.id];
  return (
    <BottomSheet title={e?.name ?? s.name} onClose={onClose} variant="card">
      <div className="spell-detail info-sheet">
        <LangToggle lang={lang} setLang={setLang} label="Idioma del conjuro" />
        <SpellBody spell={s} en={e} />
      </div>
    </BottomSheet>
  );
}

/** Explicación de una dote en un panel. «Iniciado en la magia (Mago)» muestra la de Iniciado en la magia. */
export function FeatInfoSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const { lang, setLang, en } = useFeatsEn();
  const f = featOf(name);
  const orig = f && en?.[f.name];
  const meta = orig
    ? [orig.category]
    : f ? [FEAT_CATEGORIES.find((x) => x.id === f.category)?.label, f.prereq && `Requisito: ${f.prereq}`, f.repeatable && "Repetible"] : [];
  return (
    <BottomSheet title={name} onClose={onClose} variant="card">
      <div className="spell-detail info-sheet">
        {f && <LangToggle lang={lang} setLang={setLang} label="Idioma de la dote" />}
        {orig && <div className="spell-sub" lang="en">{orig.name}</div>}
        {meta.filter(Boolean).length > 0 && <div className="spell-sub">{meta.filter(Boolean).join(" · ")}</div>}
        {f
          ? <div style={{ display: "contents" }} lang={orig ? "en" : undefined}><RichText text={orig?.text ?? f.text} className="rule-summary" /></div>
          : <p className="hint">Dote de otro libro: no tenemos su texto.</p>}
      </div>
    </BottomSheet>
  );
}

/**
 * Una explicación abierta a la vez en una lista: `showSpell(id)` o `showFeat(nombre)` la abren y `sheet` es el panel
 * que hay que renderizar (o null).
 */
export function useInfoSheet() {
  const [info, setInfo] = useState<{ kind: "spell" | "feat"; id: string } | null>(null);
  const close = () => setInfo(null);
  return {
    showSpell: (id: string) => setInfo({ kind: "spell", id }),
    showFeat: (name: string) => setInfo({ kind: "feat", id: name }),
    sheet: info && (info.kind === "spell" ? <SpellInfoSheet id={info.id} onClose={close} /> : <FeatInfoSheet name={info.id} onClose={close} />),
  };
}
