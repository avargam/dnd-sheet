import { useEffect, useMemo, useState } from "react";
import { RichText } from "../../components/RichText";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Select } from "../../components/ui/Pickers";
import { Glyph } from "../../components/ui/Glyph";
import { LangToggle } from "../../components/ui/LangToggle";
import { Tile } from "../../components/ui/Primitives";
import { SRD_GEAR } from "../../data/itemsSrd";
import { GEAR_KIND_LABEL, itemFromGear, itemFromMagic, magicBase, magicIcon, magicItemName } from "../../lib/itemCompendium";
import { useMediaQuery, WIDE } from "../../lib/useMediaQuery";
import { useLangPref } from "../../lib/useSpellLang";
import { useStore } from "../../state/store";
import type { Item, SrdGear, SrdGearEn, SrdMagicItem, SrdMagicItemEn } from "../../types/items";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
type Section = "equipo" | "magicos";
const GEAR_FILTERS: { id: SrdGear["kind"] | "todo"; label: string }[] = [
  { id: "todo", label: "Todo" }, { id: "arma", label: "Armas" }, { id: "armadura", label: "Armaduras" }, { id: "escudo", label: "Escudos" },
  { id: "equipo", label: "Equipo" }, { id: "consumible", label: "Consumibles" }, { id: "municion", label: "Munición" },
  { id: "herramienta", label: "Herramientas" }, { id: "canalizador", label: "Canalizadores" }, { id: "paquete", label: "Paquetes" },
];
const MAGIC_TYPES = ["Todo", "Arma", "Armadura", "Anillo", "Varita", "Vara", "Bastón", "Poción", "Objeto maravilloso"];

// Los objetos mágicos (~170 kB) se cargan aparte la primera vez y quedan en memoria; su original en inglés
// (~165 kB), solo al cambiar el compendio a inglés.
let magicCache: SrdMagicItem[] | null = null;
function useMagicItems(load: boolean) {
  const [items, setItems] = useState(magicCache);
  useEffect(() => {
    if (load && !items) import("../../data/magicItemsSrd").then((m) => setItems((magicCache = m.SRD_MAGIC_ITEMS)), () => setItems(null));
  }, [load, items]);
  return items;
}
let magicEnCache: Record<string, SrdMagicItemEn> | null = null;
function useMagicItemsEn(load: boolean) {
  const [en, setEn] = useState(magicEnCache);
  useEffect(() => {
    if (load && !en) import("../../data/magicItemsEn").then((m) => setEn((magicEnCache = m.MAGIC_ITEMS_EN)), () => setEn(null));
  }, [load, en]);
  return load ? en ?? undefined : undefined;
}
// El original del equipo (~35 kB), igual: solo con el compendio en inglés.
let gearEnCache: Record<string, SrdGearEn> | null = null;
function useGearEn(load: boolean) {
  const [en, setEn] = useState(gearEnCache);
  useEffect(() => {
    if (load && !en) import("../../data/itemsEn").then((m) => setEn((gearEnCache = m.GEAR_EN)), () => setEn(null));
  }, [load, en]);
  return load ? en ?? undefined : undefined;
}

/**
 * Compendio de objetos del SRD 5.2: equipo común y objetos mágicos (resumen en español u original en inglés),
 * con buscador y filtros. Desde la ficha se agregan al inventario del personaje activo; los objetos mágicos con variantes
 * (Arma +1 de cada arma, Cinturón de fuerza de gigante de cada tipo…) piden elegir una.
 */
