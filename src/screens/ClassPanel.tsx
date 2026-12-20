import { txt, type PanelSpec } from "../data/classes";
import { Inline } from "../components/RichText";
import { fmt, spellAttack, spellSaveDC } from "../lib/calc";
import { spellAbility } from "../lib/spells";
import type { Character } from "../types/character";
import { Bar, Gems, Label, Pips, Tile } from "../components/ui/Primitives";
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
        {r && r.max > 6 && <Bar value={r.current} max={r.max} thick />}
        {spec.action && <button className="btn primary" onClick={() => r && r.current > 0 && setRes(spec.resource, r.current - 1)}>{spec.action}</button>}
        {spec.note && <span className="note">{txt(spec.note, c)}</span>}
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
          {ability && <span className="row gap-3"><span className="label accent">DC {spellSaveDC(c, ability)}</span><span className="label accent">ATK {fmt(spellAttack(c, ability))}</span></span>}
        </div>
        <div className="row slots-row">
          {slots.map(([k, r]) => (
            <button key={k} className="slot-btn" onClick={() => setRes(k, r.current > 0 ? r.current - 1 : r.max)} aria-label={`Slot de nivel ${k.slice(4)}`}>
              <span className="label">{k.slice(4)}.º <span className="label-value">{r.current}/{r.max}</span></span>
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
            <div><div className="feature-name">{txt(it.name, c)}</div><div className="note">{txt(it.text, c)}</div></div>
            {it.resource && c.resources[it.resource] && <Pips current={c.resources[it.resource].current} max={c.resources[it.resource].max} onToggle={(i) => toggle(it.resource!, i)} />}
          </div>
        ))}
      </Tile>
    );
  }
  return (
    <Tile>
      <Label>{spec.title}</Label>
      <div className="tag-row">{spec.chips.map((x) => <span key={x} className="tag">{x}</span>)}</div>
    </Tile>
  );
}
