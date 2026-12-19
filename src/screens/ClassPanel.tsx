import { txt, type PanelSpec } from "../data/classes";
import { Inline } from "../components/RichText";
import { fmt, spellAttack, spellSaveDC } from "../lib/calc";
import { spellAbility } from "../lib/spells";
import type { Character } from "../types/character";
import { Gems, Label, Pips, Tile } from "../components/ui/Primitives";
import { useStore } from "../state/store";

/** Renderiza uno de los dos paneles de clase del layout único. */
export function ClassPanel({ spec, c }: { spec: PanelSpec; c: Character }) {
  const { update } = useStore();
  const setRes = (key: string, current: number) =>
    update((x) => ({ ...x, resources: { ...x.resources, [key]: { ...x.resources[key], current } } }));
  const toggle = (key: string, i: number) => {
    const r = c.resources[key]; if (!r) return;
    setRes(key, i < r.current ? i : i + 1); // tocar un pip llena hasta ahí o vacía desde ahí
  };

  if (spec.kind === "resource") {
    const r = c.resources[spec.resource];
    return (
      <Tile>
        <div className="row between"><Label><Inline text={txt(spec.title, c)} /></Label>{r && <span className="label">{r.current} / {r.max}</span>}</div>
        {r && r.max <= 6 && <Pips current={r.current} max={r.max} onToggle={(i) => toggle(spec.resource, i)} />}
        {r && r.max > 6 && <div style={{ height: 10, background: "var(--track)", borderRadius: 8 }}><div style={{ width: `${(100 * r.current) / r.max}%`, height: "100%", background: "var(--lapis)", borderRadius: 8 }} /></div>}
        {spec.action && <button className="btn primary" onClick={() => r && r.current > 0 && setRes(spec.resource, r.current - 1)}>{spec.action}</button>}
        {spec.note && <span style={{ fontSize: 11, color: "var(--muted)" }}>{txt(spec.note, c)}</span>}
      </Tile>
    );
  }
  if (spec.kind === "slots") {
    const slots = Object.entries(c.resources).filter(([k]) => k.startsWith("slot"));
    const ability = spellAbility(c);
    return (
      <Tile>
        <div className="row between">
          <Label><i>Slots</i></Label>
          {ability && <span className="label" style={{ color: "var(--lapis-text)" }}>DC {spellSaveDC(c, ability)} · ATK {fmt(spellAttack(c, ability))}</span>}
        </div>
        <div className="row slots-row" style={{ justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", rowGap: 6 }}>
          {slots.map(([k, r]) => (
            <button key={k} style={{ background: "none", border: 0, padding: 0, textAlign: "left" }} onClick={() => setRes(k, r.current > 0 ? r.current - 1 : r.max)} aria-label={`Slot de nivel ${k.slice(4)}`}>
              <span className="label">{k.slice(4)}.º · {r.current}/{r.max}</span>
              <Gems current={r.current} max={r.max} />
            </button>
          ))}
        </div>
      </Tile>
    );
  }
  if (spec.kind === "features") {
    return (
      <Tile>
        <Label>{spec.title}</Label>
        {spec.items.map((it, i) => (
          <div key={i} className="row between">
            <div><div style={{ fontSize: 13, fontWeight: 700 }}>{txt(it.name, c)}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{txt(it.text, c)}</div></div>
            {it.resource && c.resources[it.resource] && <Pips current={c.resources[it.resource].current} max={c.resources[it.resource].max} onToggle={(i) => toggle(it.resource!, i)} />}
          </div>
        ))}
      </Tile>
    );
  }
  return (
    <Tile>
      <Label>{spec.title}</Label>
      <div className="row" style={{ flexWrap: "wrap", gap: 5 }}>{spec.chips.map((x) => <span key={x} className="label" style={{ border: "1px solid var(--gold)", borderRadius: 999, padding: "3px 9px", color: "var(--lapis)" }}>{x}</span>)}</div>
    </Tile>
  );
}