export function ItemCompendium() {
  const { active: c, update } = useStore();
  const wide = useMediaQuery(WIDE);
  const [section, setSection] = useState<Section>("equipo");
  const [q, setQ] = useState("");
  const [gearKind, setGearKind] = useState<SrdGear["kind"] | "todo">("todo");
  const [magicType, setMagicType] = useState("Todo");
  const [picked, setPicked] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const magic = useMagicItems(section === "magicos");
  const { lang, setLang } = useLangPref();
  const en = useMagicItemsEn(section === "magicos" && lang === "en");
  const gearEn = useGearEn(section === "equipo" && lang === "en");
  const query = norm(q.trim());
  // Con el compendio en inglés, el nombre original en la lista, la cabecera y la ficha.
  const nameOf = (x: SrdGear | SrdMagicItem) => (lang === "en" ? x.nameEn : x.name);

  const gear = useMemo(
    () => SRD_GEAR.filter((g) => (gearKind === "todo" || g.kind === gearKind) && (!query || [g.name, g.nameEn, g.text, gearEn?.[g.key]?.text ?? ""].some((t) => norm(t).includes(query)))),
    [gearKind, query, gearEn],
  );
  const magicList = useMemo(
    () => (magic ?? []).filter((m) => (magicType === "Todo" || m.type === magicType) && (!query || [m.name, m.nameEn, m.text, en?.[m.key]?.text ?? "", ...(m.variants ?? []).map((v) => v.label)].some((t) => norm(t).includes(query)))),
    [magic, magicType, query, en],
  );
  const list: (SrdGear | SrdMagicItem)[] = (section === "equipo" ? gear : magicList).slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const shown = list.find((x) => x.key === picked) ?? (wide ? list[0] : undefined);
  const owned = (x: SrdGear | SrdMagicItem) =>
    c.inventory.items.filter((it) => it.srd === x.key || ("variants" in x && x.variants?.some((v) => v.key === it.srd))).length;

  const add = (it: Item) => {
    update((x) => ({ ...x, inventory: { ...x.inventory, items: [...x.inventory.items, it] } }));
    setAdded(it.name);
  };

  const detail = shown && ("kind" in shown
    ? <GearDetail g={shown} en={gearEn?.[shown.key]} loadingEn={lang === "en" && !gearEn} added={added} onAdd={() => add(itemFromGear(shown))} />
    : <MagicDetail m={shown} en={en?.[shown.key]} loadingEn={lang === "en" && !en} added={added} onAdd={add} />);

  return (
    <>
      <div className="seg-tabs" role="tablist" aria-label="Tipo de objeto">
        {(["equipo", "magicos"] as const).map((s) => (
          <button key={s} role="tab" aria-selected={section === s} onClick={() => { setSection(s); setPicked(null); }}>{s === "equipo" ? "Equipo" : "Objetos mágicos"}</button>
        ))}
      </div>
      <div className="row" style={{ gap: 6 }}>
        <label className="tile search" style={{ flex: 1, minWidth: 0 }}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={section === "equipo" ? "Buscar: «espada», «cuerda», «rope»…" : "Buscar: «capa», «invisible», «bag of holding»…"} aria-label="Buscar objetos" />
        </label>
        <LangToggle lang={lang} setLang={setLang} label="Idioma de los objetos" />
      </div>
      <div className="chips-scroll" role="group" aria-label="Filtrar por tipo">
        {section === "equipo"
          ? GEAR_FILTERS.map((f) => <button key={f.id} className="chip-filter" aria-pressed={gearKind === f.id} onClick={() => setGearKind(f.id)}>{f.label}</button>)
          : MAGIC_TYPES.map((t) => <button key={t} className="chip-filter" aria-pressed={magicType === t} onClick={() => setMagicType(t)}>{t === "Objeto maravilloso" ? "Maravillosos" : t}</button>)}
      </div>
      <span className="label" role="status">
        {section === "magicos" && !magic ? "Cargando objetos mágicos…" : `${list.length} objetos`}
        {added && ` · Agregado a tu inventario: ${added}`}
      </span>

      {list.length === 0 && (section === "equipo" || magic) && <p className="hint" style={{ textAlign: "center" }}>Ningún objeto con estos filtros.</p>}
      <div className={wide ? "split list-first" : undefined}>
        <div className="split-list compendium-list" role="list">
          {list.map((x) => {
            const n = owned(x);
            const isGear = "kind" in x;
            return (
              <div key={x.key} role="listitem" className={`tile compendium-row ${wide && x.key === shown?.key ? "picked-tile" : ""}`}>
                <Glyph name={isGear ? x.icon : magicIcon(x, magicBase(x))} />
                <button className="compendium-pick" aria-current={x.key === shown?.key ? "true" : undefined} onClick={() => { setPicked(x.key); setAdded(null); }}>
                  <span className="compendium-name">{nameOf(x)}</span>
                  <span className="compendium-meta">
                    {isGear
                      ? gearEn?.[x.key]
                        ? [gearEn[x.key].meta, ...(gearEn[x.key].rows ?? []).filter(([k]) => k === "Cost" || k === "Weight").map(([, v]) => v)].join(" · ")
                        : [GEAR_KIND_LABEL[x.kind], x.cost, x.weight ? `${x.weight} lb` : ""].filter(Boolean).join(" · ")
                      : en?.[x.key]
                        ? en[x.key].meta
                        : [x.type, x.rarity, x.attunement ? "Sintonía" : "", x.variants ? `${x.variants.length} variantes` : ""].filter(Boolean).join(" · ")}
                    {n > 0 && <span className="prep-badge">En tu inventario{n > 1 ? ` ×${n}` : ""}</span>}
                  </span>
                </button>
                {isGear && !wide && <button className="btn compendium-act add" onClick={() => add(itemFromGear(x))} aria-label={`Agregar ${x.name} al inventario`}>+</button>}
              </div>
            );
          })}
        </div>
        {wide && shown && (
          <Tile className="split-pane" aria-live="polite">
            <header className="screen-header pane-header"><h2>{nameOf(shown)}</h2></header>
            {detail}
          </Tile>
        )}
      </div>
      <p className="hint">
        Objetos del SRD 5.2 (Wizards of the Coast, CC-BY-4.0), con resumen en español (traducción propia) y su texto
        original en inglés (EN). Lo que no está en el SRD se crea como objeto propio desde Objetos.
      </p>
      {!wide && shown && <BottomSheet title={nameOf(shown)} onClose={() => setPicked(null)}>{detail}</BottomSheet>}
    </>
  );
}

