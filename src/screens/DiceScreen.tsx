import { DICE_TYPES, type DieType } from "../lib/dice/diceEngine";
import { cssToObject, useDiceTray, MAX_DICE } from "../lib/dice/useDiceTray";
import { Tile } from "../components/ui/Primitives";

/** Modo de dados — opción A (bandeja con selector). Ref: docs/design-refs/screens/DadosBandeja.dc.html */
export function DiceScreen() {
  const t = useDiceTray({ d6: 2, d20: 1 });
  return (
    <div className="screen">
      <header className="screen-header"><h1>Dados</h1><button className="btn" onClick={t.clear}>Limpiar</button></header>
      <div className="tray">
        <div className="tray-plane">
          <div className="tray-bed" />
          {t.views.map((v) => <div key={`s${v.id}`} style={cssToObject(v.shadow)} />)}
          {t.views.map((v) => (
            <div key={v.id} style={cssToObject(v.style)}>
              {v.faces.map((f, i) => (
                <div key={i} style={cssToObject(f.o)}><div style={cssToObject(f.i)}>{f.labels.map((l, k) => <span key={k} style={cssToObject(l.style)}>{l.t}</span>)}</div></div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Tile>
        <div className="row between">
          <div><span className="label">Total</span><br /><span className="num" style={{ fontSize: 32 }}>{t.result ? t.result.total : "—"}</span></div>
          <div style={{ fontSize: 12, flex: 1, paddingLeft: 12 }}>{t.result?.parts.map((p) => <div key={p.label}><b>{p.label}</b> {p.text}</div>)}</div>
          <div className="row"><button className="btn" onClick={() => t.setMod(t.mod - 1)}>−</button><b>{t.mod >= 0 ? `+${t.mod}` : t.mod}</b><button className="btn" onClick={() => t.setMod(t.mod + 1)}>+</button></div>
        </div>
      </Tile>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        {DICE_TYPES.map((d: DieType) => (
          <Tile key={d} style={{ alignItems: "center", padding: 4 }}>
            <button className="btn" style={{ width: "100%" }} onClick={() => t.add(d)}>{d}</button>
            <div className="row"><button className="btn" style={{ width: 32, padding: 0 }} onClick={() => t.sub(d)} aria-label={`Quitar ${d}`}>−</button><b>{t.counts[d] ?? 0}</b></div>
          </Tile>
        ))}
        <Tile style={{ alignItems: "center", justifyContent: "center" }}><span className="label">En mesa</span><b>{t.count} / {MAX_DICE}</b></Tile>
      </div>
      <button className="btn primary" disabled={t.rolling} onClick={t.roll}>LANZAR</button>
    </div>
  );
}
