import { BottomSheet } from "../components/ui/BottomSheet";
import { Label, Tile } from "../components/ui/Primitives";
import { fmt } from "../lib/calc";
import { initiative } from "../lib/initiative";
import { useStore } from "../state/store";

/** Desglose de la iniciativa (al tocar INIC en la hoja): de dónde sale el bono, la ventaja y lo que pasa al tirarla. */
export function InitiativeDialog({ onClose }: { onClose: () => void }) {
  const { active: c } = useStore();
  const ini = initiative(c);

  return (
    <BottomSheet title="Iniciativa" onClose={onClose}>
      <Tile>
        <div className="row between">
          <Label>Iniciativa</Label>
          <span>
            <b className="num" style={{ fontSize: 22 }}>{fmt(ini.bonus)}</b>
            {ini.advantage.length > 0 && <span className="init-adv"> con ventaja</span>}
          </span>
        </div>
        {ini.parts.map((p) => (
          <div key={p.source} className="row between init-row">
            <span>{p.label}<small>{p.source}</small></span>
            <b>{fmt(p.value)}</b>
          </div>
        ))}
      </Tile>
      {ini.advantage.length > 0 && (
        <Tile>
          <Label>Ventaja</Label>
          {ini.advantage.map((a) => <div key={a.label} className="init-row"><span>{a.label}<small>{a.source}</small></span></div>)}
        </Tile>
      )}
      {ini.onRoll.length > 0 && (
        <Tile>
          <Label>Al tirar iniciativa</Label>
          {ini.onRoll.map((a) => <div key={a.label} className="init-row"><span>{a.label}<small>{a.source}</small></span></div>)}
        </Tile>
      )}
      <p className="hint" style={{ margin: 0, fontStyle: "normal" }}>
        Es una prueba de DEX: tira 1d20 y suma el bono. Sorprendido o incapacitado: desventaja. Invisible: ventaja. Ventaja y desventaja se anulan.
      </p>
      <button className="btn primary" onClick={onClose}>Listo</button>
    </BottomSheet>
  );
}