/** Confirmación tras agregar: el detalle puede tapar la lista (en teléfono va en una hoja aparte). */
const Added = ({ name }: { name: string | null }) => (name ? <span className="hint" role="status">Agregado a tu inventario: {name}.</span> : null);

/** `en`: original en inglés (categoría, datos de la tabla del libro y descripción), si el compendio está en inglés. */
function GearDetail({ g, en, loadingEn, onAdd, added }: { g: SrdGear; en?: SrdGearEn; loadingEn: boolean; onAdd: () => void; added: string | null }) {
  const rows: [string, string][] = en?.rows ?? [];
  if (!en && g.weapon) {
    rows.push(["Daño", `${g.weapon.dice} ${g.weapon.damageType}${g.weapon.versatile ? ` (${g.weapon.versatile} a dos manos)` : ""}`]);
    rows.push(["Tipo", `${g.weapon.martial ? "Marcial" : "Sencilla"}, ${g.weapon.ranged ? "a distancia" : "cuerpo a cuerpo"}`]);
    if (g.weapon.properties.length) rows.push(["Propiedades", g.weapon.properties.join(", ")]);
    if (g.weapon.mastery) rows.push(["Maestría", g.weapon.mastery]);
  }
  if (!en && g.cost) rows.push(["Coste", g.cost]);
  if (!en && g.weight) rows.push(["Peso", `${g.weight} lb`]);
  return (
    <div className="spell-detail" lang={en ? "en" : undefined}>
      <div className="spell-sub">{en ? <i>{en.meta}</i> : GEAR_KIND_LABEL[g.kind]}</div>
      {rows.length > 0 && <dl className="prof-list">{rows.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt className="label">{k}</dt><dd>{v}</dd></div>)}</dl>}
      {loadingEn && <span className="hint">Cargando el texto en inglés…</span>}
      {en ? en.text && <RichText text={en.text} className="rule-summary" /> : <p className="rule-summary">{g.text}</p>}
      <button className="btn primary" lang="es" onClick={onAdd}>Agregar al inventario</button>
      <Added name={added} />
    </div>
  );
}

/** `en`: texto original en inglés, si el compendio está en inglés (`loadingEn` mientras se carga). */
function MagicDetail({ m, en, loadingEn, onAdd, added }: {
  m: SrdMagicItem; en?: SrdMagicItemEn; loadingEn: boolean; onAdd: (it: Item) => void; added: string | null;
}) {
  const [vKey, setVKey] = useState(m.variants?.[0]?.key);
  const v = m.variants?.find((x) => x.key === vKey) ?? m.variants?.[0];
  const base = magicBase(m, v);
  const rows: [string, string][] = [["Tipo", m.type], ["Rareza", v?.rarity ?? m.rarity]];
  if (m.attunement) rows.push(["Sintonía", m.attunement === true ? "Requiere sintonía" : `Requiere sintonía ${m.attunement}`]);
  if (m.charges) rows.push(["Cargas", `${m.charges.max}${m.charges.recharge ? ` · recupera ${m.charges.recharge} ${m.charges.reset === "dawn" ? "al amanecer" : "al descansar"}` : ""}`]);
  if (base?.weapon) rows.push(["Arma", `${base.name}: ${base.weapon.dice}${v?.bonus ? `+${v.bonus}` : ""} ${base.weapon.damageType}`]);
  if (base?.armor) rows.push(["Armadura", base.text.replace(/^Armadura \w+: /, `${base.name}: `)]);
  const weight = v?.weight ?? m.weight ?? base?.weight;
  if (weight) rows.push(["Peso", `${weight} lb`]);
  const variantLabel = (x: NonNullable<SrdMagicItem["variants"]>[number]) =>
    en ? en.variants?.[x.key] ?? x.label : `${x.label}${x.rarity !== m.variants![0].rarity || m.rarity.includes(" a ") ? ` · ${x.rarity}` : ""}`;
  return (
    <div className="spell-detail" lang={en ? "en" : undefined}>
      {/* En inglés, como en el libro: la línea de tipo, rareza y sintonía y el texto original. */}
      {en && <div className="spell-sub"><i>{en.meta}</i></div>}
      {m.variants && (
        <div className="field-wrap">
          <span className="label">{en ? "Variant" : "Variante"}</span>
          <Select value={v?.key ?? ""} onChange={setVKey} label={en ? "Variant" : "Variante"} placeholder={en ? "Choose a variant…" : "Elige una variante…"}
            groups={[{ options: m.variants.map((x) => ({ value: x.key, label: variantLabel(x) })) }]} />
        </div>
      )}
      {!en && <dl className="prof-list">{rows.map(([k, val]) => <div key={k} style={{ display: "contents" }}><dt className="label">{k}</dt><dd>{val}</dd></div>)}</dl>}
      {loadingEn && <span className="hint">Cargando el texto en inglés…</span>}
      <RichText text={en?.text ?? m.text} className="rule-summary" />
      <button className="btn primary" lang="es" onClick={() => onAdd(itemFromMagic(m, v))}>Agregar {v ? `«${magicItemName(m, v)}»` : "al inventario"}</button>
      <Added name={added} />
    </div>
  );
}
